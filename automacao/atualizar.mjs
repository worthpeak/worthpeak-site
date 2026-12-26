// Automação WorthPeak: busca notícia oficial + cotação real e gera portal-fonte/src/gerado.ts
// Sem chave paga. Fonte que falha = mantém a última edição válida (não inventa nada).
import { writeFile, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const UA = { 'user-agent': 'Mozilla/5.0 (compatible; WorthPeakBot/1.0; +https://worthpeak.com.br)' }
const erros = []
const get = async (url, ms = 20000) => {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(ms), redirect: 'follow' })
  if (!r.ok) throw new Error(url + ' HTTP ' + r.status)
  return r.text()
}
const strip = (s = '') =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
const tag = (xml, name) => {
  const m = xml.match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + name + '>', 'i'))
  return m ? strip(m[1]) : ''
}
const slug = (s) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)

const FONTES = [
  { nome: 'Agência de Notícias IBGE', url: 'https://agenciadenoticias.ibge.gov.br/agencia-rss', cat: 'economia', tag: 'IBGE' },
  { nome: 'MDIC • gov.br', url: 'https://www.gov.br/mdic/pt-br/assuntos/noticias/RSS', cat: 'negocios', tag: 'Indústria e comércio' },
  { nome: 'Receita Federal • gov.br', url: 'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/RSS', cat: 'economia', tag: 'Receita Federal' },
  { nome: 'Agência Brasil • Economia', url: 'https://agenciabrasil.ebc.com.br/rss/economia/feed.xml', cat: 'economia', tag: 'Agência Brasil' },
  { nome: 'Federal Reserve', url: 'https://www.federalreserve.gov/feeds/press_all.xml', cat: 'mundo', tag: 'Federal Reserve' },
  { nome: 'Banco Central Europeu', url: 'https://www.ecb.europa.eu/rss/press.html', cat: 'mundo', tag: 'Banco Central Europeu' },
]
const fotoPorTema = (t) => {
  t = t.toLowerCase()
  if (/bitcoin|cripto/.test(t)) return 'bitcoin'
  if (/dólar|dolar|câmbio|cambio|euro/.test(t)) return 'dolar'
  if (/petro|petróleo|petroleo/.test(t)) return 'petroleo'
  if (/infla|ipca|preço|preco|alimento/.test(t)) return 'compras'
  if (/varejo|comércio|comercio|venda/.test(t)) return 'varejo'
  if (/congresso|orçamento|orcamento|governo/.test(t)) return 'congresso'
  if (/nova york|wall|fed|europeu|ecb|mundial/.test(t)) return 'ny'
  if (/imóvel|imovel|casa|habita/.test(t)) return 'casa'
  return 'bolsa'
}
const catPorTema = (t, padrao) => {
  t = t.toLowerCase()
  if (/bitcoin|cripto/.test(t)) return 'cripto'
  if (/bolsa|ibovespa|ação|ações|mercado financeiro/.test(t)) return 'mercados'
  if (/infla|ipca|pib|emprego|desemprego|pnad|indústria|industria|produção|producao/.test(t)) return 'economia'
  return padrao
}

async function noticias() {
  const itens = []
  for (const f of FONTES) {
    try {
      const xml = await get(f.url)
      const blocos = xml.split(/<item[\s>]/i).slice(1)
      let n = 0
      for (const b of blocos) {
        const title = tag(b, 'title')
        let link = tag(b, 'link')
        if (!link) {
          const m = b.match(/<link[^>]*href="([^"]+)"/i)
          link = m ? m[1] : ''
        }
        const desc = tag(b, 'description')
        const dataRaw = tag(b, 'pubDate') || tag(b, 'dc:date') || tag(b, 'date')
        const data = dataRaw ? new Date(dataRaw) : null
        if (!title || title.length < 25 || !link || !data || isNaN(data)) continue
        if (Date.now() - data.getTime() > 7 * 864e5) continue
        const img = (b.match(/<media:content[^>]*url="([^"]+)"/i) || b.match(/<enclosure[^>]*url="([^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/i) || [])[1]
        const intro = (desc || title).slice(0, 280)
        itens.push({
          id: slug(title) + '-' + createHash('sha1').update(link).digest('hex').slice(0, 6),
          cat: catPorTema(title + ' ' + desc, f.cat),
          tag: f.tag,
          title,
          intro,
          pic: img && /^https:\/\//.test(img) ? img : fotoPorTema(title),
          body: [
            intro,
            'Esta é uma notícia de fonte oficial, resumida pela WorthPeak a partir do comunicado original. Os números e detalhes completos estão na publicação da fonte, indicada abaixo.',
            '#Leia na fonte',
            'Para conferir o texto integral, tabelas e metodologia, abra a matéria original em ' + f.nome + ' pelo link de fonte desta página.',
          ],
          source: f.nome,
          url: link,
          date: data.toISOString(),
        })
        if (++n >= 12) break
      }
      console.log(f.nome + ': ' + n + ' itens')
    } catch (e) {
      erros.push(f.nome + ': ' + e.message)
      console.log('ERRO ' + f.nome + ': ' + e.message)
    }
  }
  const vistos = new Set()
  const estrangeira = (a) => /Federal Reserve|Europeu/.test(a.source) ? 1 : 0
  return itens
    .sort((a, b) => estrangeira(a) - estrangeira(b) || b.date.localeCompare(a.date))
    .filter((a) => !vistos.has(a.url) && vistos.add(a.url))
    .slice(0, 24)
}

