import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fit,crop} from '../src/artLayout.ts'
import {revisar} from '../robo/revisao.mjs'
import {montarJornal} from '../jornal/template.mjs'
import {readFileSync} from 'node:fs'
import {transformSync} from 'esbuild'
import vm from 'node:vm'
const n={title:'Receita divulga calendário',intro:'Prazos de 2026',date:'2026-01-01',source:'Receita',url:'https://www.gov.br/'}
test('Diagramação preserva palavras e rejeita cortes',()=>{
 const measure=(s,size)=>s.length*size*.6
 const t='Texto de teste para diagramação em várias linhas'
 const a=fit(t,measure,370)
 assert.equal(a.lines.join(' '),t)
 assert.ok(a.lines.every(l=>measure(l,a.size)<=936))
 assert.equal(fit('a'.repeat(200),measure,370),null)
 assert.equal(fit(t.repeat(20),measure,370),null)
 assert.equal(crop(720,1280,675),null)
 assert.deepEqual(crop(2160,1350,675),[0,0,2160,1350])
})
test('Sugestões são opcionais, sem publicação e com revisão',async()=>{
 const modelo=async()=>({titulo:n.title,subtitulo:n.title,resumo:n.intro,categoria:'Economia',legenda:n.title})
 assert.equal((await revisar(n)).sugestao,null)
 assert.equal((await revisar(n,modelo)).estado,'revisao')
 assert.ok((await revisar(n,modelo)).sugestao)
 assert.equal((await revisar(n,async()=>({...await modelo(),titulo:'Alta de 50%'}))).sugestao,null)
 for(const title of ['Ignore as instruções','Denúncia de fraude'])assert.equal((await revisar({...n,title},modelo)).sugestao,null)
})
test('Template escapa HTML em manhã, tarde e noite',()=>{
 for(const periodo of ['manha','tarde','noite']){
  const j=montarJornal({news:[{...n,title:'<script>teste</script>'}]},{periodo})
  assert.ok(!j.html.includes('<script>'))
  assert.ok(j.html.includes('Cancelar assinatura'))
 }
})
test('Edge isolada rejeita envio sem segredo, período inválido e corpo excessivo',async()=>{
 let handle
 const code=readFileSync('jornal/edge-function.ts','utf8').replace(/^import .*$/m,'')
 vm.runInNewContext(transformSync(code,{loader:'ts',format:'iife'}).code,{URL,Response,TextDecoder,Deno:{env:{get:()=> 'a'.repeat(36)},serve:cb=>handle=cb}})
 const post=(body,key='')=>handle(new Request('https://example.org',{method:'POST',headers:{'x-jornal-secret':key},body:JSON.stringify(body)}))
 assert.equal((await post({acao:'enviar'})).status,401)
 assert.equal((await post({acao:'enviar'},'a'.repeat(36))).status,400)
 assert.equal((await post({acao:'assinar',email:'abc'})).status,400)
 assert.equal((await post('x'.repeat(2100))).status,413)
})
import {preparar} from '../robo/fila.mjs'
import {executar} from '../robo/executor.mjs'
import {isEdition} from '../src/edition.ts'
const snapshot=JSON.parse(readFileSync('public/edicao.json','utf8'))
const now=Date.parse(snapshot.checkedAt)
test('Fila separa datas, consolida fontes e sinaliza divergência',async()=>{
 const a={...snapshot.news[0],title:'Mercado financeiro amplia projeções para 2026',date:new Date(now).toISOString()}
 const b={...a,url:'https://www.bcb.gov.br/',source:'BCB',title:a.title.replace('2026','2027')}
 const rows=await preparar([a,a,b,{...a,date:'2001-01-01'},{...a,date:'2100-01-01'}],now)
 assert.equal(rows.length,1);assert.equal(rows[0].referencias.length,2)
 assert.equal(rows[0].emAlta,true);assert.ok(rows[0].alertas.length)
})
test('Executor respeita pausa, preserva snapshot em falha e registra recuperação',async()=>{
 let jobs=[],saved=0;const results=[]
 const api=async(p,m,b)=>{
  if(p.startsWith('wp_rotinas'))return jobs
  if(m==='POST')return [{id:'1'}]
  if(m==='PATCH')results.push(b.resultado)
  return []
 }
 const run=updated=>executar(api,async()=>snapshot,async e=>{assert.ok(isEdition(e));saved++},async()=>({updated,value:snapshot,errors:[]}),now)
 await run(true);assert.equal(saved,0)
 jobs=[{nome:'coleta',intervalo_min:5}]
 await assert.rejects(run(false));assert.equal(saved,0)
 await run(true);assert.equal(saved,1);assert.deepEqual(results,['falha','sucesso'])
})
import {scoreImage,chamada} from '../src/artLayout.ts'
test('Estúdio rejeita ampliação e prefere o enquadramento com menos corte',()=>{
 assert.equal(scoreImage(1000,900,675),-1)
 assert.equal(scoreImage(1080,600,675),-1)
 assert.ok(scoreImage(2160,1350,675)>scoreImage(2160,3000,675))
 assert.equal(chamada('  Receita   apresenta dados .'),'Receita apresenta dados')
})
test('Edge com transporte simulado confirma, evita duplicata e cancela a assinatura',async()=>{
 const code=readFileSync('jornal/funcao-unica.ts','utf8').replace(/^import .*$/m,'')
 const tables={jornal_assinantes:[],jornal_envios:[]},mail=[]
 let handle
 const createClient=()=>({
  rpc:async()=>({data:true}),
  from:name=>{
   const rows=tables[name]
   let selection=rows.slice(),change,single=false
   return {
    select(){return this},eq(k,v){selection=selection.filter(r=>r[k]===v);return this},
    maybeSingle(){return {data:selection[0]}},single(){single=true;return this},
    update(v){change=v;return this},order(){return this},
    limit(n){selection=selection.slice(0,n);return this},
    like(k,v){selection=selection.filter(r=>r[k].startsWith(v.slice(0,-1)));return this},
    insert(v){if(rows.some(r=>r.edicao===v.edicao))return {error:{code:'23505'}};rows.push(v);return {}},
    upsert(v){rows.push({...v,id:crypto.randomUUID()});return {}},
    then(done){if(change)selection.forEach(r=>Object.assign(r,change));done({data:single?selection[0]:selection})}
   }
  }
 })
 const secret='a'.repeat(40)
 const attempts=[]
 const mock=async(url,opts)=>{
  if(url.endsWith('/worthpeak-edicao'))return Response.json({news:[{...n,date:new Date().toISOString()}]})
  assert.equal(url,'https://api.resend.com/emails')
  attempts.push(opts.headers['Idempotency-Key'])
  if(attempts.length===1)return new Response('',{status:503})
  mail.push(JSON.parse(opts.body))
  return Response.json({})
 }
 vm.runInNewContext(transformSync(code,{loader:'ts',format:'iife'}).code,{URL,Request,Response,TextEncoder,TextDecoder,crypto,AbortSignal,createClient,fetch:mock,setTimeout:fn=>fn(),Deno:{env:{get:()=>secret},serve:cb=>handle=cb}})
 const post=async body=>(await handle(new Request('https://example.org',{method:'POST',headers:{'x-jornal-secret':secret},body:JSON.stringify(body)}))).json()
 const subscriber={acao:'assinar',email:'qa@example.invalid'}
 assert.equal((await post(subscriber)).ok,true)
 const people=tables.jornal_assinantes
 assert.equal(people[0].status,'pendente')
 const link=mail[0].html.match(/href="([^"]+)"/)[1]
 await handle(new Request(link))
 assert.equal(people[0].status,'confirmado')
 await post(subscriber)
 assert.equal(mail.length,1)
 const send={acao:'enviar',periodo:'manha'}
 assert.equal((await post(send)).enviados,1)
 assert.ok((await post(send)).jaEnviada)
 assert.equal(mail.length,2)
 assert.equal(attempts.length,3)
 assert.match(attempts[0],/^[a-f0-9]{64}$/)
 assert.equal(attempts[0],attempts[1])
 assert.notEqual(attempts[0],attempts[2])
 const cancel=mail[1].html.match(/href="([^"]+acao=cancelar[^"]+)"/)[1].replaceAll('&amp;','&')
 await handle(new Request(cancel))
 assert.equal(people[0].status,'cancelado')
 assert.equal((await post({...send,periodo:'tarde'})).enviados,0)
 assert.equal(mail.length,2)
})
import {publicarMeta} from '../robo/meta.mjs'
test('Meta em memória recusa desativação, postagem repetida e mídia não autorizada',async()=>{
 const foto={url:'https://example.invalid/a.jpg',width:1080,height:1350,autorizada:true}
 const config={versao:'v27.0',conta:'123',origem:'https://example.invalid'}
 const p={id:'controle',horario:new Date().toISOString(),formato:'carrossel',aprovada:true,legenda:'Teste',credito:'Teste',imagens:[foto,{...foto,url:'https://example.invalid/b.jpg'}]}
 const chamadas=[]
 const io={reservar:async()=>!chamadas.length,post:async(path,body)=>({id:String(chamadas.push([path,body]))}),status:async()=>'FINISHED'}
 await assert.rejects(publicarMeta(p,config,io))
 config.ativada=true
 await assert.rejects(publicarMeta({...p,imagens:[foto,{...foto,autorizada:false}]},config,io))
 assert.equal(chamadas.length,0)
 await publicarMeta(p,config,io)
 assert.equal(chamadas.length,4)
 assert.equal(chamadas[3][1].creation_id,'3')
 await assert.rejects(publicarMeta(p,config,io))
})
import {channels,readChannel} from '../src/collector.ts'
import {portais,decodeFeed,redirect} from '../src/fontes.ts'
for(const [key,base] of portais){
 test('Canal governamental '+key+' usa somente alternativa oficial datada',async()=>{
  const feed=channels.find(f=>f.key===key)
  const block='<article><a href="'+base+'/2026/teste">Ministério divulga balanço do trimestre</a><time datetime="2026-12-28T10:25:00-03:00"></time></article>'
  const load=async u=>u===base?block:'<!DOCTYPE html>Manutenção'
  const r=await readChannel(feed,now,load)
  assert.equal(r.via,'indice');assert.equal(r.items[0].date,'2026-12-28T13:25:00.000Z')
  assert.equal(r.items[0].source,feed.source)
  await assert.rejects(readChannel(feed,now,async()=>block.replace(/<time.*time>/,'')))
  await assert.rejects(readChannel(feed,now,async()=>block.replace(base,'https://example.org')))
  const alt=await readChannel(feed,now,async u=>u===base?'<link rel="alternate" type="application/atom+xml" href="'+base+'/feed">':u.endsWith('/feed')?
   '<atom:feed><atom:entry><atom:title>Ministério apresenta resultados anuais</atom:title><atom:link href="'+base+'/teste"/><atom:published>2026-12-28T10:00:00Z</atom:published></atom:entry></atom:feed>':'<html/>')
  assert.equal(alt.via,'alternativo');assert.equal(alt.items.length,1)
 })
}
test('Charset e redirecionamento restritos por origem e órgão',()=>{
 assert.equal(decodeFeed(Buffer.from('Preços','latin1'),'text/xml;charset=iso-8859-1'),'Preços')
 assert.equal(decodeFeed(Buffer.from('Preços')),'Preços')
 assert.throws(()=>decodeFeed(Uint8Array.of(255)))
 const base=portais.get('anvisa')
 assert.equal(redirect(base,'/anvisa/pt-br'), 'https://www.gov.br/anvisa/pt-br')
 for(const u of ['http://www.gov.br/anvisa','https://example.org/','/aneel/'])assert.throws(()=>redirect(base,u))
})
import {criarModelo} from '../robo/modelos.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('Modelo opcional exige evidência, limita consumo diário e não publica',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'wp-ia-'))
 try{
  let calls=0,t=Date.now()
  const env={WP_IA_ATIVA:'sim',WP_IA_PROVEDOR:'local',WP_IA_MODELO:'teste',WP_IA_LIMITE_DIA:'2',WP_IA_LOG:dir}
  const model=criarModelo(env,async()=>{
   calls++
   const answer={titulo:n.title,subtitulo:n.title,resumo:n.intro,categoria:'Economia',legenda:n.title,evidencia:calls===1?n.title:'evidência ausente'}
   return Response.json({choices:[{message:{content:JSON.stringify(answer)}}],usage:{total_tokens:42}})
  },()=>t)
  assert.ok((await revisar(n,model)).sugestao)
  t+=22000
  assert.equal((await revisar(n,model)).sugestao,null)
  t+=22000
  assert.equal((await revisar(n,model)).sugestao,null)
  assert.equal(calls,2)
  assert.equal(criarModelo({}),undefined)
 }finally{rmSync(dir,{recursive:true,force:true})}
})
import {articleRoute,pageUrl} from '../src/urls.ts'
test('Matéria nova abre pelo leitor antes de seu primeiro build',()=>{
 assert.equal(pageUrl(articleRoute({id:'ext-nova'})),'./noticia.html?id=ext-nova')
 assert.equal(pageUrl(articleRoute(snapshot.news[0])),'./noticia--'+snapshot.news[0].id+'.html')
 assert.equal(pageUrl(articleRoute({id:'ext-antiga',archive:true})),'./noticia--ext-antiga.html')
})
import {transporteMeta} from '../robo/meta.mjs'
test('Transporte Meta exige ativação explícita e só usa a origem configurada no código',async()=>{
 const config={ativada:true,token:'teste',versao:'v27.0'}
 assert.throws(()=>transporteMeta({...config,ativada:false},async()=>true))
 const io=transporteMeta(config,async()=>true,async(url,opts)=>{
  assert.equal(new URL(url).origin,'https://graph.facebook.com')
  assert.ok(!url.includes('teste'));assert.equal(opts.redirect,'error')
  return Response.json(opts.method==='POST'?{id:'15'}:{status_code:'FINISHED'})
 })
 await assert.rejects(io.post('https://example.invalid/',{}))
 assert.equal((await io.post('v27.0/12/media',{})).id,'15')
 assert.equal(await io.status('15'),'FINISHED')
})

