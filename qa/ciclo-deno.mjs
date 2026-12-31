// Executar em processo isolado, sem permissões de rede ou ambiente.
import edition from '../edicao.json' with {type:'json'}
import {portais} from '../servidor/worthpeak-edicao/fontes.ts'
const assert=(v,msg)=>{if(!v)throw Error(msg)}
let handler,mode='ok',saved=edition,writes=0,conflict=false
const at=Math.ceil((Date.parse(edition.checkedAt)+3600000)/360000)*360000
Date.now=()=>at
const stamp=new Date(at).toISOString()
Deno.env.get=k=>({SUPABASE_URL:'https://db.invalid',SUPABASE_SERVICE_ROLE_KEY:'teste'})[k]
Deno.serve=f=>handler=f
globalThis.fetch=async(url,opts)=>{
 const u=new URL(url)
 if(u.host==='db.invalid'){
  if(u.pathname.endsWith('/wp_portal_claim'))return Response.json([{payload:edition,generation:stamp}])
  if(opts.method==='GET')return Response.json([{edicao:saved}])
  const body=JSON.parse(opts.body)
  if(mode==='conflict'&&u.searchParams.get('dispatched_at')==='eq.'+stamp){conflict=true;return Response.json([])}
  if(body.edicao){saved=body.edicao;writes++}
  return Response.json([{id:1}])
 }
 if(mode!=='down'&&u.hostname==='www.gov.br'){
  const key=u.pathname.split('/')[1]
  if(portais.has(key)){
   if(u.pathname.endsWith('/rss.xml'))return new Response('<html/>')
   if(u.pathname.endsWith('/pt-br')){
    const link=key==='mcom'?'https://www.gov.br/mcom/pt-br/noticias/2026/aviso':portais.get(key)+'/aviso'
    return new Response('<script>window.__data='+JSON.stringify([{'@id':link,'@type':'News Item',effective:stamp,review_state:'published',title:'Teste '+key+' divulga balanço financeiro do trimestre'}])+'</script>')
   }
  }
 }
 return new Response('',{status:404})
}
await import('../servidor/worthpeak-edicao/index.ts')
const post=()=>handler(new Request('https://local.invalid/',{method:'POST',headers:{'x-worthpeak-job':'00000000-0000-4000-8000-000000000001'}}))
const response=await post()
assert(response.status===200&&saved.revision===edition.revision+1&&writes===1,'gravação '+await response.text())
for(const key of portais.keys())assert(saved.feeds['alternativa-'+key]===stamp,key)
const read=await (await handler(new Request('https://local.invalid/'))).json()
assert(read.revision===saved.revision,'leitura')
console.log('OK · 7 alternativas simuladas, gravação única e leitura da revisão',read.revision)
mode='conflict'
assert((await post()).status===409&&conflict&&writes===1,'concorrência')
console.log('OK · geração concorrente recusada')
mode='down'
assert((await post()).status===503&&writes===1&&saved.revision===read.revision,'indisponibilidade')
console.log('OK · falha total preservou a edição anterior')
