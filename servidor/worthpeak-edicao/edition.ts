import type { News } from './news.ts'

export type Point = [string, number]
export type Quotes = { points: Point[], source: string, url: string, kind: 'dia'|'ptax'|'15min'|'tempo', readAt: string }
export type Edition = { version: 1, revision: number, checkedAt: string, news: News[], quotes: Record<string, Quotes>, feeds: Record<string,string>, errors: string[] }
export const empty = (): Edition => ({version:1,revision:0,checkedAt:'',news:[],quotes:{},feeds:{},errors:[]})
export const symbolKeys = ['ibov','usd','eur','petr4','vale3','itub4','bbdc4','abev3','mglu3','btc','eth','sol','xrp']
export const photoKeys = ['bolsa','bitcoin','petroleo','dolar','congresso','trader','celular','real','ny','saopaulo','compras','varejo','casa']
export const topicKeys = ['economia','negocios','mercados','politica','investimentos','financas','mundo','cripto']
export const hosts = ['agenciabrasil.ebc.com.br','www.camara.leg.br','agenciadenoticias.ibge.gov.br','brapi.dev','olinda.bcb.gov.br','data-api.binance.vision','www12.senado.leg.br','www.bcb.gov.br','conteudo.cvm.gov.br','www.cvm.gov.br','www.gov.br','www.ipea.gov.br','noticias.stf.jus.br','economia.awesomeapi.com.br','news.un.org','www.ecb.europa.eu','www.federalreserve.gov','agenciasebrae.com.br','open.er-api.com','www.worldbank.org','www.sec.gov','www.bis.org','www.infomoney.com.br','fotos.ebc.com.br','imagens.ebc.com.br','www.ebc.com.br','agenciabrasil.ebc.com.br','www.bankofengland.co.uk','www.boj.or.jp','www.bankofcanada.ca','www.wto.org','www.who.int','ec.europa.eu','www.bea.gov','www.cftc.gov','portaldocomercio.org.br','www.portaldocomercio.org.br','www.sba.gov','www.gao.gov','www.gov.uk']
export function allowed(url: string, host?:string) {
  try {
    const u=new URL(url)
    return u.protocol==='https:' && !u.username && !u.password && !u.port && hosts.includes(u.hostname) && (!host||u.hostname===host)
  }catch {return false}
}
export const isPrice=(v:unknown):v is number => typeof v==='number' && Number.isFinite(v)&&v>0&&v<1e11
export function isEdition(e:Edition): boolean {
  if(!e||typeof e!=='object'||e.version!==1||!Number.isInteger(e.revision)||e.revision<1||!Number.isFinite(Date.parse(e.checkedAt))||Date.parse(e.checkedAt)>Date.now()+300000||!e.quotes||!Object.keys(e.quotes).length||!e.feeds||!Array.isArray(e.errors)||!Array.isArray(e.news)||!e.news.length||e.news.length>160)return false
  if(e.errors.some(x=>typeof x!=='string'||x.length>60)||typeof e.checkedAt!=='string'||!Object.values(e.feeds).every(f=>typeof f==='string'&&Date.parse(f)<=Date.parse(e.checkedAt)))return false
  if(!e.news.every(n=>n&&/^ext-[a-z0-9-]+$/.test(n.id)&&typeof n.title==='string'&&n.title.length<=200&&typeof n.intro==='string'&&n.intro.length<=350&&Array.isArray(n.body)&&n.body.length===0&&typeof n.url==='string'&&allowed(n.url)&&typeof n.date==='string'&&topicKeys.includes(n.cat)&&photoKeys.includes(n.pic)&&Date.parse(n.date)<=Date.parse(e.checkedAt)&&typeof n.tag==='string'&&typeof n.source==='string'&&(!n.img||allowed(n.img))))return false
  return Object.entries(e.quotes).every(([k,q])=>symbolKeys.includes(k)&&q&&typeof q.source==='string'&&typeof q.url==='string'&&allowed(q.url)&&typeof q.readAt==='string'&&Date.parse(q.readAt)<=Date.parse(e.checkedAt)&&['dia','ptax','15min','tempo'].includes(q.kind)&&Array.isArray(q.points)&&q.points.length>=5&&q.points.length<=110&&(q.kind!=='15min'||q.points.length===97)&&(['btc','eth','sol','xrp'].includes(k)?q.kind==='15min'&&allowed(q.url,'data-api.binance.vision'):['usd','eur'].includes(k)?(q.kind==='ptax'&&allowed(q.url,'olinda.bcb.gov.br')||q.kind==='tempo'&&(allowed(q.url,'economia.awesomeapi.com.br')||allowed(q.url,'open.er-api.com'))):q.kind==='dia'&&allowed(q.url,'brapi.dev'))&&q.points.every((p,i,a)=>Array.isArray(p)&&typeof p[0]==='string'&&isPrice(p[1])&&Date.parse(p[0])<=Date.parse(e.checkedAt)&&(!i||Date.parse(a[i-1][0])<Date.parse(p[0]))))
}
export const ms15=900000
export const brDay=(at:number)=>new Date(at-10800000).toISOString().slice(0,10)
export const dated=(s:string)=>s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4)
const clockBR=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'})
export const hour=(s:string)=>clockBR.format(new Date(s))
export const stamp=(s:string)=>dated(brDay(Date.parse(s)))+' às '+hour(s)
