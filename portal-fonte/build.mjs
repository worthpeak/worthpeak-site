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
const cfg=JSON.parse(await readFile('crescimento.json','utf8'))
const ads=cfg.adsense
if(ads&&!/^ca-pub-\d{16}$/.test(ads))throw Error('AdSense inválido')
if(cfg.searchConsole&&!/^[A-Za-z0-9_-]+$/.test(cfg.searchConsole))throw Error('Verificação inválida')
if(cfg.audiencia&&!cfg.audiencia.startsWith('https://'))throw Error('URL de audiência inválida')
const absolute=r=>new URL(r?pageUrl('/'+r):'/', 'https://worthpeak.com.br/').href
const routes = { anuncie:'Anuncie na WorthPeak', painel:'Painel de mercado',
  status:'Status das atualizações', contato:'Contato e correções', termos:'Termos de uso', privacidade:'Privacidade',
  '': 'WorthPeak | Economia, mercados e investimentos',
  ...sections,
  ultimas: 'Últimas notícias',
  destaques: 'Em alta',
  ferramentas: 'Ferramentas',
  cotacoes: 'Cotações',
  'cotacoes/btc': 'Bitcoin em reais',
  'cotacoes/eth': 'Ethereum em reais',
  carteira: 'Minha carteira',
  indicadores: 'Indicadores econômicos do Banco Central',
  salvos: 'Matérias salvas',
  redacao: 'Redação pessoal',
  sobre: 'Sobre a WorthPeak',
  busca: 'Pesquisar',
  noticia: 'Notícia', 'cotacoes/sol':'Solana', 'cotacoes/xrp':'XRP', 'cotacoes/mglu3':'Magazine Luiza',
  'ferramentas/juros': 'Juros compostos',
  'ferramentas/inflacao': 'Retorno real e inflação',
  'ferramentas/aposentadoria': 'Aposentadoria',
  'ferramentas/reserva': 'Reserva de emergência',
  'ferramentas/cambio': 'Conversor de moedas',
}
const seedNews=(JSON.parse(await readFile('public/edicao.json','utf8').catch(()=>'{"news":[]}')).news||[]).filter(n=>n&&typeof n.id==='string'&&typeof n.title==='string')
const todas=[...articles,...seedNews.filter(n=>!articles.some(a=>a.id===n.id))]
for (const a of todas) routes['noticia/' + a.id] = a.title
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
const vJs = 'wp-' + await versao('portal.js')
const vCss = await versao('estilos.css')
const builtAt = Date.now()
for (const [route, label] of Object.entries(routes)) {
  const path = route.split('/').filter(Boolean)
  const a = path[0] === 'noticia' && todas.find((n) => n.id === path[1])
  const name = route ? label + ' | WorthPeak' : label
  const description =
    a?.intro ||
    (route==='anuncie'?'Conheça os formatos de publicidade e solicite uma proposta para sua marca na WorthPeak.':route?label+' na WorthPeak. Consulte informações de economia, finanças e mercados.':'Notícias de economia, indicadores de mercado e ferramentas para cuidar do seu dinheiro.')
  const privatePage = ['redacao', 'busca', 'salvos', 'carteira', 'noticia'].includes(route)
  const html = renderToString(
    createElement(Portal, {
      path,
      initial: { mode: 'device', profile: emptyProfile(), now: builtAt },
    }),
  )
  const doc = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<link rel="preload" href="./inter.woff2" as="font" type="font/woff2" crossorigin><link rel="preconnect" href="https://flppihmxqirwrfoxxkrw.supabase.co"><link rel="preconnect" href="https://data-api.binance.vision"><link rel="manifest" href="./wp.webmanifest"><meta name="theme-color" content="#090a0c">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'${ads?' https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com':''}; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://www.gov.br https://*.ebc.com.br https://www.camara.leg.br https://www12.senado.leg.br https://agenciasebrae.com.br https://www.bcb.gov.br https://conteudo.cvm.gov.br https://www.cvm.gov.br https://agenciadenoticias.ibge.gov.br https://www.ipea.gov.br https://news.un.org https://www.ecb.europa.eu https://www.federalreserve.gov https://www.sec.gov https://www.bis.org https://www.bankofengland.co.uk https://www.boj.or.jp https://www.bankofcanada.ca https://www.wto.org https://www.who.int https://ec.europa.eu https://www.bea.gov https://www.cftc.gov https://www.portaldocomercio.org.br https://www.sba.gov https://www.gao.gov https://www.gov.uk; font-src 'self'; connect-src 'self' https://flppihmxqirwrfoxxkrw.supabase.co https://data-api.binance.vision https://economia.awesomeapi.com.br https://olinda.bcb.gov.br https://api.bcb.gov.br https://open.er-api.com wss://stream.binance.com:9443; frame-src https://googleads.g.doubleclick.net; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self' https://flppihmxqirwrfoxxkrw.supabase.co">
<title>${esc(name)}</title>
<link rel="alternate" type="application/rss+xml" title="WorthPeak" href="./feed.xml">
<meta property="og:description" content="${esc(description)}">
<meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="WorthPeak">
${a?'<meta property="article:published_time" content="'+a.date+'">':''}
${!route&&cfg.searchConsole?'<meta name="google-site-verification" content="'+cfg.searchConsole+'">':''}
${ads&&((!route&&cfg.home)||(a&&cfg.article))?'<script async crossorigin="anonymous" src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+ads+'"></script>':''}
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(name)}">
<meta property="og:type" content="${a ? 'article' : 'website'}">
${privatePage ? '<meta name="robots" content="noindex,follow">' : '<meta name="robots" content="max-image-preview:large">'}
${privatePage ? '' : '<link rel="canonical" href="' + absolute(route) + '">'}<!-- pagina noindex sem canonical: os dois juntos contradizem no Search Console (noticia.html?id= antigo); permalink noticia--<id>.html e o indexavel --><meta property="og:url" content="${absolute(route)}"><meta property="og:image" content="${a?.img || 'https://worthpeak.com.br/img/'+(a?.pic || 'bolsa')+'.webp'}"><meta property="og:image:alt" content="${esc(a?.title||name)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(name)}"><meta name="twitter:description" content="${esc(description)}"><link rel="icon" href="./favicon-wp.ico?v=cervo" sizes="any"><link rel="icon" type="image/png" sizes="32x32" href="./favicon-wp-32.png?v=cervo"><link rel="icon" type="image/png" sizes="192x192" href="./favicon-wp-192.png?v=cervo"><link rel="apple-touch-icon" href="./apple-touch-icon-wp.png?v=cervo">
${!a && !route ? '<script type="application/ld+json">' + JSON.stringify({'@context':'https://schema.org','@type':'NewsMediaOrganization',name:'WorthPeak',url:'https://worthpeak.com.br/',logo:'https://worthpeak.com.br/favicon-wp-192.png',description:'Portal brasileiro de notícias de economia, mercados e investimentos.'}) + '</script>' : ''}
${a ? '<script type="application/ld+json">' + JSON.stringify({'@context':'https://schema.org','@type':'NewsArticle',image:[a.img||'https://worthpeak.com.br/img/'+a.pic+'.webp'],inLanguage:'pt-BR',headline:a.title,articleSection:sections[a.cat],url:absolute(route),isAccessibleForFree:true,description:a.intro,datePublished:a.date,dateModified:a.date,author:{'@type':'Organization',name:'WorthPeak',url:absolute('sobre')},publisher:{'@type':'Organization',name:'WorthPeak',url:absolute(''),logo:{'@type':'ImageObject',url:'https://worthpeak.com.br/favicon-wp-512.png'}},mainEntityOfPage:absolute(route)}).replaceAll('<','\\u003c') + '</script>' : ''}
<link rel="stylesheet" href="./estilos.css?v=${vCss}">
<script defer src="./portal.js?v=${vJs}"></script>
</head>
<body><div id="portal" data-built="${builtAt}" data-route="${esc(route)}">${html}</div></body>
</html>`
  await writeFile('dist/' + pageUrl('/' + route), doc)
}
console.log(Object.keys(routes).length + ' páginas geradas em dist/.')

const publicas = Object.keys(routes).filter((r) => !['redacao','busca','salvos','carteira','noticia'].includes(r))
await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + publicas.map((r) => '<url><loc>' + absolute(r) + '</loc></url>').join('\n') + '\n</urlset>\n')
const recentes = todas.filter((a,i,arr) => arr.findIndex(b=>b.id===a.id)===i && !/dispensa de licita|licita[çc][ãa]o n|mortes em decorr|^agenda de\b/i.test(a.title) && Date.parse(a.date)<=Date.now() && Date.now() - Date.parse(a.date) < 2*86400000).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,100)
await writeFile('dist/sitemap-noticias.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n' + recentes.map((a) => '<url><loc>' + absolute('noticia/' + a.id) + '</loc><news:news><news:publication><news:name>WorthPeak</news:name><news:language>pt</news:language></news:publication><news:publication_date>' + a.date + '</news:publication_date><news:title>' + esc(a.title) + '</news:title></news:news></url>').join('\n') + '\n</urlset>\n')
await writeFile('dist/robots.txt', 'User-agent: *\nAllow: /\nDisallow: /portal-fonte/\nDisallow: /automacao/\nSitemap: https://worthpeak.com.br/sitemap.xml\nSitemap: https://worthpeak.com.br/sitemap-noticias.xml\n')
if(ads)await writeFile('dist/ads.txt','google.com, '+ads.slice(3)+', DIRECT, f08c47fec0942fa0\n')
const posts=[...recentes,...articles].filter((a,i,arr)=>arr.findIndex(b=>b.id===a.id)===i&&Date.parse(a.date)<=Date.now()).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).map(a=>({title:a.title,url:absolute('noticia/'+a.id),date:a.date,summary:a.intro}))
await writeFile('dist/feed.xml','<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>WorthPeak</title><link>https://worthpeak.com.br/</link><description>Economia e mercados</description><language>pt-BR</language>'+posts.map(p=>'<item><title>'+esc(p.title)+'</title><link>'+p.url+'</link><guid>'+p.url+'</guid><pubDate>'+new Date(p.date).toUTCString()+'</pubDate><description>'+esc(p.summary)+'</description></item>').join('')+'</channel></rss>')
await writeFile('dist/social.json',JSON.stringify(posts.filter(p=>!p.url.includes('noticia--giro-'))))
