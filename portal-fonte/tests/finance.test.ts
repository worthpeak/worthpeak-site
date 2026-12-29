import test from 'node:test';import assert from 'node:assert'
import {futureValue,compoundSeries,realReturnPct,purchasingPower,inflationAdjusted,retirement,portfolioRisk,portfolioSeries} from '../src/finance.ts'
const near=(a:number,b:number,t=0.01)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`)
test('juros compostos com aportes',()=>{
 near(futureValue(1000,100,0.01,12),1000*1.01**12+100*((1.01**12-1)/0.01))
 near(futureValue(1000,100,0,12),2200) // taxa zero sem divisão por zero
 assert.equal(futureValue(1000,100,NaN,12),0)
 const s=compoundSeries(1000,100,0.01,12);assert.equal(s.length,13);near(s.at(-1)!,futureValue(1000,100,0.01,12))
})
test('retorno real e inflação',()=>{
 near(realReturnPct(0.10,0.05),4.7619,0.001) // (1,10/1,05)-1, não 5%
 near(realReturnPct(0.05,0.05),0,1e-9)
 near(purchasingPower(1050,0.05,1),1000)
 near(inflationAdjusted(1000,0.05,2),1102.5)
 assert.equal(realReturnPct(0.1,-1),0)
})
test('aposentadoria',()=>{
 const r=retirement(30,60,10000,1000,0.10,0.045)
 assert.equal(r.years,30);assert.equal(r.invested,10000+1000*360)
 assert.ok(r.nominal>r.real&&r.real>r.invested)
 near(r.realAnnualPct,realReturnPct(0.10,0.045),1e-9)
 assert.ok(r.monthlyIncomeReal>0)
 const zero=retirement(60,60,5000,0,0.1,0.045);assert.equal(zero.nominal,5000)
})
test('carteira risco concentração cenários',()=>{
 const p=portfolioRisk([500,300,200])
 near(p.total,1000);near(p.largest,0.5,1e-9);near(p.hhi,0.38,1e-9);near(p.effective,1/0.38,1e-9)
 near(p.scenarios[1].value,900);near(p.scenarios[1].delta,-100) // -10%
 assert.equal(portfolioRisk([]).total,0);assert.equal(portfolioRisk([NaN,-5]).total,0)
 assert.deepEqual(portfolioSeries([{qty:2,series:[10,11,12]},{qty:1,series:[100,110]}]),[122,134])
 assert.deepEqual(portfolioSeries([]),[])
})
