// Cloudflare Worker com D1 (DB) e Rate Limiting (LIMIT).
export default {
 async fetch(req,env){
  const site='https://worthpeak.com.br'
  if(req.headers.get('Origin')!==site)return new Response(null,{status:403})
  const headers={'Access-Control-Allow-Origin':site,'Content-Type':'application/json','Cache-Control':'no-store'}
  if(req.method==='GET'){
   const {results}=await env.DB.prepare("SELECT article,sum(total) total FROM views_daily WHERE day>=date('now','-6 day') GROUP BY article ORDER BY total DESC LIMIT 100").all()
   return Response.json(results,{headers})
  }
  if(req.method!=='POST'||Number(req.headers.get('content-length')||999)>240)return new Response(null,{status:400})
  const ip=req.headers.get('CF-Connecting-IP')
  if(!ip||!(await env.LIMIT.limit({key:ip})).success)return new Response(null,{status:429})
  const a=(await req.json().catch(()=>null))?.article
  if(typeof a!=='string'||! /^(?!wp-)[a-z0-9-]{2,120}$/.test(a))return new Response(null,{status:400})
  await env.DB.batch([env.DB.prepare("INSERT INTO views_daily VALUES(date('now'),?,1) ON CONFLICT(day,article) DO UPDATE SET total=total+1").bind(a),env.DB.prepare("DELETE FROM views_daily WHERE day<date('now','-6 day')")])
  return new Response(null,{status:204,headers})
 }
}
