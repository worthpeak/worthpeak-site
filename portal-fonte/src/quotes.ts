import { gerado } from './gerado'
// Amostra fechada de dezembro de 2026. Cotações de venda, ações em reais e Ibovespa em pontos.
const rowsOriginais = [
  [1, 174631.18, 5.5865, 6.0677, 41.79, 57.09, 42.34, 15.42, 15.79],
  [2, 172625.31, 5.5873, 6.0552, 41.81, 57.25, 41.34, 14.92, 15.9],
  [3, 170703.08, 5.6864, 6.1498, 41.39, 57.75, 40.65, 14.55, 15.97],
  [4, 170284.48, 5.7084, 6.1826, 41.78, 58.4, 40.81, 14.34, 16.24],
  [7, 168866.78, 5.6914, 6.1886, 42.18, 58.31, 39.79, 14.05, 16.24],
  [8, 167726.17, 5.7246, 6.2191, 40.59, 58.6, 39.14, 14, 16.22],
  [9, 168112.33, 5.6867, 6.1858, 41.18, 58.23, 38.87, 14.13, 15.91],
  [10, 165566.43, 5.782, 6.2247, 41.42, 57.33, 38.58, 13.8, 15.59],
  [11, 165174.38, 5.7506, 6.2006, 39.79, 57.99, 38.8, 13.77, 15.51],
  [14, 163550.43, 5.7739, 6.2035, 39.55, 55.48, 38.34, 13.61, 15.54],
  [15, 162465.66, 5.7724, 6.2182, 39.04, 55.2, 37.61, 13.49, 15.57],
  [16, 163610, 5.7774, 6.1614, 38.91, 54.59, 37.97, 13.81, 15.51],
  [17, 165026.19, 5.6781, 6.0909, 40.09, 55.1, 38.31, 14.1, 15.33],
  [18, 165061.41, 5.6603, 6.0475, 40.69, 55.02, 38.39, 14.2, 14.88],
  [21, 167388.4, 5.6565, 6.0529, 41.57, 55.75, 39.17, 14.2, 15.04],
  [22, 165944.87, 5.6534, 6.0513, 40.8, 54.94, 38.86, 14.06, 14.89],
  [23, 166987.43, 5.6476, 6.0276, 41.04, 55.1, 39.23, 14.22, 14.99],
]
export const rows: number[][] = gerado?.cotacoes ? gerado.cotacoes.rows.map((r) => [...r]) : rowsOriginais
export const cotacoesEm: string | null = gerado?.cotacoes ? gerado.cotacoes.quando : null
export const indicadores = gerado ? gerado.indicadores : null
export const sourceDay = (day: number) =>
  'https://economia.uol.com.br/noticias/estadao-conteudo/2026/12/' +
  String(day).padStart(2, '0') +
  '/fechamento-do-mercado-' +
  (day === 23 ? 'finaneiro' : 'financeiro') +
  '.amp.htm'
export const assets = [
  'Ibovespa',
  'Dólar',
  'Euro',
  'PETR4',
  'VALE3',
  'ITUB4',
  'BBDC4',
  'ABEV3',
].map((name, i) => {
  const series = rows.map((a) => a[i + 1]),
    price = series[series.length - 1]
  return {
    name,
    code: ['ibov', 'usd', 'eur', 'petr4', 'vale3', 'itub4', 'bbdc4', 'abev3'][i],
    title: [
      'Índice Bovespa',
      'Dólar comercial',
      'Euro comercial',
      'Petrobras PN',
      'Vale ON',
      'Itaú Unibanco PN',
      'Bradesco PN',
      'Ambev ON',
    ][i],
    series,
    price,
    change: (price / series[series.length - 2] - 1) * 100,
    i,
  }
})
export type Asset = (typeof assets)[number]
export const fmt = (num: number, k = 2) =>
  num.toLocaleString('pt-BR', { minimumFractionDigits: k, maximumFractionDigits: k })
export const brl = (num: number) => 'R$ ' + fmt(num)
export const priceText = (i: number, p: number, short = false) =>
  i === 0 ? fmt(p, short ? 0 : 2) : i < 3 ? 'R$ ' + fmt(p, short ? 2 : 4) : brl(p)
export const perc = (d: number) => (d > 0 ? '+' : '') + fmt(d) + '%'
