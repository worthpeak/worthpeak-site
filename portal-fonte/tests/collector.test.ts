import { test } from 'node:test'
import assert from 'node:assert/strict'
import { collect, channels, parseRss, mergeNews, cryptoPoints, stockPoints, fxPoints } from '../src/collector'
import { compose, snapshot } from '../src/market'
import { isEdition, ms15 } from '../src/edition'
import { pageUrl } from '../src/urls'
import { photos, sections } from '../src/news'

const at=Date.parse(snapshot.checkedAt)+1000
const rss=(title:string,link='https://agenciabrasil.ebc.com.br/economia/t')=>
  '<rss><channel><item><link>'+link+'</link><title><![CDATA['+title+']]></title><description><![CDATA[Texto curto para conferir a validação do canal.]]></description><pubDate>'+new Date(at-60000).toUTCString()+'</pubDate></item></channel></rss>'
test('A edição real tem dados válidos em ordem e URLs portáteis',()=>{
  assert.ok(isEdition(snapshot))
  const unique=new Set(snapshot.news.map(n=>n.id))
  assert.equal(unique.size,snapshot.news.length)
  snapshot.news.forEach((n,i)=>{
    assert.ok(photos[n.pic]&&sections[n.cat])
    assert.match(pageUrl('/noticia/'+n.id),/^\.\/noticia--ext-[\w-]+\.html$/)
    if(i)assert.ok(Date.parse(n.date)<=Date.parse(snapshot.news[i-1].date))
  })
})
test('Falha total de rede não substitui a última edição',async()=>{
  const prev=structuredClone(snapshot)
  const r=await collect(prev,at,async()=>{throw Error('offline')})
  assert.equal(r.updated,false)
  assert.deepEqual(r.value,snapshot)
  assert.ok(r.errors.length>=10)
})
test('Nova manchete entra uma só vez, sem perder nenhum preço em falha parcial',async()=>{
  const fullAt=at+(6-new Date(at).getUTCMinutes()%6)*60000
  const result=await collect(snapshot,fullAt,async url=>{
    if(url.startsWith('https://agenciabrasil.ebc.com.br'))return rss('Juros e mercado em teste local da coleta')
    throw Error('HTTP 503')
  })
  assert.equal(result.updated,true)
  assert.deepEqual(result.value.quotes,snapshot.quotes)
  assert.equal(result.value.news[0].title,'Juros e mercado em teste local da coleta')
  assert.equal(result.value.news.filter(n=>n.title.includes('teste local')).length,1)
  assert.ok(result.errors.includes('btc (HTTP 503)'))
  assert.equal(result.value.feeds.btc,snapshot.feeds.btc)
})
test('Feed de domínio diferente, texto suspeito e notícia futura são tratados',()=>{
  assert.throws(()=>parseRss(rss('Alta do mercado cambial','https://example.com'),channels[0],at))
  assert.throws(()=>parseRss(rss('Alta do mercado cambial'),channels[0],at-70000))
  assert.throws(()=>parseRss('RSS inválido',channels[0],at))
  const out=parseRss(rss('Alta do <b>mercado</b> &amp; juros'),channels[0],at)
  assert.equal(out[0].title,'Alta do mercado & juros')
  assert.equal(mergeNews(out,out).length,1)
})
test('Cripto usa as 97 observações de 24 horas, descarta intervalo aberto e bloqueia buracos',()=>{
  const end=Math.floor(at/ms15)*ms15
  const rows=Array.from({length:98},(_,i)=>{
    const open=end-(97-i)*ms15
    return [open,'98','105','91','99',1,open+ms15-1,1,4]
  })
  assert.equal(cryptoPoints(rows,at).at(-1)![0],new Date(end).toISOString())
  assert.throws(()=>cryptoPoints(rows.filter((_,i)=>i!==5),at))
  assert.throws(()=>cryptoPoints(rows,at+3*ms15))
  for(const a of compose(snapshot).filter(v=>v.kind==='15min')){
    assert.equal(a.series.length,97)
    assert.equal(a.change,(a.price/a.series[0]-1)*100)
    assert.equal(Date.parse(a.times.at(-1)!)-Date.parse(a.times[0]),86400000)
  }
})
test('Fechamentos rejeitam dia corrente, código errado e preço inválido',()=>{
  const t=Date.parse('2026-12-26T16:00Z')
  const data={results:[{symbol:'PETR4',historicalDataPrice:[{date:t/1000,close:10},{date:(t-86400000)/1000,close:-1}]}]}
  assert.deepEqual(stockPoints(data,'PETR4',t),[])
  assert.throws(()=>stockPoints(data,'VALE3',t))
  const fx=fxPoints([{dataHoraCotacao:'2026-12-24 10:01:00',cotacaoVenda:5,tipoBoletim:'Abertura'},{dataHoraCotacao:'2026-12-24 13:08:00',cotacaoVenda:5.1,tipoBoletim:'Fechamento'}],t)
  assert.equal(fx.length,1)
  assert.equal(fx[0][1],5.1)
})
test('JSON corrompido ou com links indevidos não entra na página',()=>{
  for(const change of [(v:any)=>v.quotes.btc.points.pop(),(v:any)=>v.news[0].url='javascript:alert(1)',(v:any)=>v.quotes.eur.points[0][1]=0,(v:any)=>v.news[0].date='2099-01-01',(v:any)=>v.quotes.petr4.points.reverse()]){
    const v=structuredClone(snapshot)
    change(v)
    assert.equal(isEdition(v),false)
  }
})
import {eligible,overlay} from '../src/direct'
test('Consulta direta não substitui dados por uma série mais antiga e não altera o horário central',()=>{
 const q=structuredClone(snapshot.quotes.btc)
 q.readAt=new Date(at+ms15).toISOString()
 assert.ok(eligible(snapshot,at+ms15+61000).includes('btc'))
 const result=overlay(snapshot,{btc:q})
 assert.equal(result.checkedAt,snapshot.checkedAt)
 assert.equal(result.quotes.btc.readAt,q.readAt)
 q.points.pop()
 assert.deepEqual(overlay(snapshot,{btc:q}).quotes.btc,snapshot.quotes.btc)
})
test('Mais de 10 fontes oficiais e formatos Atom/RDF/gov.br entram',()=>{
  assert.ok(new Set(channels.map(c=>c.source)).size>10)
  const bcb=channels.find(c=>c.key==='bcb')!
  const atom='<feed><entry><title>Banco Central mantém juros e mercado reage</title><link rel="alternate" href="https://www.bcb.gov.br//detalhenoticia/1/nota"/><updated>'+new Date(at-60000).toISOString()+'</updated><content>Texto da nota oficial do Banco Central para teste.</content></entry></feed>'
  assert.equal(parseRss(atom,bcb,at)[0].source,'Banco Central')
  const receita=channels.find(c=>c.key==='receita')!
  const rdf='<rdf:RDF><item rdf:about="x"><title>Receita Federal divulga arrecadação de impostos</title><link>https://www.gov.br/receitafederal/pt-br/assuntos/noticias/x</link><dc:date>'+new Date(at-60000).toISOString()+'</dc:date><description>Texto oficial da Receita Federal para teste local.</description></item></rdf:RDF>'
  assert.equal(parseRss(rdf,receita,at)[0].source,'Receita Federal')
  const fazenda=channels.find(c=>c.key==='fazenda')!
  const gov='<rss><channel><item><title>banner.png</title><guid>https://www.gov.br/fazenda/pt-br/assuntos/noticias/banner.png/view</guid><pubDate>'+new Date(at-60000).toUTCString()+'</pubDate></item><item><title>Fazenda divulga resultado fiscal do governo federal</title><guid>https://www.gov.br/fazenda/pt-br/assuntos/noticias/resultado</guid><pubDate>'+new Date(at-60000).toUTCString()+'</pubDate><description>Texto oficial da Fazenda para teste local da coleta.</description></item></channel></rss>'
  const out=parseRss(gov,fazenda,at)
  assert.equal(out.length,1)
  assert.match(out[0].title,/resultado fiscal/)
})
import {fxLive,stockLive} from '../src/collector'
test('Câmbio e pregão em tempo real entram sobre o histórico',()=>{
  const prev:[string,number][]=[['2026-12-22',5.6],['2026-12-23',5.65],['2026-12-24T11:08:38-03:00',5.6766],['2026-12-21',5.58],['2026-12-20',5.55]]
  const fx=fxLive({USDBRL:{bid:'5.6487',create_date:'2026-12-26 09:30:30'}},'usd',prev,Date.parse('2026-12-26T20:00Z'))
  assert.equal(fx.at(-1)![1],5.6487)
  const st=stockLive({results:[{symbol:'PETR4',regularMarketPrice:42.1,regularMarketTime:'2026-12-28T15:00:00.000Z'}]},'PETR4',prev,Date.parse('2026-12-28T16:00Z'))
  assert.deepEqual(st.at(-1),['2026-12-28',42.1])
})
test('Canal com filtro sem notícia financeira não é erro; Ibama/Cemaden entram',()=>{
  const mre=channels.find(c=>c.key==='mre')!
  const doc='<rss><channel><item><title>Lista para o pedido de passaporte comum</title><link>https://www.gov.br/mre/pt-br/consulado/servicos/lista</link><pubDate>'+new Date(at-60000).toUTCString()+'</pubDate><description>Documento consular sem relação com finanças.</description></item></channel></rss>'
  assert.deepEqual(parseRss(doc,mre,at),[])
  const ibama=channels.find(c=>c.key==='ibama')!
  const lic='<rss><channel><item><title>Ibama implementa assinatura eletrônica nas licenças Cites</title><link>https://www.gov.br/ibama/pt-br/assuntos/noticias/2026/licencas</link><pubDate>'+new Date(at-60000).toUTCString()+'</pubDate><description>Texto oficial do Ibama para teste local da coleta.</description></item></channel></rss>'
  assert.equal(parseRss(lic,ibama,at).length,1)
  assert.equal(channels.some(c=>c.key==='ana'),false)
})
test('Fusão não perde foto real já conquistada',()=>{
  const base={id:'ext-x',title:'Banco Central mantem juros e mercado reage forte',intro:'x',url:'https://www.bcb.gov.br/a',body:[],source:'Banco Central',date:new Date(at-60000).toISOString(),cat:'economia',tag:'',pic:'banco'} as any
  const sem={...base},com={...base,img:'https://www.bcb.gov.br/foto.jpg'}
  assert.equal(mergeNews([sem],[com])[0].img,'https://www.bcb.gov.br/foto.jpg')
})

