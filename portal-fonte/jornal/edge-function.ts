// Edge Function "worthpeak-jornal" (Supabase, Deno).
// Ações: assinar (double opt-in), confirmar, cancelar, enviar (cron, 3x/dia:
// 08:00, 14:00 e 19:00 America/Fortaleza).
// Secrets necessários: RESEND_API_KEY, JORNAL_CRON_SECRET. JORNAL_FROM é
// opcional (padrão: jornal@jornal.worthpeak.com.br, domínio verificado no
// Resend). SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já existem no ambiente.
// Sem RESEND_API_KEY, assinar responde 503 honesto e nada é coletado.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const SITE = 'https://worthpeak.com.br'
const FN = 'https://flppihmxqirwrfoxxkrw.supabase.co/functions/v1/worthpeak-jornal'
const cors = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Headers': 'content-type,x-jornal-secret', 'Access-Control-Allow-Methods': 'POST,GET,OPTIONS' }
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
const pagina = (titulo: string, texto: string) => new Response(
  `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
   <body style="font-family:Arial,sans-serif;background:#050505;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0">
   <main style="max-width:520px;padding:32px"><h1 style="letter-spacing:-.03em">WorthPeak</h1>
   <h2>${titulo}</h2><p style="color:#ccc;line-height:1.6">${texto}</p>
   <p><a href="${SITE}/" style="color:#fff">Voltar ao portal</a></p></main>`,
  { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })

