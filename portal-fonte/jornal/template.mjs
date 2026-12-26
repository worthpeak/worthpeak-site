// Template do jornal WorthPeak por e-mail (HTML compatível com Gmail).
// Preto-e-branco editorial, igual ao portal. Sem imagem de IA, sem rastreador nosso.
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const brl = (v) => v?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: v < 10 ? 4 : 2 })
const pct = (a, b) => (b ? ((a / b - 1) * 100).toFixed(2).replace('.', ',') : '0,00')

export function montarJornal(edicao, { periodo = 'manha', cancelarUrl = 'https://worthpeak.com.br/', agora = new Date() } = {}) {
  const news = [...(edicao.news || [])].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  const manchete = news[0]
  const ultimas = news.slice(1, 7)
  const q = edicao.quotes || {}
  const nomes = { usd: 'Dólar', eur: 'Euro', btc: 'Bitcoin', eth: 'Ethereum', petr4: 'PETR4', vale3: 'VALE3', itub4: 'ITUB4' }
  const ticker = Object.entries(nomes).filter(([k]) => q[k]?.points?.length > 1).map(([k, nome]) => {
    const pts = q[k].points, atual = pts.at(-1)[1], antes = pts[0][1], v = pct(atual, antes)
    const cor = Number(v.replace(',', '.')) >= 0 ? '#0a7d33' : '#c81e1e'
    return `<td style="padding:8px 10px;border:1px solid #e5e5e5;font:13px Arial,sans-serif"><b>${nome}</b><br>${brl(atual)} <span style="color:${cor}">${Number(v.replace(',', '.')) >= 0 ? '▲' : '▼'} ${v}%</span></td>`
  }).join('')
  const data = agora.toLocaleDateString('pt-BR', { timeZone: 'America/Fortaleza', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const item = (n) => `<tr><td style="padding:16px 0;border-bottom:1px solid #e5e5e5">
    <div style="font:700 11px Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase">${esc(n.tag || n.cat || 'Notícias')}</div>
    <a href="${esc(n.url)}" style="color:#050505;text-decoration:none;font:700 19px/1.3 Arial,sans-serif">${esc(n.title)}</a>
    <p style="margin:6px 0 0;color:#444;font:14px/1.55 Arial,sans-serif">${esc(n.intro || '')}</p>
    <p style="margin:6px 0 0;color:#888;font:12px Arial,sans-serif">${esc(n.source || '')} · ${new Date(n.date).toLocaleString('pt-BR', { timeZone: 'America/Fortaleza' })}</p></td></tr>`
  const assunto = manchete ? `Jornal WorthPeak: ${manchete.title}`.slice(0, 110) : 'Jornal WorthPeak'
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f4f4f4">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;background:#fff">
    <tr><td style="background:#050505;color:#fff;padding:22px 28px">
      <div style="font:800 30px Arial,sans-serif;letter-spacing:-.03em">WorthPeak</div>
      <div style="color:#ccc;font:13px Arial,sans-serif;margin-top:4px">Jornal da ${periodo === 'manha' ? 'manhã' : periodo === 'tarde' ? 'tarde' : 'noite'} · ${esc(data)}</div></td></tr>
    <tr><td style="padding:22px 28px 6px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${ticker}</tr></table>
      <p style="color:#888;font:11px Arial,sans-serif">Cotações da edição automática do portal; podem ter atraso. Não é recomendação de investimento.</p>
    </td></tr>
    ${manchete ? `<tr><td style="padding:10px 28px 4px">
      <div style="display:inline-block;background:#050505;color:#fff;padding:5px 9px;font:700 11px Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase">${esc(manchete.tag || 'Manchete')}</div>
      <h1 style="margin:12px 0 8px;font:800 30px/1.18 Arial,sans-serif;letter-spacing:-.02em"><a href="${esc(manchete.url)}" style="color:#050505;text-decoration:none">${esc(manchete.title)}</a></h1>
      <p style="margin:0;color:#333;font:16px/1.6 Arial,sans-serif">${esc(manchete.intro || '')}</p>
      <p style="margin:8px 0 0;color:#888;font:12px Arial,sans-serif">Fonte: ${esc(manchete.source || '')}</p></td></tr>` : ''}
    <tr><td style="padding:8px 28px"><h2 style="font:800 19px Arial,sans-serif;border-top:3px solid #050505;padding-top:16px">Últimas notícias</h2>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${ultimas.map(item).join('')}</table></td></tr>
    <tr><td style="padding:18px 28px 28px">
      <a href="https://worthpeak.com.br/" style="display:inline-block;background:#050505;color:#fff;padding:13px 20px;text-decoration:none;font:700 14px Arial,sans-serif">Ler o portal completo</a>
      <p style="color:#888;font:12px/1.6 Arial,sans-serif;margin-top:22px">Você recebe o Jornal WorthPeak porque confirmou a assinatura no site.
      <a href="${esc(cancelarUrl)}" style="color:#050505">Cancelar assinatura</a> · WorthPeak · worthpeak.com.br</p>
    </td></tr>
  </table></td></tr></table></body></html>`
  const texto = `JORNAL WORTHPEAK — ${data}\n\n${manchete ? manchete.title + '\n' + (manchete.intro || '') + '\n' + manchete.url + '\n\n' : ''}ÚLTIMAS\n${ultimas.map((n) => `- ${n.title}\n  ${n.url}`).join('\n')}\n\nPortal: https://worthpeak.com.br/\nCancelar: ${cancelarUrl}`
  return { assunto, html, texto }
}
