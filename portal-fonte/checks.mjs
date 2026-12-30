import { readdir, readFile, access } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { join } from 'node:path'
const pages = (await readdir('dist')).filter((n) => n.endsWith('.html') && n !== 'jornal.html' && n !== 'offline.html' && n !== '404.html')
// 404 útil permanente: redirect de rota antiga, busca e últimas notícias.
const nf = await readFile('dist/404.html', 'utf8')
assert.ok(nf.includes("'/'+m[1]+'--'+m[2]+'.html'"), '404 redireciona /noticia/<id>')
assert.ok(nf.includes('action="/busca.html"') && nf.includes("fetch('/edicao.json')"), '404 tem busca e últimas')
assert.ok(nf.includes('noindex'), '404 nao indexa')
assert.ok(pages.includes('index.html'))
// Search Console: pagina noindex nao pode ter canonical (contradicao);
// capa indexavel com canonical proprio.
const noticiaAntiga = await readFile('dist/noticia.html', 'utf8')
assert.ok(noticiaAntiga.includes('content="noindex,follow"'), 'noticia.html antiga noindex,follow')
assert.ok(!noticiaAntiga.includes('rel="canonical"'), 'noticia.html antiga sem canonical')
const capa = await readFile('dist/index.html', 'utf8')
assert.ok(!capa.includes('content="noindex'), 'capa nao pode ser noindex')
assert.ok(capa.includes('<link rel="canonical" href="https://worthpeak.com.br/">'), 'capa canonical proprio')
const refs = new Set(['inter.woff2', 'portal.js', 'estilos.css'])
let count = 0
for (const name of pages) {
  const html = await readFile(join('dist', name), 'utf8')
  assert.ok(html.includes('id="portal"'))
  assert.equal((html.match(/class="spark"/g) || []).length, 5)
  for (const [, kind, value] of html.matchAll(
    /class="(up|down|flat)"><svg class="spark".*?<small>([^<]+)<\/small>/g,
  )) {
    assert.equal(kind, value.startsWith('+') ? 'up' : value.startsWith('-') ? 'down' : 'flat')
    count++
  }
  for (const [, ref] of html.matchAll(/(?:src|href|action)="([^"]+)"/g)) {
    if (/^(#|https:\/\/|data:)/.test(ref)) continue
    assert.ok(ref.startsWith('./'), name + ' tem um caminho que depende da raiz do domínio ' + ref)
    refs.add(ref.split(/[?#]/)[0])
  }
}
assert.equal(count, 5 * pages.length)
for (const file of refs) await access(join('dist', file))
const css = await readFile('dist/estilos.css', 'utf8')
assert.ok(!css.includes('grayscale'))
assert.match(css, /\.tick \.up\{color:#007a49\}/)
assert.match(css, /\.tick \.down\{color:#c92b38\}/)
console.log(
  pages.length +
    ' páginas, ' +
    count +
    ' indicadores e ' +
    refs.size +
    ' destinos internos verificados.',
)

for (const page of pages.filter(p=>p.startsWith('noticia--'))) {
  const html=await readFile(join('dist',page),'utf8')
  const data=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])
  assert.equal(data['@type'],'NewsArticle')
  assert.equal(data.url,'https://worthpeak.com.br/'+page)
  assert.equal(data.author.url,'https://worthpeak.com.br/sobre.html')
  assert.ok(data.articleSection && data.isAccessibleForFree)
  assert.ok(!html.includes('content="noindex"'),page+' permalink nao pode ser noindex')
  assert.ok(html.includes('<link rel="canonical" href="https://worthpeak.com.br/'+page+'">'),page+' canonical proprio')
  assert.ok(html.includes('rel="preload" href="./inter.woff2"'),page+' preload fonte')
  await access(join('dist',new URL(data.publisher.logo.url).pathname))
}
