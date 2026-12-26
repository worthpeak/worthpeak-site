// Gera HTML por rota e um único JS compartilhado. Não requer servidor de aplicação.
import { build } from 'esbuild'
import { cp, writeFile, mkdir, rm } from 'node:fs/promises'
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
<link rel="canonical" href="https://worthpeak.com.br/${route ? pageUrl('/' + route) : ''}"><meta property="og:url" content="https://worthpeak.com.br/${route ? pageUrl('/' + route) : ''}"><meta property="og:image" content="https://worthpeak.com.br/img/bolsa.webp"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/favicon.ico">
<link rel="stylesheet" href="./estilos.css">
<script defer src="./portal.js"></script>
</head>
<body><div id="portal" data-route="${esc(route)}">${html}</div></body>
</html>`
  await writeFile('dist/' + pageUrl('/' + route), doc)
}
console.log(Object.keys(routes).length + ' páginas geradas em dist/.')

const publicas = Object.keys(routes).filter((r) => !['redacao','busca','salvos','carteira','noticia'].includes(r))
await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + publicas.map((r) => '<url><loc>https://worthpeak.com.br/' + (r ? pageUrl('/' + r) : '') + '</loc></url>').join('\n') + '\n</urlset>\n')
await writeFile('dist/robots.txt', 'User-agent: *\nAllow: /\nDisallow: /app/\nDisallow: /plataforma/\nDisallow: /portal-fonte/\nDisallow: /automacao/\nSitemap: https://worthpeak.com.br/sitemap.xml\n')
