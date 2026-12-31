import Central from "./Central"
import {topics,inTopic} from './topics'
import Studio from "./Studio"
import {Instagram,ReadingProgress,Topics} from './Editorial2027'
import {Anuncie,Ad,slots} from './comercial'
import {ReaderBar,ArticleTools} from './Leitor'
import Painel from './Painel'
import {frontPage,breaking,curate,releaseQueue,impact,comFotoReal,recente48,relevanteCapa,fotoChave} from './editorial'
'use client'
import { articleRoute,pageUrl } from './urls'
import { useMemo, useEffect, useState, useRef, createContext, useContext, type ReactNode } from 'react'
import {
  Bookmark,
  Wallet,
  Menu,
  Search,
  X,
  Zap,
  ChevronLeft,
  ChevronRight,
  Link2,
  Calculator,
  ChartNoAxesCombined,
  Coins,
  Landmark,
  Newspaper,
  TrendingUp,
  Plus,
  Minus,
} from 'lucide-react'
import { enabledNews, articles, photos, sections, type News } from './news'
import { Exchange, useMarket, useEdition, observed, compact, latency } from './market'
import { hour, stamp, type Edition } from './edition'
import { fmt, perc, priceText, type Asset } from './quotes'
import { feed, emptyProfile, strDate, type Profile, type Change } from './profile'
import { Market, WalletPage, Toolset, Desk, Indicadores } from './services'
type Mode = 'cloud' | 'device' | 'offline'
type Ctx = {
  data: Profile
  items: News[]
  save: (req: Change, success: string) => Promise<boolean>
  notice: (s: string) => void
  busy: boolean
  mode: Mode
  queued: number
  nextRelease?: number
}
const Reader = createContext<Ctx>({} as Ctx)
const useReader = () => useContext(Reader)
const links = [
  ['', 'Início'],
  ['ultimas', 'Últimas notícias'],
  ['mercados', 'Mercados'],
  ['economia', 'Economia'],
  ['investimentos', 'Investimentos'],
  ['negocios', 'Negócios'],
  ['cripto', 'Criptomoedas'],
  ['politica', 'Política'],
  ['mundo', 'Mundo'],
  ['financas', 'Minhas finanças'],
  ['ferramentas', 'Ferramentas'],
]
const extras = [
  ['painel','Painel de mercado'],
  ['cotacoes', 'Cotações'],
  ['indicadores', 'Indicadores BCB'],
  ['carteira', 'Minha carteira'],
  ['salvos', 'Salvos'],
  ['redacao', 'Redação'],
  ['sobre', 'Sobre a WorthPeak'],
]
const href = articleRoute
const img = (pic: string) => './img/' + pic + '.webp'
// Foto real quebrou (ex.: 403 hotlink): temática livre que ainda não está
// na tela, pra não duplicar foto de outra matéria da capa.
// Foto real quebrou (ex.: 403 hotlink): esconde a foto. Temática no lugar
// foi proibida pelo dono — sem foto real, sem foto.
const fotoFallback=(el:HTMLImageElement)=>{
 if(el.dataset.fb)return;el.dataset.fb='1'
 const art=!el.classList.contains('wide')?el.closest('article') as HTMLElement|null:null
 // Materia acima da tela encolhendo puxa a pagina pra baixo no iOS:
 // preserva a altura (invisivel) e so colapsa quando voltar perto do topo.
 if(art&&art.getBoundingClientRect().bottom<0){
  art.style.height=art.offsetHeight+'px';art.style.visibility='hidden';art.setAttribute('aria-hidden','true')
  const colapsa=()=>{if(window.scrollY<400){art.style.display='none';window.removeEventListener('scroll',colapsa)}}
  window.addEventListener('scroll',colapsa,{passive:true});return
 }
 const caixa=el.closest('.photo,.listpic,figure') as HTMLElement|null
 if(caixa)caixa.style.display='none';else el.style.display='none'
 if(art)art.style.display='none'
}
// Falhas de imagens SSR podem ocorrer antes de React conectar onError.
function checkImage(el:HTMLImageElement|null){
  if(el?.complete && !el.naturalWidth) fotoFallback(el)
}
const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
const matches=(items:News[],q:string)=>{
 const terms=norm(q).split(/\s+/).filter(Boolean)
 if(!terms.length)return items
 return items.map(i=>{
 const title=norm(i.title), hay=norm([title,i.intro,i.source,i.tag,sections[i.cat],...i.body].join(' '))
 return {i,score:terms.every(t=>hay.includes(t))?1+terms.filter(t=>title.includes(t)).length+(title.includes(norm(q))?3:0):0}
 }).filter(x=>x.score).sort((a,b)=>b.score-a.score).map(x=>x.i)
}
let nowListeners=new Set<(n:number)=>void>(),nowTimer:ReturnType<typeof setInterval>|undefined
function useNow(){
  const [now,setNow]=useState(0)
  useEffect(()=>{
    setNow(Date.now());nowListeners.add(setNow)
    if(!nowTimer)nowTimer=setInterval(()=>{if(document.hidden)return;const n=Date.now();nowListeners.forEach(f=>f(n))},30000)
    return ()=>{nowListeners.delete(setNow);if(!nowListeners.size&&nowTimer){clearInterval(nowTimer);nowTimer=undefined}}
  },[])
  return now
}
export function ago(date:string,now:number){
  if(!now)return strDate(date)+' · '+strDate(date,true)
  const min=Math.max(0,Math.floor((now-Date.parse(date))/60000))
  if(min<1)return 'agora há pouco'
  if(min<60)return 'há '+min+' min'
  const h=Math.floor(min/60)
  if(h<24)return 'há '+h+(h===1?' hora':' horas')
  const d=Math.floor(h/24)
  if(d<7)return 'há '+d+(d===1?' dia':' dias')
  return strDate(date)+' · '+strDate(date,true)
}
function Ago({a}:{a:News}){
  const now=useNow()
  return <small className="ago"><time dateTime={a.date} title={strDate(a.date)+' às '+strDate(a.date,true)}>{ago(a.date,now)}</time>{a.source?' · '+a.source:''}</small>
}
const assetMentions:[RegExp,string,string][]=[
  [/\bPETR4\b|petrobras/i,'petr4','PETR4'],[/\bVALE3\b|\bvale\b/i,'vale3','VALE3'],
  [/\bITUB4\b|ita[uú]/i,'itub4','ITUB4'],[/\bMGLU3\b|magazine luiza|magalu/i,'mglu3','MGLU3'],
  [/\bBBDC4\b|bradesco/i,'bbdc4','BBDC4'],[/\bABEV3\b|ambev/i,'abev3','ABEV3'],
  [/\bBTC\b|bitcoin/i,'btc','Bitcoin'],[/d[oó]lar/i,'usd','Dólar'],[/\beuro\b/i,'eur','Euro'],
  [/ibovespa/i,'ibov','Ibovespa'],
]
function AssetChips({a}:{a:News}){
  const {assets,live}=useMarket()
  const text=a.title+' '+a.intro
  const found=assetMentions.filter(([re])=>re.test(text)).slice(0,4)
  if(!found.length)return null
  return (
    <div className="assetchips" aria-label="Ativos citados na matéria">
      {found.map(([,code,label])=>{
        const asset=assets.find(x=>x.code===code)
        if(!asset)return null
        const price=live?.[code]?.price||asset.price
        return (
          <a key={code} className="assetchip" href={pageUrl('/cotacoes/'+code)} title={asset.source+' · '+observed(asset)}>
            <b>{label}</b>
            <span>{priceText(asset.i,price,true)}</span>
            <span className={asset.change>0?'chipup':asset.change<0?'chipdown':'chipflat'}>{asset.change>0?'▲':asset.change<0?'▼':'■'} {perc(asset.change)}</span>
          </a>
        )
      })}
    </div>
  )
}
function SiteName() {
  return (
    <a className="site-name" href={pageUrl('/')} aria-label="WorthPeak, início">
      <img className="cervo" src="./cervo-branco.png" alt="" aria-hidden="true" width={36} height={44} />
      WorthPeak
    </a>
  )
}
function Header({ page }: { page: string }) {
  const { data, items } = useReader()
  const [show, setShow] = useState(''),
    [q, setQ] = useState('')
  const dlg = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!show) return
    const d = dlg.current!
    d.showModal()
    document.body.style.overflow = 'hidden'
    if (show === 'search') input.current?.focus()
    return () => {
      d.close()
      document.body.style.overflow = ''
    }
  }, [show])
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        !['INPUT', 'SELECT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName) &&
        !document.querySelector('dialog[open]')
      ) {
        e.preventDefault()
        setShow('search')
      }
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [])
  const results = matches(items, q),
    n = Object.values(data.saved).filter(Boolean).length
  return (
    <>
      <header className="head">
        <div className="wrap topline">
          <div className="lefthead">
            <button aria-label="Abrir menu" onClick={() => setShow('menu')}>
              <Menu size={22} />
              <span>Menu</span>
            </button>
            <i />
            <button aria-label="Buscar" onClick={() => setShow('search')}>
              <Search size={21} />
              <span>Buscar</span>
            </button>
          </div>
          <SiteName />
          <div className="righthead">
            <a className="savedlink" aria-label={'Salvos (' + n + ')'} href={pageUrl('/salvos')}>
              <Bookmark size={20} fill={n ? 'currentColor' : 'none'} />
              <span>Salvos{n ? ' (' + n + ')' : ''}</span>
            </a>
            <a href={pageUrl('/carteira')} aria-label="Minha carteira" className="wallet">
              <Wallet size={18} strokeWidth={2.2} />
              <span>Minha carteira</span>
            </a>
            <ReaderBar items={items} home={!page} />
          </div>
        </div>
        <Topics items={items}/>
        <div className="navline">
          <nav aria-label="Editorias" className="wrap nav">
            {links.map(([slug, name]) => (
              <a
                key={slug}
                href={pageUrl('/' + slug)}
                aria-current={page === slug ? 'page' : undefined}
              >
                {name}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <dialog
        className={'dialog ' + (show === 'menu' ? 'drawer' : 'searchpop')}
        ref={dlg}
        aria-label={show === 'menu' ? 'Menu' : 'Busca'}
        onCancel={(e) => {
          e.preventDefault()
          setShow('')
        }}
        onClick={(e) => {
          if (e.target === dlg.current) setShow('')
        }}
      >
        <div className="inside">
          <div className="row">
            <strong>{show === 'menu' ? 'Navegar' : 'Buscar na WorthPeak'}</strong>
            <button className="iconbtn" aria-label="Fechar" onClick={() => setShow('')}>
              <X />
            </button>
          </div>
          {show === 'menu' ? (
            <>
              {[links, extras].map((list, j) => (
                <div className="drawlinks" key={j}>
                  {list.map(([slug, name]) => (
                    <a key={slug} href={pageUrl('/' + slug)}>
                      {name}
                    </a>
                  ))}
                </div>
              ))}
            </>
          ) : (
            <>
              <form className="searchform" action="./busca.html">
                <Search />
                <input
                  name="q"
                  placeholder="Notícias, temas e ativos"
                  aria-label="O que você procura?"
                  ref={input}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  required
                />
                <button className="btn">Buscar</button>
              </form>
              <p className="kicker">{q ? 'Resultados' : 'Destaques'}</p>
              {!q&&<div className="tools3">{['Selic','Dólar','Bitcoin','Petrobras','Inflação'].map(x=><button key={x} onClick={()=>setQ(x)}>{x}</button>)}</div>}
              {q && <AssetResults q={q} />}
              {results.slice(0, 5).map((i) => (
                <a key={i.id} className="searchresult" href={pageUrl(href(i))}>
                  {i.title}
                </a>
              ))}
              {!results.length && <p>Nenhuma matéria encontrada. Tente outro termo.</p>}
            </>
          )}
        </div>
      </dialog>
    </>
  )
}
function AssetResults({ q }: { q: string }) {
  const {assets}=useMarket()
  if (!norm(q)) return null
  return (
    <div className="chips">
      {assets
        .filter((a) => norm(q).split(/\s+/).every(t=>norm(a.code+' '+a.name+' '+a.title).includes(t)))
        .map((a) => (
          <a key={a.code} href={pageUrl('/cotacoes/' + a.code)}>
            {a.name} · {priceText(a.i, a.price)}
          </a>
        ))}
    </div>
  )
}
function Ticker() {
  const {assets,edition,delayed,live}=useMarket()
  const order=['ibov','usd','eur','btc','eth','sol','xrp','petr4','vale3','itub4','mglu3','bbdc4','abev3']
  const ticks=order.map(code=>assets.find(a=>a.code===code)!).filter(Boolean).slice(0,5)
  return (
    <div className="strip">
      <div className="wrap tape">
        <a className="stamp" href={pageUrl('/cotacoes')}>
          <span>Cotações</span>
          <small title={'Última coleta em '+stamp(edition.checkedAt)+' BRT · Revisão '+edition.revision}>{delayed?'Ver datas':'Coleta '+hour(edition.checkedAt)}</small>
        </a>
        {ticks.map((a) => {const lv=live?.[a.code];const price=lv?.price||a.price;const change=lv&&a.series[0]?(price/a.series[0]-1)*100:a.change;return (
          <a className="tick" title={a.source+' · '+observed(a)+(a.kind==='15min'?' · Variação em 24h':' · Desde o registro anterior')} key={a.code} href={pageUrl('/cotacoes/' + a.code)}>
            <div>
              <b>{a.name}</b>
              <strong>{priceText(a.i, price, true)}</strong>
              <time dateTime={lv?.time||a.times.at(-1)}>{lv?hour(lv.time):compact(a)} · {latency(a,!!lv)}</time>
            </div>
            <div className={change > 0 ? 'up' : change < 0 ? 'down' : 'flat'}>
              <Spark a={a} />
              <small>{perc(change)}</small>
            </div>
          </a>
        )})}
      </div>
    </div>
  )
}
function Spark({ a }: { a: Asset }) {
  const l = Math.min(...a.series),
    h = Math.max(...a.series)
  const p = a.series.map((v, i) => (i * 64 / Math.max(1,a.series.length - 1)) + ',' + (20 - (18 * (v - l)) / (h - l || 1))).join(' ')
  return (
    <svg className="spark" viewBox="0 0 64 23" aria-hidden="true">
      <defs>
        <linearGradient x1="0" y1="0" x2="0" y2="1" id={a.code}>
          <stop offset="0%" stopColor="currentColor" stopOpacity=".21" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline
        points={p}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}
function Save({ a, full = false }: { a: News; full?: boolean }) {
  const { data, save, busy } = useReader()
  const yes = !!data.saved[a.id]
  return (
    <button
      disabled={busy}
      aria-pressed={yes}
      aria-label={yes ? 'Remover dos salvos' : 'Salvar matéria'}
      className={'save ' + (full ? 'action' : '')}
      onClick={() =>
        save(
          { kind: 'saved', key: a.id, value: yes ? null : true },
          yes ? 'Matéria removida dos salvos' : 'Matéria salva para ler depois',
        )
      }
    >
      <Bookmark size={full ? 18 : 19} fill={yes ? 'currentColor' : 'none'} />
      {full && (yes ? 'Salvo' : 'Salvar')}
    </button>
  )
}
function Kicker({ a }: { a: News }) {
  return (
    <a className="kicker" href={pageUrl('/' + a.cat)}>
      {a.id.startsWith('ext-') ? 'Resumo externo · '+a.tag : a.tag}
    </a>
  )
}
function Headline({ a, principal }: { a: News; principal?:boolean }) {
  const Heading = principal ? 'h2' : 'h3'
  return (
    <div className="textcard">
      <Kicker a={a} />
      <Heading>
        <a href={pageUrl(href(a))}>{a.title}</a>
      </Heading>
      {impact(a)&&<p className="impact">{impact(a)}</p>}
      <Ago a={a} />
    </div>
  )
}
const neutral="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 500 280'%3E%3Crect width='500' height='280' fill='%23192332'/%3E%3Ctext x='250' y='155' fill='white' text-anchor='middle' font-family='sans-serif' font-weight='bold' font-size='42'%3EWorthPeak%3C/text%3E%3C/svg%3E"
function Card({ a, eager = false, principal }: { a: News; eager?: boolean; principal?:boolean }) {
  const src=a.img||img(a.pic)
  const [failed,setFailed]=useState('')
  const [spacer,setSpacer]=useState(0)
  const box=useRef<HTMLElement|null>(null)
  const falhou=()=>{
    const r=box.current?.getBoundingClientRect()
    // Acima da tela: preserva altura pra pagina nao descer sozinha no iOS.
    if(r&&r.bottom<0){setSpacer(r.height);const colapsa=()=>{if(window.scrollY<400){setSpacer(0);window.removeEventListener('scroll',colapsa)}};window.addEventListener('scroll',colapsa,{passive:true})}
    setFailed(src)
  }
  if(spacer&&failed===src)return <article className="card" aria-hidden="true" style={{height:spacer,visibility:'hidden'}} />
  const visible=comFotoReal(a)&&failed!==src
  if(!visible)return null
  return (
    <article className="card" ref={box}>
      <div className="photo">
        <a href={pageUrl(href(a))} aria-label={a.title}>
          <img ref={el=>{if(el?.complete&&!el.naturalWidth)falhou()}}
            onError={falhou} src={src} alt={a.title}
            loading={eager?'eager':'lazy'} decoding="async" />
        </a>
        <Save a={a} />
      </div>
      <Headline principal={principal} a={a} />
    </article>
  )
}
function Hero({ slides: all }: { slides: News[] }) {
  const [index, setIndex] = useState(0)
  const [broken, setBroken] = useState<string[]>([])
  const slides = all.filter(x=>!broken.includes(x.id))
  const current = slides.length ? index % slides.length : 0
  const a = slides[current] || all[0]
  if(!a) return null
  const illustration=!slides.length||!comFotoReal(a)
  const localPic=['bolsa','bitcoin','petroleo','dolar','congresso','trader','celular','real','ny','saopaulo','compras','varejo','casa'].includes(a.pic)?a.pic:'real'
  const skipPhoto=()=>setBroken(b=>b.includes(a.id)?b:[...b,a.id])
  return (
    <div className="hero" data-photo="yes">
      <a className="herolink" href={pageUrl(href(a))}>
         {illustration?<img key="local" src={img(localPic)} alt="" />:<img fetchPriority="high" key={a.id} ref={el=>{if(el?.complete && !el.naturalWidth)skipPhoto()}} onError={skipPhoto} src={a.img||img(a.pic)} alt="" />}
        <div className="herotext" aria-live="polite">
          {!slides.length && !comFotoReal(a) && <span className="editionDate">{strDate(a.date)}</span>}
          <span className="heroTag">{a.id.startsWith('ext-') ? 'Resumo externo · '+a.tag : a.tag}</span>
          <h1>{a.title}</h1><Ago a={a}/>{illustration && <span className="creditoCapa">Imagem ilustrativa</span>}
        </div>
      </a>
      <Save a={a} />
      {slides.length > 1 && <div className="slideNav">
        <div className="dots">
          {slides.map((i, n) => (
            <button
              aria-label={'Mostrar destaque ' + (n + 1)}
              key={i.id}
              onClick={() => setIndex(n)}
              aria-pressed={n === current}
            />
          ))}
        </div>
        <div className="slidekeys">
          <button
            aria-label="Destaque anterior"
            onClick={() => setIndex((index + slides.length - 1) % slides.length)}
          >
            <ChevronLeft size={19} />
          </button>
          <button
            aria-label="Próximo destaque"
            onClick={() => setIndex((index + 1) % slides.length)}
          >
            <ChevronRight size={19} />
          </button>
        </div>
      </div>}
    </div>
  )
}
function Title({
  children,
  to,
  label,
  icon,
}: {
  children: ReactNode
  to?: string
  label?: string
  icon?: ReactNode
}) {
  return (
    <div className="sectitle">
      <h2>
        {icon || <i />}
        {children}
      </h2>
      {to && <a href={pageUrl(to)}>{label || 'Ver todas'}</a>}
    </div>
  )
}
function Timeline({ list }: { list: News[] }) {
  const now=useNow()
  const {queued,nextRelease}=useReader()
  const {edition}=useMarket()
  const stale=now>0 && now-Date.parse(edition.checkedAt)>30*60000
  const wait=queued&&nextRelease&&now?Math.ceil((nextRelease-now)/60000):0
  const sorted=list.filter(a=>relevanteCapa(a)&&!/^ata\b/i.test(a.title)).slice(0,5)
  if(!sorted.length)return null
  return (
    <aside className="timeline" aria-label="Últimas notícias">
      <div className="row">
        <h2>
          <i className={stale?"live-dot stale":"live-dot"} aria-hidden="true" />
          Últimas notícias
        </h2>
        <small>{stale?"edição anterior":"atualização automática"}</small>
      </div>
      <p className="live-note">{stale && sorted.length ? 'Última coleta '+ago(edition.checkedAt,now) : sorted.length ? 'Última notícia '+ago(sorted[0].date,now) : 'Sem novos destaques no momento.'}{wait>0?' · próxima atualização em '+wait+' min':''}</p>
      <div className="times" aria-live="polite">
        {sorted.map((a) => (
          <a key={a.id} className="live-item" href={pageUrl(href(a))}>
            <time dateTime={a.date}>{ago(a.date,now)} · {hour(a.date)}</time>
            <h3>{a.title}</h3>
            {a.source&&<small className="live-source">{a.source}</small>}
          </a>
        ))}
      </div>
      <a className="allnews" href={pageUrl('/ultimas')}>
        Ver todas as notícias
      </a>
    </aside>
  )
}
function List({ list }: { list: News[] }) {

  // Resultados de busca e salvos continuam acessíveis se a imagem falhar.
  const visible=Array.from(new Map(list.map(a=>[a.id,a])).values())
  return (
    <div className="newsList">
      {visible.map((a) => {
        return <article key={a.id}>
          {comFotoReal(a)&&<a href={pageUrl(href(a))} className="listpic" aria-label={a.title}>
            <img ref={checkImage} onError={e=>fotoFallback(e.currentTarget)} src={a.img||img(a.pic)} alt={a.title} loading="lazy" decoding="async" />
          </a>}
          <div>
            <Kicker a={a} />
            <h2>
              <a href={pageUrl(href(a))}>{a.title}</a>
            </h2>
            <p>{a.intro}</p>
            <Ago a={a} />
          </div>
          <Save a={a} />
        </article>
      })}
    </div>
  )
}
const tools = [
  { name: 'Juros compostos', slug: 'juros', icon: Calculator, note: 'Simule aportes e rendimentos.' },
  { name: 'Retorno real e inflação', slug: 'inflacao', icon: Calculator, note: 'Quanto sobra depois da inflação.' },
  { name: 'Aposentadoria', slug: 'aposentadoria', icon: Landmark, note: 'Patrimônio e renda em poder de compra de hoje.' },
  {
    name: 'Reserva de emergência',
    slug: 'reserva',
    icon: Landmark,
    note: 'Veja quantos meses de despesas você cobre.',
  },
  { name: 'Conversor de moedas', slug: 'cambio', icon: Coins, note: 'Compare real, dólar e euro.' },
  { name: 'Minha carteira', slug: 'carteira', icon: Wallet, note: 'Registre compras e acompanhe o saldo.' },
]
function Urgent({items,clock}:{items:News[],clock:number}){
 const [now,set]=useState(0)
 useEffect(()=>{set(Date.now());const t=setInterval(()=>{if(!document.hidden)set(Date.now())},15000);return ()=>clearInterval(t)},[])
 const n=breaking(items,now)
 return <>{n&&<a className="urgent" role="status" href={pageUrl(href(n))}>{n.source} · {n.title}</a>}<Home clock={now || clock}/></>
}

import {foraDaCapa} from './idioma'
function StockList(){
  const {assets}=useMarket()
  return (
        <section className="block indicators">
          <Title to="/painel" label="Ver painel">
            Bolsa brasileira
          </Title>
          <p>Datas de referência por ativo. Cotações sujeitas a atraso.</p>
          {[assets[0],...assets.slice(3,8)].filter(Boolean).map((a) => (
            <a href={pageUrl('/cotacoes/' + a.code)} key={a.code}>
              <strong>{a.name} <small>{compact(a)}</small></strong>
              <span>{a.code==='ibov'?a.price.toLocaleString('pt-BR')+' pts':brlSafe(a.price)}</span>
              <b className={a.change > 0 ? 'up' : a.change < 0 ? 'down' : 'flat'}>{perc(a.change)}</b>
            </a>
          ))}
        </section>
  )
}
function selectBlocks(items:News[],clock:number){
  const {lead:chosen,wire,latest:freshness}=frontPage(items,clock)
  const lead=chosen || items.find(relevanteCapa) || articles[0] || items[0]
  if(!lead)return null
  // Capa densa estilo portal de notícias: muita matéria, TODA externa com
  // foto real da matéria (sem foto não entra), nenhuma foto repetida entre
  // seções. Plantão (Timeline) é texto e mostra também as sem foto.
  const usadosId=new Set<string>(),usadosFoto=new Set<string>()
  const pegar=(pool:News[],n:number)=>{
   const out:News[]=[]
   for(const a of pool){
    if(out.length>=n)break
    const foto=fotoChave(a)
    if(!comFotoReal(a)||!recente48(a,clock)||!relevanteCapa(a)||usadosId.has(a.id)||usadosFoto.has(foto))continue
    usadosId.add(a.id);usadosFoto.add(foto);out.push(a)
   }
   return out
  }
  const pool=[lead,...wire,...items]
  const heroSlides=pegar(pool,1)
  if(!heroSlides.length){heroSlides.push(lead);usadosId.add(lead.id)}
  const second=pegar(pool,2)
  const updates=freshness.filter(n=>!usadosId.has(n.id)&&relevanteCapa(n)&&!/^ata\b/i.test(n.title)).slice(0,5)
  updates.forEach(n=>usadosId.add(n.id))
  const mercados:News[]=[]
  for(const a of items.filter(a=>['mercados','economia','cripto','investimentos'].includes(a.cat))){if(mercados.length>=5)break;const foto=fotoChave(a);if(comFotoReal(a)&&recente48(a,clock)&&(relevanteCapa(a)||['mercados','cripto'].includes(a.cat))&&!/cultura|educa/i.test(a.source||'')&&a.id.startsWith('ext-')&&!usadosId.has(a.id)&&!usadosFoto.has(foto)&&!/^agenda de/i.test(a.title)){usadosId.add(a.id);usadosFoto.add(foto);mercados.push(a)}}
  // Links de apoio só precisam de título. Reserve as fotos para outras seções.
  const support:News[]=[]
  const plantao=new Set(freshness.filter(relevanteCapa).slice(0,5).map(a=>a.id))
  for(const a of items){
    if(support.length===3)break
    if(comFotoReal(a)&&!usadosId.has(a.id)&&!plantao.has(a.id)&&recente48(a,clock)&&relevanteCapa(a)){
      usadosId.add(a.id)
      support.push(a)
    }
  }
  const highlights=pegar(items.filter(a=>['economia','mercados','politica','cripto'].includes(a.cat)),4)
  const finance=pegar(items.filter(a=>a.cat==='financas'||a.cat==='investimentos'),4)
  const business=pegar(items.filter(a=>a.cat==='negocios'),4)
  const ultimasFoto=pegar(pool,4)
  return {heroSlides,support,second,highlights,mercados,finance,business,ultimasFoto,freshness,updates}
}
function Home({clock}:{clock:number}) {
  const { items: originais } = useReader()
  // A lista completa e os links originais continuam disponíveis em Últimas.
  const items=useMemo(()=>originais.filter(a=>!foraDaCapa(a.title,a.url)),[originais])
  const blocks=useMemo(()=>selectBlocks(items,clock),[items,clock])
  if(!blocks)return <div className="empty"><h1>Edição temporariamente indisponível</h1><a href={pageUrl('/ferramentas')}>Abrir ferramentas financeiras</a></div>
  const {heroSlides,support,second,highlights,mercados,finance,business,ultimasFoto,freshness,updates}=blocks
  return (
    <div className="home">
      {!freshness.length&&<p role="status">Sem novos destaques externos. <a href="./status.html">Consultar a última coleta</a></p>}
      <div className="lead">
        <div className="primary">
          <Hero key={heroSlides.map(a=>a.id+a.img).join("|")} slides={heroSlides} />
          <div className="support">
            {support.map((a) => (
              <a key={a.id} href={pageUrl(href(a))}>
                {a.title}
              </a>
            ))}
          </div>
        </div>
        <div className="second">
          {second.map((a,i)=><Card key={a.id} a={a} principal eager={i===0} />)}
        </div>
        <Timeline list={updates} />
      </div>
      <Instagram/>
      {highlights.length>0&&<section className="block">
        <Title to="/destaques" label="Ver destaques" icon={<TrendingUp size={27} />}>
          Em alta
        </Title>
        <div className="four">
          {highlights.map(a => (
            <Card key={a.id} a={a} />
          ))}
        </div>
      </section>}
      <div className="lower">
        {mercados.length>0 && <section className="block">
          <Title to="/mercados">Mercados</Title>
          <List list={mercados} />
        </section>}
        <StockList/>
      </div>
      {finance.length>0&&<section className="block">
        <Title to="/financas">Seu dinheiro</Title>
        <div className="four">
          {finance.map(a => (
            <Card key={a.id} a={a} />
          ))}
        </div>
      </section>}
      {business.length>0&&<section className="block">
        <Title to="/negocios">Negócios</Title>
        <div className="biz">
          <Card a={business[0]} />
          <div>
            {business.slice(1,4).map(a=><Card key={a.id} a={a} />)}
          </div>
        </div>
      </section>}
      {ultimasFoto.length>0&&<section className="block">
        <Title to="/ultimas" label="Ver todas">Últimas com foto</Title>
        <List list={ultimasFoto} />
      </section>}
      <section className="block">
        <Title to="/ferramentas" label="Abrir ferramentas">
          Ferramentas
        </Title>
        <div className="four quickTools">
          {tools.map((t) => (
            <a
              className="tool"
              key={t.slug}
              href={pageUrl(t.slug === 'carteira' ? '/carteira' : '/ferramentas/' + t.slug)}
            >
              <t.icon size={27} />
              <h3>{t.name}</h3>
              <p>{t.note}</p>
            </a>
          ))}
        </div>
      </section>
    </div>
  )
}
function brlSafe(price: number) {
  return 'R$ ' + fmt(price)
}
function ArticlePage({ a }: { a: News }) {
  const { items, notice } = useReader()
  const external = a.archive || a.id.startsWith('ext-')
  useEffect(()=>{document.title=a.title+' | WorthPeak'},[a.title])
  const [size, setSize] = useState(19)
  useEffect(()=>{
    try{
      const n=Number(localStorage.getItem('wp:leitura'))
      if(Number.isInteger(n)&&n>=16&&n<=25)setSize(n)
    }catch{}
  },[])
  function resize(n:number){
    setSize(n)
    try{localStorage.setItem('wp:leitura',String(n))}catch{}
  }
  const touch = useRef<{x:number,y:number,id:number}|null>(null)
  function virar(dx:number){
    const i = items.findIndex((b) => b.id === a.id)
    const alvo = i >= 0 ? items[i + (dx < 0 ? 1 : -1)] : (dx < 0 ? items.find((b) => b.id !== a.id) : undefined)
    if (Math.abs(dx) > 50 && alvo) location.href = pageUrl(href(alvo))
  }
  const related = [
    ...items.filter((b) => b.cat === a.cat && b.id !== a.id),
    ...items.filter((b) => b.cat !== a.cat),
  ].filter(comFotoReal).slice(0, 4)
  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href)
      notice('Link copiado')
    } catch {
      window.prompt('Copie o link da matéria', location.href)
    }
  }
  return (
    <>
      <div className="articlepage" style={{touchAction:'pan-y pinch-zoom'}}
        onPointerDown={e=>{
          touch.current=e.pointerType==='touch' && e.isPrimary && !(e.target as Element).closest('a,button,input,select,textarea,summary')
            ? {x:e.clientX,y:e.clientY,id:e.pointerId}:null
        }}
        onPointerUp={e=>{
          const start=touch.current
          touch.current=null
          if(!start || e.pointerId!==start.id || window.getSelection()?.toString())return
          const dx=e.clientX-start.x
          if(Math.abs(dx)>75 && Math.abs(dx)>2*Math.abs(e.clientY-start.y))virar(dx)
        }}
        onPointerCancel={()=>{touch.current=null}}>
        <article>
          <ReadingProgress/><div className="crumb">
            <a href={pageUrl('/')}>Início</a>
            <ChevronRight size={15} />
            <a href={pageUrl('/' + a.cat)}>{sections[a.cat]}</a>
          </div>
          <h1>{a.title}</h1><ArticleTools a={a}/>
          {a.archive&&<strong>Arquivo WorthPeak</strong>}{a.intro&&<p className="intro" style={{fontSize:size}}>{a.intro}</p>}
          {impact(a)&&<p className="impact impactbig">{impact(a)}</p>}
          <AssetChips a={a} />
          <div className="by">
            <div>
              <b>{external ? a.source : a.id.startsWith('wp-') ? 'Minha redação' : <a href="./autor-worthpeak.html">WorthPeak</a>}</b>
              <small>
                {strDate(a.date)} às {strDate(a.date, true)} ·{' '}
                {external ? 'Resumo da fonte' : Math.ceil(a.body.join(' ').split(' ').length / 180)+' min de leitura'}
              </small>
            </div>
            <div className="actions">
              <Save a={a} full />
              <button className="action" onClick={copy}>
                <Link2 size={18} />
                Copiar link
              </button>
              <button
                className="iconbtn"
                aria-label="Diminuir texto"
                disabled={size <= 16}
                onClick={() => resize(size - 1)}
              >
                <Minus size={17} />
              </button>
              <button
                className="iconbtn"
                disabled={size >= 25}
                aria-label="Aumentar texto"
                onClick={() => resize(size + 1)}
              >
                <Plus size={17} />
              </button>
            </div>
          </div>
          {external && a.img && <figure>
            <img fetchPriority="high" className="wide" ref={checkImage} onError={e=>fotoFallback(e.currentTarget)} src={a.img} alt={a.title} />
            <figcaption>Imagem divulgada por {a.source}</figcaption>
          </figure>}
          {external && <a className="btn open-source" href={a.url} target="_blank" rel="noopener noreferrer">Ler a notícia completa · {a.source}</a>}
          {!external && <figure>
            <img fetchPriority="high" className="wide" ref={checkImage} onError={e=>fotoFallback(e.currentTarget)} src={a.img||img(a.pic)} alt={a.title} />
            <figcaption>{a.pic === 'reforma' ? 'Foto ilustrativa: Tima Miroshnichenko/Pexels' : 'Imagem ilustrativa gerada com IA'}</figcaption>
          </figure>}
          <div className="bodytext" style={{ fontSize: size }}>
            {a.body.map((p, i) =>
              p.startsWith('#') ? <h2 key={i}>{p.slice(1)}</h2> : <p key={i}>{p}</p>,
            )}
          </div>
          {!external && a.source && (
            <div className="source">
              Fonte ·{' '}
              {a.url ? (
                <a href={pageUrl(a.url)} target="_blank" rel="noopener noreferrer">
                  {a.source}
                </a>
              ) : (
                a.source
              )}
            </div>
          )}
          {a.cat === 'financas' || a.cat === 'investimentos' ? (
            <a className="btn" href={pageUrl('/ferramentas')}>
              Explorar simuladores
            </a>
          ) : (
            <a className="btn" href={pageUrl('/cotacoes')}>
              Consultar cotações
            </a>
          )}
          {!external&&!a.id.startsWith("wp-")&&<Ad slot={slots.article}/>}
        </article>
        {related.length>0 && <aside>
          <Title>Leia também</Title>
          {related.map((b) => (
            <Card key={b.id} a={b} />
          ))}
        </aside>}
      </div>
    </>
  )
}
function Collection({ page, query }: { page: string; query: string }) {
  const { items, data } = useReader(),
    [q, setQ] = useState(query),
    [filter, setFilter] = useState(''),
    [limit, more] = useState(8),
    [recent,setRecent]=useState<string[]>([])
  useEffect(()=>{try{setRecent(JSON.parse(localStorage.getItem('wp:buscas')||'[]').filter((x:any)=>typeof x==='string').slice(0,5))}catch{}},[])
  const topical=Object.hasOwn(topics,page)||page==='autor-worthpeak'
  const options = topical ? items.filter(n=>inTopic(n,page)) :
    page === 'busca'
      ? matches(items, q)
      : page === 'salvos'
        ? items.filter((i) => data.saved[i.id])
        : page === 'destaques'
          ? items.filter(a=>['economia','mercados','negocios','investimentos','financas'].includes(a.cat)).slice(0,16)
          : sections[page]
            ? items.filter((i) => i.cat === page)
            : items
  const list = options.filter(a => comFotoReal(a) &&
    (!filter || a.cat === filter) &&
    (page==='busca'||page==='salvos'||!foraDaCapa(a.title,a.url))
  )
  const title =
    (page==='autor-worthpeak'?'Redação WorthPeak':topics[page]?.[0]) || sections[page] ||
    (
      {
        ultimas: 'Últimas notícias',
        busca: 'Buscar',
        salvos: 'Matérias salvas',
        destaques: 'Em alta',
      } as Record<string, string>
    )[page]
  return (
    <div className="collection">
      <h1>{title}</h1>
      {(topical||sections[page])&&list.length>0&&<p className="muted">{list.length} {list.length===1?'publicação':'publicações'}</p>}
      {page === 'busca' && (
        <>
          <form className="searchform" role="search" action="./busca.html" onSubmit={()=>{const t=q.trim();if(t){const v=[t,...recent.filter(x=>norm(x)!==norm(t))].slice(0,5);setRecent(v);try{localStorage.setItem('wp:buscas',JSON.stringify(v))}catch{}}}}>
            <Search aria-hidden="true" />
            <input
              type="search" enterKeyHint="search" autoComplete="off"
              aria-label="Pesquisar"
              name="q"
              placeholder="Pesquisar notícias e ativos"
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                more(8)
                setFilter('')
              }}
            />
            {q&&<button type="button" className="btn" onClick={()=>{setQ('');more(8)}}>Limpar</button>}
            <button className="btn">Buscar</button>
          </form>
          {!q&&recent.length>0&&<div className="chips" aria-label="Buscas recentes">{recent.map(x=><button key={x} onClick={()=>setQ(x)}>{x}</button>)}<button onClick={()=>{setRecent([]);try{localStorage.removeItem('wp:buscas')}catch{}}}>Apagar recentes</button></div>}
          <p aria-live="polite" className="muted">{q?list.length+(list.length===1?' matéria encontrada':' matérias encontradas')+' para “'+q+'”':''}</p>
          <AssetResults q={q} />
        </>
      )}
      {page === 'mercados' && (
        <a className="btn" href={pageUrl('/cotacoes')}>
          <ChartNoAxesCombined />
          Ver cotações e gráficos
        </a>
      )}
      {!sections[page] && options.length > 0 && (
        <div className="chips">
          {['', ...Object.keys(sections).filter((c) => options.some((i) => i.cat === c))].map(
            (c) => (
              <button
                key={c}
                aria-pressed={filter === c}
                onClick={() => {
                  setFilter(c)
                  more(8)
                }}
              >
                {sections[c] || 'Todas'}
              </button>
            ),
          )}
        </div>
      )}
      {list.length ? (
        <List list={list.slice(0, limit)} />
      ) : (
        <div className="empty">
          <Bookmark />
          <h2>{page === 'salvos' ? 'Sua lista está vazia' : 'Nenhuma notícia encontrada'}</h2>
          <p>
            {page === 'salvos'
              ? 'Use o marcador de uma matéria para guardar a leitura aqui.'
              : 'Tente outra palavra ou explore as últimas notícias.'}
          </p>
          <a href={pageUrl('/ultimas')} className="btn">
            Ver últimas notícias
          </a>
        </div>
      )}
      {list.length > limit && (
        <button className="btn load" onClick={() => more(limit + 8)}>
          Mostrar mais
        </button>
      )}
    </div>
  )
}

