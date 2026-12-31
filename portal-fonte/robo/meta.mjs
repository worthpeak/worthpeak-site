// Sem transporte padrão. Apenas o executor privado pode fornecer autorização e I/O.
export async function prepararMeta(pauta,{versao,conta,origem}){
 if(!/^v\d+\.\d+$/.test(versao)||!/^\d+$/.test(conta))throw Error('Configuração inválida')
 if(pauta.aprovada!==true||!pauta.credito?.trim()||!pauta.id||!pauta.legenda?.trim()||pauta.legenda.length>2200)throw Error('Revisão obrigatória')
 const {imagens,formato}=pauta
 if(!['feed','quadrado','stories','carrossel'].includes(formato))throw Error('Formato inválido')
 const multi=formato==='carrossel'
 if(!Array.isArray(imagens)||(multi?(imagens.length<2||imagens.length>10):imagens.length!==1))throw Error('Quantidade inválida')
 const path=versao+'/'+conta
 const itens=imagens.map(item=>{
  const url=new URL(item.url)
  if(url.origin!==origem||url.protocol!=='https:'||url.username||url.password||url.search||url.hash||!url.pathname.match(/\.jpe?g$/i)||item.autorizada!==true)throw Error('Mídia não autorizada')
  const height=formato==='stories'?1920:formato==='quadrado'?1080:1350
  if(item.width!==1080||item.height!==height)throw Error('Dimensão inválida')
  return {image_url:url.href,...(multi?{is_carousel_item:true}:formato==='stories'?{media_type:'STORIES'}:{caption:pauta.legenda})}
 })
 return {path,itens,multi}
}
export async function publicarMeta(pauta,config,io){
 const plan=await prepararMeta(pauta,config)
 const date=Date.parse(pauta.horario)
 if(!Number.isFinite(date)||date>Date.now()||Date.now()-date>900000)throw Error('Fora da janela')
 if(config.ativada!==true||!await io.reservar(pauta.id))throw Error('Inativa ou já reservada')
 const container=async fields=>{
  const {id}=await io.post(plan.path+'/media',fields)
  if(!/^\d+$/.test(id)||await io.status(id)!=='FINISHED')throw Error('Verificar contêiner antes de prosseguir')
  return id
 }
 const ids=[]
 for(const item of plan.itens)ids.push(await container(item))
 const creation_id=plan.multi?await container({children:ids.join(','),media_type:'CAROUSEL',caption:pauta.legenda}):ids[0]
 if(Date.now()-date>900000)throw Error("Janela encerrada durante o processamento")
 await io.antesDePublicar?.(creation_id)
 if(Date.now()-date>900000)throw Error('Janela encerrada durante o processamento')
 return io.post(plan.path+'/media_publish',{creation_id})
}

// Somente no servidor. Fluxo Instagram com Facebook Login e token já autorizado.
export function transporteMeta(config,reservar,transport=fetch){
 if(config.ativada!==true||!config.token||typeof reservar!=='function'||!/^v\d+\.\d+$/.test(config.versao))throw Error('Publicação desativada')
 async function request(path,fields){
  if(!/^v\d+\.\d+\/\d+(?:\/media(?:_publish)?|\?fields=status_code)$/.test(path)||!path.startsWith(config.versao+'/'))throw Error('Rota não autorizada')
  const r=await transport('https://graph.facebook.com/'+path,{
   method:fields?'POST':'GET',headers:{Authorization:'Bearer '+config.token},
   body:fields?new URLSearchParams(fields):undefined,redirect:'error',signal:AbortSignal.timeout(20000)})
  if(!r.ok)throw Error('Falha Meta HTTP '+r.status)
  const data=await r.json()
  if(data.error||fields&&!/^\d+$/.test(data.id))throw Error('Resposta Meta inválida')
  return data
 }
 return {reservar,post:request,status:async id=>{
  for(let attempt=0;attempt<4;attempt++){
   if(attempt)await new Promise(r=>setTimeout(r,60000))
   const {status_code}=await request(config.versao+'/'+id+'?fields=status_code')
   if(status_code!=='IN_PROGRESS')return status_code
  }
  return 'IN_PROGRESS'
 }}
}

// Um volume privado persistente por executor. Em caso de resultado incerto,
// a reserva permanece até conferência manual da conta profissional.
import {createHash} from 'node:crypto'
import {mkdir,writeFile} from 'node:fs/promises'
import {isAbsolute,join} from 'node:path'
export function criarPublicadorMeta(env=process.env,transport=fetch){
 const dir=env.META_RESERVAS
 if(env.META_ATIVA!=='sim'||!dir||!isAbsolute(dir))throw Error('Publicação desativada ou diretório ausente')
 const config={ativada:true,versao:env.META_VERSAO,conta:env.META_CONTA,origem:env.META_ORIGEM_MIDIA,token:env.META_ACCESS_TOKEN}
 return async pauta=>{
  const snapshot=structuredClone(pauta)
  let arquivo
  const io=transporteMeta(config,async id=>{
   if(!['string','number'].includes(typeof id)||!String(id).trim())throw Error('Identificador inválido')
   const key=createHash('sha256').update(JSON.stringify([config.conta,String(id).trim()])).digest('hex')
   arquivo=join(dir,key)
   await mkdir(dir,{recursive:true,mode:0o700})
   try{
    await writeFile(arquivo+'.reserva',JSON.stringify({hora:new Date().toISOString()}),{flag:'wx',mode:0o600,flush:true})
    return true
   }catch(e){if(e.code==='EEXIST')return false;throw e}
  },transport)
  io.antesDePublicar=async creation_id=>{
   await writeFile(arquivo+'.tentativa',JSON.stringify({hora:new Date().toISOString(),creation_id}),{flag:'wx',mode:0o600,flush:true})
  }
  const result=await publicarMeta(snapshot,config,io)
  await writeFile(arquivo+'.publicada',JSON.stringify({hora:new Date().toISOString(),id:result.id}),{flag:'wx',mode:0o600,flush:true})
  return result
 }
}
