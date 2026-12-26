import {type Edition,type Quotes,allowed,ms15,brDay} from './edition'
import {cryptoPoints,fxPoints} from './collector'
const mmdd=(t:number)=>brDay(t).split('-').slice(1).join('-')+'-'+brDay(t).slice(0,4)

// Consulta sem cookies e sem chave. Os dados vistos pelo leitor não são aceitos como entrada no servidor.
export async function directQuote(code:string,at:number):Promise<Quotes>{
  if(!['btc','eth','sol','xrp','usd','eur'].includes(code))throw Error('ativo')
  const crypto=['btc','eth','sol','xrp'].includes(code)
  const symbol=code.toUpperCase()
  const url=crypto?'https://data-api.binance.vision/api/v3/klines?symbol='+symbol+'BRL&interval=15m&limit=99':
    "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoMoedaPeriodo(moeda=@moeda,dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)?@moeda='"+symbol+"'&@dataInicial='"+mmdd(at-36*86400000)+"'&@dataFinalCotacao='"+mmdd(at)+"'&$format=json"
  if(!allowed(url))throw Error('origem')
  const response=await fetch(url,{mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000),redirect:'error'})
  if(!response.ok)throw Error('fonte')
  const raw=await response.text()
  if(raw.length>550000)throw Error('tamanho')
  const parsed=JSON.parse(raw)
  const points=crypto?cryptoPoints(parsed,at):fxPoints(parsed.value,at)
  if(points.length<5||Date.parse(points.at(-1)![0])<at-10*86400000)throw Error('histórico')
  return {points,source:crypto?'Binance · '+symbol+'/BRL':'Banco Central · PTAX de venda',kind:crypto?'15min':'ptax',url,readAt:new Date(at).toISOString()}
}
export const eligible=(edition:Edition,at:number)=>{
  const slot=Math.floor((at-60000)/ms15)*ms15
  return ['btc','eth','sol','xrp','usd','eur'].filter(k=>{
    const q=edition.quotes[k]
    if(!q)return true
    const time=q.kind==='15min'?q.points.at(-1)![0]:q.readAt
    return Date.parse(time)<slot
  })
}
export function overlay(base:Edition,direct:Record<string,Quotes>){
 const quotes={...base.quotes}
 for(const [k,q] of Object.entries(direct)){
   const prior=quotes[k]
   if(!prior||(Date.parse(q.readAt)>Date.parse(prior.readAt)&&Date.parse(q.points.at(-1)![0])>=Date.parse(prior.points.at(-1)![0])))quotes[k]=q
 }
 return {...base,quotes}
}
