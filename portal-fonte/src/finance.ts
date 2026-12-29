// Matemática financeira WorthPeak — funções puras, testadas com valores conhecidos.
// Taxas em fração (0,01 = 1%). Sem NaN/Infinity: entrada inválida retorna 0 ou série vazia.
const fin=(x:number)=>Number.isFinite(x)?x:0
export function futureValue(pv:number,monthly:number,rate:number,months:number){
 if(![pv,monthly,rate,months].every(Number.isFinite)||months<0||rate<=-1)return 0
 const n=Math.floor(months)
 if(rate===0)return pv+monthly*n
 const f=Math.pow(1+rate,n)
 return pv*f+monthly*((f-1)/rate) // aportes no fim de cada mês
}
export function compoundSeries(pv:number,monthly:number,rate:number,months:number){
 if(![pv,monthly,rate,months].every(Number.isFinite)||months<0||rate<=-1)return []
 const out=[pv];for(let j=0;j<Math.floor(months);j++)out.push(out[j]*(1+rate)+monthly);return out
}
// Retorno real: ((1+nominal)/(1+inflação))-1, em % — nunca subtração simples.
export const realReturnPct=(nominal:number,inflation:number)=>
 Number.isFinite(nominal)&&Number.isFinite(inflation)&&inflation>-1?((1+nominal)/(1+inflation)-1)*100:0
// Poder de compra: quanto vale hoje, em reais de hoje, um valor futuro sob inflação acumulada.
export const purchasingPower=(future:number,inflation:number,years:number)=>
 [future,inflation,years].every(Number.isFinite)&&inflation>-1&&years>=0?future/Math.pow(1+inflation,years):0
// Inflação acumulada equivalente: preço corrigido.
export const inflationAdjusted=(value:number,inflation:number,years:number)=>
 [value,inflation,years].every(Number.isFinite)&&inflation>-1&&years>=0?value*Math.pow(1+inflation,years):0
// Aposentadoria: acumula até a idade alvo e estima renda mensal perpétua real (regra do saque = retorno real).
export function retirement(currentAge:number,retireAge:number,pv:number,monthly:number,annualRate:number,annualInflation:number){
 const years=Math.max(0,Math.floor(retireAge-currentAge)),months=years*12
 const monthlyRate=Math.pow(1+annualRate,1/12)-1
 const nominal=futureValue(pv,monthly,monthlyRate,months)
 const real=purchasingPower(nominal,annualInflation,years)
 const realAnnual=realReturnPct(annualRate,annualInflation)/100
 const monthlyIncomeReal=real>0&&realAnnual>0?real*(Math.pow(1+realAnnual,1/12)-1):0
 return{years,months,invested:fin(pv+monthly*months),nominal:fin(nominal),real:fin(real),realAnnualPct:fin(realAnnual*100),monthlyIncomeReal:fin(monthlyIncomeReal)}
}
// Carteira: pesos, concentração (HHI), nº efetivo de ativos, cenários de choque uniforme.
export function portfolioRisk(values:number[]){
 const clean=values.filter(v=>Number.isFinite(v)&&v>0),total=clean.reduce((a,b)=>a+b,0)
 if(!total)return{total:0,weights:[],hhi:0,effective:0,largest:0,scenarios:[] as {shock:number,value:number,delta:number}[]}
 const weights=clean.map(v=>v/total),hhi=weights.reduce((a,w)=>a+w*w,0)
 return{total,weights,hhi,effective:hhi?1/hhi:0,largest:Math.max(...weights),
  scenarios:[-0.2,-0.1,-0.05,0.05,0.1].map(shock=>({shock,value:total*(1+shock),delta:total*shock}))}
}
// Série histórica da carteira: soma qty*preço alinhada pelo fim (registros reais da fonte).
export function portfolioSeries(positions:{qty:number,series:number[]}[]){
 const valid=positions.filter(p=>p.qty>0&&p.series.length>1&&p.series.every(v=>Number.isFinite(v)&&v>0))
 if(!valid.length)return []
 const n=Math.min(...valid.map(p=>p.series.length))
 return Array.from({length:n},(_,i)=>valid.reduce((s,p)=>s+p.qty*p.series[p.series.length-n+i],0))
}
