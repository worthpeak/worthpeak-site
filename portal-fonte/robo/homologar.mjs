import {preparar} from './fila.mjs'
import {foraDaCapa} from '../src/idioma.ts'
import {isEdition} from '../src/edition.ts'
import {prepararMeta} from './meta.mjs'
import {revisar} from './revisao.mjs'
import {criarModelo} from './modelos.mjs'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

// Uma linha por recibo do provedor. Nunca exportar endereços ou IDs.
export function conciliar({edicoes,recibos,eventos}){
 const totals=new Map(),ids=new Map()
 for(const {edicao,destinatarios,falhas} of edicoes){
  if(!edicao||totals.has(edicao)||![destinatarios,falhas].every(x=>Number.isSafeInteger(x)&&x>=0))throw Error('Edição inválida')
  totals.set(edicao,{edicao,aceitos:destinatarios,falhas,entregues:0,devolvidos:0,falhasProvedor:0,suprimidos:0,atrasados:0,conflitos:0,pendentes:destinatarios,semRecibo:destinatarios})
 }
 for(const {edicao,recibo} of recibos){
  const t=totals.get(edicao)
  if(!t)throw Error('Edição desconhecida')
  if(!recibo)continue
  if(ids.has(recibo)){
   if(ids.get(recibo).t!==t)throw Error('Recibo em duas edições')
   continue
  }
  if(!t.semRecibo)throw Error('Recibos excedem aceites')
  t.semRecibo--;ids.set(recibo,{t,states:new Set()})
 }
 for(const e of eventos){
  const item=ids.get(e.data?.email_id)
  if(!item)continue
  if(e.type==='email.delivered')item.states.add('entregues')
  if(e.type==='email.bounced')item.states.add('devolvidos')
  if(e.type==='email.failed')item.states.add('falhasProvedor')
  if(e.type==='email.suppressed')item.states.add('suprimidos')
  if(e.type==='email.delivery_delayed')item.delayed=true
 }
 for(const {t,states,delayed} of ids.values()){
  if(!states.size){if(delayed)t.atrasados++;continue}
  t.pendentes--;t[states.size>1?'conflitos':[...states][0]]++
 }
 return [...totals.values()]
}
export async function rascunhos(e,model,now=Date.now()){
 if(!isEdition(e))throw Error('Edição inválida')
 const pt=e.news.filter(n=>!foraDaCapa(n.title,n.url))
 const fila=await preparar(pt,now)
 const posts=[]
 for(const r of fila){
  if(r.alertas.length)continue
  const ref=r.referencias[0]
  if(posts.some(p=>p.fonte===ref.origem))continue
  const texto=r.resumo.startsWith('Confira a publicação original')?'':r.resumo
  posts.push({id:r.id,titulo:r.titulo,fonte:ref.origem,referencia:ref.url,formato:'feed',aprovada:false,imagens:[],credito:'',legenda:[r.titulo,texto,'Fonte: '+ref.origem,'Leia em worthpeak.com.br'].filter(Boolean).join('\n\n')})
  if(posts.length===3)break
 }
 let ia='desligada'
 if(model&&posts.length){
  const n=pt.find(n=>n.id===posts[0].id)
  const review=await revisar(n,model)
  ia=review.sugestao?'sugestão para revisão':'sem sugestão validada'
  posts[0].revisao=review
 }
 return {revisao:e.revision,coleta:e.checkedAt,noticias:e.news.length,foraDaSelecao:e.news.length-pt.length,pautas:fila.length,ia,posts}
}
async function main(){
 const [modo,path]=process.argv.slice(2)
 const json=async p=>JSON.parse(await readFile(p,'utf8'))
 if(modo==='recibos')return conciliar(await json(path))
 if(modo==='meta'){
  const {META_VERSAO:versao,META_CONTA:conta,META_ORIGEM_MIDIA:origem}=process.env
  const plano=await prepararMeta(await json(path),{versao,conta,origem})
  return {midias:plano.itens.length,validacao:'metadados locais',publicado:false}
 }
 if(!['previa','ia'].includes(modo))throw Error('Escolha previa, ia, meta ou recibos')
 const e=await json(path||new URL('../public/edicao.json',import.meta.url))
 const model=modo==='ia'?criarModelo():undefined
 if(modo==='ia'&&!model)throw Error('IA não habilitada')
 return rascunhos(e,model)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 main().then(data=>console.log(JSON.stringify(data,null,2))).catch(()=>{console.error('Confira a entrada e a configuração privada. Nenhuma publicação efetuada.');process.exitCode=1})
}
