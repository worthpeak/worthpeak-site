import test from 'node:test'
import assert from 'node:assert/strict'
import {confirmar} from '../robo/confirmar-site.mjs'
import alvo from '../public/edicao.json' with {type:'json'}
const antiga={...alvo,revision:alvo.revision-1}
const semEspera=async()=>{}
test('Confirma a edição publicada sem repetir a consulta',async()=>{
 assert.equal(await confirmar(alvo,async()=>structuredClone(alvo),assert.fail),'confirmada')
})
test('Retoma após indisponibilidade e propagação parcial',async()=>{
 let i=0
 const pausas=[]
 const estado=await confirmar(alvo,async()=>{if(++i===1)throw Error();return i===2?antiga:alvo},async ms=>pausas.push(ms))
 assert.equal(estado,'confirmada')
 assert.deepEqual(pausas,[10000,20000])
})
test('Aceite do build não basta se a versão antiga continuar no ar',async()=>{
 let leituras=0
 await assert.rejects(confirmar(alvo,async()=>{leituras++;return antiga},semEspera),/atrasada/)
 assert.equal(leituras,6)
})
test('Detecta edição divergente mesmo com a mesma revisão',async()=>{
 await assert.rejects(confirmar(alvo,async()=>({...alvo,news:alvo.news.slice(1)}),semEspera),/divergente/)
})
test('Não confirma JSON inválido',async()=>{
 await assert.rejects(confirmar(alvo,async()=>({}),semEspera),/inválido/)
})
test('Reconhece atualização posterior sem sobrescrever',async()=>{
 const nova={...alvo,revision:alvo.revision+1,checkedAt:new Date(Date.parse(alvo.checkedAt)+1000).toISOString()}
 assert.match(await confirmar(alvo,async()=>nova,semEspera),/mais recente/)
})
