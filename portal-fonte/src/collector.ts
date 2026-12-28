import type { News } from './news'
import {allowed,brDay,empty,isPrice,isEdition,ms15,type Edition,type Quotes,type Point} from './edition.ts'
export type Input = {key:string, url:string, source:string, section:string, filtro?:boolean, caminho?:string}
const ebc='https://agenciabrasil.ebc.com.br/rss/'
const gov=(orgao:string)=>'https://www.gov.br/'+orgao+'/rss.xml'
export const channels:Input[]=[
 {key:'economia',url:ebc+'economia/feed.xml',source:'Agência Brasil',section:'economia'},
 {key:'ultimas',url:ebc+'ultimasnoticias/feed.xml',source:'Agência Brasil',section:'economia',filtro:true},
 {key:'mundo',url:ebc+'internacional/feed.xml',source:'Agência Brasil',section:'mundo',filtro:true},
 {key:'politica',url:ebc+'politica/feed.xml',source:'Agência Brasil',section:'politica',filtro:true},
 {key:'camara',url:'https://www.camara.leg.br/noticias/rss/dinamico/ECONOMIA',source:'Agência Câmara',section:'politica'},
 {key:'senado',url:'https://www12.senado.leg.br/noticias/rss.xml',source:'Agência Senado',section:'politica',filtro:true},
 {key:'ibge',url:'https://agenciadenoticias.ibge.gov.br/agencia-rss',source:'IBGE',section:'economia'},
 {key:'bcb',url:'https://www.bcb.gov.br/api/feed/sitebcb/sitefeeds/notasImprensa',source:'Banco Central',section:'mercados'},
 {key:'cvm-decisoes',url:'https://conteudo.cvm.gov.br/feed/decisoes.xml',source:'CVM',section:'mercados'},
 {key:'cvm-legislacao',url:'https://conteudo.cvm.gov.br/feed/legislacao.xml',source:'CVM',section:'mercados'},
 {key:'receita',url:'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/ultimas-noticias/RSS',source:'Receita Federal',section:'financas'},
 {key:'fazenda',url:gov('fazenda'),source:'Ministério da Fazenda',section:'economia',caminho:'/noticias|/imprensa/'},
 {key:'planalto',url:gov('planalto'),source:'Planalto',section:'politica',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'secom',url:gov('secom'),source:'Secom',section:'politica',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'mdic',url:gov('mdic'),source:'MDIC',section:'negocios',caminho:'/noticias|/imprensa/'},
 {key:'anp',url:gov('anp'),source:'ANP',section:'negocios',caminho:'noticias-comunicados'},
 {key:'trabalho',url:gov('trabalho-e-emprego'),source:'Ministério do Trabalho',section:'economia',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'previdencia',url:gov('previdencia'),source:'Previdência Social',section:'financas',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'ipea',url:'https://www.ipea.gov.br/portal/categorias/45-todas-as-noticias/noticias?format=feed&type=rss',source:'Ipea',section:'economia'},
 {key:'siscomex-exp',url:'https://www.gov.br/siscomex/pt-br/noticias/noticias-siscomex-exportacao/noticias-siscomex-exportacao/RSS',source:'Siscomex',section:'negocios'},
 {key:'onu',url:'https://news.un.org/feed/subscribe/pt/news/all/rss.xml',source:'ONU News',section:'mundo',filtro:true},
 {key:'bce',url:'https://www.ecb.europa.eu/rss/press.xml',source:'Banco Central Europeu',section:'mercados'},
 {key:'fed',url:'https://www.federalreserve.gov/feeds/press_all.xml',source:'Federal Reserve',section:'mercados'},
 {key:'sebrae',url:'https://agenciasebrae.com.br/feed/',source:'Agência Sebrae',section:'negocios'},
 {key:'siscomex-imp',url:'https://www.gov.br/siscomex/pt-br/noticias/noticias-siscomex-importacao/noticias-siscomex-importacao/RSS',source:'Siscomex',section:'negocios'},
 {key:'energia',url:gov('mme'),source:'Ministério de Minas e Energia',section:'negocios',caminho:'/noticias'},
 {key:'saude',url:gov('saude'),source:'Ministério da Saúde',section:'economia',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'mec',url:gov('mec'),source:'Ministério da Educação',section:'economia',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'agricultura',url:gov('agricultura'),source:'Ministério da Agricultura',section:'negocios',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'transportes',url:gov('transportes'),source:'Ministério dos Transportes',section:'negocios',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'cidades',url:gov('cidades'),source:'Ministério das Cidades',section:'economia',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'defesa',url:gov('defesa'),source:'Ministério da Defesa',section:'politica',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'cultura',url:gov('cultura'),source:'Ministério da Cultura',section:'economia',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'turismo',url:gov('turismo'),source:'Ministério do Turismo',section:'negocios',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'mcom',url:gov('mcom'),source:'Ministério das Comunicações',section:'negocios',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'mma',url:gov('mma'),source:'Ministério do Meio Ambiente',section:'economia',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'planejamento',url:gov('planejamento'),source:'Ministério do Planejamento',section:'economia',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'mds',url:gov('mds'),source:'Desenvolvimento Social',section:'economia',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'mcti',url:gov('mcti'),source:'Ciência e Tecnologia',section:'negocios',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'inss',url:gov('inss'),source:'INSS',section:'financas',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'anvisa',url:gov('anvisa'),source:'Anvisa',section:'negocios',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'anatel',url:gov('anatel'),source:'Anatel',section:'negocios',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'aneel',url:gov('aneel'),source:'Aneel',section:'negocios',filtro:true,caminho:'/noticias|/imprensa/'},
 {key:'antt',url:gov('antt'),source:'ANTT',section:'negocios',filtro:true,caminho:'/noticias|/imprensa/'},
]
const plain=(s:string)=>{
  const char:Record<string,string>={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',hellip:'…',rsquo:'’',lsquo:'‘',ldquo:'“',rdquo:'”'}
  const decode=(x:string)=>x.replace(/&(#x[\da-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi,(all,key:string)=>{
    if(key[0]!=='#')return Object.hasOwn(char,key)?char[key]:all
    const n=key[1]==='x'?parseInt(key.slice(2),16):parseInt(key.slice(1),10)
    return n>0&&n<=0x10ffff?String.fromCodePoint(n):' '
  })
  return decode(decode(s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1'))).replace(/<[^>]{0,1800}>/g,' ').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g,' ').replace(/\s+/g,' ').trim()
}
const fold=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
function keyOf(s:string) {
  let a=2166136261,b=5381
  for(const c of s){a=Math.imul(a^c.charCodeAt(0),16777619);b=Math.imul(b,33)^c.charCodeAt(0)}
  return 'ext-'+(a>>>0).toString(36)+'-'+(b>>>0).toString(36)
}
const finances=/econom|empres|credito|energia|consumid|preco|divida|selic|dolar|comerc|petrole|tribut|renda|orcamento|invest|emprego|pib\b|salar|arrecada|impost|inflac|exporta|financ|petrobras|combust|juros|tarifa|aposent|inss|pix\b|bolsa|pagamento|mercado|previdenc|fiscal|agro|industr|banco|\bmei\b|bovespa|moeda|varejo|bitcoin|cripto|trabalh|imoveis/
export function classify(headline:string, section:string) {
  const t=fold(headline)
  let cat=section,pic=section==='politica'?'congresso':'saopaulo'
  if(/bitcoin|criptomoe|ethereum|solana|stablecoin|\bxrp\b/.test(t)){cat='cripto';pic='bitcoin'}
  else if(/petrole|petrobras|plataforma p |gasolina|refinaria|combust/.test(t)){pic='petroleo';cat='negocios'}
  else if(/\bdolar|cambio|moeda|\beuro\b/.test(t)){pic='dolar';cat='mercados'}
  else if(/esim|aplicativo/.test(t)){pic='celular';cat='negocios'}
  else if(/eletric|energia a consum/.test(t)){pic='casa'}
  else if(/ipca|infla|alimento|compras|cesta basica/.test(t)){pic='compras'}
  else if(/\bacoes\b|ibovespa|bovespa|bolsa de valores|bolsa brasileira/.test(t)){cat='mercados';pic='bolsa'}
  else if(/fundos|renda fixa|poupanca|tesouro direto|investidor|dividendo|debenture|\betf\b|\bfii\b|previdencia privada/.test(t)){cat='investimentos';pic='trader'}
  else if(/imovel|imoveis|habitacao|minha casa/.test(t)){cat='financas';pic='casa'}
  else if(/cartao|pix\b|pagamento digital/.test(t)){cat='financas';pic='celular'}
  else if(/comerc|export|varejo|produto|devolver|encomenda/.test(t)){pic='varejo';cat='negocios'}
  else if(/fgts|aposent|divida|tribut|salar|inss|irpf|\bmei\b|pagamento|renda|reais|imposto/.test(t)){pic='real';cat=section==='politica'?'politica':'financas'}
  else if(/senado|camara|leis|congresso|governo|projeto|orcamento|estatal/.test(t))pic='congresso'
  else if(/eua\b|estados unidos/.test(t))pic='ny'
  else if(section==='mundo')pic='trader'
  const tag=({mercados:'Mercados',investimentos:'Investimentos',financas:'Minhas finanças',economia:'Economia',negocios:'Negócios',politica:'Política',cripto:'Cripto',mundo:'Mundo'} as Record<string,string>)[cat]
  return {cat,pic,tag}
}
export function parseRss(text:string,feed:Input,now:number){
 if(!/<(rss|rdf:RDF|feed)\b/i.test(text)||/<!DOCTYPE|<!ENTITY/i.test(text)) throw Error('RSS inválido')
 const result:News[]=[]
 const parts=text.split(/<(?:item|entry)\b[^>]*>/i).slice(1,41)
 for(const part of parts){
   const item=part.split(/<\/(?:item|entry)>/i)[0]
   const field=(name:string)=>plain(new RegExp('<'+name+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+name+'>','i').exec(item)?.[1]||'')
   const title=field('title')
   let url=(field('link')||field('guid')||(/<link[^>]*href="([^"]+)"/i.exec(item)?.[1]||'')).replace(/^http:/i,'https:').replace('gov.br//','gov.br/')
   const tm=Date.parse(field('pubDate')||field('dc:date')||field('published')||field('updated'))
   if(title.length<18||title.length>197||/\.(pdf|png|jpe?g|zip|docx?|xlsx?|webp)$/i.test(title))continue
   if(url.endsWith('/view'))continue
   if(feed.caminho&&!feed.caminho.split('|').some(c=>url.includes(c)))continue
   let hostOk=false; try{hostOk=allowed(url,new URL(feed.url).hostname)||(allowed(url)&&new URL(url).hostname==='www.cvm.gov.br')}catch{continue}
   if(!hostOk||!(tm<=now&&tm>now-35*86400000))continue
   if(/Reuters|Associated Press|Agência Lusa|France.Presse/i.test(field('dc:creator')))continue
   if(feed.filtro&&!finances.test(fold(title)))continue
   const h=new URL(url);h.search='';h.hash='';h.pathname=h.pathname.replace(/\/{2,}/g,'/')
   const quote=(field('description')||field('summary')||field('content')).replace(/\s*(Notícias relacionadas|Leia também|>>).*$/i,'')
   const line=quote.match(/^.{40,230}?[.!?](?=\s|$)/)?.[0] || (quote.length<=220?quote:quote.slice(0,198).replace(/\s+\S*$/,'')+'…')
   const intro=line.length>7&&line!==title?line:'Confira a publicação original em '+feed.source+'.'
   result.push({id:keyOf(h.href),title,intro,url:h.href,body:[],source:feed.source,date:new Date(tm).toISOString(),...classify(title,feed.section)})
 }
 if(!result.length)throw Error('sem dados válidos')
 return result
}
export function mergeNews(current:News[],old:News[]){
 const ids=new Set<string>(),titles=new Set<string>()
 return [...current,...old].filter(n=>{const title=fold(n.title);if(ids.has(n.id)||titles.has(title))return false;ids.add(n.id);titles.add(title);return true}).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,120)
}
export function cryptoPoints(arr:unknown,at:number):Point[]{
 if(!Array.isArray(arr))throw Error('formato')
 const m=new Map<number,number>()
 for(const row of arr){
   if(!Array.isArray(row))continue
   const [t,open,high,low,close,,end]=row,v=Number(close)
   if(!Number.isInteger(t)||t%ms15||end!==t+ms15-1||end>=at||!isPrice(v)||!(v<=Number(high)&&v>=Number(low)&&Number(open)>0))continue
   m.set(t+ms15,v)
 }
 const points=[...m].sort((a,b)=>a[0]-b[0]).slice(-97)
 if(points.length!==97||at-points[96][0]>2*ms15||points[96][0]-points[0][0]!==96*ms15) throw Error('série desatualizada ou incompleta')
 return points.map(([t,v])=>[new Date(t).toISOString(),v])
}
type PtaxRow={dataHoraCotacao:string,cotacaoVenda:number,tipoBoletim:string}
export function fxPoints(list:PtaxRow[],at:number):Point[]{
 const days=new Map<string,Point>()
 for(const r of list){
  if(!/^\d{4}-\d{2}-\d{2} \d\d:\d\d:\d\d/.test(r.dataHoraCotacao)||!isPrice(r.cotacaoVenda))continue
  const when=r.dataHoraCotacao.slice(0,19).replace(' ','T')+'-03:00',key=when.slice(0,10)
  if(Date.parse(when)<=at&&(!days.has(key)||days.get(key)![0]<when))days.set(key,[when,r.cotacaoVenda])
 }
 return [...days.values()].sort((a,b)=>a[0].localeCompare(b[0])).slice(-22)
}
export function stockPoints(data:{results?:{symbol:string,historicalDataPrice?:{date:number,close:number}[]}[]},symbol:string,at:number):Point[]{
 const stock=data.results?.find(x=>x.symbol===symbol)
 if(!stock?.historicalDataPrice)throw Error('símbolo')
 const days=new Map<string,number>()
 for(const d of stock.historicalDataPrice){
  if(!isPrice(d.close)||!Number.isFinite(d.date)||d.date*1000>at||d.date*1000<at-65*86400000)continue
  const day=new Date(d.date*1000).toISOString().slice(0,10)
  if(day<brDay(at))days.set(day,d.close)
 }
 return [...days].sort((a,b)=>a[0].localeCompare(b[0])).slice(-22)
}
type Loader=(url:string, token?:string)=>Promise<string>
async function read(url:string,token?:string) {
 if(!allowed(url)) throw Error('origem')
 const ctrl=new AbortController(), abort=setTimeout(()=>ctrl.abort(),10000)
 try{
  const headers:Record<string,string>={'User-Agent':'WorthPeak/1.0 (+https://worthpeak.com.br)',Accept:'application/json, application/rss+xml, application/xml, text/xml, */*'}
  if(token&&new URL(url).hostname==='brapi.dev') headers.Authorization='Bearer '+token
  const res=await fetch(url,{signal:ctrl.signal,headers,redirect:'error'})
  if(!res.ok||!res.body)throw Error('HTTP '+res.status)
  const reader=res.body.getReader(),decoder=new TextDecoder()
  let data='',bytes=0
  while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.length;if(bytes>1200000){await reader.cancel();throw Error('tamanho')}; data+=decoder.decode(value,{stream:true})}
  return data+decoder.decode()
 } finally {clearTimeout(abort)}
}
export function fxLive(data:Record<string,{bid:string,create_date:string}>,code:string,prev:Point[],at:number):Point[]{
 const row=data[code.toUpperCase()+'BRL'],v=Number(row?.bid)
 if(!row||!isPrice(v)||!/^\d{4}-\d{2}-\d{2} \d\d:\d\d:\d\d/.test(row.create_date))throw Error('cambio')
 const when=row.create_date.replace(' ','T')+'-03:00'
 if(Date.parse(when)>at||Date.parse(when)<at-10*86400000||prev.some(p=>Date.parse(p[0])>=Date.parse(when)))throw Error('cambio antigo')
 const map=new Map(prev);map.set(when,v)
 return [...map].sort((a,b)=>Date.parse(a[0])-Date.parse(b[0])).slice(-22)
}
export function stockLive(data:{results?:{symbol:string,regularMarketPrice:number,regularMarketTime:string}[]},symbol:string,prev:Point[],at:number):Point[]{
 const row=data.results?.find(x=>x.symbol===symbol)
 if(!row||!isPrice(row.regularMarketPrice)||!(Date.parse(row.regularMarketTime)<=at))throw Error('pregao')
 const day=brDay(Date.parse(row.regularMarketTime)),map=new Map(prev);map.set(day,row.regularMarketPrice)
 return [...map].sort((a,b)=>a[0].localeCompare(b[0])).slice(-22)
}
const mmdd=(at:number)=>brDay(at).split('-').slice(1).join('-')+'-'+brDay(at).slice(0,4)
export async function collect(prev:Edition=empty(), at=Date.now(), get:Loader=read, token='') {
 const checkedAt=new Date(at).toISOString()
 const feeds={...prev.feeds}, quotes={...prev.quotes}, errors:string[]=[]
 const headlines:News[]=[]
 let ok=0
 async function source(key:string,fn:()=>Promise<void>){
  try{await fn();feeds[key]=checkedAt;ok++}
  catch(e){const m=e instanceof Error&&/^HTTP \d{3}$/.test(e.message)?' ('+e.message+')':'';errors.push(key+m)}
 }
 function put(key:string,kind:Quotes['kind'],source:string,url:string,points:Point[]) {
  const last=points.at(-1)?.[0]
  if(!last||points.length<5||Date.parse(last)<at-10*86400000)throw Error('série antiga')
  if(Date.parse(last)<Date.parse(quotes[key]?.points.at(-1)?.[0]||''))return
  quotes[key]={source,kind,url,points,readAt:checkedAt}
 }
 const tasks=[...channels.map(input=>()=>source(input.key,async()=>{
    headlines.push(...parseRss(await get(input.url),input,at))
  })),
  ...['btc','eth','sol','xrp'].map(code=>()=>source(code,async()=>{
    const url='https://data-api.binance.vision/api/v3/klines?symbol='+code.toUpperCase()+'BRL&interval=15m&limit=99'
    put(code,'15min','Binance · '+code.toUpperCase()+'/BRL',url,cryptoPoints(JSON.parse(await get(url)),at))
  })),
  ...['usd','eur'].map(code=>()=>source(code,async()=>{
    const url="https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoMoedaPeriodo(moeda=@moeda,dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)?@moeda='"+code.toUpperCase()+"'&@dataInicial='"+mmdd(at-36*86400000)+"'&@dataFinalCotacao='"+mmdd(at)+"'&$format=json"
    put(code,'ptax','Banco Central · PTAX de venda',url,fxPoints(JSON.parse(await get(url)).value,at))
  }))]
 // Limita conexões por execução. As consultas a ações são sequenciais e usam apenas o histórico D-1.
 for(let i=0;i<tasks.length;i+=5)await Promise.all(tasks.slice(i,i+5).map(fn=>fn()))
 await source('cambio-tempo',async()=>{
    const url='https://open.er-api.com/v6/latest/USD'
    const data=JSON.parse(await get(url))
    const quando=new Date((data.time_last_update_unix||0)*1000).toISOString()
    const valores:Record<string,number>={usd:data.rates?.BRL,eur:data.rates?.BRL&&data.rates?.EUR?data.rates.BRL/data.rates.EUR:NaN}
    for(const code of ['usd','eur']){
      const prevPoints=quotes[code]?.points||prev.quotes[code]?.points||[]
      const valor=valores[code]
      if(prevPoints.length>=5&&Number.isFinite(valor)&&valor>0){
        const pontos=prevPoints.filter(([d])=>d<quando.slice(0,10))
        put(code,'tempo','ExchangeRate · câmbio comercial',url,[...pontos,[quando,Math.round(valor*10000)/10000]])
      }
    }
  })
 const stocks:Record<string,string>={petr4:'PETR4',vale3:'VALE3',itub4:'ITUB4',mglu3:'MGLU3',...(token?{ibov:'^BVSP',bbdc4:'BBDC4',abev3:'ABEV3'}:{})}
 for(const [code,symbol] of Object.entries(stocks)){
  const attempt='consulta-'+code
  if(at-Date.parse(feeds[attempt]||feeds[code]||'')<6*3600000){
    const lastError=prev.errors.find(reason=>reason.split(' ')[0]===code)
    if(lastError)errors.push(lastError)
    continue
  }
  feeds[attempt]=checkedAt
  await source(code,async()=>{
    const url='https://brapi.dev/api/quote/'+encodeURIComponent(symbol)+'?range=1mo&interval=1d'
    put(code,'dia','brapi · fechamento D-1',url,stockPoints(JSON.parse(await get(url,token)),symbol,at))
  })
 }
 await source('pregao',async()=>{
  const symbols=Object.entries(stocks).filter(([code])=>quotes[code]||prev.quotes[code])
  if(!symbols.length)throw Error('sem acoes')
  let algum=false
  for(const [code,symbol] of symbols){
    const url='https://brapi.dev/api/quote/'+encodeURIComponent(symbol)
    try{const data=JSON.parse(await get(url,token));put(code,'dia','brapi · pregão B3',url,stockLive(data,symbol,(quotes[code]||prev.quotes[code]).points,at));algum=true}catch{}
  }
  if(!algum)throw Error('pregao')
 })
 await source('fotos',async()=>{
  const alvos=headlines.filter(n=>!prev.news.find(o=>o.id===n.id)?.img).slice(0,40)
  for(let i=0;i<alvos.length;i+=8)await Promise.all(alvos.slice(i,i+8).map(async n=>{
    try{
      const html=await get(n.url)
      const m=/property=["'](?:og|twitter):image["'][^>]*content=["']([^"']+)["']/i.exec(html)||/content=["']([^"']+)["'][^>]*property=["'](?:og|twitter):image["']/i.exec(html)||/rel=["']image_src["'][^>]*href=["']([^"']+)["']/i.exec(html)||/<img[^>]+src=["'](https:\/\/[^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i.exec(html)
      const foto=m?.[1]?.replace(/^http:/i,'https:')
      if(foto&&allowed(foto))n.img=foto
    }catch{}
  }))
  for(const n of headlines){const antiga=prev.news.find(o=>o.id===n.id);if(!n.img&&antiga?.img)n.img=antiga.img}
  if(!headlines.length)throw Error('sem manchetes')
 })
 await source('vigia',async()=>{
  const xml=await get('https://www.infomoney.com.br/feed/')
  const titulos=[...xml.matchAll(/<item>[\s\S]*?<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/g)].map(m=>fold(m[1]))
  const palavras=(s:string)=>new Set(fold(s).split(/[^a-z0-9]+/).filter(w=>w.length>3))
  for(const n of headlines){
    const minhas=palavras(n.title)
    if(titulos.some(titulo=>[...palavras(titulo)].filter(w=>minhas.has(w)).length>=3))n.tag='Em alta'
  }
 })
 if(!ok)return {value:prev,updated:false,errors}
 const value:Edition={version:1,revision:prev.revision+1,checkedAt,news:mergeNews(headlines,prev.news),quotes,feeds,errors:errors.sort()}
 if(!isEdition(value)||!Object.keys(quotes).length)throw Error('Primeira edição incompleta ou inconsistente. Última versão preservada.')
 return {value,updated:true,errors}
}
