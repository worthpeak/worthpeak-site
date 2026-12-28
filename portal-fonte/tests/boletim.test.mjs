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

import {reports} from '../robo/boletim.mjs'
test('Câmbio sincronizado, bolsa fora do pregão e macro com fonte válida',()=>{
 const e=structuredClone(seed),now=Date.parse('2026-12-23T23:00:00Z')
 const ts=new Date(now).toISOString()
 e.checkedAt=ts
 e.feeds={}
 e.news=e.news.slice(0,1).map(n=>({...n,date:ts}))
 e.quotes={}
 const points=Array.from({length:5},(_,i)=>['2026-12-'+[17,18,21,22,23][i],10+i])
 for(const k of ['ibov','petr4','vale3']){
  e.quotes[k]={kind:'dia',source:'brapi · B3',readAt:ts,points,url:'https://brapi.dev/api/quote/'+k}
  e.feeds['negocio-'+k]='2026-12-23T20:30:00Z'
 }
 for(const k of ['usd','eur'])e.quotes[k]={kind:'tempo',source:'ExchangeRate',url:'https://open.er-api.com/v6/latest/USD',readAt:ts,points:points.map(([d,p])=>[d+'T00:00:00Z',p])}
 const url='https://api.bcb.gov.br/dados/serie/bcdata.sgs.'
 const panel={at:ts,failed:[],macro:{'Selic meta · a.a.':['2026-12-23',13.75,url+'432/dados'],'IPCA · mês':['2026-11-01',0.36,url+'433/dados']}}
 const items=reports(e,panel,[],now)
 assert.equal(items.length,3)
 assert.match(items[1].title,/Ibovespa sobe 7,69%/)
 assert.match(items[2].body[0],/1.003,60/)
 assert.equal(reports(e,panel,items,now).length,0)
 e.quotes.eur.points[4][0]='2026-12-23T01:00:00Z'
 e.feeds['negocio-vale3']='2026-12-23T16:00:00Z'
 panel.failed.push('IPCA · mês')
 assert.equal(reports(e,panel,[],now).length,0)
})

import {wallStreet} from '../robo/boletim.mjs'
test('Nova York exige índices do mesmo pregão e painel após o fechamento',()=>{
 const now=Date.parse('2026-12-24T23:00:00Z')
 const panel={at:new Date(now).toISOString(),failed:[],assets:{}}
 for(const [name,code] of [['S&P 500','GSPC'],['Nasdaq','IXIC'],['Dow Jones','DJI']]){
  panel.assets[name]={url:'https://query1.finance.yahoo.com/v8/finance/chart/%5E'+code+'?range=5y',rows:[['2026-12-23',99,101,98,100],['2026-12-24',100,103,99,102]]}
 }
 const article=wallStreet(panel,now)
 assert.match(article.title,/S&P 500 sobe 2,00%/)
 assert.equal(reports(seed,panel,[article],now).some(n=>n.id===article.id),false)
 assert.equal(wallStreet({...panel,failed:['Nasdaq']},now),undefined)
 assert.equal(wallStreet({...panel,at:'2026-12-24T21:59:00Z'},now),undefined)
 assert.equal(wallStreet({...panel,at:'2026-12-26T23:00:00Z'},now+2*86400000),undefined)
 panel.assets.Nasdaq.rows[1][0]='2026-12-22'
 assert.equal(wallStreet(panel,now),undefined)
})

import {health} from '../robo/saude.mjs'
test('Monitor separa coleta atrasada, falha parcial e ausência de notícias novas',()=>{
 const now=Date.now(),t=new Date(now).toISOString()
 const e={checkedAt:t,feeds:{economia:t,'alerta-btc':t},news:[]}
 assert.deepEqual(health(e,now).errors,[])
 assert.equal(health(e,now).warnings.length,2)
 assert.equal(health(e,now+300000).errors.length,1)
 assert.equal(health({...e,feeds:{}},now).errors.length,2)
})
