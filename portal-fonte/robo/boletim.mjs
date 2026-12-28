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
 if(archive.some(a=>a.id===id||(a.id.startsWith('giro-cripto-')&&now-Date.parse(a.date)<18*3600000)))return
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

const day=86400000
const dateLabel=d=>d.split('-').reverse().join('/')
const decimal=n=>n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})
const recent=(t,now,limit)=>Number.isFinite(t)&&t<=now&&now-t<=limit
const cash=n=>'R$ '+decimal(n)
const base=(id,cat,pic,now)=>({id,cat,pic,tag:'Boletim automático',date:new Date(now).toISOString()})

function exchange(e,now){
 const {usd,eur}=e.quotes
 const url='https://open.er-api.com/v6/latest/USD'
 if(![usd,eur].every(q=>q?.kind==='tempo'&&q.url===url))return
 const [t,dollar]=usd.points.at(-1),[other,euro]=eur.points.at(-1)
 if(t!==other||!recent(Date.parse(t),now,30*3600000))return
 const price=n=>'R$ '+n.toLocaleString('pt-BR',{minimumFractionDigits:4,maximumFractionDigits:4})
 const diff=100*(euro-dollar)
 return {...base('giro-cambio-'+brDay(Date.parse(t)),'mercados','dolar',now),
  title:'Dólar a '+price(dollar)+' e euro a '+price(euro)+' na referência de '+dateLabel(brDay(Date.parse(t))),
  intro:'Pela taxa de referência de '+stamp(t)+' (Brasília), US$ 100 equivalem a '+cash(100*dollar)+' e € 100 a '+cash(100*euro)+'.',
  body:['Para quem compara despesas de viagem, a diferença entre os dois valores é de '+cash(Math.abs(diff))+'. A conta considera 100 unidades de cada moeda, sem impostos ou tarifas.',
  '#Quanto custam 500 dólares ou euros?', 'Com a mesma taxa, US$ 500 correspondem a '+cash(500*dollar)+' e € 500 a '+cash(500*euro)+'. O preço efetivo depende do spread da instituição, do IOF e de outras despesas da operação.',
  'Boletim automático do WorthPeak. As duas conversões usam a mesma atualização da ExchangeRate-API. São referências indicativas, sem garantia de preço para compra ou venda.'],
  source:'ExchangeRate-API',url:'https://www.exchangerate-api.com/'}
}

function stocks(e,now){
 const codes=['ibov','petr4','vale3']
 const quotes=codes.map(k=>e.quotes[k])
 if(!quotes.every(q=>q?.kind==='dia'&&q.source.startsWith('brapi')&&recent(Date.parse(q.readAt),now,day)))return
 const [prev,last]=quotes[0].points.slice(-2).map(p=>p[0])
 const end=Date.parse(last+'T19:00:00-03:00')
 if(!recent(end,now,day)||![prev,last].every(d=>[1,2,3,4,5].includes(new Date(d).getUTCDay()))||end-Date.parse(prev+'T19:00:00-03:00')>7*day)return
 for(const [i,q] of quotes.entries()){
  if(q.points.at(-2)[0]!==prev||q.points.at(-1)[0]!==last)return
  const time=Date.parse(e.feeds['negocio-'+codes[i]])
  if(q.source!=='brapi · fechamento D-1'&&(!Number.isFinite(time)||time<end-2*3600000||brDay(time)!==last))return
 }
 const [index,petro,vale]=quotes.map(q=>{
  const [[,before],[,price]]=q.points.slice(-2)
  return {before,price,change:move(100*(price/before-1))}
 })
 const line=(name,a)=>name+' '+a.change+', de '+cash(a.before)+' para '+cash(a.price)+'.'
 return {...base('giro-bolsa-'+last,'mercados','bolsa',now),
  title:'Ibovespa '+index.change+' em '+dateLabel(last)+' e marca '+decimal(index.price)+' pontos',
  intro:'Na comparação com '+dateLabel(prev)+', Petrobras (PETR4) '+petro.change+' e Vale (VALE3) '+vale.change+'.',
  body:['O Ibovespa passou de '+decimal(index.before)+' para '+decimal(index.price)+' pontos entre os dois registros da brapi. A diferença absoluta foi de '+decimal(Math.abs(index.price-index.before))+' pontos.',
  '#Petrobras e Vale',line('A ação preferencial da Petrobras',petro)+' '+line('A ação ordinária da Vale',vale),
  'Boletim automático do WorthPeak. A comparação usa os últimos preços disponíveis para as mesmas datas nos três ativos. A brapi informa atraso mínimo de 15 minutos. Os valores podem passar por revisão.'],
  source:'brapi',url:'https://brapi.dev/'}
}

