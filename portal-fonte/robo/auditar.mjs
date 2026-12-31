import {channels,readChannel,read} from '../src/collector.ts'
import {allowed,isEdition} from '../src/edition.ts'
import edition from '../public/edicao.json' with {type:'json'}
if(!isEdition(edition))throw Error('Edição inválida')
const other=[
 ['AwesomeAPI','https://economia.awesomeapi.com.br/last/USD-BRL,EUR-BRL'],
 ['ExchangeRate','https://open.er-api.com/v6/latest/USD'],
 ['PTAX',"https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/Moedas?$format=json"],
 ['Binance','https://data-api.binance.vision/api/v3/klines?symbol=BTCBRL&interval=15m&limit=5']
].map(([key,url])=>({key,url,quote:{}}))
const rows=[...channels,...other,...Object.entries(edition.quotes).map(([key,q])=>({key,url:q.url,quote:q}))]
import {readFileSync,writeFileSync,renameSync} from 'node:fs'
const server=JSON.parse(readFileSync(new URL('../../docs/servidor-v3.json',import.meta.url)))
const online=process.argv.includes('--online')
const out=[]
const checkpoint=process.env.WP_AUDITORIA_ARQUIVO
const previous=checkpoint&&process.env.WP_RETOMAR?JSON.parse(readFileSync(checkpoint,"utf8")).consultas:[]
const report=()=>JSON.stringify({gerado:new Date(),referenciaServidor:server.hora,total:rows.length,completo:out.length===rows.length,consultas:out},null,2)
for(const feed of rows){
 const {key,url,quote}=feed
 const saved=previous.find(x=>x.canal===key&&x.endpoint===url&&!x.erro&&x.medidoEm&&Date.now()-Date.parse(x.medidoEm)<1800000)
 if(saved){out.push(saved);continue}
 const u=new URL(url)
 if(u.username||u.password||[...u.searchParams.keys()].some(k=>/token|key|auth|secret/i.test(k)))throw Error('URL contém credenciais')
 const fast=['economia','bcb','ibge','camara','fazenda','cvm-decisoes'].includes(key)
 const failure=server.erros.find(e=>e.split(' ')[0]===key)
 const item={canal:key,nome:feed.source||quote?.source||key,endpoint:url,
  trilha:[],via:null,http:null,ms:null,recebidos:null,aceitos:null,ultimaResposta:null,
  registroServidor:server.cotacoes[key]||server.feeds[key]||null,erroServidor:failure||null,
  frequenciaPrevista:quote?(u.hostname==='brapi.dev'?'por janela B3':key==='AwesomeAPI'?'60 s no navegador':'ciclo completo ou contingência'):fast?'cada ciclo':'ciclo completo em minutos UTC divisíveis por 6',
  credencial:u.hostname==='brapi.dev'?'Token conforme plano e ativo':'GET público',erro:null}
 if(!allowed(url))item.erro='origem não permitida'
 else if(online){
  const t=performance.now()
  try{
   const load=async endpoint=>{
    const begin=performance.now()
    const trace={endpoint,status:[]}
    item.trilha.push(trace)
    try{return await read(endpoint,new URL(endpoint).hostname==="brapi.dev"?process.env.BRAPI_TOKEN:undefined,code=>{trace.status.push(code);item.http=code})}
    catch(e){trace.erro=e.cause?.code||e.name;throw e}
    finally{trace.ms=+(performance.now()-begin).toFixed(2)}
   }
   if(quote){
    const raw=await load(url)
    const data=JSON.parse(raw)
    if(!data||data.error||data.errors||!(data.results?.length||data.value?.length||data.rates?.BRL||data.USDBRL?.bid||Array.isArray(data)&&data.length))throw Error('formato financeiro')
   }else{
    const {items:accepted,raw,via}=await readChannel(feed,Date.now(),load)
    item.via=via
    item.recebidos=(raw.match(/<(?:[\w-]+:)?(item|entry)\b/gi)||[]).length
    item.aceitos=accepted.length
    if(!accepted.length){if(item.recebidos)item.observacao="sem notícias aceitas após filtros";else item.erro="sem itens na resposta"}
    if(accepted.length)item.ultimaResposta=accepted.map(n=>n.date).sort().at(-1)
   }
  }catch(e){item.erro=e.cause?.code||e.name==='TimeoutError'&&'timeout'||(e instanceof SyntaxError?'JSON inválido':e.message.slice(0,80))}
  item.ms=Number((performance.now()-t).toFixed(2))
  await new Promise(done=>setTimeout(done,220))
 }else item.erro='não consultado'
 item.medidoEm=new Date().toISOString()
 out.push(item)
 if(checkpoint){
  writeFileSync(checkpoint+'.tmp',report(),{mode:0o600})
  renameSync(checkpoint+'.tmp',checkpoint)
  if(out.length%10===0||out.length===rows.length)console.error(out.length+'/'+rows.length)
 }
}
if(!checkpoint)console.log(report())