function JornalBox() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle'|'busy'|'ok'|'erro'>('idle')
  async function assinar(e: React.FormEvent) {
    e.preventDefault()
    if (state === 'busy') return
    setState('busy')
    try {
      const r = await fetch('https://flppihmxqirwrfoxxkrw.supabase.co/functions/v1/worthpeak-jornal', {
        method: 'POST', signal:AbortSignal.timeout(15000), credentials:'omit', redirect:'error', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ acao: 'assinar', email: email.trim() }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok || !d.ok) throw Error(d.erro || 'falha')
      setState('ok')
    } catch { setState('erro') }
  }
  return (
    <section id="newsletter" className="jornalbox" aria-label="Notícia WorthPeak por e-mail">
      <div>
        <span className="jornaltag">Notícia WorthPeak</span>
        <strong>As manchetes que movem o seu dinheiro, três vezes ao dia.</strong>
        <p>Economia, mercados e cotações em edição enxuta, direto no seu e-mail. Grátis, sem spam, cancele quando quiser.</p>
        <ul className="jornalhoras"><li><b>8h</b> abertura</li><li><b>14h</b> meio do pregão</li><li><b>19h</b> fechamento</li></ul>
      </div>
      {state === 'ok' ? (
        <p className="jornalok" role="status">Confira seu e-mail e confirme a assinatura para começar a receber a Notícia WorthPeak.</p>
      ) : (
        <form onSubmit={assinar}>
          <label className="sr" htmlFor="jornal-email">Seu e-mail</label>
          <input id="jornal-email" type="email" required autoComplete="email" placeholder="seu@email.com"
            value={email} onChange={(e) => setEmail(e.target.value)} />
          <button type="submit" disabled={state === 'busy'}>{state === 'busy' ? 'Enviando…' : 'Assinar grátis'}</button>
          {state === 'erro' && <p className="jornalerr" role="alert">Não conseguimos registrar sua assinatura agora. Tente novamente em alguns minutos.</p>}
        </form>
      )}
    </section>
  )
}
function Info({page}:{page:string}){
 const {edition}=useMarket()
 const [time,tick]=useState(0)
 useEffect(()=>{tick(Date.now());const t=setInterval(()=>{if(!document.hidden)tick(Date.now())},30000);return ()=>clearInterval(t)},[])
 const minutes=Math.floor((time-Date.parse(edition.checkedAt))/60000)
 return <section className="collection about">
 {page==='status'?<><h1>Status das atualizações</h1>
 <p role="status">{!time?'Consultando a edição…':minutes>=5?'Coleta atrasada':edition.errors.length?'Atualização parcial':'Coleta recente'} · {stamp(edition.checkedAt)} (Brasília)</p>
 <p>{edition.news.length} notícias recebidas · {Object.keys(edition.quotes).length} séries de mercado. Em caso de falha, o portal pode exibir dados anteriores.</p>
 <h2>Última consulta bem-sucedida por canal</h2>
 {Object.entries(edition.feeds).filter(([k])=>!k.includes('attempt')).sort().map(([k,v])=><p key={k}>{k} · {stamp(v)}</p>)}
 <h2>Falhas informadas na edição</h2><p>{edition.errors.map(x=>x.split(' ')[0]).join(', ')||'Nenhuma falha registrada.'}</p></>:
 page==='contato'?<><h1>Contato e correções</h1><p>Para pedir uma correção, envie o link da matéria, o trecho questionado e uma fonte que ajude a conferir a informação. Evite enviar dados financeiros ou documentos pessoais.</p>
 <a className="btn" href="https://www.instagram.com/worthpeakofficial/" rel="noreferrer">Abrir @worthpeakofficial</a>
 <h2>Como avaliamos as notícias</h2><p>O portal compara títulos e endereços, verifica datas e aceita links de fontes cadastradas. Esses filtros não confirmam a veracidade de cada afirmação. O aviso de urgência reproduz a indicação da fonte durante a primeira hora.</p></>:
 page==='privacidade'?<><h1>Privacidade</h1><p>Quando a medição de audiência está ativa, o portal envia o código da matéria após dez segundos de leitura. O serviço usa o IP para limitar repetições e soma as leituras por dia. Quando houver anúncios do Google, o provedor poderá usar cookies e identificadores conforme as preferências de privacidade aplicáveis.</p><p>As preferências, contagens de leitura, alertas, a carteira, a redação pessoal, as notícias salvas e uma cópia da edição ficam neste navegador. Limpar os dados do site remove esses registros locais. Arquivos exportados continuam no dispositivo.</p>
 <p>O Supabase recebe seu e-mail para confirmar a assinatura e o serviço de entrega Resend processa os envios. Use o link de cancelamento na mensagem para interromper o recebimento.</p>
 <p>Ao consultar as cotações, seu navegador pode se conectar diretamente a fornecedores como Binance, AwesomeAPI e Banco Central, que recebem dados técnicos como o endereço IP.</p>
 <p>Para solicitar acesso, correção ou exclusão de dados, use o <a href="./contato.html">canal de contato</a>. Não publique informações pessoais em comentários.</p></>:
 <><h1>Termos de uso</h1><p>A WorthPeak oferece notícias, cotações e simulações para fins informativos. Os preços podem ter atraso. A carteira não realiza operações e as simulações não garantem rentabilidade.</p>
 <p>Resumos externos levam à publicação original. Consulte a fonte e a data antes de usar os dados. A autoria e os direitos dos materiais de terceiros permanecem com seus titulares.</p>
 <p>Guarde uma cópia da carteira antes de limpar os dados do navegador. Consulte a <a href="./privacidade.html">política de privacidade</a> e o <a href="./contato.html">canal de correções</a>.</p></>}
 </section>
}
function Footer() {
  return (
    <footer>
      <div className="wrap">
        <JornalBox />
        <div className="footgrid">
          <div>
            <SiteName />
            <p>Economia, mercados e finanças pessoais.</p>
          </div>
          {[links.slice(1, 6), links.slice(6), extras].map((l, i) => (
            <div key={i}>
              <strong>{['Notícias', 'Explore', 'WorthPeak'][i]}</strong>
              {l.map(([s, title]) => (
                <a key={s} href={pageUrl('/' + s)}>
                  {title}
                </a>
              ))}
            </div>
          ))}
        </div>
        <div className="fine">
          <a href="./sobre.html#editorial">Política editorial</a> · <a href="./sobre.html#correcoes">Correções</a> · <a href="./anuncie.html">Anuncie</a> · <a href="./feed.xml">RSS</a> · <a href="./status.html">Status</a> · <a href="./contato.html">Contato e correções</a> · <a href="./termos.html">Termos</a> · <a href="./privacidade.html">Privacidade</a> · © 2026 WorthPeak · Conteúdo informativo. As cotações podem ter atraso e as simulações não
          garantem retorno.
        </div>
      </div>
    </footer>
  )
}
function About() {
  return (
    <div className="collection about">
      <h1>Sobre a WorthPeak</h1>
      <p>
        O portal reúne notícias de economia e ferramentas para entender como os números do mercado
        chegam ao orçamento. Cada matéria da edição traz a referência utilizada e a data de edição.
      </p>
      <h2>Critérios editoriais</h2>
      <p>
        A capa reúne títulos e trechos dos canais da Agência Brasil, da Agência Câmara e do IBGE.
        Cada resumo leva à publicação original. O acervo de dezembro de 2026 foi preparado com
        assistência de IA. As legendas indicam os créditos das fotos ou o uso de ilustrações geradas por IA.
      </p>
      <h2>Dados de mercado</h2>
      <p>
        Bitcoin e Ethereum em reais usam intervalos encerrados de 15 minutos da Binance.
        O câmbio pode vir de ExchangeRate, AwesomeAPI ou PTAX do Banco Central. Confira a fonte e o horário em cada ativo. As cotações de ações e do Ibovespa fornecidas pela brapi têm pelo menos 15 minutos de atraso. A data do pregão pode ser anterior à última consulta.
        As séries marcadas como arquivo vêm dos boletins do Estadão Conteúdo publicados no UOL.
        Os horários seguem Brasília. Em caso de atraso, o navegador pode consultar a Binance e o Banco Central diretamente, sem enviar cookies ou informações do seu perfil. Se a consulta falhar, conservamos os últimos dados disponíveis.
      </p>
      <h2 id="editorial">Política editorial</h2>
      <p>Resumos externos identificam o veículo de origem e remetem à publicação completa. Cotações devem ser lidas com a data e a fonte indicadas. Imagens ilustrativas não documentam o acontecimento.</p>
      <h2 id="correcoes">Política de correções</h2>
      <p>Para solicitar uma revisão, envie o link, o trecho questionado e a documentação de apoio pelo <a href="./contato.html">canal de contato</a>. Em resumos externos, informe também a versão publicada pela fonte.</p>
      <h2 id="privacidade">Privacidade no portal</h2>
      <p>Quando você assina o boletim, enviamos seu e-mail ao serviço de assinatura no Supabase para confirmar a inscrição e entregar as edições. Para sair da lista, use o link de cancelamento no e-mail.</p>
      <p>Limpar os dados do navegador pode apagar sua carteira, favoritos e textos. Exporte suas posições antes de trocar de aparelho.</p>
      <h2>Área pessoal</h2>
      <p>
        Os favoritos, as posições e os textos da redação ficam armazenados apenas no seu navegador.
        A carteira serve apenas para acompanhamento. O portal não executa ordens nem recebe
        depósitos.
      </p>
      <a className="btn" href={pageUrl('/redacao')}>
        <Newspaper size={18} />
        Abrir redação pessoal
      </a>
    </div>
  )
}
export default function Portal({
  central=true,
  path,
  initial,
  query = '',
}: {
  central?: boolean
  path: string[]
  initial: { profile: Profile; mode: Mode; now: number; edition?: Edition; permalink?:News }
  query?: string
}) {
  const [data, setData] = useState(initial.profile),
    [busy, setBusy] = useState(false),
    [msg, message] = useState('')
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { mode } = initial
  const [now, setNow] = useState(initial.now)
  useEffect(()=>{setNow(Date.now())},[])
  // Refresh only when a scheduled publication falls due, including tabs restored after sleep.
  useEffect(() => {
    const future = Object.values(data.posts)
      .filter((a) => a.status === 'publicada')
      .map((a) => Date.parse(a.date))
      .filter((t) => t > now)
    if (!future.length) return
    const due = Math.min(...future)
    const tick = () => setNow(Date.now())
    const timer = setTimeout(tick, Math.min(2147483647, Math.max(0, due - Date.now() + 50)))
    window.addEventListener('pageshow', tick)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pageshow', tick)
    }
  }, [now, data.posts])
  useEffect(() => {
    if (mode === 'device')
      try {
        const d = localStorage.getItem('worthpeak:portal:v1')
        if (d) {
          const parsed=JSON.parse(d)
          const clean=emptyProfile()
          for(const key of ['saved','positions','posts'] as const){
            const record=parsed?.[key]
            if(record&&typeof record==='object'&&!Array.isArray(record)) clean[key]=record
          }
          setData(clean)
        }
      } catch {}
  }, [mode])
  const notice = (s: string) => {
    message(s)
    if (timeout.current) clearTimeout(timeout.current)
    timeout.current = setTimeout(() => message(''), 3200)
  }
  async function save(c: Change, success: string) {
    if (busy) return false
    setBusy(true)
    try {
      const next = c.kind==='restore' ? {...data,positions:{...data.positions,...c.value}} : { ...data, [c.kind]: { ...data[c.kind], [c.key]: c.value } }
      if (c.kind !== 'restore' && c.value === null) delete next[c.kind][c.key]
      if (mode === 'device') localStorage.setItem('worthpeak:portal:v1', JSON.stringify(next))
      else throw Error('Os dados pessoais exigem armazenamento local.')
      setData(next)
      setNow(Date.now())
      notice(success)
      return true
    } catch {
      notice('Não foi possível salvar. Verifique a conexão e tente novamente.')
      return false
    } finally {
      setBusy(false)
    }
  }
  const board=useEdition(initial.edition,initial.now)
  const selected=useMemo(()=>curate(board.edition.news.filter(enabledNews)),[board.edition.news])
  const queue=useMemo(()=>releaseQueue(selected,now),[selected,now])
  useEffect(()=>{
    if(!queue.nextRelease)return
    const tick=()=>setNow(Date.now())
    const timer=setTimeout(tick,Math.min(2147483647,Math.max(0,queue.nextRelease-Date.now()+50)))
    window.addEventListener('pageshow',tick)
    return ()=>{clearTimeout(timer);window.removeEventListener('pageshow',tick)}
  },[queue.nextRelease])
  const [waiting,waitForEdition]=useState(true)
  useEffect(()=>{
   const timer=setTimeout(()=>waitForEdition(false),13000)
   return ()=>clearTimeout(timer)
  },[])
  const items = useMemo(()=>feed([...queue.released,...articles], data, now),[queue,data,now]),
    [page = '', slug = ''] = path,
    a = items.find((x) => x.id === slug) ?? (slug ? board.edition.news.find(x=>x.id===slug && enabledNews(x) && Date.parse(x.date)<=now) : undefined) ?? (initial.permalink?.id===slug?initial.permalink:undefined)
  return (
    <Exchange.Provider value={board}>
    <Reader.Provider value={{ items, data, save, busy, notice, mode, queued:queue.queued, nextRelease:queue.nextRelease }}>
      <a className="skip" href="#conteudo">
        Ir ao conteúdo
      </a>
      <Header page={page === 'noticia' ? a?.cat || page : page} />
      <Ticker />
      <main className="wrap content" id="conteudo">
        {mode !== 'cloud' && ['salvos', 'carteira', 'redacao'].includes(page) && (
          <p className="device">
            {mode === 'device'
              ? 'As alterações ficam salvas apenas neste navegador.'
              : 'Dados pessoais temporariamente indisponíveis. Recarregue a página para tentar de novo.'}
          </p>
        )}
        {!page ? (
          <Urgent items={items} clock={now}/>
        ) : page === 'noticia' ? (
          a ? (
            <ArticlePage a={a} />
          ) : waiting&&slug.startsWith('ext-') ? (
            <p role="status">Consultando a edição mais recente…</p>
          ) : (
            <div className="empty">
              <h1>Matéria indisponível</h1>
              <p>O link pode estar incompleto ou a edição ainda está carregando.</p>
              <a className="btn" href={pageUrl('/ultimas')}>Ver últimas notícias</a>
            </div>
          )
        ) : page==='anuncie'? <Anuncie/> : ['status','contato','termos','privacidade'].includes(page) ? <Info page={page}/> : page === 'sobre' ? (
          <About />
        ) : page === 'painel' ? <Painel/> : page === 'cotacoes' ? (
          <Market slug={slug} />
        ) : page === 'indicadores' ? (
          <Indicadores />
        ) : page === 'carteira' ? (
          <WalletPage data={data} save={save} busy={busy} />
        ) : page === 'ferramentas' ? (
          <Toolset slug={slug} />
        ) : page === 'redacao' ? (
          <>{central&&<Central items={items.filter(n=>!n.id.startsWith("wp-"))} edition={board.edition}/>}<Studio items={items}/><Desk now={now} data={data} save={save} busy={busy} /></>
        ) : (
          <Collection query={query} page={page} />
        )}
      </main>
      <Footer />
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </Reader.Provider>
    </Exchange.Provider>
  )
}
