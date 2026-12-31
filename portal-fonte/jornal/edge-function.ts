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
async function enviarEmail(para: string, assunto: string, html: string, texto: string, referencia: string) {
  const key = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('JORNAL_FROM') || 'jornal@jornal.worthpeak.com.br'
  if (!key) throw Error('resend_nao_configurado')
  const payload=JSON.stringify({from:`Jornal WorthPeak <${from}>`,to:[para],subject:assunto,html,text:texto})
  const idempotency=await hash(referencia)
  for(let attempt=0;attempt<2;attempt++){
    let r:Response
    try{
      r=await fetch('https://api.resend.com/emails',{
        method:'POST',signal:AbortSignal.timeout(7000),redirect:'error',
        headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json','Idempotency-Key':idempotency},body:payload
      })
    }catch{
      if(attempt)throw Error('resend_rede')
      await new Promise(resolve=>setTimeout(resolve,500));continue
    }
    if(r.ok){
      const data=await r.json().catch(()=>({}))
      const recibo=typeof data?.id==='string'&&/^[a-f0-9-]{36}$/.test(data.id)?data.id:null
      console.info(JSON.stringify({evento:'aceito_provedor',edicao:referencia.split('/')[0],recibo,tentativa:attempt+1}))
      return
    }
    const delay=Number(r.headers.get('retry-after')||'1')
    if(attempt||r.status<500&&r.status!==429||!Number.isFinite(delay)||delay>3)throw Error('resend_'+r.status)
    await new Promise(resolve=>setTimeout(resolve,Math.max(500,delay*1000)))
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (!['GET','POST'].includes(req.method)) return json({ok:false},405)
  const secret=Deno.env.get('JORNAL_CRON_SECRET')
  if(!secret || secret.length<32) return json({ok:false},503)
  const url = new URL(req.url)
  try {
    if (req.method === 'GET') {
      const acao = url.searchParams.get('acao'), t = url.searchParams.get('token') || ''
      if (!t || !['confirmar', 'cancelar'].includes(acao || '')) return pagina('Link inválido', 'Este link não é válido.')
      let data: { id: string; status: string } | null = null
      if (acao === 'confirmar') {
        data = (await db().from('jornal_assinantes').select('id,status').eq('token_confirmacao_hash', await hash(t)).maybeSingle()).data
      } else {
        // Cancelamento: compatibilidade com links antigos, verificável sem guardar o token.
        const email = (url.searchParams.get('email') || '').toLowerCase()
        const esperado = await hash((Deno.env.get('JORNAL_CRON_SECRET') || '') + ':' + email)
        if (!email) {
          const id=url.searchParams.get('id')
          if(id && /^[a-f0-9-]{36}$/.test(id)){
            const row=await db().from('jornal_assinantes').select('id,status,token_cancelamento_hash').eq('id',id).maybeSingle()
            if(row.data && t===await hash(secret+':cancelar:'+id+':'+row.data.token_cancelamento_hash)) data=row.data
          }
        }
        else if (t === esperado) data = (await db().from('jornal_assinantes').select('id,status').eq('email', email).maybeSingle()).data
      }
      if (!data) return pagina('Link inválido', 'Este link expirou ou já foi usado.')
      if (acao === 'confirmar') {
        const confirmed=await db().from('jornal_assinantes').update({ status: 'confirmado', confirmado_em: new Date().toISOString(), token_confirmacao_hash: null }).eq('id', data.id).eq('status','pendente').eq('token_confirmacao_hash',await hash(t)).select('id').single()
        if(confirmed.error) throw Error('confirmacao')
        return pagina('Assinatura confirmada', 'Pronto: o Jornal WorthPeak chega de manhã, à tarde e à noite no seu e-mail.')
      }
      const cancelled=await db().from('jornal_assinantes').update({ status: 'cancelado', token_confirmacao_hash:null,cancelado_em: new Date().toISOString() }).eq('id', data.id)
      if(cancelled.error) throw Error('cancelamento')
      return pagina('Assinatura cancelada', 'Você não receberá mais o Jornal WorthPeak. Pode assinar de novo quando quiser.')
    }
    const stream=req.body?.getReader()
    if(!stream)return json({ok:false},400)
    const buffer=new Uint8Array(2048)
    let size=0
    for(;;){
      const {value,done}=await stream.read()
      if(done)break
      if(size+value.length>buffer.length){await stream.cancel();return json({ok:false},413)}
      buffer.set(value,size);size+=value.length
    }
    let body
    try{body=JSON.parse(new TextDecoder().decode(buffer.subarray(0,size)))}catch{return json({ok:false},400)}
    if(!body||typeof body!=='object')return json({ok:false},400)
    if (body.acao === 'assinar') {
      const email = String(body.email || '').trim().toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json({ ok: false, erro: 'email_invalido' }, 400)
      if (!Deno.env.get('RESEND_API_KEY')) return json({ ok: false, erro: 'abrindo_em_breve' }, 503)
      const tConf = token(), tCanc = token()
      const { data: atual,error: consulta } = await db().from('jornal_assinantes').select('status').eq('email', email).maybeSingle()
      if(consulta) throw consulta
      if (atual?.status === 'confirmado') return json({ok:true})
      const quota=await db().rpc('wp_reservar_confirmacao',{chave_email:await hash(secret+':quota:'+email)})
      if(quota.error) throw quota.error
      if(!quota.data) return json({ok:false,erro:'limite'},429)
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
        `Confirme seu Jornal WorthPeak: ${link}\nSe não foi você, ignore este e-mail.`, `confirmacao/${tConf}`)
      return json({ ok: true })
    }
    if (body.acao === 'enviar') {
      if (req.headers.get('x-jornal-secret') !== secret) return json({ ok: false }, 401)
      if(!['manha','tarde','noite'].includes(body.periodo)) return json({ok:false},400)
      if(!Deno.env.get('RESEND_API_KEY')) return json({ok:false},503)
      const periodo=body.periodo
      const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' })
      const edicaoId = `${hoje}-${periodo}`
      const response=await fetch('https://flppihmxqirwrfoxxkrw.supabase.co/functions/v1/worthpeak-edicao',{redirect:'error',signal:AbortSignal.timeout(12000)})
      if(!response.ok) throw Error('edicao')
      const edicao=await response.json()
      edicao.news=edicao.news.filter((n:{date:string,url:string})=>{
        const age=Date.now()-Date.parse(n.date)
        return age>=0 && age<=48*3600000 && /^https:\/\//.test(n.url)
      })
      if(!edicao.news.length)return json({ok:false,erro:'sem_noticias_recentes'},503)
      // Teto Resend free: 100 e-mails/dia no total. Trava: no máximo 30 por
      // edição (3 x 30 = 90) e nunca passar do que resta do teto do dia,
      // reservando margem para e-mails de confirmação. Rodízio por quem
      // recebeu há mais tempo, para ninguém ficar sempre de fora.
      const { data: enviosHoje,error: falhaHistorico } = await db().from('jornal_envios').select('destinatarios').like('edicao', `${hoje}-%`)
      if(falhaHistorico)throw falhaHistorico
      const jaEnviados = (enviosHoje || []).reduce((t, e) => t + (e.destinatarios || 0), 0)
      const limite = Math.max(0, Math.min(30, 90 - jaEnviados))
      const { data: assinantes,error: falhaLista } = limite
        ? await db().from('jornal_assinantes').select('id,email,token_cancelamento_hash').eq('status', 'confirmado')
            .order('ultima_edicao_em', { ascending: true, nullsFirst: true }).limit(limite)
        : { data: [], error:null }
      if(falhaLista) throw falhaLista
      const { error: trava } = await db().from('jornal_envios').insert({ edicao: edicaoId })
      if(trava?.code==='23505')return json({ok:true,jaEnviada:true})
      if(trava)throw trava
      let ok = 0, falhas = 0
      for (const a of assinantes || []) {
        try {
          // Template montado no servidor a partir da edição viva do robô (sem novo coletor).
          const { montarJornal } = await import('./template.ts')
          const j = montarJornal(edicao, { periodo, cancelarUrl: `${FN}?acao=cancelar&id=${a.id}&token=${await hash(secret+':cancelar:'+a.id+':'+a.token_cancelamento_hash)}` })
          await enviarEmail(a.email, j.assunto, j.html, j.texto, edicaoId+'/'+a.id); ok++
          await db().from('jornal_assinantes').update({ ultima_edicao_em: new Date().toISOString() }).eq('email', a.email)
        } catch { falhas++ }
      }
      const historico=await db().from('jornal_envios').update({ destinatarios: ok, falhas }).eq('edicao', edicaoId)
      if(historico.error)throw historico.error
      return json({ ok: falhas===0, edicao: edicaoId, enviados:ok, falhas })
    }
    return json({ ok: false, erro: 'acao_invalida' }, 400)
  } catch (e) {
    console.error('falha_jornal')
    return json({ ok: false, erro: 'falha' }, 500)
  }
})
