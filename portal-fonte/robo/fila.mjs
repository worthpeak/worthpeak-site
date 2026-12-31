import {similarTitle} from '../src/editorial.ts'
import {topics,inTopic} from '../src/topics.ts'
import {allowed} from '../src/edition.ts'
import {revisar} from './revisao.mjs'
const limpar=s=>s.replace(/\s+/g,' ').replace(/\s+([,.;!?])/g,'$1').trim()
export async function preparar(news,now=Date.now(),model){
 const groups=[]
 for(const n of [...news].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))){
  const age=now-Date.parse(n.date)
  if(!(age>=0&&age<48*3600000)||!allowed(n.url)||!n.source||!n.title.trim())continue
  const group=groups.find(g=>g[0].url===n.url||g[0].title===n.title||similarTitle(g[0].title,n.title))
  if(!group)groups.push([n])
  else if(!group.some(o=>o.url===n.url))group.push(n)
 }
 const rows=[]
 for(const g of groups){
  const n=g[0],refs=g.map(a=>({url:a.url,origem:a.source,data:a.date,titulo:a.title}))
  const sources=new Set(g.map(a=>new URL(a.url).hostname)).size
  const category=Object.keys(topics).find(k=>inTopic(n,k))||n.cat
  const points=Math.round(48-(now-Date.parse(n.date))/3600000)+Math.min(3,sources-1)*12
  const review=await revisar(n,model)
  const numbers=s=>(s.match(/\d+(?:[.,]\d+)*%?/g)||[]).sort().join('|')
  if(g.some(a=>numbers(a.title)!==numbers(n.title)))review.alertas.push('Números diferentes entre títulos semelhantes')
  if(review.alertas.length)review.sugestao=null
  rows.push({id:n.id,titulo:limpar(n.title),resumo:limpar(n.intro),categoria:category,pontos:points,
   emAlta:sources>=2,referencias:refs,alertas:review.alertas,sugestao:review.sugestao,estado:'revisao'})
 }
 return rows.sort((a,b)=>b.pontos-a.pontos)
}