const db = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const token = () => crypto.randomUUID().replaceAll('-', '') + crypto.randomUUID().replaceAll('-', '')
async function hash(t: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
}
async function enviarEmail(para: string, assunto: string, html: string, texto: string) {
  const key = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('JORNAL_FROM') || 'jornal@jornal.worthpeak.com.br'
  if (!key) throw Error('resend_nao_configurado')
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: `Jornal WorthPeak <${from}>`, to: [para], subject: assunto, html, text: texto }),
  })
  if (!r.ok) throw Error('resend_' + r.status)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  const url = new URL(req.url)
  try {
    if (req.method === 'GET') {
      const acao = url.searchParams.get('acao'), t = url.searchParams.get('token') || ''
      if (!t || !['confirmar', 'cancelar'].includes(acao || '')) return pagina('Link inválido', 'Este link não é válido.')
      let data: { id: string; status: string } | null = null
      if (acao === 'confirmar') {
        data = (await db().from('jornal_assinantes').select('id,status').eq('token_confirmacao_hash', await hash(t)).maybeSingle()).data
      } else {
        // Cancelamento: token = HMAC(segredo, e-mail), verificável sem guardar o token.
        const email = (url.searchParams.get('email') || '').toLowerCase()
        const esperado = await hash((Deno.env.get('JORNAL_CRON_SECRET') || '') + ':' + email)
        if (email && t === esperado) data = (await db().from('jornal_assinantes').select('id,status').eq('email', email).maybeSingle()).data
      }
      if (!data) return pagina('Link inválido', 'Este link expirou ou já foi usado.')
      if (acao === 'confirmar') {
        await db().from('jornal_assinantes').update({ status: 'confirmado', confirmado_em: new Date().toISOString(), token_confirmacao_hash: null }).eq('id', data.id)
        return pagina('Assinatura confirmada', 'Pronto: o Jornal WorthPeak chega de manhã, à tarde e à noite no seu e-mail.')
      }
      await db().from('jornal_assinantes').update({ status: 'cancelado', cancelado_em: new Date().toISOString() }).eq('id', data.id)
      return pagina('Assinatura cancelada', 'Você não receberá mais o Jornal WorthPeak. Pode assinar de novo quando quiser.')
    }
    const body = await req.json().catch(() => ({}))
    if (body.acao === 'assinar') {
      const email = String(body.email || '').trim().toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json({ ok: false, erro: 'email_invalido' }, 400)
      if (!Deno.env.get('RESEND_API_KEY')) return json({ ok: false, erro: 'abrindo_em_breve' }, 503)
      const tConf = token(), tCanc = token()
      const { data: atual } = await db().from('jornal_assinantes').select('status').eq('email', email).maybeSingle()
      if (atual?.status === 'confirmado') return json({ ok: true, ja: true })
      const { error } = await db().from('jornal_assinantes').upsert({
        email, status: 'pendente', token_confirmacao_hash: await hash(tConf),
        token_cancelamento_hash: await hash(tCanc), cancelado_em: null,
      }, { onConflict: 'email' })
      if (error) throw error
      const link = `${FN}?acao=confirmar&token=${tConf}`
      await enviarEmail(email, 'Confirme seu Jornal WorthPeak',
        `<p style="font:16px Arial,sans-serif">Falta um clique para receber o <b>Jornal WorthPeak</b> de manhã, à tarde e à noite.</p>
         <p><a href="${link}" style="background:#050505;color:#fff;padding:13px 20px;text-decoration:none;font:700 14px Arial,sans-serif">Confirmar assinatura</a></p>
         <p style="color:#666;font:13px Arial,sans-serif">Se não foi você, ignore este e-mail.</p>`,
        `Confirme seu Jornal WorthPeak: ${link}\nSe não foi você, ignore este e-mail.`)
      return json({ ok: true })
    }
    if (body.acao === 'enviar') {
      if (req.headers.get('x-jornal-secret') !== Deno.env.get('JORNAL_CRON_SECRET')) return json({ ok: false }, 401)
      const periodo = ['manha', 'tarde', 'noite'].includes(body.periodo) ? body.periodo : 'manha'
      const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' })
      const edicaoId = `${hoje}-${periodo}`
      const { error: trava } = await db().from('jornal_envios').insert({ edicao: edicaoId })
      if (trava) return json({ ok: true, jaEnviada: true }) // idempotente: nunca manda 2x
      const edicao = await (await fetch('https://flppihmxqirwrfoxxkrw.supabase.co/functions/v1/worthpeak-edicao')).json()
      // Teto Resend free: 100 e-mails/dia no total. Trava: no máximo 30 por
      // edição (3 x 30 = 90) e nunca passar do que resta do teto do dia,
      // reservando margem para e-mails de confirmação. Rodízio por quem
      // recebeu há mais tempo, para ninguém ficar sempre de fora.
      const { data: enviosHoje } = await db().from('jornal_envios').select('destinatarios').like('edicao', `${hoje}-%`)
      const jaEnviados = (enviosHoje || []).reduce((t, e) => t + (e.destinatarios || 0), 0)
      const limite = Math.max(0, Math.min(30, 90 - jaEnviados))
      const { data: assinantes } = limite
        ? await db().from('jornal_assinantes').select('email,token_cancelamento_hash').eq('status', 'confirmado')
            .order('ultima_edicao_em', { ascending: true, nullsFirst: true }).limit(limite)
        : { data: [] }
      let ok = 0, falhas = 0
      for (const a of assinantes || []) {
        try {
          // Template montado no servidor a partir da edição viva do robô (sem novo coletor).
          const { montarJornal } = await import('./template.ts')
          const j = montarJornal(edicao, { periodo, cancelarUrl: `${FN}?acao=cancelar&email=${encodeURIComponent(a.email)}&token=${await hash((Deno.env.get('JORNAL_CRON_SECRET') || '') + ':' + a.email)}` })
          await enviarEmail(a.email, j.assunto, j.html, j.texto); ok++
          await db().from('jornal_assinantes').update({ ultima_edicao_em: new Date().toISOString() }).eq('email', a.email)
        } catch { falhas++ }
      }
      await db().from('jornal_envios').update({ destinatarios: ok, falhas }).eq('edicao', edicaoId)
      return json({ ok: true, edicao: edicaoId, ok, falhas })
    }
    return json({ ok: false, erro: 'acao_invalida' }, 400)
  } catch (e) {
    console.error(e)
    return json({ ok: false, erro: 'falha' }, 500)
  }
})
