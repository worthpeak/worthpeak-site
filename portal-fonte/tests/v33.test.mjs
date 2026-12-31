import {test} from 'node:test'
import assert from 'node:assert/strict'
import {foraDaCapa} from '../src/idioma.ts'
import {portais} from '../src/fontes.ts'
import {readChannel,channels} from '../src/collector.ts'
for(const [key,base] of portais)test('Volto e busca oficial '+key,async()=>{
 const feed=channels.find(c=>c.key===key)
 const n={'@id':base+'/balanco','@type':'News Item',title:'Ministério divulga balanço do trimestre',effective:'2026-12-29T11:00:00Z',review_state:'published'}
 const stamp=Date.parse('2026-12-30T01:00:00Z')
 for(const search of [false,true]){
 const r=await readChannel(feed,stamp,async url=>url===base&&!search?JSON.stringify(n):url.includes('/@search')?JSON.stringify({items:[n]}):'<html/>')
 assert.equal(r.items[0].url,n['@id'])
 }
 await assert.rejects(readChannel(feed,stamp,async()=>JSON.stringify({...n,review_state:'private'})))
})
test('Idiomas na capa',()=>{
 assert.ok(foraDaCapa('CADE sanciona a un cartel en el mercado de GLP'))
 assert.ok(foraDaCapa('Agencies release annual asset-size thresholds'))
 assert.ok(!foraDaCapa('Governo sanciona lei de incentivo ao comércio'))
})
test('Alternativa antiga permite busca oficial e não confirma leitura vazia',async()=>{
 const base=portais.get('anatel'),feed=channels.find(c=>c.key==='anatel')
 const stamp=Date.parse('2026-12-30T01:00:00Z')
 const card={'@id':base+'/teste','@type':'News Item',title:'Agência divulga balanço financeiro do ano',effective:'2026-12-29T11:00:00Z',review_state:'published'}
 const old={...card,effective:'2024-01-01T12:00:00Z'}
 const read=article=>readChannel(feed,stamp,async url=>{
 if(url===base)return '<link rel="alternate" type="application/rss+xml" href="'+base+'/extra.xml">'+JSON.stringify(old)
 if(url.endsWith('extra.xml'))return '<rss><item><title>'+old.title+'</title><link>'+old['@id']+'</link><pubDate>'+old.effective+'</pubDate></item></rss>'
 if(url.includes('/@search'))return JSON.stringify({items:[article]})
 return '<html/>'
 })
 assert.equal((await read(card)).via,'busca oficial')
 await assert.rejects(read(old),/índice sem data válida/)
})
