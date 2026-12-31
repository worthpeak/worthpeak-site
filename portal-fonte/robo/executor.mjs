import {criarModelo} from './modelos.mjs'
import {revisar} from './revisao.mjs'
import {collect} from '../src/collector.ts'
import {isEdition} from '../src/edition.ts'
import {preparar} from './fila.mjs'
import {readFile,writeFile,rename} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
export async function executar(api,read,save,get=collect,now=Date.now()){
 const jobs=await api('wp_rotinas?habilitada=eq.true&select=*')
 for(const nome of ['coleta','revisao']){
  const job=jobs.find(j=>j.nome===nome)
  if(!job)continue
  const [last]=await api('wp_execucoes?rotina=eq.'+nome+'&order=inicio.desc&limit=1')
  if(last&&now-Date.parse(last.inicio)<job.intervalo_min*60000)continue
  const [run]=await api('wp_execucoes','POST',{rotina:nome,resultado:'executando'})
  const finish=values=>api('wp_execucoes?id=eq.'+run.id,'PATCH',{fim:new Date().toISOString(),...values})
  try{
   const e=await read()
   if(!isEdition(e))throw Error('snapshot')
   if(nome==='coleta'){
    const r=await get(e,now,undefined,process.env.BRAPI_TOKEN||'')
    if(!r.updated||!isEdition(r.value))throw Error('indisponivel')
    await save(r.value)
    await finish({itens:r.value.news.length,resultado:r.errors.length?'parcial':'sucesso',erro:r.errors.length?r.errors.map(x=>x.split(' ')[0]).join(',').slice(0,180):null})
   }else{
    if(now-Date.parse(e.checkedAt)>1800000)throw Error('edicao antiga')
    const rows=await preparar(e.news,now)
    const ids=rows.map(r=>r.id).join(',')
    const known=ids?await api('wp_pautas?select=chave_externa&chave_externa=in.('+ids+')'):[]
    const pending=rows.filter(r=>!known.some(k=>k.chave_externa===r.id)).slice(0,30)
    let model
    try{model=criarModelo()}catch{console.warn('IA sem configuração válida. Revisão manual.')}
    const candidate=pending.find(r=>!r.alertas.length)
    if(candidate&&model){
     const checked=await revisar(e.news.find(n=>n.id===candidate.id),model)
     candidate.alertas.push(...checked.alertas)
     candidate.sugestao=checked.sugestao
    }
    const batch=pending.map(r=>({chave_externa:r.id,autor:process.env.WP_AUTOR_ID,titulo:r.titulo,
     texto:[r.resumo,r.categoria,r.emAlta?'Cobertura em múltiplas fontes':'',...r.alertas,r.sugestao&&'Sugestão para revisão manual\n'+JSON.stringify(r.sugestao)].filter(Boolean).join('\n'),
     referencias:r.referencias,fonte:r.referencias[0].url,estado:'revisao',genero:'noticia'}))
    const added=batch.length?await api('wp_pautas?on_conflict=chave_externa','POST',batch):[]
    await finish({itens:added.length,resultado:'sucesso'})
   }
  }catch{
   await finish({resultado:'falha',erro:'Falha na rotina '+nome+'. Conferir origem, conexão e permissões.'})
   throw Error('Falha na rotina '+nome)
  }
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:key,WP_AUTOR_ID:author,WP_EDICAO:file}=process.env
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!key||!author||!file)throw Error('Configuração incompleta')
 const api=async(path,method='GET',body)=>{
  const r=await fetch(url+'/rest/v1/'+path,{method,body:body&&JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(15000),
   headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'return=representation'+(path.startsWith('wp_pautas?')?',resolution=ignore-duplicates':'')}})
  if(!r.ok)throw Error('Falha de banco '+r.status)
  return r.json()
 }
 await executar(api,async()=>JSON.parse(await readFile(file,'utf8')),async e=>{
  await writeFile(file+'.temporario',JSON.stringify(e));await rename(file+'.temporario',file)
 })
}
