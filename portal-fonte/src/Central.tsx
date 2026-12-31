import {factors,enroll,confirmCode,type Factor} from './mfa'
import {articleRoute,pageUrl} from './urls'
import {useState,useRef,useEffect} from 'react'
import {feedURL} from './source'
import type {Edition} from './edition'
import type {News} from './news'
declare const __WP_AUTH__:string
const server=typeof __WP_AUTH__==='string'&&__WP_AUTH__||new URL(feedURL).origin
type Row={id:string,titulo:string,estado:string,fonte:string,texto:string}
type Routine={nome:string,habilitada:boolean,intervalo_min:number}
type Run={inicio:string,rotina:string,resultado:string,itens:number|null,erro:string|null}
type Report={role:string,rows:Row[],jobs:Routine[],runs:Run[],mail?:{confirmados:number,edicoes24h:number,falhas24h:number}}
export default function Central({edition,items}:{edition:Edition,items:News[]}){
 const [ready,mount]=useState(false)
 useEffect(()=>mount(true),[])
 const session=useRef({token:'',key:'',until:0})
 const [report,update]=useState<Report>(),[msg,tell]=useState(''),[busy,lock]=useState(false)
 const [filter,choose]=useState('revisao')
 const pending=useRef(new Set<AbortController>())
 const [step,setStep]=useState<Factor[]>()
 const confirmed=useRef(0)
 const clear=()=>{
  confirmed.current=0
  setStep(undefined)
  for(const controller of pending.current)controller.abort()
  pending.current.clear()
  session.current={token:'',key:'',until:0};update(undefined)}
 useEffect(()=>{
  if(!report&&!step)return
  const timer=setTimeout(clear,Math.max(0,session.current.until-Date.now()))
  return ()=>clearTimeout(timer)
 },[report,step])
 async function api(path:string,method='GET',body?:unknown){
  const current=session.current
  const {token,key,until}=current
  const auth=path==='/auth/v1/token?grant_type=password'&&method==='POST'
  if(!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key)||(!auth&&(!token||Date.now()>=until))){clear();throw Error()}
  const controller=new AbortController()
  pending.current.add(controller)
  try{
  const r=await fetch(server+path,{method,body:body?JSON.stringify(body):undefined,
    headers:{apikey:key,...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json',Prefer:'return=representation'},
    cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])})
  if(current!==session.current)throw Error()
  if(r.status===401||r.status===403)clear()
  if(r.status===429)throw Error('limite')
  if(!r.ok)throw Error()
  const payload=r.status===204?null:await r.json()
  if(current!==session.current||(!auth&&Date.now()>=until))throw Error()
  return payload
  }finally{pending.current.delete(controller)}
 }
 useEffect(()=>{
  if(!report||step)return
  const current=session.current
  let active=true,checking=false
  const check=async()=>{
   if(checking||document.hidden||current!==session.current)return
   checking=true
   try{
    const rows=await api('/rest/v1/wp_equipe?select=papel')
    if(rows?.[0]?.papel!==report.role)throw Error()
   }catch{
    if(active&&current===session.current){
     clear()
     tell('Não foi possível confirmar seu acesso. Entre novamente.')
    }
   }finally{checking=false}
  }
  const timer=window.setInterval(check,60000)
  document.addEventListener('visibilitychange',check)
  window.addEventListener('focus',check)
  return ()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',check);window.removeEventListener('focus',check)}
 },[report,step])
 async function load(){
  const role=(await api('/rest/v1/wp_equipe?select=papel'))[0]?.papel
  if(!role){clear();throw Error()}
  const [rows,jobs,runs,mail]=await Promise.all([
   api('/rest/v1/wp_pautas?select=id,titulo,texto,estado,fonte&order=id&limit=200'),
   api('/rest/v1/wp_rotinas?select=*'),api('/rest/v1/wp_execucoes?select=*&order=inicio.desc&limit=30'),
   role==='administrador'?api('/rest/v1/rpc/wp_resumo_jornal','POST',{}):undefined])
  if(!session.current.token||session.current.until<=Date.now()){clear();throw Error()}
  update({role,rows,jobs,runs,mail})
 }
 async function act(fn:()=>Promise<void>){
  if(busy)return
  lock(true);tell('')
  try{await fn()}catch(err){tell(err instanceof Error&&err.message==='limite'?'Muitas tentativas. Aguarde antes de tentar novamente.':step?'Verificação não concluída. Confira o código e a conexão.':'Operação não confirmada. Confira a conexão, o acesso e as migrações.')}finally{lock(false)}
 }
 function patch(path:string,body:unknown){
  return act(async()=>{const r=await api('/rest/v1/'+path,'PATCH',body);if(r?.length!==1)throw Error();await load()})
 }
 return <details className="studio central"><summary>Central da equipe</summary>
 <p>Edição recebida em {new Date(edition.checkedAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})} (Brasília) · {edition.news.length} notícias externas · {edition.errors.length} alertas</p>
 <details><summary>Publicações disponíveis</summary>{items.map(n=><p key={n.id}><a href={pageUrl(articleRoute(n))}>{n.title}</a></p>)}</details>
 <details><summary>Últimas leituras e falhas</summary>{edition.errors.map(s=><p key={s}>{s}</p>)}{Object.entries(edition.feeds).filter(([k])=>!k.startsWith('attempt')).map(([k,v])=><p key={k}>{k} · {v}</p>)}</details>
 {!ready?null:step?<form method="post" onSubmit={e=>{
  e.preventDefault()
  const form=e.currentTarget,values=new FormData(form)
  const code=form.elements.namedItem("code")
  if(code instanceof HTMLInputElement)code.value=""
  void act(async()=>{
   if(!step.length){setStep([await enroll(api)]);return}
   const id=String(values.get('factor'))
   if(!step.some(f=>f.id===id))throw Error()
   const a=await confirmCode(api,id,String(values.get('code')))
   session.current.token=a.access_token
   session.current.until=Date.now()+Math.min(a.expires_in,3600)*1000
   const adding=!!report
   confirmed.current=Date.now()
   setStep(undefined)
   try{
    if(adding&&!(await factors(api)).some(f=>f.id===id))throw Error()
    await load()
    if(adding)tell('Autenticador reserva confirmado. Guarde o dispositivo em local seguro.')
   }catch{clear();throw Error()}
  })
 }}>
 <h3>{report?'Cadastrar autenticador reserva':'Verificação em duas etapas'}</h3>
 {!step.length?<p>Configure um aplicativo autenticador para acessar a redação.</p>:<>
 {step[0].secret&&<p>Adicione uma conta por tempo no autenticador e digite a chave abaixo. Guarde em segredo.<br/><code style={{overflowWrap:'anywhere'}}>{step[0].secret}</code></p>}
 {step.length>1&&<p>Escolha o dispositivo disponível. Se o código falhar, a seleção será mantida.</p>}
 <label>Autenticador<select disabled={busy} name="factor" onChange={e=>{const code=e.currentTarget.form?.elements.namedItem("code");if(code instanceof HTMLInputElement)code.value="";tell("")}}>{step.map((f,i)=><option key={f.id} value={f.id}>Dispositivo {i+1} · {f.id.slice(-4)}</option>)}</select></label>
 <label>Código de seis dígitos<input name="code" disabled={busy} required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}/></label></>}
 <button className="btn" disabled={busy}>{step.length?'Verificar código':'Configurar autenticador'}</button>
 <button type="button" onClick={()=>{clear();tell('')}}>{report?'Cancelar e sair':'Cancelar'}</button>
 <p>Você tem até cinco minutos. Se perdeu um dispositivo, use outro já cadastrado e avise a administração para remover o acesso perdido. Sem outro autenticador, solicite recuperação assistida.</p>
 </form>:!report?<form method="post" onSubmit={e=>{
  e.preventDefault()
  const form=e.currentTarget,values=new FormData(form)
  void act(async()=>{
   clear()
   session.current.key=String(values.get('publica'))
   const a=await api('/auth/v1/token?grant_type=password','POST',{email:values.get('email'),password:values.get('senha')})
   if(typeof a.access_token!=='string'||!a.access_token||!Number.isSafeInteger(a.expires_in)||a.expires_in<=0){clear();throw Error()}
   session.current.token=a.access_token
   session.current.until=Date.now()+Math.min(a.expires_in,3600)*1000
   form.reset()
   try{session.current.until=Math.min(session.current.until,Date.now()+300000);setStep(await factors(api))}catch{clear();throw Error()}
  })
 }}>
 <p>Acesso ao projeto configurado em {new URL(server).hostname}. Use apenas a chave publicável.</p>
 <label>Chave pública do Supabase<input required pattern="sb_publishable_[a-zA-Z0-9_\-]+" name="publica" autoComplete="off"/></label>
 <label>E-mail<input name="email" required type="email" autoComplete="username"/></label>
 <label>Senha<input name="senha" required type="password" autoComplete="current-password"/></label>
 <button className="btn" disabled={busy}>Entrar</button></form>:<>
 <strong>{report.role}</strong>
 <button disabled={busy} onClick={()=>act(async()=>{
   if(Date.now()-confirmed.current>=300000){tell('Entre novamente para cadastrar um autenticador reserva.');return}
   const existing=await factors(api)
   if(existing.length!==1){tell('Confira seus dispositivos. O cadastro de reserva exige exatamente um autenticador confirmado.');return}
   const extra=await enroll(api,true)
   if(existing.some(f=>f.id===extra.id))throw Error()
   session.current.until=Math.min(session.current.until,Date.now()+300000)
   setStep([extra])
 })}>Adicionar autenticador reserva</button>
 <button disabled={busy} onClick={()=>act(load)}>Atualizar</button>
 <button disabled={busy} onClick={()=>act(async()=>{try{await api('/auth/v1/logout?scope=local','POST')}finally{clear()}})}>Sair</button>
 {report.mail&&<p>Newsletter · {report.mail.confirmados} assinantes confirmados · {report.mail.edicoes24h} edições registradas e {report.mail.falhas24h} falhas em 24 horas</p>}
 {report.jobs.length>0&&<details><summary>Indicadores do executor</summary>
 {report.jobs.map(j=>{
  const r=report.runs.find(x=>x.rotina===j.nome)
  return <p key={j.nome}>{j.nome} · {r?'Último início '+r.inicio:'Sem execução registrada nesta janela'} {r&&j.habilitada?' · próxima janela mínima '+new Date(Date.parse(r.inicio)+j.intervalo_min*60000).toISOString():''}</p>
 })}
 <p>Execuções retornadas — {report.runs.length}. A janela mínima depende do cron externo.</p></details>}
 <h3>Fila da equipe · até 200 pautas</h3>
 <select aria-label="Estado da pauta" value={filter} onChange={e=>choose(e.target.value)}>{['rascunho','revisao','aprovada','rejeitada','agendada','publicada'].map(k=><option key={k} value={k}>{k} ({report.rows.filter(n=>n.estado===k).length})</option>)}</select>
 {report.rows.filter(n=>n.estado===filter).map(n=><details key={n.id}><summary>{n.titulo}</summary><p>{n.texto}</p><p>{n.fonte}</p>
 {filter==='revisao'&&['editor','administrador'].includes(report.role)&&['aprovada','rejeitada'].map(estado=><button key={estado} disabled={busy} onClick={()=>patch('wp_pautas?id=eq.'+n.id+'&estado=eq.revisao',{estado})}>{estado==='aprovada'?'Aprovar':'Rejeitar'}</button>)}</details>)}
 <form onSubmit={e=>{e.preventDefault();const f=e.currentTarget;void act(async()=>{await api('/rest/v1/wp_pautas','POST',{...Object.fromEntries(new FormData(f)),estado:'revisao'});f.reset();await load()})}}>
 <label>Título<input required maxLength={240} name="titulo"/></label>
 <label>Texto<textarea required maxLength={60000} name="texto"/></label>
 <label>Fonte<input required type="url" pattern="https://.+" name="fonte"/></label>
 <label>Gênero<select name="genero">{(report.role==='colunista'?['opiniao']:['noticia','analise','opiniao']).map(g=><option key={g}>{g}</option>)}</select></label>
 <button disabled={busy} className="btn">Enviar para revisão</button></form>
 {report.jobs.length>0&&<h3>Rotinas V2 · executor independente</h3>}
 {report.jobs.map(j=><p key={j.nome}>{j.nome} · {j.habilitada?'habilitada':'pausada'} · intervalo previsto de {j.intervalo_min} min
 {report.role==='administrador'&&<button disabled={busy} onClick={()=>patch('wp_rotinas?nome=eq.'+j.nome,{habilitada:!j.habilitada})}>{j.habilitada?'Pausar':'Habilitar'}</button>}</p>)}
 {report.runs.map(r=><p key={r.inicio+r.rotina}>{r.inicio} · {r.rotina} · {r.resultado} · {r.itens??'—'} itens {r.erro}</p>)}
 </>}
 <p role="status">{msg}</p></details>
}
