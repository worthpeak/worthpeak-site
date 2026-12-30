import assert from 'node:assert/strict'
import { test } from 'node:test'
import { existsSync } from 'node:fs'
import { articles, photos, sections, type Post } from '../src/news'
import { assets, rows } from '../src/quotes'
import { emptyProfile, feed, strDate } from '../src/profile'

test('As matérias têm imagem, fonte, texto, editoria e identificador único', () => {
  assert.equal(new Set(articles.map((a) => a.id)).size, articles.length)
  for (const a of articles) {
    assert.ok(a.title && a.intro && a.source && sections[a.cat] && a.body.length)
    assert.ok(photos[a.pic] && existsSync('public/img/' + a.pic + '.webp'))
    assert.equal(new URL(a.url).protocol, 'https:')
    assert.ok(Number.isFinite(Date.parse(a.date)))
  }
})
test('As curvas e variações batem com os fechamentos da edição', () => {
  assert.equal(assets.length, 8)
  assert.equal(rows.length, 17)
  for (const [n, row] of rows.entries()) {
    assert.equal(row.length, assets.length + 1)
    assert.ok(row.every((v) => Number.isFinite(v) && v > 0))
    if (n > 0) assert.ok(row[0] > rows[n - 1][0])
  }
  for (const a of assets) {
    assert.equal(a.series.length, rows.length)
    assert.equal(a.price, a.series.at(-1))
    const delta = (a.price / a.series.at(-2)! - 1) * 100
    assert.ok(Math.abs(a.change - delta) < 0.01)
  }
})
test('Agendamento em Brasília, ordem e isolamento da redação pessoal', () => {
  const profile = emptyProfile()
  const date = '2026-12-26T18:00:00.000Z'
  const post: Post = { ...articles[0], id: 'wp-teste', date, status: 'rascunho', feature: true }
  const due = Date.parse(date)
  assert.equal(strDate(date, true), '15:00')
  profile.posts[post.id] = post
  const visible = (time: number) => feed(articles, profile, time).some((a) => a.id === post.id)
  assert.equal(visible(due), false)
  post.status = 'publicada'
  assert.equal(visible(due - 1), false)
  assert.equal(visible(due), true)
  assert.equal(feed(articles, profile, due)[0].id, post.id)
  assert.equal(feed(articles, emptyProfile(), due).length, articles.filter(a=>Date.parse(a.date)<=due).length)
  post.status = 'arquivada'
  assert.equal(visible(due + 1), false)
})
import {curate,breaking,illustration} from '../src/editorial.ts'
test('Resumos, rastreadores, urgência e imagens',()=>{
 const t=Date.now()
 const a={...articles[0],id:'ext-1',title:'Urgente: Banco Central decide sobre a Selic',source:'Banco Central',url:'https://www.bcb.gov.br/noticia',date:new Date(t).toISOString(),intro:'<img src="teste">'}
 assert.equal(curate([a,{...a,title:'Título diferente da mesma fonte',url:a.url+'?utm_source=x'},{...a,title:a.title.toUpperCase(),url:a.url+'2'}]).length,1)
 assert.ok(!curate([a])[0].intro.includes('<img'))
 assert.equal(illustration({...a,title:'Incêndio em Santa Catarina'}),null)
 assert.equal(breaking([a],t),a)
 assert.equal(breaking([a],t+3600000),undefined)
})

import {frontPage} from '../src/editorial'
test('Capa só com foto real, plantão em texto com todas',()=>{
 const make=(n:number,source:string,title:string)=>({...articles[0],id:'ext-'+n,source,title,cat:'financas',date:new Date(1800000000000-n*60000).toISOString()})
 const a=make(1,'A','Mudanças no INSS')
 const b={...make(2,'A','Crédito bancário'),img:'https://www.gov.br/a.jpg'}
 const c=make(3,'B','Nova regra fiscal')
 const d=make(0,'C','Chuvas deixam mortes')
 const view=frontPage([b,c,d,a])
 assert.equal(view.lead,b)
 assert.deepEqual(view.wire,[])
 assert.deepEqual(view.latest.map(n=>n.id),['ext-1','ext-2','ext-3'])
})

