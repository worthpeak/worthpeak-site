// Gera HTML por rota e um único JS compartilhado. Não requer servidor de aplicação.
import { build } from 'esbuild'
import { cp, writeFile, mkdir, rm, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { register } from 'tsx/esm/api'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
process.env.NODE_ENV = 'production'
register()
const { createElement } = await import('react')
const { renderToString } = await import('react-dom/server')
const { default: Portal } = await import('./src/portal.tsx')
const { articles, sections } = await import('./src/news.ts')
const { assets } = await import('./src/quotes.ts')
const { emptyProfile } = await import('./src/profile.ts')
const { pageUrl } = await import('./src/urls.ts')
const routes = {
  '': 'WorthPeak | Economia, mercados e investimentos',
  ...sections,
  ultimas: 'Últimas notícias',
  destaques: 'Em alta',
  ferramentas: 'Ferramentas',
  cotacoes: 'Cotações',
  'cotacoes/btc': 'Bitcoin em reais',
  'cotacoes/eth': 'Ethereum em reais',
  carteira: 'Minha carteira',
  salvos: 'Matérias salvas',
  redacao: 'Redação pessoal',
  sobre: 'Sobre a WorthPeak',
  busca: 'Pesquisar',
  noticia: 'Minha edição',
  'ferramentas/juros': 'Juros compostos',
  'ferramentas/reserva': 'Reserva de emergência',
  'ferramentas/cambio': 'Conversor de moedas',
}
for (const a of articles) routes['noticia/' + a.id] = a.title
for (const a of assets) routes['cotacoes/' + a.code] = a.title
const esc = (text) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
await rm('dist', { recursive: true, force: true })
await mkdir('dist')
await cp('public', 'dist', { recursive: true })
await cp('src/globals.css', 'dist/estilos.css')
await build({
  entryPoints: ['src/browser.tsx'],
  outfile: 'dist/portal.js',
  bundle: true,
  target: ['es2022'],
  format: 'iife',
  jsx: 'automatic',
  minify: true,
  charset: 'utf8',
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'eof',
})
// Versão por conteúdo: navegador com portal.js/estilos.css antigos em cache
// (max-age de horas no GitHub Pages) não pode hidratar HTML novo com JS velho,
// senão matéria nova aparece como 'Matéria indisponível'.
const versao = async (arquivo) =>
  createHash('sha256').update(await readFile('dist/' + arquivo)).digest('hex').slice(0, 10)
const vJs = await versao('portal.js')
const vCss = await versao('estilos.css')
for (const [route, label] of Object.entries(routes)) {
  const path = route.split('/').filter(Boolean)
  const a = path[0] === 'noticia' && articles.find((n) => n.id === path[1])
  const name = route ? label + ' | WorthPeak' : label
  const description =
    a?.intro ||
    'Notícias de economia, indicadores de mercado e ferramentas para cuidar do seu dinheiro.'
  const privatePage = ['redacao', 'busca', 'salvos', 'carteira', 'noticia'].includes(route)
  const html = renderToString(
    createElement(Portal, {
      path,
      initial: { mode: 'device', profile: emptyProfile(), now: Date.now() },
    }),
  )
  const doc = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(name)}">
<meta property="og:type" content="${a ? 'article' : 'website'}">
${privatePage ? '<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="https://worthpeak.com.br/${route ? pageUrl('/' + route) : ''}"><meta property="og:url" content="https://worthpeak.com.br/${route ? pageUrl('/' + route) : ''}"><meta property="og:image" content="https://worthpeak.com.br/img/${a?.pic || 'bolsa'}.webp"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="./favicon-wp.ico" sizes="any"><link rel="icon" type="image/png" sizes="32x32" href="./favicon-wp-32.png"><link rel="icon" type="image/png" sizes="192x192" href="./favicon-wp-192.png"><link rel="apple-touch-icon" href="./apple-touch-icon-wp.png">
${!a && !route ? '<script type="application/ld+json">' + JSON.stringify({'@context':'https://schema.org','@type':'NewsMediaOrganization',name:'WorthPeak',url:'https://worthpeak.com.br/',logo:'https://worthpeak.com.br/favicon-wp-192.png',description:'Portal brasileiro de notícias de economia, mercados e investimentos.'}) + '</script>' : ''}
${a ? '<script type="application/ld+json">' + JSON.stringify({'@context':'https://schema.org','@type':'NewsArticle',headline:a.title,description:a.intro,datePublished:a.date,author:{'@type':'Organization',name:a.source||'WorthPeak'},publisher:{'@type':'Organization',name:'WorthPeak'},mainEntityOfPage:'https://worthpeak.com.br/'+pageUrl('/'+route)}).replaceAll('<','\\u003c') + '</script>' : ''}
<link rel="stylesheet" href="./estilos.css?v=${vCss}">
<script defer src="./portal.js?v=${vJs}"></script>
</head>
<body><div id="portal" data-route="${esc(route)}">${html}</div></body>
</html>`
  await writeFile('dist/' + pageUrl('/' + route), doc)
}
console.log(Object.keys(routes).length + ' páginas geradas em dist/.')

const publicas = Object.keys(routes).filter((r) => !['redacao','busca','salvos','carteira','noticia'].includes(r))
await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + publicas.map((r) => '<url><loc>https://worthpeak.com.br/' + (r ? pageUrl('/' + r) : '') + '</loc></url>').join('\n') + '\n</urlset>\n')
const recentes = articles.filter((a) => Date.now() - Date.parse(a.date) < 2*86400000)
await writeFile('dist/sitemap-noticias.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n' + recentes.map((a) => '<url><loc>https://worthpeak.com.br/' + pageUrl('/noticia/' + a.id) + '</loc><news:news><news:publication><news:name>WorthPeak</news:name><news:language>pt</news:language></news:publication><news:publication_date>' + a.date + '</news:publication_date><news:title>' + esc(a.title) + '</news:title></news:news></url>').join('\n') + '\n</urlset>\n')
await writeFile('dist/robots.txt', 'User-agent: *\nAllow: /\nDisallow: /app/\nDisallow: /plataforma/\nDisallow: /portal-fonte/\nDisallow: /automacao/\nSitemap: https://worthpeak.com.br/sitemap.xml\nSitemap: https://worthpeak.com.br/sitemap-noticias.xml\n')