function indicators(panel,now){
 const rate='Selic meta · a.a.',inflation='IPCA · mês'
 if(!recent(Date.parse(panel?.at),now,day)||!Array.isArray(panel.failed)||panel.failed.some(x=>[rate,inflation].includes(x)))return
 const [d,selic,u]=panel.macro?.[rate]||[],[m,ipca,v]=panel.macro?.[inflation]||[]
 if(!u?.startsWith('https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/')||!v?.startsWith('https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/'))return
 if(![selic,ipca].every(Number.isFinite)||!recent(Date.parse(d),now,7*day)||!recent(Date.parse(m),now,60*day)||m.slice(0,7)>=brDay(now).slice(0,7))return
 const period=new Date(m).toLocaleDateString('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'})
 return {...base('giro-indicadores-'+m.slice(0,7)+'-'+Math.round(selic*100),'economia','real',now),
  title:'Por que a Selic de '+decimal(selic)+'% ao ano e o IPCA de '+decimal(ipca)+'% em '+period+' não são diretamente comparáveis?',
  intro:'A meta da Selic em '+dateLabel(d)+' é anual. Já o IPCA de '+period+' mede a variação dos preços em um único mês.',
  body:['Uma cesta de R$ 1.000 que acompanhasse exatamente o IPCA do mês passaria a custar '+cash(1000*(1+ipca/100))+'. A inflação de cada família varia conforme os produtos e serviços consumidos.',
  '#Por que os períodos importam?', 'O Banco Central usa a meta da Selic como referência para os juros básicos da economia. Para estimar juros reais, é preciso comparar juros e inflação no mesmo período. Subtrair o IPCA de um mês da meta anual mistura prazos diferentes.',
  'Boletim automático do WorthPeak com as séries 432 (meta da Selic) e 433 (IPCA mensal, apurado pelo IBGE) do Banco Central. A simulação ilustra a variação média do índice.'],
  source:'Banco Central · Sistema Gerenciador de Séries Temporais',url:'https://www3.bcb.gov.br/sgspub/'}
}

export function reports(e,panel,archive,now=Date.now()){
 const ready=isEdition(e)&&recent(Date.parse(e.checkedAt),now,600000)
 return [bulletin(e,archive,now),ready&&exchange(e,now),ready&&stocks(e,now),indicators(panel,now),wallStreet(panel,now)]
  .filter(a=>a&&!archive.some(old=>old.id===a.id))
}

export function wallStreet(panel,now){
 if(!recent(Date.parse(panel?.at),now,12*3600000)||!Array.isArray(panel.failed))return
 const series=[]
 let last,prev
 for(const [name,symbol] of [['S&P 500','GSPC'],['Nasdaq','IXIC'],['Dow Jones','DJI']]){
  const asset=panel.assets?.[name]
  if(panel.failed.includes(name)||!asset?.url?.startsWith('https://query1.finance.yahoo.com/v8/finance/chart/%5E'+symbol+'?')||!Array.isArray(asset.rows)||asset.rows.length<2)return
  const pair=asset.rows.slice(-2)
  if(!pair.every(r=>Array.isArray(r)&&r.length===5&&r.slice(1).every(n=>Number.isFinite(n)&&n>0)&&r[2]>=Math.max(r[1],r[4])&&r[3]<=Math.min(r[1],r[4])))return
  const [[a,,,,before],[b,,,,price]]=pair
  prev??=a
  last??=b
  if(prev!==a||last!==b||!(a<b)||Date.parse(b)-Date.parse(a)>7*day)return
  series.push({name,price,before,change:100*(price/before-1)})
 }
 if(![prev,last].every(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&[1,2,3,4,5].includes(new Date(d).getUTCDay())))return
 // 22h UTC já ultrapassa o fechamento regular mesmo fora do horário de verão dos EUA.
 const cutoff=Date.parse(last+'T22:00:00Z')
 if(!recent(cutoff,now,day)||Date.parse(panel.at)<cutoff)return
 const [sp,nasdaq,dow]=series
 const line=x=>x.name+' '+move(x.change)+', de '+decimal(x.before)+' para '+decimal(x.price)+' pontos.'
 return {...base('giro-eua-'+last,'mundo','ny',now),
  title:'S&P 500 '+move(sp.change)+' e Nasdaq '+move(nasdaq.change)+' em Nova York em '+dateLabel(last),
  intro:'O Dow Jones '+move(dow.change)+' e termina o pregão em '+decimal(dow.price)+' pontos. O S&P 500 encerra a sessão em '+decimal(sp.price)+' pontos.',
  body:['Na comparação entre os pregões de '+dateLabel(prev)+' e '+dateLabel(last)+', o '+line(sp),
   '#Nasdaq e Dow Jones','O '+line(nasdaq)+' O '+line(dow),
   'Os três índices têm composições diferentes. Para comparar o desempenho na sessão, o boletim usa a variação percentual de cada índice em relação ao próprio fechamento anterior.',
   'Boletim automático do WorthPeak com dados diários do Yahoo Finance. As variações são calculadas antes do arredondamento dos preços.'],
  source:'Yahoo Finance · índices internacionais',url:'https://finance.yahoo.com/markets/world-indices/'}
}
