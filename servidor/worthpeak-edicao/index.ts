import {collect} from './collector.ts'
import {isEdition, type Edition} from './edition.ts'
import seed from './seed.json' with {type:'json'}

const headers={'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Headers':'content-type','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'}
const reply=(data:unknown,status=200,cache=false)=>new Response(data===null?null:JSON.stringify(data),{status,headers:cache?{...headers,'Cache-Control':'public, max-age=45, s-maxage=60'}:headers})
const base=Deno.env.get('SUPABASE_URL')!
const token=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default

// Apenas o próprio projeto. Nenhuma credencial é repassada a fontes de notícias ou cotações.
async function database(path:string,method='GET',body?:unknown){
 if(!token||!base||!path.startsWith('wp_portal_buffer?')&&path!=='rpc/wp_portal_claim')throw Error('config')
 const reqHeaders:Record<string,string>={apikey:token,'Content-Type':'application/json','Prefer':'return=representation'}
 if(!token.startsWith('sb_secret_'))reqHeaders.Authorization='Bearer '+token
 const response=await fetch(base+'/rest/v1/'+path,{method,headers:reqHeaders,redirect:'error',signal:AbortSignal.timeout(12000),body:body?JSON.stringify(body):undefined})
 if(!response.ok)throw Error('db-'+response.status)
 return await response.json()
}
function summary(e:Edition){
 return {revision:e.revision,checkedAt:e.checkedAt,noticias:e.news.length,maisRecente:e.news[0].date,series:Object.fromEntries(Object.entries(e.quotes).map(([k,q])=>[k,q.points.at(-1)?.[0]])),errors:e.errors}
}

Deno.serve(async request=>{
 if(request.method==='OPTIONS')return reply(null,204)
 try{
  if(request.method==='GET'){
   const [row]=await database('wp_portal_buffer?id=eq.1&select=edicao')
   const saved=row?.edicao
   if(!saved||!isEdition(saved))return reply({status:'aguardando'},503)
   const params=new URL(request.url).searchParams
   if(params.get('apos')===saved.checkedAt)return reply(null,204,true)
   return reply(params.get('resumo')==='1'?summary(saved):saved,200,true)
  }
  if(request.method!=='POST')return reply({ok:false},405)
  // Autenticação da chamada interna por autorização efêmera de uso único.
  const ticket=request.headers.get('x-worthpeak-job')||''
  if(!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(ticket))return reply({ok:false},403)
  const [claim]=await database('rpc/wp_portal_claim','POST',{p_ticket:ticket})
  if(!claim)return reply({ok:false},403)
  const current:Edition=claim.payload??seed
  if(!isEdition(current))return reply({ok:false},503)
  const cycle=await collect(current,Date.now(),undefined,Deno.env.get('WORTHPEAK_BRAPI_TOKEN')||'')
  const path='wp_portal_buffer?id=eq.1&dispatched_at=eq.'+encodeURIComponent(claim.generation)+'&select=id,applied_at'
  if(!cycle.updated){
    await database(path,'PATCH',{outcome:{ok:false,errors:cycle.errors}})
    return reply({ok:false,errors:cycle.errors},503)
  }
  const stats=summary(cycle.value)
  const changed=await database(path,'PATCH',{edicao:cycle.value,applied_at:new Date().toISOString(),outcome:{ok:true,...stats}})
  return changed.length===1?reply({ok:true,...stats}):reply({ok:false,status:'concorrente'},409)
 }catch(e){
   const code=e instanceof Error&&/^db-\d+$/.test(e.message)?e.message:'indisponivel'
   return reply({ok:false,code},503)
 }
})

