import {chromium} from 'playwright'
import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const file=p=>readFileSync(new URL('../portal-fonte/'+p,import.meta.url),'utf8')
const query=async sql=>(await db.query(sql)).rows
const apply=async name=>db.exec(file('migrations/'+name+'.sql'))
const id=i=>'10000000-0000-4000-8000-00000000000'+i
const dbLogin=async i=>db.exec("reset role; set role authenticated; set request.jwt.claim.sub='"+id(i)+"'")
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

 await db.exec(`create table auth.sessions(id uuid primary key,user_id uuid,created_at timestamptz);
 insert into auth.sessions values ('${id(5)}','${id(0)}',now()-interval '1 hour')`)
 await apply('recuperacao_up')
 const person=id(0),old=id(5),fresh=id(6)
 async function session(sid){
  await dbLogin(0)
  await db.exec("set request.jwt.claim.sid='"+sid+"';set request.jwt.claim.aal='aal2'")
 }
 await session(old)
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium'})
try{
 const p=await b.newPage({serviceWorkers:'block'})
 await p.clock.install()
 p.setDefaultTimeout(4000)
 const id='10000000-0000-4000-8000-000000000001'
 let wrong=0
 await p.routeWebSocket('**/*',ws=>ws.close())
 await p.route('**/*',async r=>{
  const req=r.request(),u=new URL(req.url()),path=u.pathname
  if(u.hostname==='localhost'&&/^\/(img\/)?[\w.-]+$/.test(path))return r.fulfill({path:'portal-fonte/dist-homologacao'+path})
  if(!/^\/(auth|rest)\/v1\//.test(path))return r.abort()
  if(u.origin!=='https://aaaaaaaaaaaaaaaaaaaa.supabase.co'){wrong++;return r.abort()}
  const send=(json,status=200)=>r.fulfill({json,status,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET, POST, OPTIONS'}})
  if(req.method()==='OPTIONS')return send({})
  if(path.endsWith('/token'))return send({access_token:'first',expires_in:600})

  if(path.endsWith('/user'))return send({id:person,factors:[{id,status:'verified',factor_type:'totp'}]})
  if(path.endsWith('/challenge'))return send({id})
  if(path.endsWith('/verify'))return send({access_token:'second',expires_in:900})
  if(req.headers().authorization!=='Bearer second'){wrong++;return send({},403)}
  const sql={'wp_equipe':'select papel from wp_equipe','wp_pautas':'select * from wp_pautas','wp_rotinas':'select * from wp_rotinas','wp_execucoes':'select * from wp_execucoes','wp_resumo_jornal':'select wp_resumo_jornal() as resumo'}[path.split('/').pop()]
  if(!sql)return r.abort()
  const rows=await query(sql)
  return send(path.endsWith('wp_resumo_jornal')?rows[0].resumo:rows)
 })
 await p.goto('http://localhost/redacao.html')
 const c=p.locator('.central')
 await c.locator('summary').first().click()
 const senha=c.locator('[name=senha]'),code=c.locator('[name=code]')
 async function login(){
  await c.locator('[name=publica]').fill('sb_publishable_demo')
  await c.locator('[name=email]').fill('demo@example.invalid')
  await senha.fill('simulado')
  await c.getByText('Entrar',{exact:true}).click()
  await code.waitFor()
 }
 async function verify(){
  await code.fill('012345')
  await c.getByText('Verificar código').click()
 }
 await login();await verify()

 const role=c.getByText('administrador',{exact:true})
 await role.waitFor()
 await db.exec(`reset role;insert into wp_recuperacao(pessoa) values ('${person}')`)
 await session(old)
 await p.clock.fastForward(61000)
 await senha.waitFor()
 assert.equal(await role.count(),0)
 console.log('OK · painel fechado após suspensão na verificação periódica')
 await db.exec(`reset role;update wp_recuperacao set suspensa=false,corte=clock_timestamp();
 insert into auth.sessions values ('${fresh}','${person}',clock_timestamp()+interval '1 second')`)
 await session(old)
 await login();await verify();await senha.waitFor()
 assert.equal(await role.count(),0)
 console.log('OK · sessão antiga recusada após restauração')
 await session(fresh)
 await login();await verify();await role.waitFor()
 console.log('OK · nova sessão recuperou cargo e resumo')
 await db.exec(`reset role;delete from auth.sessions where id='${fresh}'`)
 await session(fresh)
 await p.evaluate(()=>window.dispatchEvent(new Event('focus')))
 await senha.waitFor()
 assert.equal(wrong,0)
 console.log('OK · revogação detectada ao voltar à janela')
}finally{await b.close()}
}finally{await db.close()}
