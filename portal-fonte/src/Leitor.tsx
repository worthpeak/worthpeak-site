import config from '../crescimento.json'
import {useEffect,useState,useRef} from 'react'
import {sections,type News} from './news'
import {articleRoute,pageUrl} from './urls'
import {breaking,comFotoReal} from './editorial'
const url=(a:News)=>pageUrl(articleRoute(a))
function get<T>(k:string,v:T):T{try{return JSON.parse(localStorage.getItem('wp3:'+k)||'null')??v}catch{return v}}
function put(k:string,v:unknown){try{localStorage.setItem('wp3:'+k,JSON.stringify(v));return true}catch{return false}}
let install:any
if(typeof window!=='undefined'){
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();install=e})
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./wp-sw.js').catch(()=>{})
}
export function ReaderBar({items,home}:{items:News[],home:boolean}){
 const [dark,theme]=useState(false),[cats,select]=useState<string[]>([]),[on,alerts]=useState(false),[hint,say]=useState(''),[counts,set]=useState<Record<string,number>>({}),[global,rank]=useState<Record<string,number>>({})
 function paint(v:boolean){document.documentElement.classList.toggle('night',v);theme(v)}
 useEffect(()=>{
 paint(get('dark',false));select(Array.isArray(get('cats',[]))?get('cats',[]):[]);alerts(get('alerts',false)&&'Notification' in window&&Notification.permission==='granted');set(get('counts',{}))
 if(home&&metrics)fetch(metrics,{credentials:'omit',signal:AbortSignal.timeout(8000)}).then(r=>r.json()).then(a=>{if(Array.isArray(a))rank(Object.fromEntries(a.map(x=>[x.article,x.total]))) }).catch(()=>{})
 },[])
 useEffect(()=>{
 if(!on)return
 async function check(){
 const a=breaking(items,Date.now())
 if(!a||get('sent','')===a.id)return
 try{
 if(!('serviceWorker' in navigator))throw Error()
 const reg=await navigator.serviceWorker.getRegistration()
 if(!reg?.active)return
 await reg.showNotification(a.source||'WorthPeak',{body:a.title,tag:a.id,data:url(a),icon:'./favicon-wp-192.png?v=cervo'})
 put('sent',a.id)
 }catch{say('Este navegador não conseguiu exibir o alerta.')}
 }
 check();const t=setInterval(check,30000);return()=>clearInterval(t)
 },[on,items])
 const options=useRef<HTMLDetailsElement>(null)
 useEffect(()=>{
   function outside(e:PointerEvent){
     const panel=options.current
     if(panel?.open&&!panel.contains(e.target as Node))panel.open=false
   }
   function escape(e:KeyboardEvent){
     const panel=options.current
     if(panel?.open&&e.key==='Escape'){
       panel.open=false
       panel.querySelector('summary')?.focus()
     }
   }
   document.addEventListener('pointerdown',outside)
   document.addEventListener('keydown',escape)
   return ()=>{
     document.removeEventListener('pointerdown',outside)
     document.removeEventListener('keydown',escape)
   }
 },[])
 const fav=items.filter(a=>comFotoReal(a)&&cats.includes(a.cat)).slice(0,4)
 const list=(c:Record<string,number>)=>items.filter(a=>comFotoReal(a)&&c[a.id]>0).sort((a,b)=>c[b.id]-c[a.id]).slice(0,5)
 const general=list(global),local=list(counts)
 return <details ref={options} className="dots3"><summary aria-label="Opções">•••</summary><div className="tools3">
 <button aria-pressed={dark} onClick={()=>{paint(!dark);put('dark',!dark)}}>{dark?'Modo claro':'Modo escuro'}</button>
 <details><summary>Minhas editorias</summary><div className="pick3">{Object.entries(sections).map(([k,v])=><label key={k}><input type="checkbox" checked={cats.includes(k)} onChange={()=>{const a=cats.includes(k)?cats.filter(x=>x!==k):[...cats,k];select(a);put('cats',a)}}/> {v}</label>)}<small>Os destaques escolhidos aparecem na capa.</small></div></details>
 <button aria-pressed={on} onClick={async()=>{
 if(on){alerts(false);put('alerts',false);say('Alertas desativados.');return}
 try{if(!('Notification' in window)||!('serviceWorker' in navigator)||await Notification.requestPermission()!=='granted')throw Error()
 alerts(true);put('alerts',true);say('Plantões enquanto o portal estiver aberto.')}catch{say('Notificações indisponíveis. Confira a permissão do navegador.')}
 }}>{on?'Desativar alertas':'Alertas de plantão'}</button>
 <button onClick={async()=>{if(install){await install.prompt();install=null}else say('No menu do navegador, escolha Instalar aplicativo ou Adicionar à Tela de Início, se disponível.')}}>Instalar portal</button>
 <a href="./anuncie.html">Anuncie na WorthPeak</a>
 </div><small role="status">{hint}</small>
 {home&&fav.length>0&&<section className="picks3"><h2>Suas editorias</h2>{fav.map(a=><a key={a.id} href={url(a)}>{a.title}</a>)}</section>}
 {home&&<details className="ranking3"><summary>{general.length?'Mais lidas · últimos 7 dias':'Mais lidas neste navegador'}</summary>
 {!(general.length||local.length)&&<p>Abra uma matéria por pelo menos 10 segundos para iniciar sua lista.</p>}
 {(general.length?general:local).map(a=><a key={a.id} href={url(a)}>{a.title} · {(general.length?global:counts)[a.id]}</a>)}
 {local.length>0&&<button onClick={()=>{put('counts',{});set({})}}>Limpar histórico local</button>}</details>}
</details>
}
const metrics:string=config.audiencia // URL pública da função de contagem após implantação
export function ArticleTools({a}:{a:News}){
 const [voice,state]=useState('Ouvir'),[link,share]=useState(''),[error,warn]=useState('')
 const personal=a.id.startsWith('wp-')
 useEffect(()=>{
 share(new URL(url(a),location.href).href)
 let t=0,done=false
 function start(){
 clearTimeout(t)
 if(document.hidden||done)return
 t=window.setTimeout(()=>{
 done=true
 const c=get<Record<string,number>>('counts',{});c[a.id]=(c[a.id]||0)+1;put('counts',c)
 if(metrics&&!personal)fetch(metrics,{method:'POST',body:JSON.stringify({article:a.id}),credentials:'omit'}).catch(()=>{})
 },10000)}
 start();document.addEventListener('visibilitychange',start)
 return()=>{clearTimeout(t);document.removeEventListener('visibilitychange',start);window.speechSynthesis?.cancel()}
 },[a.id])
 function play(){
 const s=window.speechSynthesis
 if(!s){warn('Narração indisponível neste navegador.');return}
 if(voice==='Pausar'){s.pause();state('Continuar');return}
 if(voice==='Continuar'){s.resume();state('Pausar');return}
 warn('');s.cancel()
 const parts=[a.title,a.intro,...a.body].join('. ').replace(/#/g,'').match(/.{1,175}(?:\s|$)/g)||[]
 function next(){const part=parts.shift();if(!part){state('Ouvir');return}
 const u=new SpeechSynthesisUtterance(part);u.lang='pt-BR';u.onend=next;u.onerror=e=>{state('Ouvir');if(!['canceled','interrupted'].includes(e.error))warn('Verifique as vozes disponíveis no dispositivo.')};s.speak(u)}
 state('Pausar');next()
 }
 const text=encodeURIComponent(a.title),u=encodeURIComponent(link)
 return <div className="tools3"><button onClick={play}>{voice}{voice==='Ouvir'&&a.id.startsWith('ext-')?' resumo':''}</button>
 {voice!=='Ouvir'&&<button onClick={()=>{speechSynthesis.cancel();state('Ouvir')}}>Parar</button>}
 {!personal&&link&&Object.entries({Facebook:'https://www.facebook.com/sharer/sharer.php?u='+u,LinkedIn:'https://www.linkedin.com/sharing/share-offsite/?url='+u,WhatsApp:'https://wa.me/?text='+text+'%20'+u,Telegram:'https://t.me/share/url?url='+u+'&text='+text,X:'https://twitter.com/intent/tweet?text='+text+'&url='+u}).map(([k,v])=><a key={k} target="_blank" rel="noopener noreferrer" href={v}>{k}</a>)}
 <small role="status">{error}</small></div>
}
