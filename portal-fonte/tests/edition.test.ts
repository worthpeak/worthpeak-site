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
test('Capa prioriza finanças recentes sem exigir foto e diversifica fontes',()=>{
 const make=(n:number,source:string,title:string)=>({...articles[0],id:'ext-'+n,source,title,cat:'financas',date:new Date(1800000000000-n*60000).toISOString()})
 const a=make(1,'A','Mudanças no INSS')
 const b={...make(2,'A','Crédito bancário'),img:'https://www.gov.br/a.jpg'}
 const c=make(3,'B','Nova regra fiscal')
 const d=make(0,'C','Chuvas deixam mortes')
 const view=frontPage([b,c,d,a])
 assert.equal(view.lead,a)
 assert.deepEqual(view.wire,[c,b])
 assert.deepEqual(view.latest,[b,c])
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
import {dedupeImages} from '../src/editorial.ts'
test('dedupe global da capa: foto não repete entre seções',()=>{
 const base={cat:'mercados',tag:'Mercados',intro:'',body:[],source:'Fonte',url:'https://example.com',date:'2026-12-28T00:00:00Z'}
 const mercados={...base,id:'m1',title:'BC divulga estatísticas monetárias e de crédito',pic:'celular'}
 const story={...base,id:'s1',title:'Por que o valor da compra no cartão difere do dólar da notícia?',pic:'celular'}
 const real={...base,id:'r1',title:'Dólar fecha em queda',pic:'dolar',img:'https://www.gov.br/foto.jpg'}
 const realDup={...base,id:'r2',title:'Câmbio recua na semana',pic:'dolar',img:'https://www.gov.br/foto.jpg'}
 const cover=dedupeImages([mercados,story,real,realDup])
 const keys=cover.map(n=>n.img||n.pic)
 assert.equal(new Set(keys).size,keys.length)
 assert.equal(cover[0].pic,'celular')
 assert.notEqual(cover[1].pic,'celular')
 assert.equal(illustration(cover[1]),cover[1].pic)
 assert.equal(cover[2].img,'https://www.gov.br/foto.jpg')
 assert.equal(cover[3].img,undefined)
})
