import fs from 'node:fs'
const file=new URL('../public/mercado.json',import.meta.url)
const old=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)): {}
const now=new Date(), day=now.toISOString().slice(0,10),iso=t=>new Date(t*1000).toISOString().slice(0,10)
const d={...old,assets:{...old.assets},macro:{...old.macro},failed:[],at:now.toISOString()}
async function get(url){const r=await fetch(url,{signal:AbortSignal.timeout(16000)});if(!r.ok)throw Error(String(r.status));return r.json()}
const tasks=[]
function job(k,f){tasks.push(async()=>{try{await f()}catch(e){console.warn(k,e.message);d.failed.push(k)}})}
for(const [name,sym] of Object.entries({'Ibovespa':'^BVSP','Nasdaq':'^IXIC','S&P 500':'^GSPC','Dow Jones':'^DJI',...Object.fromEntries('PETR4 VALE3 ITUB4 BBDC4 ABEV3 MGLU3 WEGE3 BBAS3 B3SA3 HGLG11 MXRF11 KNRI11'.split(' ').map(x=>[x,x+'.SA']))})){
 job(name,async()=>{
 const url='https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(sym)+'?range=5y&interval=1d&events=div'
 const a=(await get(url)).chart.result[0],q=a.indicators.quote[0]
 if(a.meta.symbol!==sym)throw Error('símbolo')
 const rows=[]
 a.timestamp.forEach((t,i)=>{const [o,h,l,c]=['open','high','low','close'].map(k=>q[k][i])
 if(t*1000<=now&&[o,h,l,c].every(v=>Number.isFinite(v)&&v>0)&&h>=Math.max(o,c)&&l<=Math.min(o,c)&&(!rows.length||iso(t)>rows.at(-1)[0]))rows.push([iso(t),...[o,h,l,c].map(x=>+x.toFixed(3))])})
 if(rows.length<10||rows.at(-1)[0]<(old.assets?.[name]?.rows.at(-1)[0]||''))throw Error('histórico incompleto')
 const div=Object.values(a.events?.dividends||{}).filter(v=>v.date*1000<=now&&v.amount>0).map(v=>[iso(v.date),v.amount]).sort().reverse()
 d.assets[name]={rows,div,url,kind:sym.startsWith('^')?'Índices':name.endsWith('11')?'FIIs':'Ações'}
 })
}
for(const [label,id] of Object.entries({'Selic meta · a.a.':432,'CDI · a.a.':4389,'IPCA · mês':433})){
 job(label,async()=>{
 const url='https://api.bcb.gov.br/dados/serie/bcdata.sgs.'+id+(id===432?'/dados?formato=json&dataInicial='+new Date(+now-60*86400000).toISOString().slice(0,10).split('-').reverse().join('/')+'&dataFinal='+day.split('-').reverse().join('/'):'/dados/ultimos/20?formato=json')
 const a=(await get(url)).map(v=>[v.data.split('/').reverse().join('-'),Number(v.valor)]).filter(([t,x])=>t<=day&&Number.isFinite(x)).sort().at(-1)
 if(!a)throw Error('sem dado')
 d.macro[label]=[...a,url]
 })
}
job('PIB',async()=>{
 const url='https://apisidra.ibge.gov.br/values/t/5932/n1/all/v/6561/p/last%203/c11255/90707'
 const a=(await get(url)).at(-1)
 if(a.D4C!=='90707'||!Number.isFinite(+a.V)||Date.UTC(+a.D3C.slice(0,4),+a.D3C.slice(4)*3)>now)throw Error('PIB')
 d.macro['PIB · variação anual do trimestre']=[a.D3N,+a.V,url]
})
job('Agenda',async()=>{
 const a=(await get('https://servicodados.ibge.gov.br/api/v3/calendario?quantidade=30')).items.map(v=>[v.data_divulgacao.slice(0,10).split('/').reverse().join('-'),v.titulo]).filter(([t,n])=>t>=day&&/IPCA|Preços ao Consumidor|Contas Nacionais|PNAD|Comércio|Industrial Mensal|Serviços/i.test(n)).sort().slice(0,15)
 if(!a.length)throw Error('sem agenda')
 d.events=a
})
job('Cripto',async()=>{
 const a=(await get('https://api.coingecko.com/api/v3/coins/markets?vs_currency=brl&per_page=20&page=1')).filter(x=>Date.parse(x.last_updated)<=now&&x.current_price>0&&Number.isFinite(x.price_change_percentage_24h)).map(x=>[x.symbol.toUpperCase(),x.current_price,x.price_change_percentage_24h,x.last_updated,x.market_cap_rank]).sort((a,b)=>a[4]-b[4])
 if(!a.length)throw Error('sem cripto')
 d.crypto=a
})
await Promise.all(Array.from({length:5},async()=>{while(tasks.length)await tasks.shift()()}))
console.log(Object.keys(d.assets),d.macro,d.events?.length,d.crypto?.length)
if(!Object.keys(d.assets).length)throw Error('sem séries')
fs.writeFileSync(file,JSON.stringify(d))
