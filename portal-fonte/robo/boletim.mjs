import {brDay,ms15,isEdition,stamp} from '../src/edition.ts'
const coins={btc:'Bitcoin',eth:'Ethereum',sol:'Solana',xrp:'XRP'}
const money=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:4})
const percent=n=>Math.abs(n).toFixed(2).replace('.',',')+'%'
const move=n=>Math.abs(n)<0.005?'fica estável':(n<0?'cai ':'sobe ')+percent(n)

export function bulletin(edition,archive,now=Date.now()){
 if(!isEdition(edition))return
 const collected=Date.parse(edition.checkedAt)
 if(collected>now||now-collected>10*60000)return
 const end=Date.parse(edition.quotes.btc?.points.at(-1)?.[0])
 if(!Number.isFinite(end)||end%ms15||end>collected||now-end>2*ms15)return
 const id='giro-cripto-'+brDay(end)
 if(archive.some(a=>a.id===id||now-Date.parse(a.date)<18*3600000))return
 const assets=[]
 for(const [code,name] of Object.entries(coins)){
  const q=edition.quotes[code]
  if(!q||q.kind!=='15min'||new URL(q.url).searchParams.get('symbol')!==code.toUpperCase()+'BRL')return
  if(q.points.some(([t],i)=>Date.parse(t)!==end-(96-i)*ms15))return
  const prices=q.points.map(p=>p[1])
  const first=prices[0],last=prices[96],change=100*(last/first-1)
  assets.push({name,first,last,change,prices})
 }
 const [btc,eth,sol,xrp]=assets
 const time=stamp(new Date(end).toISOString())
 const line=({name,first,last,change})=>name+' '+move(change)+' em 24 horas, de '+money(first)+' para '+money(last)+'.'
 const extremes=fn=>{
  const v=fn(...btc.prices)
  return money(v)+' em '+stamp(edition.quotes.btc.points[btc.prices.indexOf(v)][0])
 }
 const count=assets.filter(a=>a.change<-.005).length
 const breadth=['Nenhuma das quatro moedas recuou','Uma das quatro moedas recuou','Duas das quatro moedas recuaram','Três das quatro moedas recuaram','As quatro moedas recuaram'][count]
 return {id,cat:'cripto',pic:'bitcoin',tag:'Boletim automático',date:new Date(now).toISOString(),
  title:'Bitcoin '+move(btc.change)+' em 24 horas e Ethereum '+move(eth.change)+' em reais',
  intro:breadth+' na Binance nas 24 horas encerradas em '+time+' (Brasília). O Bitcoin terminou o período a '+money(btc.last)+'.',
  body:[line(btc)+' '+line(eth),
   'Entre os fechamentos de 15 minutos do Bitcoin, o menor foi de '+extremes(Math.min)+' e o maior foi de '+extremes(Math.max)+'.',
   '#Solana e XRP',line(sol)+' '+line(xrp),
   '#Como calculamos','Boletim gerado automaticamente pelo WorthPeak com 97 fechamentos consecutivos de 15 minutos por ativo. A variação compara o primeiro e o último preço de cada par em reais. Os extremos consideram só os fechamentos dos intervalos. Todos os horários seguem Brasília.'],
  source:'Binance · histórico BTC/BRL',url:edition.quotes.btc.url+'&endTime='+(end-1)}
}
