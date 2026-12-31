import {test} from 'node:test'
import assert from 'node:assert/strict'
import {curate,relevanteCapa} from '../src/editorial'
import {snapshot} from '../src/market'
test('Título em 80% de interseção é repetido, independentemente da ordem',()=>{
 const a={...snapshot.news[0],img:undefined,title:'Crédito mercado brasileiro banco federal'}
 const b={...snapshot.news[1],img:undefined,title:'Banco federal crédito mercado nacional'}
 assert.deepEqual(curate([a,b]).map(n=>n.id),[a.id])
 assert.deepEqual(curate([b,a]).map(n=>n.id),[b.id])
 assert.equal(curate([a,{...b,title:'Banco federal inaugura novo escritório'}]).length,2)
})
test('A seleção de capa acompanha mudanças de título, mesmo com o mesmo objeto',()=>{
 const n={...snapshot.news[0],title:'Banco anuncia crédito para empresas',source:'Agência Brasil',tag:'Economia',cat:'economia' as const}
 assert.equal(relevanteCapa(n),true)
 n.title='Agenda de visitas do banco'
 assert.equal(relevanteCapa(n),false)
})
