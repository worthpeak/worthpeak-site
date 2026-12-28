import test from 'node:test'
import assert from 'node:assert/strict'
import {bulletin} from '../robo/boletim.mjs'
import seed from '../public/edicao.json' with {type:'json'}
test('Boletim exige 24h alinhadas e evita repetição',()=>{
 const now=Date.now(),end=Math.floor(now/900000)*900000
 const e=structuredClone(seed)
 e.checkedAt=new Date(now).toISOString()
 for(const code of ['btc','eth','sol','xrp']){
  e.quotes[code].points=Array.from({length:97},(_,i)=>[new Date(end-(96-i)*900000).toISOString(),i===96?98:100])
 }
 const a=bulletin(e,[],now)
 assert.match(a.title,/cai 2,00%/)
 assert.equal(bulletin(e,[a],now),undefined)
 assert.equal(bulletin(e,[],now+3600000),undefined)
 e.quotes.eth.points[5][0]=new Date(now-91*900000+5000).toISOString()
 assert.equal(bulletin(e,[],now),undefined)
 delete e.quotes.eth
 assert.equal(bulletin(e,[],now),undefined)
})