const ATIVOS = [
  ['^BVSP', 'Ibovespa'], ['USDBRL=X', 'Dólar'], ['EURBRL=X', 'Euro'],
  ['PETR4.SA', 'PETR4'], ['VALE3.SA', 'VALE3'], ['ITUB4.SA', 'ITUB4'],
  ['BBDC4.SA', 'BBDC4'], ['ABEV3.SA', 'ABEV3'],
]
async function serie(simbolo) {
  const txt = await get(
    'https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(simbolo) +
      '?range=1mo&interval=1d',
  )
  const r = JSON.parse(txt).chart.result[0]
  const ts = r.timestamp || []
  const closes = r.indicators.quote[0].close || []
  const pontos = ts
    .map((t, i) => [new Date(t * 1000).toISOString().slice(0, 10), closes[i]])
    .filter(([, v]) => typeof v === 'number' && v > 0)
  const preco = r.meta.regularMarketPrice
  const quando = new Date(r.meta.regularMarketTime * 1000).toISOString()
  if (preco > 0 && pontos.length) pontos[pontos.length - 1][1] = preco
  return { pontos, preco, quando }
}
async function cotacoes() {
  const series = []
  for (const [simbolo, nome] of ATIVOS) {
    try {
      series.push(await serie(simbolo))
      console.log(nome + ': ok')
    } catch (e) {
      erros.push(nome + ': ' + e.message)
      series.push(null)
    }
  }
  if (series.some((s) => !s)) return null
  const datas = series[0].pontos.map(([d]) => d)
  const rows = datas.map((d, i) => [
    Number(d.slice(8, 10)),
    ...series.map((s) => {
      const p = s.pontos.find(([pd]) => pd === d) || s.pontos[Math.min(i, s.pontos.length - 1)]
      return Math.round(p[1] * 10000) / 10000
    }),
  ])
  const quando = series.map((s) => s.quando).sort().at(-1)
  return { rows, quando }
}
async function indicadores() {
  const sgs = async (cod) => {
    const txt = await get('https://api.bcb.gov.br/dados/serie/bcdata.sgs.' + cod + '/dados/ultimos/1?formato=json')
    const v = JSON.parse(txt)[0]
    return v ? Number(v.valor.replace(',', '.')) : null
  }
  const out = {}
  for (const [nome, cod] of [['selic', 432], ['cdi', 4389], ['ipca12m', 13522]]) {
    try { out[nome] = await sgs(cod) } catch (e) { erros.push(nome + ': ' + e.message); out[nome] = null }
  }
  return out
}

const [news, quotes, ind] = await Promise.all([noticias(), cotacoes(), indicadores()])
const destino = new URL('../portal-fonte/src/gerado.ts', import.meta.url)
let anterior = ''
try { anterior = await readFile(destino, 'utf8') } catch {}
if (!news.length && !quotes) {
  console.log('Nenhuma fonte respondeu; mantendo a última edição válida.')
  if (!anterior) await writeFile(destino, 'export const gerado = null\n')
  process.exit(0)
}
const dados = {
  atualizadoEm: new Date().toISOString(),
  noticias: news,
  cotacoes: quotes,
  indicadores: ind,
  erros,
}
const conteudo =
  '// Gerado pela automação (GitHub Actions). Não editar à mão.\n' +
  'export const gerado = ' + JSON.stringify(dados, null, 1) + ' as const\n'
// Só muda o arquivo se notícia/cotação mudou (ignora o carimbo de hora na comparação)
const semHora = (s) => s.replace(/"atualizadoEm": "[^"]+"/, '')
if (anterior && semHora(anterior) === semHora(conteudo)) {
  console.log('Sem mudança de notícia/cotação; nada a publicar.')
  process.exit(0)
}
await writeFile(destino, conteudo)
console.log('gerado.ts atualizado: ' + news.length + ' notícias, cotações ' + (quotes ? 'ok' : 'falhou'))