import {releaseQueue,RELEASE_MS} from '../src/editorial'
test('Fila libera uma notícia externa a cada 5 min, backlog antigo já liberado',()=>{
 const t0=1800000000000
 const make=(n:number,min:number,title='Notícia financeira número '+n)=>({...articles[0],id:'ext-'+n,title,source:'Fonte',date:new Date(t0+min*60000).toISOString()})
 // Rajada: 4 notícias no mesmo minuto entram de 5 em 5 min, em ordem
 const burst=[make(3,0),make(1,0),make(4,0),make(2,0)]
 assert.deepEqual(releaseQueue(burst,t0).released.map(n=>n.id),['ext-1'])
 assert.equal(releaseQueue(burst,t0).queued,3)
 assert.equal(releaseQueue(burst,t0).nextRelease,t0+RELEASE_MS)
 assert.deepEqual(releaseQueue(burst,t0+RELEASE_MS).released.map(n=>n.id),['ext-1','ext-2'])
 assert.equal(releaseQueue(burst,t0+3*RELEASE_MS).released.length,4)
 assert.equal(releaseQueue(burst,t0+3*RELEASE_MS).nextRelease,undefined)
 // Espaçadas mais de 5 min: liberam na própria data, sem atraso
 const spaced=[make(1,0),make(2,7),make(3,20)]
 assert.equal(releaseQueue(spaced,t0+20*60000).released.length,3)
 assert.equal(releaseQueue(spaced,t0+6*60000).released.length,1)
 // Backlog antigo: tudo liberado, nada some
 const old=[make(1,-10080),make(2,-10079),make(3,-10078)]
 assert.equal(releaseQueue(old,t0).released.length,3)
 // Urgente fura a fila sem ocupar vaga
 const urgent=[make(1,0),make(2,1,'Urgente: Banco Central decide'),make(3,2)]
 assert.deepEqual(releaseQueue(urgent,t0+2*60000).released.map(n=>n.id),['ext-1','ext-2'])
 assert.equal(releaseQueue(urgent,t0+RELEASE_MS).released.length,3)
})
import {impact,similarTitle} from '../src/editorial.ts'
test('impacto no bolso só com número da fonte',()=>{
 const base={id:'x',cat:'economia',tag:'Economia',intro:'',pic:'bolsa',body:[],source:'Agência Senado',url:'https://example.com',date:'2026-12-28T00:00:00Z'}
 assert.match(impact({...base,title:'Salário mínimo será de R$ 1.743 em 2027'})||'',/1\.743,00/)
 assert.match(impact({...base,title:'Dólar fecha a R$ 5,67'})||'',/567,00/)
 assert.equal(impact({...base,title:'Governo anuncia nova medida econômica'}),null)
 assert.ok(similarTitle('Salário mínimo sobe para R$ 1.743 em 2027','Salario minimo sobe para 1743 reais em 2027'))
})
import {dedupeImages,comFotoReal} from '../src/editorial.ts'
test('sem foto real nao posta e foto nao repete',()=>{
 const base={cat:'mercados',tag:'Mercados',intro:'',body:[],source:'Fonte',url:'https://example.com',date:'2026-12-28T00:00:00Z'}
 const semFoto={...base,id:'ext-sem',title:'Notícia externa sem foto da matéria',pic:'celular'}
 const real={...base,id:'ext-r1',title:'Dólar fecha em queda',pic:'dolar',img:'https://www.gov.br/foto.jpg'}
 const realDup={...base,id:'ext-r2',title:'Câmbio recua na semana',pic:'dolar',img:'https://www.gov.br/foto.jpg'}
 const propria={...base,id:'wp-1',title:'Matéria própria da redação',pic:'bolsa'}
 assert.equal(comFotoReal(semFoto),false)
 assert.equal(comFotoReal(real),true)
 assert.equal(comFotoReal(propria),true)
 const cover=dedupeImages([real,realDup,propria])
 assert.deepEqual(cover.map(n=>n.id),['ext-r1','wp-1'])
})