test('coleta descarta FAQ/Cemaden/contrato e fusão purga lixo herdado',()=>{
 const feed={key:'cidades',url:'https://www.gov.br/cidades/rss.xml',source:'Ministério das Cidades',section:'economia'}
 assert.equal(parseRss(rss('E se eu tiver dúvidas durante o processo?','https://www.gov.br/cidades/pt-br/acesso-a-informacao/programa/e-se-eu-tiver-duvidas'),feed,at).length,0)
 assert.equal(parseRss(rss('30/12/2026 - Previsão de riscos geo-hidrológicos','https://www.gov.br/cemaden/pt-br/assuntos/riscos-geo-hidrologicos/30-12-2026-previsao'),{...feed,key:'cemaden',source:'Cemaden'},at).length,0)
 const boa=parseRss(rss('Juros e mercado em teste local da coleta'),{key:'economia',url:'https://agenciabrasil.ebc.com.br/rss/economia/feed.xml',source:'Agência Brasil',section:'economia'},at)
 const lixo={...boa[0],id:'ext-lixo',title:'2. Quem tem direito ao programa?',url:'https://www.gov.br/cidades/pt-br/acesso-a-informacao/programa/quem-tem-direito'}
 assert.deepEqual(mergeNews(boa,[lixo]).map(n=>n.id),[boa[0].id])
})
