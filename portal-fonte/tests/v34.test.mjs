import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readChannel,channels } from '../src/collector.ts'
import { portais } from '../src/fontes.ts'
import { readEdition } from '../src/refresh.ts'
import edition from '../public/edicao.json' with {type:'json'}
for(const [key,base] of portais)test('Capa oficial Volto • '+key,async()=>{
 const feed=channels.find(c=>c.key===key)
 const link=key==='mcom'?'https://www.gov.br/mcom/pt-br/noticias/2026/aviso':base+'/aviso'
 const story={'@id':link,'@type':'News Item',effective:'2026-12-29T11:00:00Z',image_scales:{image:[{file:'nested } " {',height:540}]},review_state:'published',title:'Ministério divulga balanço do trimestre'}
 const cards=[story,story,{...story,'@id':link+'2',review_state:'private'},{...story,'@id':'https://www.gov.br/outro/aviso'}]
 const r=await readChannel(feed,Date.parse('2026-12-30T01:00:00Z'),async u=>u.endsWith('/pt-br')?'<script>window.__data='+JSON.stringify(cards)+'</script>':'<html/>')
 assert.equal(r.via,'capa oficial')
 assert.deepEqual(r.items.map(n=>n.url),[link])
})
test('Consultas simultâneas compartilham uma requisição',async t=>{
 const f=t.mock.method(globalThis,'fetch',async()=>Response.json(edition))
 const [a,b]=await Promise.all([readEdition(),readEdition()])
 assert.equal(a.revision,edition.revision)
 assert.equal(a,b)
 assert.equal(f.mock.callCount(),Date.now()-Date.parse(edition.checkedAt)<300000?1:2)
})