import {fotoValida,recente48} from '../src/editorial.ts'
test('logo gov.br e icone BCE nao sao foto; capa so ate 48h',()=>{
 assert.equal(fotoValida('https://www.gov.br/anp/logo.png'),false)
 assert.equal(fotoValida('https://www.cvm.gov.br/galeria/logo_cvm.png'),false)
 assert.equal(fotoValida('https://www.ecb.europa.eu/press/inter/shared/img/socialmedia/social-default.jpg'),false)
 assert.equal(fotoValida('https://www.gov.br/inss/noticias/x/img_0968.jpg/@@images/abc.jpeg'),true)
 const now=Date.parse('2026-12-29T01:43:00Z')
 const base={cat:'mercados',tag:'Mercados',intro:'',body:[],source:'ANP',url:'https://example.com',pic:'bolsa',title:'Royalties distribuídos'}
 assert.equal(comFotoReal({...base,id:'ext-logo',date:'2026-12-28T00:00:00Z',img:'https://www.gov.br/anp/logo.png'}),false)
 assert.equal(recente48({...base,id:'ext-velha',date:'2026-12-24T13:55:00Z'},now),false)
 assert.equal(recente48({...base,id:'ext-nova',date:'2026-12-28T22:58:00Z'},now),true)
 assert.equal(recente48({...base,id:'wp-1',date:'2026-01-01T00:00:00Z'},now),true)
})

import {relevanteCapa} from '../src/editorial.ts'
test('brasao/agenda/cultura fora da capa',()=>{
 assert.equal(fotoValida('https://www.gov.br/pgfn/agenda-de-autoridades/x/@@images/a.png'),false)
 assert.equal(fotoValida('https://www.gov.br/x/brasao-republica.png'),false)
 const b={cat:'financas',tag:'',intro:'',body:[],url:'https://example.com',pic:'bolsa',date:'2026-12-29T01:42:00Z'}
 assert.equal(relevanteCapa({...b,id:'ext-a',source:'PGFN',title:'Agenda de Fulano para 29/12/2026'}),false)
 assert.equal(relevanteCapa({...b,id:'ext-c',cat:'economia',source:'Ministério da Cultura',title:'Lei Rouanet aos 35 anos'}),false)
 assert.equal(relevanteCapa({...b,id:'ext-s',cat:'politica',source:'Agência Senado',title:'Salário mínimo será de R$ 1.743 em 2027'}),true)
})

test('infografico mesma campanha nao duplica e intelligence fora',()=>{
 const base={cat:'economia',tag:'',intro:'',body:[],source:'Ministério das Cidades',url:'https://example.com',pic:'casa',date:'2026-12-28T12:00:00Z'}
 const a={...base,id:'ext-c1',title:'Nova pintura, novo telhado: ano novo de casa nova',img:'https://www.gov.br/cidades/pt-br/assuntos/noticias-1/noticia-mcid-n-2489/whatsapp-image-2026-12-23-at-15-18-22-1.jpeg/@@images/07a8ea7f-7acb-43e6-a656-24bf6d53150b.jpeg'}
 const b={...base,id:'ext-c2',title:'Nordeste soma contratos do Reforma Casa Brasil',img:'https://www.gov.br/cidades/pt-br/assuntos/noticias-1/noticia-mcid-n-2490/whatsapp-image-2026-12-23-at-17-34-09.jpeg/@@images/cc25f925-1acb-408a-a2d9-a47c63b4a07b.jpeg'}
 const c={...base,id:'ext-c3',title:'Outra foto real diferente',img:'https://www.gov.br/cidades/foto-obra-entrega-moradias.jpg'}
 assert.deepEqual(dedupeImages([a,b,c]).map(n=>n.id),['ext-c1','ext-c3'])
})

