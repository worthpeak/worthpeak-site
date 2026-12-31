import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const file=p=>readFileSync(new URL('../portal-fonte/'+p,import.meta.url),'utf8')
const query=async sql=>(await db.query(sql)).rows
const apply=async name=>db.exec(file('migrations/'+name+'.sql'))
const id=i=>'10000000-0000-4000-8000-00000000000'+i
const login=async i=>db.exec("reset role; set role authenticated; set request.jwt.claim.sub='"+id(i)+"'")
try{
 await db.exec(`create role anon; create role authenticated;create role service_role bypassrls;
 create schema auth; grant usage on schema auth to authenticated,service_role;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;`)
 await db.exec(file('jornal/01-assinantes.sql').replace('create extension if not exists pgcrypto;',''))
 await apply('2027_up');await apply('v2_up')
 for(const [i,p] of ['administrador','editor','jornalista','colunista'].entries()){
  await db.exec("insert into auth.users values('"+id(i)+"');insert into wp_equipe values('"+id(i)+"','"+p+"')")
 }
 await db.exec(`create function auth.jwt() returns jsonb language sql as $$
 select jsonb_build_object('session_id',current_setting('request.jwt.claim.sid',true),'aal',current_setting('request.jwt.claim.aal',true))$$;`)
 await apply('mfa_up')
 await login(0)
 for(const level of [null,'aal1','desconhecido']){
  if(level) await db.exec("set request.jwt.claim.aal='"+level+"'")
  for(const t of ['wp_equipe','wp_pautas','wp_rotinas','wp_execucoes'])
   assert.deepEqual(await query('select * from '+t),[])
  assert.equal((await query('select wp_resumo_jornal() j'))[0].j,null)
  assert.deepEqual(await query('update wp_rotinas set habilitada=true returning nome'),[])
  await assert.rejects(query("insert into wp_pautas(titulo,texto,genero) values('Teste local','Texto','noticia')"),{code:'42501'})
 }
 console.log('MFA ausente, simples ou inválido bloqueado')
 await db.exec("reset role; set request.jwt.claim.aal='aal2'")
 await db.exec('set role anon')
 for(const t of ['wp_pautas','wp_equipe','jornal_assinantes','jornal_envios','wp_execucoes','wp_rotinas'])await assert.rejects(query('select * from '+t),{code:'42501'})
 console.log('Acesso anônimo negado nas seis tabelas')
 const insert=g=>"insert into wp_pautas(titulo,texto,genero) values('Teste local','Texto','"+g+"') returning id"
 for(const i of [0,1,2,3]){
  await login(i)
  assert.equal((await query('select * from wp_equipe')).length,1)
  await assert.rejects(query("update wp_equipe set papel='administrador'"),{code:'42501'})
  await assert.rejects(query("delete from wp_equipe"),{code:'42501'})
  await assert.rejects(query("select * from jornal_assinantes"),{code:'42501'})
 }
 console.log('Quatro perfis sem alteração direta da equipe ou leitura de assinantes')
 await login(3);await assert.rejects(query(insert('noticia')),{code:'42501'});await query(insert('opiniao'))
 await login(2);assert.equal((await query('select * from wp_pautas')).length,0)
 await query(insert('noticia'))
 await assert.rejects(query("update wp_pautas set estado='aprovada'"),{code:'42501'})
 await assert.rejects(query("update wp_pautas set autor='"+id(1)+"'"),{code:'42501'})
 await query("update wp_pautas set estado='revisao'")
 assert.equal((await query("update wp_pautas set texto='x' returning id")).length,0)
 await login(1)
 assert.equal((await query("select * from wp_pautas")).length,2)
 await assert.rejects(query("update wp_pautas set estado='agendada'"),{code:'23514'})
 await query("update wp_pautas set estado='agendada',agendamento=now()+interval '1 day'")
 assert.equal((await query("update wp_rotinas set habilitada=true returning nome")).length,0)
 assert.equal((await query('select wp_resumo_jornal() j'))[0].j,null)
 await login(0)
 assert.equal((await query("update wp_rotinas set habilitada=true returning nome")).length,2)
 assert.equal((await query('select wp_resumo_jornal() j'))[0].j.confirmados,0)
 await assert.rejects(query('select * from jornal_assinantes'),{code:'42501'})
 console.log('Quatro papéis, agendamento, controle e agregados verificados')
 await db.exec('reset role; set role service_role')
 const quota=async k=>(await query("select wp_reservar_confirmacao('"+k+"') ok"))[0].ok
 for(let i=0;i<10;i++)assert.ok(await quota(i))
 assert.equal(await quota(11),false)
 await query("insert into jornal_envios(edicao) values('teste')")
 await assert.rejects(query("insert into jornal_envios(edicao) values('teste')"),{code:'23505'})
 await db.exec('reset role')
 await db.exec(`create table auth.sessions(id uuid primary key,user_id uuid,created_at timestamptz);
 insert into auth.sessions values ('${id(5)}','${id(0)}',now()-interval '1 hour'),('${id(6)}','${id(1)}',now())`)
 await apply('recuperacao_up')
 const session=async i=>db.exec("set request.jwt.claim.sid='"+id(i)+"'")
 const denied=async()=>{
  for(const t of ['wp_equipe','wp_pautas','wp_rotinas','wp_execucoes'])
   assert.deepEqual(await query('select * from '+t),[])
  assert.deepEqual(await query('update wp_rotinas set habilitada=false returning nome'),[])
  await assert.rejects(query(insert('noticia')),{code:'42501'})
  assert.equal((await query('select wp_resumo_jornal() j'))[0].j,null)
 }
 await login(0);await denied()
 await session(6);await denied()
 await session(5)
 assert.equal((await query('select * from wp_pautas')).length,2)
 await assert.rejects(query('select * from wp_recuperacao'),{code:'42501'})
 await db.exec(`reset role; insert into wp_recuperacao(pessoa) values ('${id(0)}')`)
 await login(0);await denied()
 await assert.rejects(query('update wp_recuperacao set suspensa=false'),{code:'42501'})
 await login(1);await session(6)
 assert.equal((await query('select * from wp_pautas')).length,2)
 console.log('Suspensão individual confirmada. Outro editor manteve acesso.')
 await db.exec(`reset role; update wp_recuperacao set suspensa=false,corte=clock_timestamp() where pessoa='${id(0)}';
 insert into auth.sessions values ('${id(7)}','${id(0)}',clock_timestamp()+interval '1 second')`)
 await login(0);await session(5);await denied()
 await session(7);await db.exec("set request.jwt.claim.aal='aal1'");await denied()
 await db.exec("set request.jwt.claim.aal='aal2'")
 assert.equal((await query('select papel from wp_equipe'))[0].papel,'administrador')
 assert.equal((await query('select * from wp_pautas')).length,2)
 assert.equal((await query('select wp_resumo_jornal() j'))[0].j.confirmados,0)
 await db.exec(`reset role;delete from auth.sessions where id='${id(7)}'`)
 await login(0);await denied()
 console.log('Sessão antiga, revogada ou sem MFA bloqueada. Nova sessão AAL2 restaurou o cargo.')
 await db.exec('reset role')
 await assert.rejects(apply('recuperacao_down'),/Reversão bloqueada/)
 await db.exec('rollback')
 assert.equal((await query('select * from wp_recuperacao')).length,1)
 console.log('Reversão com registros bloqueada. Histórico de corte preservado.')
 // Limpeza exclusiva do banco descartável.
 await db.exec('truncate wp_recuperacao')
 await apply('recuperacao_down')
 await apply('mfa_down')
 await login(0)
 await db.exec("set request.jwt.claim.aal='aal1'")
 assert.equal((await query('select * from wp_equipe')).length,1)
 assert.equal((await query('select wp_resumo_jornal() j'))[0].j.confirmados,0)
 await db.exec('reset role')
 console.log('Reversão MFA confirmada')
 await apply('v2_down');await apply('2027_down')
 assert.equal((await query("select to_regclass('wp_pautas') t"))[0].t,null)
 console.log('Cota, trava de edição e rollback concluídos')
}finally{await db.close()}
