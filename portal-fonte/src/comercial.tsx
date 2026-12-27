import conf from '../crescimento.json'
import {useState,useEffect} from 'react'
export function Anuncie(){
 const [brand,set]=useState(''),[type,choose]=useState('Patrocínio da capa'),[copied,notify]=useState('')
 const text='Olá, WorthPeak! '+(brand.trim()?'Represento '+brand.trim()+'. ':'')+'Tenho interesse em '+type.toLowerCase()+'. Podem enviar os formatos, valores e datas disponíveis?'
 return <section className="about collection sponsor4"><p className="kicker">WorthPeak · Comercial</p>
 <h1>Anuncie na WorthPeak</h1><p>Apresente sua marca a quem acompanha economia, investimentos e finanças pessoais.</p>
 <h2>Escolha um formato</h2><div className="formats4">
 {['Patrocínio da capa','Banner em matérias','Patrocínio do boletim'].map((k,i)=><button key={k} aria-pressed={type===k} onClick={()=>{choose(k);notify('')}}><b>{k}</b>{['Sua campanha entre os destaques e as ferramentas.','Sua mensagem após a leitura de uma notícia.','Uma inserção identificada na edição por e-mail.'][i]}</button>)}</div>
 <h2>Solicite uma proposta</h2><label>Nome da empresa (opcional)<input maxLength={90} value={brand} placeholder="Sua marca" onChange={e=>{set(e.target.value);notify('')}}/></label>
 <p>{text}</p><div className="tools3"><button onClick={async()=>{try{await navigator.clipboard.writeText(text);notify('Mensagem copiada. Cole na conversa com a WorthPeak.')}catch{notify('Selecione e copie o texto acima.')}}}>Copiar mensagem</button><a href="https://www.instagram.com/worthpeakofficial/" target="_blank" rel="noreferrer">Abrir Instagram</a></div><p role="status">{copied}</p>
 <h2>Independência editorial</h2><p>As peças comerciais recebem identificação de publicidade. O patrocínio não garante cobertura, avaliação favorável ou recomendação de investimento. Valores e disponibilidade são definidos na proposta.</p></section>
}
export function Ad({slot}:{slot:string}){
 const [active,show]=useState(false)
 useEffect(()=>{if(slot&&/^ca-pub-\d{16}$/.test(client)&&/^\d+$/.test(slot))show(true)},[slot])
 useEffect(()=>{if(active){const w=window as any;(w.adsbygoogle=w.adsbygoogle||[]).push({})}},[active])
 return <aside className="ad4">{active?<><small>Publicidade</small><ins className="adsbygoogle" style={{display:'block'}} data-ad-client={client} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true"/></>:<a href="./anuncie.html"><small>Espaço comercial</small><b>Anuncie na WorthPeak</b><span>Conheça os formatos →</span></a>}</aside>
}
const client=conf.adsense||''
export const slots={home:conf.home||'',article:conf.article||''}
