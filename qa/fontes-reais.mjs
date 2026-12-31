import {read,readChannel,channels,collect} from '../servidor/worthpeak-edicao/collector.ts'
import {portais} from '../servidor/worthpeak-edicao/fontes.ts'
import {isEdition} from '../servidor/worthpeak-edicao/edition.ts'
import {feedURL} from '../portal-fonte/src/source.ts'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const base=await (await fetch(feedURL,{signal:AbortSignal.timeout(18000)})).json()
assert.ok(isEdition(base))
const now=Date.now(),cache=new Map(),list=[]
const save=()=>writeFileSync('docs/coletor/fontes-reais.json',JSON.stringify({consulta:new Date(now),base:base.revision,fontes:list},null,2))
for(const key of portais.keys()){
 const channel=channels.find(c=>c.key===key)
 try{
 const {via,items}=await readChannel(channel,now,async url=>{
 if(new URL(url).hostname!=='www.gov.br')throw Error('origem')
 const data=await read(url)
 cache.set(url,data)
 return data
 })
 list.push({key,via,items:items.map(({id,date,url})=>({id,date,url}))})
 console.log(key,via,items.length)
 }catch(e){list.push({key,erro:e.message,items:[]});process.exitCode=1}
 save()
}
const at=Math.ceil(Math.max(now,Date.parse(base.checkedAt))/360000)*360000
const prev=structuredClone(base)
const clock=Date.now
Date.now=()=>at
for(const key of portais.keys())delete prev.feeds['attempt-rss-'+key]
const cycle=await collect(prev,at,async url=>{
 if(!cache.has(url))throw Error('HTTP 404')
 return cache.get(url)
})
assert.ok(cycle.updated&&isEdition(cycle.value))
Date.now=clock
const prior=new Set(base.news.map(n=>n.id)),included=new Set(cycle.value.news.map(n=>n.id))
for(const f of list){
 for(const n of f.items)n.resultado=prior.has(n.id)?'anterior':included.has(n.id)?'nova':'fora da seleção'
 console.log(f.key,f.items.filter(n=>n.resultado==='nova').length,'novas')
 if(!f.items.length||cycle.value.feeds[f.key]!==cycle.value.checkedAt)process.exitCode=1
}
save()
console.log('Edição local',cycle.value.news.length,'itens')