test('print 23:59 boletim generico e fora de financas fora da capa',()=>{
 const b={cat:'mercados',tag:'Boletim automático',intro:'',body:[],url:'https://example.com',pic:'dolar',date:'2026-12-29T02:59:00Z',source:'ExchangeRate-API'}
 assert.equal(relevanteCapa({...b,id:'wp-boletim',title:'Dólar a R$ 5,6668 e euro a R$ 6,0515'}),false)
 assert.equal(relevanteCapa({...b,id:'ext-m',cat:'negocios',tag:'',source:'Ciência e Tecnologia',title:'Política de Mulheres'}),false)
 assert.equal(relevanteCapa({...b,id:'ext-u',cat:'negocios',tag:'',source:'Ministério da Agricultura',title:'Mapa publica preços mínimos da uva industrial e do suco de uva integral'}),false)
 assert.equal(relevanteCapa({...b,id:'ext-d',tag:'',source:'Agência Brasil',title:'Dólar fecha a R$ 5,65 e acumula queda'}),true)
})

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Portal from '../src/portal'
import { curate } from '../src/editorial'
import { snapshot } from '../src/market'

test('Capa sem notícias externas não perde navegação e ferramentas', () => {
  const html = renderToStaticMarkup(createElement(Portal, {
    path: [], initial: {profile: emptyProfile(), mode:'device', now:Date.now(),
      edition: {...snapshot, news:[]}}
  }))
  assert.match(html,/Sem novos destaques/)
  assert.match(html,/Juros compostos/)
})
test('Uma URL inválida não interrompe a curadoria', () => {
  assert.deepEqual(curate([{...articles[0],url:'invalida'}]),[])
})
test('Sem foto real não posta em lista: externa sem foto fora, própria fica', () => {
  const profile = emptyProfile()
  const base = {...articles[0],feature:false,status:'publicada' as const,date:'2025-02-01T00:00:00Z'}
  for (const id of ['wp-teste1','wp-teste2','ext-teste3']){
    profile.posts[id]={...base,id,title:'Teste de leitura '+id,img:undefined}
    profile.saved[id]=true
  }
  const html=renderToStaticMarkup(createElement(Portal,{
    path:['salvos'],initial:{profile,mode:'device',now:Date.now()}
  }))
  assert.ok(html.includes('Teste de leitura wp-teste1'))
  assert.ok(!html.includes('Teste de leitura ext-teste3'))
})


import {ehLixo} from '../src/editorial.ts'
test('lixo FAQ/Cemaden/contrato fora, pergunta de redação fica, destaque novo primeiro',()=>{
 assert.equal(ehLixo('E se eu tiver dúvidas durante o processo?','https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/habitacao/programa-minha-casa-minha-vida-compra-assistida/6-depois-da-mudanca/e-se-eu-tiver-duvidas'),true)
 assert.equal(ehLixo('30/12/2026 - Previsão de riscos geo-hidrológicos','https://www.gov.br/cemaden/pt-br/assuntos/riscos-geo-hidrologicos/30-12-2026-previsao-de-riscos-geo-hidrologicos-1'),true)
 assert.equal(ehLixo('CONTRATO Nº 100/2026 - AQUISIÇÃO DE BENS','https://www.gov.br/agricultura/pt-br/acesso-a-informacao/licitacoes-e-contratos/contratos/x'),true)
 assert.equal(ehLixo('O que muda no Imposto de Renda em 2027?','https://agenciabrasil.ebc.com.br/economia/noticia/2026-12/o-que-muda'),false)
 assert.equal(ehLixo('Alerta de risco muito alto de deslizamento no litoral','https://www.gov.br/cemaden/pt-br/assuntos/noticias/alerta'),false)
 const t0=Date.parse('2026-12-30T12:00:00Z')
 const mk=(id:string,min:number,title:string,cat='economia')=>({...articles[0],id,cat,title,source:'Agência Brasil',url:'https://agenciabrasil.ebc.com.br/economia/noticia/'+id,img:'https://agenciabrasil.ebc.com.br/foto-'+id+'.jpg',date:new Date(t0-min*60000).toISOString()})
 const view=frontPage([mk('ext-velha',93,'Abono salarial: prazo para saque termina nesta quarta-feira','financas'),mk('ext-nova',54,'LCI e LCA passam a pagar IR de 5% em 2027; veja o que muda')],t0)
 assert.equal(view.lead?.id,'ext-nova')
})
