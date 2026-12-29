// Indicadores oficiais do Banco Central (SGS + Focus/Olinda).
// Lógica pura e testável: nenhuma data futura, nenhum NaN, unidade explícita.
export type Ponto = { data: string; valor: number } // data ISO yyyy-mm-dd

const brParaIso = (s: unknown): string | null => {
  if (typeof s !== 'string') return null
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (!m) return null
  const iso = `${m[3]}-${m[2]}-${m[1]}`
  return Number.isFinite(Date.parse(iso + 'T12:00:00Z')) ? iso : null
}

// SGS devolve [{data:'dd/mm/aaaa', valor:'13.75'}]. A série 432 (meta Selic)
// vem datada até a próxima reunião do Copom: descartar futuro e ficar com o
// último valor vigente em `hoje`, nunca exibir data que ainda não chegou.
export function parseSgs(json: unknown, hoje: string): Ponto[] {
  if (!Array.isArray(json)) return []
  const out: Ponto[] = []
  for (const row of json as Record<string, unknown>[]) {
    const data = brParaIso(row?.data)
    const valor = Number(row?.valor)
    if (!data || data > hoje || !Number.isFinite(valor)) continue
    out.push({ data, valor })
  }
  out.sort((a, b) => a.data.localeCompare(b.data))
  return out.filter((p, i) => i === 0 || p.data !== out[i - 1].data)
}

// CDI/Selic diária vem em % ao dia útil. Anualizar é capitalizar 252 dias
// úteis, não multiplicar por 252 (erro clássico apontado na revisão).
export const anualizarDiaria = (pctDia: number): number | null =>
  Number.isFinite(pctDia) && pctDia > -100 ? (Math.pow(1 + pctDia / 100, 252) - 1) * 100 : null

// Juro real ex-post: (1+nominal)/(1+inflação)-1, nunca subtração direta.
export const juroReal = (nominalPct: number, inflacaoPct: number): number | null =>
  Number.isFinite(nominalPct) && Number.isFinite(inflacaoPct) && inflacaoPct > -100
    ? ((1 + nominalPct / 100) / (1 + inflacaoPct / 100) - 1) * 100
    : null

export const SERIES = [
  { code: 'selic', sgs: 432, nome: 'Selic meta', unidade: '% ao ano', dias: 400 },
  { code: 'cdi', sgs: 12, nome: 'CDI', unidade: '% ao dia útil', dias: 90 },
  { code: 'ipca', sgs: 433, nome: 'IPCA (mês)', unidade: '% no mês', dias: 400 },
  { code: 'ipca12', sgs: 13522, nome: 'IPCA 12 meses', unidade: '% em 12 meses', dias: 400 },
  { code: 'igpm', sgs: 189, nome: 'IGP-M (mês)', unidade: '% no mês', dias: 400 },
  { code: 'poupanca', sgs: 195, nome: 'Poupança', unidade: '% no período mensal', dias: 90 },
] as const

export function sgsUrl(sgs: number, hoje: string, dias: number): string {
  const fim = new Date(hoje + 'T12:00:00Z')
  const ini = new Date(fim.getTime() - dias * 86400000)
  const f = (d: Date) =>
    String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + d.getUTCFullYear()
  return `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${sgs}/dados?formato=json&dataInicial=${f(ini)}&dataFinal=${f(fim)}`
}

export type Focus = { indicador: string; data: string; referencia: string; mediana: number; respondentes: number }

// Olinda quebra com '+' no lugar de espaço no $filter: codificar com %20.
export function focusUrl(indicador: string, ano: number): string {
  const filtro = `Indicador eq '${indicador}' and DataReferencia eq '${ano}' and baseCalculo eq 0`
  const q = [
    ['$top', '1'],
    ['$orderby', 'Data desc'],
    ['$filter', filtro],
    ['$format', 'json'],
  ]
    .map(([k, v]) => k + '=' + encodeURIComponent(v))
    .join('&')
  return 'https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais?' + q
}

export function parseFocus(json: unknown, hoje: string): Focus | null {
  const v = (json as { value?: Record<string, unknown>[] })?.value?.[0]
  if (!v) return null
  const mediana = Number(v.Mediana)
  const data = typeof v.Data === 'string' ? v.Data.slice(0, 10) : ''
  if (!Number.isFinite(mediana) || !/^\d{4}-\d{2}-\d{2}$/.test(data) || data > hoje) return null
  return {
    indicador: String(v.Indicador || ''),
    data,
    referencia: String(v.DataReferencia || ''),
    mediana,
    respondentes: Number(v.numeroRespondentes) || 0,
  }
}

// Calendário oficial do Copom 2027 (Comunicado BCB nº 45.452, 23/06/2026):
// [primeiro dia, dia da decisão]. Ata sai na terça seguinte (regra do BCB).
export const COPOM_2027: [string, string][] = [
  ['2027-01-26', '2027-01-27'],
  ['2027-03-16', '2027-03-17'],
  ['2027-04-27', '2027-04-28'],
  ['2027-06-15', '2027-06-16'],
  ['2027-08-03', '2027-08-04'],
  ['2027-09-21', '2027-09-22'],
  ['2027-10-26', '2027-10-27'],
  ['2027-12-07', '2027-12-08'],
]
export const proximoCopom = (hoje: string) => COPOM_2027.find(([, decisao]) => decisao >= hoje) || null
export const diasAte = (hoje: string, alvo: string) =>
  Math.round((Date.parse(alvo + 'T12:00:00Z') - Date.parse(hoje + 'T12:00:00Z')) / 86400000)

// Mapa de calor: intensidade satura em ±5% pra um ativo extremo não apagar
// os demais; texto branco só quando o fundo está forte o bastante (contraste).
export function heatStyle(change: number): { background: string; color: string } {
  if (!Number.isFinite(change) || change === 0) return { background: 'transparent', color: 'inherit' }
  const t = Math.min(Math.abs(change) / 5, 1)
  const alpha = 0.12 + 0.73 * t
  const rgb = change > 0 ? '0,122,73' : '201,43,56'
  return { background: `rgba(${rgb},${alpha.toFixed(2)})`, color: alpha > 0.52 ? '#fff' : 'inherit' }
}