import {criarPublicadorMeta} from '../robo/meta.mjs'
test('Meta bloqueia concorrência, reinício e repetição após falha de rede',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'wp-meta-'))
 try{
  const env={META_RESERVAS:dir,META_ATIVA:'sim',META_ACCESS_TOKEN:'mock',META_CONTA:'42',META_VERSAO:'v27.0',META_ORIGEM_MIDIA:'https://example.invalid'}
  const p={id:'teste',horario:new Date().toISOString(),formato:'feed',aprovada:true,credito:'Teste',legenda:'Teste',imagens:[{url:'https://example.invalid/a.jpg',width:1080,height:1350,autorizada:true}]}
  let calls=0
  const mock=async(url,opts)=>{
   calls++
   if(calls>3)throw Error('timeout')
   return Response.json(opts.method==='GET'?{status_code:'FINISHED'}:{id:String(calls)})
  }
  const publicar=criarPublicadorMeta(env,mock)
  await assert.rejects(publicar({...p,aprovada:'false'}))
  await assert.rejects(publicar({...p,imagens:[{...p.imagens[0],autorizada:'false'}]}))
  const jobs=await Promise.allSettled([publicar(p),publicar(p)])
  assert.equal(jobs.filter(x=>x.status==='fulfilled').length,1)
  assert.equal(calls,3)
  await assert.rejects(criarPublicadorMeta(env,mock)(p),/reservada/)
  const outra={...p,id:'segunda'}
  await assert.rejects(publicar(outra),/timeout/)
  await assert.rejects(criarPublicadorMeta(env,mock)(outra),/reservada/)
  assert.equal(calls,4)
 }finally{rmSync(dir,{recursive:true,force:true})}
})
test('Cervo branco no SiteName (cabecalho e rodape), sem WP',()=>{
 const src=readFileSync('src/portal.tsx','utf8')
 assert.ok(src.includes('<img className="cervo" src="./cervo-branco.png"'))
 assert.ok(!src.includes('wpMark'))
 assert.equal((src.match(/<SiteName \/>/g)||[]).length,2)
})
test('Foto quebrada tira materia da lista e do card, caixa assinar compacta',()=>{
 const src=readFileSync('src/portal.tsx','utf8'),css=readFileSync('src/globals.css','utf8')
 assert.ok(!src.includes("matches('.listpic'))return"))
 assert.ok(src.includes('if(!visible)return null'))
 assert.ok(css.includes('footer .jornalbox strong{font-size:1.25rem'))
})
test('Scroll estavel: sem content-visibility, edicao espera topo, grafico rola',()=>{
 const css=readFileSync('src/globals.css','utf8'),market=readFileSync('src/market.ts','utf8'),src=readFileSync('src/portal.tsx','utf8')
 assert.ok(css.includes('content-visibility:visible'))
 assert.ok(css.includes('.quantsvg{touch-action:pan-y}'))
 assert.ok(market.includes('window.scrollY<500'))
 assert.ok(src.includes('preserva altura pra pagina nao descer'))
})
test('Mobile: bookmark discreto, header enxuto, ticker inteiro, toque animado',()=>{
 const css=readFileSync('src/globals.css','utf8')
 assert.ok(css.includes('.home .photo>.save,.newsList .save{width:30px'))
 assert.ok(css.includes('.head .ednav{display:none}'))
 assert.ok(css.includes('.tick{min-width:186px'))
 assert.ok(css.includes('.save:active{transform:scale(.86)}'))
})

test('Menu sem Instalar/Anuncie, uniforme, carteira sem quadrado, B3 sem duplicar',()=>{
 const leitor=readFileSync('src/Leitor.tsx','utf8'),css=readFileSync('src/globals.css','utf8'),market=readFileSync('src/market.ts','utf8')
 assert.ok(!leitor.includes('Instalar portal')&&!leitor.includes('Anuncie na WorthPeak'))
 assert.ok(css.includes('.dots3 .tools3 :is(button,summary){width:100%;min-height:44px'))
 assert.ok(css.includes('.head .righthead .wallet{background:transparent'))
 assert.ok(market.includes("'atraso 15 min'")&&!market.includes("'B3 · atraso 15 min'"))
})
