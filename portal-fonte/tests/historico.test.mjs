import test from 'node:test'
import assert from 'node:assert/strict'
import {preservar} from '../robo/historico.mjs'
const ed=(...ids)=>({news:ids.map(id=>({id,title:'Notícia '+id}))})
test('Só arquiva notícias que saíram da edição',()=>{
 const a=preservar([],ed('a','b'),ed('b','c'))
 assert.deepEqual(a,[{id:'a',title:'Notícia a',archive:true}])
})
test('Retomar gravação interrompida não duplica links',()=>{
 const salvar=a=>preservar(a,ed('a','b'),ed('c'))
 assert.deepEqual(salvar(salvar([])),salvar([]))
})
test('Preserva histórico de edições mais antigas',()=>{
 assert.equal(preservar([{id:'x',archive:true}],ed('a'),ed('c')).length,2)
})
test('Recusa arquivo inconsistente',()=>{
 assert.throws(()=>preservar([{id:'x'},{id:'x'}],ed('a'),ed('c')))
})
