import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const fonte=p=>readFileSync(new URL('../portal-fonte/'+p,import.meta.url),'utf8')
export function gerar(ref,modo='ensaio'){
 if(typeof ref!=='string'||!/^[a-z0-9]{20}$/.test(ref)||ref==='flppihmxqirwrfoxxkrw')throw Error('Selecione um projeto de homologação separado')
 if(!['ensaio','instalacao'].includes(modo))throw Error('Modo desconhecido')
 const partes=['jornal/01-assinantes.sql',...['2027','v2','mfa','recuperacao'].map(n=>'migrations/'+n+'_up.sql')]
 const sql=partes.map(p=>{
  let s=fonte(p).replace(/^\s*--.*$/gm,'').trim()
  if(p.startsWith('migrations/')){
   if(!/^begin;[\s\S]*commit;$/i.test(s))throw Error('Transação inesperada em '+p)
   s=s.slice(6,-7)
  }
  if(/^(commit|rollback|begin);/im.test(s)||/cron\.schedule|net\.http_post/i.test(s))throw Error('Etapa inesperada')
  return '-- '+p+'\n'+s
 }).join('\n')
 return `-- Exclusivo para projeto vazio de testes ${ref}. Modo ${modo}.
begin;
set local lock_timeout='3s';
set local statement_timeout='30s';
do $$
begin
 if exists(select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','p','v','m','f'))
 or exists(select 1 from auth.users)
 or to_regprocedure('public.wp_resumo_jornal()') is not null
 then raise exception 'Projeto ocupado. Instalação cancelada'; end if;
 perform id,user_id,created_at from auth.sessions limit 0;
end $$;
${sql}
do $$
begin
 if (select count(*) from pg_catalog.pg_tables where schemaname='public' and rowsecurity and tablename in ('wp_equipe','wp_pautas','wp_rotinas','wp_execucoes','wp_recuperacao','wp_confirmacoes','jornal_assinantes','jornal_envios'))<>8
 or exists(select 1 from public.wp_rotinas where habilitada)
 then raise exception 'Validação da instalação falhou'; end if;
end $$;
${modo==='ensaio'?'rollback':'commit'};
`
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 process.stdout.write(gerar(process.env.WP_AUTH_TEST_REF,process.argv[2]))
