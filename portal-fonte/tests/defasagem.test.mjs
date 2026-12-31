import test from 'node:test'
import assert from 'node:assert/strict'
import {diagnostico} from '../robo/defasagem.mjs'
import fixture from '../public/edicao.json' with {type:'json'}
const base={...fixture,checkedAt:new Date(Date.now()-600*60000).toISOString(),feeds:{},news:fixture.news.map(n=>({...n,date:'2020-01-01'})),quotes:{usd:{...fixture.quotes.usd,readAt:'2020-01-01',points:Array.from({length:5},(_,i)=>['2019-01-0'+(i+1),4])}}}
const a=min=>({...base,checkedAt:new Date(Date.parse(base.checkedAt)+min*60000).toISOString()})
test('Atraso do repositório',()=>assert.equal(diagnostico(a(512),base,base).alertas.length,2))
test('Atraso de hospedagem',()=>assert.match(diagnostico(a(120),a(110),base).alertas[0],/Site/))
test('Janela de tolerância',()=>assert.deepEqual(diagnostico(a(90),a(60),base).alertas,[]))
test('Edição ausente',()=>assert.throws(()=>diagnostico(base,base,{})))
test('IDs ausentes',()=>assert.equal(diagnostico(base,base,{...base,news:base.news.slice(1)}).total.ausentes,1))
