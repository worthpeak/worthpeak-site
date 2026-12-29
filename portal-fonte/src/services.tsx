'use client'
import { pageUrl } from './urls'
import { useState, useMemo, useRef, useEffect, type FormEvent } from 'react'
import { Plus, Trash2, Pencil, X, Newspaper, Wallet, Star, Bell } from 'lucide-react'
import {useMarket,compact,observed} from './market'
import { stamp,brDay } from './edition'
import { priceText, fmt, brl, perc, sourceDay } from './quotes'
import { sections, photos, type Post } from './news'
import { type Profile, type Change, toSlug, strDate } from './profile'
import { candles,sma,ema,rsi,volatility,maxDrawdown,historicalVaR,sharpe,supportResistance,sortino,expectedShortfall,macd,bollinger } from './quant'
import { compoundSeries,realReturnPct,purchasingPower,retirement,portfolioRisk,portfolioSeries } from './finance'
type Props = { data: Profile; busy: boolean; save: (req: Change, msg: string) => Promise<boolean> }
function Graph({
  values,
  labels,
  display,
}: {
  values: number[]
  labels: string[]
  display: (n: number) => string
}) {
  const [sel, set] = useState<number | null>(null)
  const max = Math.max(...values),
    min = Math.min(...values),
    width = 680,
    height = 210
  const y = (v: number) => height - ((v - min) / (max - min || 1)) * 180
  const x = (i: number) => (i * width) / Math.max(values.length - 1, 1)
  const pts = values.map((v, i) => x(i) + ',' + y(v)).join(' ')
  const idx = sel == null ? values.length - 1 : Math.min(values.length - 1, sel)
  const color = values.at(-1)! > values[0] ? '#007a49' : values.at(-1)! < values[0] ? '#c92b38' : '#535353'
  return (
    <div className="graph">
      <div className="row">
        <strong>{labels[idx]}</strong>
        <b>{display(values[idx])}</b>
      </div>
      <svg
        viewBox="-6 0 692 227"
        aria-label="Gráfico de evolução"
        role="img"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          set(
            Math.max(
              0,
              Math.min(
                values.length - 1,
                Math.round(((e.clientX - box.left) / box.width) * (values.length - 1)),
              ),
            ),
          )
        }}
        onPointerLeave={() => set(null)}
      >
        <defs>
          <linearGradient id="fade" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor={color} stopOpacity=".22" />
            <stop offset="1" stopColor={color} stopOpacity=".01" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((l) => (
          <line
            key={l}
            x1="0"
            x2="680"
            y1={30 + l * 45}
            y2={30 + l * 45}
            stroke="#dedede"
            strokeDasharray="4 5"
          />
        ))}
        
        <polyline
          points={pts}
          fill="none"
          stroke={color}
          strokeWidth="3.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <line
          x1={x(idx)}
          x2={x(idx)}
          y1={y(values[idx])}
          y2={220}
          stroke={color}
          strokeDasharray="4 5"
        />
        <circle cx={x(idx)} cy={y(values[idx])} r="5" fill={color} />
      </svg>
      <div className="row">
        <small>{labels[0]}</small>
        <small>{labels[labels.length - 1]}</small>
      </div>
    </div>
  )
}

function QuantChart({values,labels,display,crypto}:{values:number[];labels:string[];display:(n:number)=>string;crypto:boolean}){
 const per=crypto?4:1
 const cs=useMemo(()=>candles(values,per),[values,per])
 const [mode,setMode]=useState<'candle'|'line'|'area'>('candle')
 const [log,setLog]=useState(false)
 const [showMacd,setShowMacd]=useState(true)
 const [showBoll,setShowBoll]=useState(true)
 const [pct,setPct]=useState(false)
 const box=useRef<HTMLDivElement>(null)
 const [view,setView]=useState<[number,number]|null>(null)
 const [hover,setHover]=useState<number|null>(null)
 const pointers=useRef(new Map<number,number>())
 const drag=useRef<{x:number;view:[number,number];dist:number}|null>(null)
 useEffect(()=>{setView(null);setHover(null)},[cs.length,labels.at(-1)])
 const W=720,H=300,pad=8,n=cs.length
 const [a,b]=view??[0,Math.max(0,n-1)]
 const base=pct&&cs[Math.floor(a)]?cs[Math.floor(a)].c:1
 const dcs=pct?cs.map(c=>({o:(c.o/base-1)*100,h:(c.h/base-1)*100,l:(c.l/base-1)*100,c:(c.c/base-1)*100})):cs
 const vis=dcs.slice(Math.floor(a),Math.ceil(b)+1)
 const all=vis.flatMap(c=>[c.h,c.l]),lo0=Math.min(...all),hi0=Math.max(...all)
 const useLog=log&&!pct
 const t=(v:number)=>useLog?Math.log(Math.max(v,1e-9)):v,inv=(v:number)=>useLog?Math.exp(v):v
 const tlo=t(lo0),thi=t(hi0),rg=(thi-tlo)||1
 const x=(i:number)=>pad+(i-a+.5)*(W-2*pad)/Math.max(1,b-a+1)
 const y=(v:number)=>10+(thi-t(v))/rg*(H-40)
 const bw=Math.max(2,(W-2*pad)/Math.max(1,b-a+1)*.62)
 const closes=useMemo(()=>cs.map(c=>c.c),[cs])
 const dcloses=pct?dcs.map(c=>c.c):closes
 const s9=useMemo(()=>sma(closes,9),[closes]),e21=useMemo(()=>ema(closes,21),[closes])
 const mac=useMemo(()=>macd(closes),[closes]),boll=useMemo(()=>bollinger(closes),[closes])
 const move=useMemo(()=>cs.map(c=>c.o?Math.abs(c.h-c.l)/c.o*100:0),[cs])
 const tr=(v:number)=>pct?(v/base-1)*100:v
 const line=(arr:(number|null)[])=>arr.map((v,i)=>v===null||i<a||i>b?'':x(i)+','+y(tr(v))).filter(Boolean).join(' ')
 const lineRaw=(arr:(number|null)[])=>arr.map((v,i)=>v===null||i<a||i>b?'':x(i)+','+y(v)).filter(Boolean).join(' ')
 const closeLine=lineRaw(dcloses)
 const areaPts=closeLine?pad+','+(H-30)+' '+closeLine+' '+(W-pad)+','+(H-30):''
 const up=closes.at(-1)!>=closes[0],colMain=up?'#16a34a':'#dc2626'
 const stats=useMemo(()=>{const r=rsi(values),rl=r.filter((z):z is number=>z!==null).at(-1),sr=supportResistance(values),ppy=crypto?365*96:252
  return [['RSI 14',rl===undefined?'—':rl.toFixed(1)],['Volatilidade anual',volatility(values,ppy).toFixed(1)+'%'],['Drawdown máx.',maxDrawdown(values).toFixed(2)+'%'],['VaR 95% (período)',historicalVaR(values).toFixed(2)+'%'],['Expected Shortfall 95%',expectedShortfall(values).toFixed(2)+'%'],['Sharpe anual',sharpe(values,ppy).toFixed(2)],['Sortino anual',sortino(values,ppy).toFixed(2)],['Suporte',display(sr.suporte)],['Resistência',display(sr.resistencia)]] as [string,string][]},[values,crypto,display])
 const clampView=(na:number,nb:number):[number,number]=>{const span=Math.max(4,Math.min(n-1||4,nb-na));na=Math.max(0,Math.min(na,Math.max(0,n-1-span)));return[na,na+span]}
 const zoom=(f:number,center=(a+b)/2)=>setView(clampView(center-(center-a)*f,center+(b-center)*f))
 const idxAt=(clientX:number,el:Element)=>{const r=el.getBoundingClientRect();return Math.max(0,Math.min(n-1,Math.round(a+((clientX-r.left)/r.width)*(b-a))))}
 const hi=hover??n-1,hc=cs[hi],hlabel=labels[Math.min(labels.length-1,hi*per)]??''
 const hvar=hc&&hc.o?((hc.c/hc.o-1)*100):0
 return <div className="quant" ref={box}>
 <div className="chips quanttools" role="group" aria-label="Tipo e escala do gráfico">
  {([['candle','Candles'],['line','Linha'],['area','Área']] as const).map(([m,l])=><button key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{l}</button>)}
  <button aria-pressed={log} onClick={()=>setLog(!log)}>Escala log</button>
  <button aria-label="Aproximar" onClick={()=>zoom(.6)}>+</button>
  <button aria-label="Afastar" onClick={()=>zoom(1.6)}>−</button>
  <button aria-pressed={showBoll} onClick={()=>setShowBoll(!showBoll)}>Bollinger</button>
  <button aria-pressed={showMacd} onClick={()=>setShowMacd(!showMacd)}>MACD</button>
  <button aria-pressed={pct} onClick={()=>setPct(!pct)}>Comparar %</button>
  <button onClick={()=>{setView(null);setHover(null)}}>Tudo</button>
  <button aria-label="Tela cheia" onClick={()=>{const el=box.current;if(!el)return;document.fullscreenElement?document.exitFullscreen():el.requestFullscreen?.().catch(()=>{})}}>Tela cheia</button>
 </div>
 {hc&&<p className="quantread" aria-live="polite"><b>{hlabel}</b> A {display(hc.o)} · Máx {display(hc.h)} · Mín {display(hc.l)} · F {display(hc.c)} <b className={hvar>0?'up':hvar<0?'down':'flat'}>{hvar>=0?'+':''}{hvar.toFixed(2)}%</b></p>}
 <svg viewBox={'0 0 '+W+' '+H} role="img" tabIndex={0} aria-label={"Gráfico interativo com "+n+" registros. Arraste para mover, roda ou pinça para zoom, setas, Home e End movem o cursor"} className="quantsvg"
  onWheel={e=>{e.preventDefault();zoom(e.deltaY<0?.8:1.25,idxAt(e.clientX,e.currentTarget))}}
  onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);pointers.current.set(e.pointerId,e.clientX);drag.current={x:e.clientX,view:[a,b],dist:pointers.current.size===2?Math.abs([...pointers.current.values()][0]-[...pointers.current.values()][1]):0};setHover(idxAt(e.clientX,e.currentTarget))}}
  onPointerMove={e=>{if(!pointers.current.has(e.pointerId)){setHover(idxAt(e.clientX,e.currentTarget));return}
   pointers.current.set(e.pointerId,e.clientX);const r=e.currentTarget.getBoundingClientRect(),span=b-a
   if(pointers.current.size===2&&drag.current){const v=[...pointers.current.values()],d=Math.abs(v[0]-v[1]);if(drag.current.dist>0&&d>0)zoom(drag.current.dist/d,(a+b)/2);drag.current.dist=d}
   else if(drag.current){const dx=(e.clientX-drag.current.x)/r.width*span;setView(clampView(drag.current.view[0]-dx,drag.current.view[1]-dx));setHover(idxAt(e.clientX,e.currentTarget))}}}
  onPointerUp={e=>{pointers.current.delete(e.pointerId);if(!pointers.current.size)drag.current=null}}
  onPointerCancel={e=>{pointers.current.delete(e.pointerId);drag.current=null}}
  onPointerLeave={()=>{if(!pointers.current.size)setHover(null)}}
  onKeyDown={e=>{if(e.key==='ArrowLeft'){e.preventDefault();setHover(Math.max(0,hi-1))}else if(e.key==='ArrowRight'){e.preventDefault();setHover(Math.min(n-1,hi+1))}else if(e.key==='Home'){e.preventDefault();setHover(0)}else if(e.key==='End'){e.preventDefault();setHover(n-1)}else if(e.key==='+'||e.key==='=')zoom(.7,hi);else if(e.key==='-')zoom(1.4,hi)}}>
 {[0,.25,.5,.75,1].map(f=><g key={f}><line x1={pad} x2={W-pad} y1={y(inv(tlo+rg*f))} y2={y(inv(tlo+rg*f))} stroke="currentColor" opacity=".12"/><text x={W-pad} y={y(inv(tlo+rg*f))-3} textAnchor="end" fontSize="11" fill="currentColor" opacity=".6">{pct?inv(tlo+rg*f).toFixed(2)+'%':display(inv(tlo+rg*f))}</text></g>)}
 {mode==='area'&&<polygon points={areaPts} fill="none" stroke={colMain} strokeWidth="1" opacity=".35"/>}
 {mode!=='candle'&&<polyline points={closeLine} fill="none" stroke={colMain} strokeWidth="2.4" strokeLinejoin="round"/>}
 {mode==='candle'&&vis.map((c,j)=>{const i=Math.floor(a)+j,upc=c.c>=c.o,col=upc?'#16a34a':'#dc2626';return <g key={i}><line x1={x(i)} x2={x(i)} y1={y(c.h)} y2={y(c.l)} stroke={col}/><rect x={x(i)-bw/2} y={y(Math.max(c.o,c.c))} width={bw} height={Math.max(1.5,Math.abs(y(c.o)-y(c.c)))} fill="none" stroke={col} strokeWidth="1.4"/></g>})}
 {showBoll&&<><polyline points={line(boll.map(z=>z?z.upper:null))} fill="none" stroke="#9333ea" strokeWidth="1.2" strokeDasharray="5 4" opacity=".8"/><polyline points={line(boll.map(z=>z?z.lower:null))} fill="none" stroke="#9333ea" strokeWidth="1.2" strokeDasharray="5 4" opacity=".8"/></>}
 {vis.map((c,j)=>{const i=Math.floor(a)+j,mx=Math.max(...move.slice(Math.floor(a),Math.ceil(b)+1),.01),hgt=move[i]/mx*26;return <rect key={'m'+i} x={x(i)-bw/2} y={H-28-hgt} width={bw} height={hgt} fill="none" stroke={c.c>=c.o?'#16a34a':'#dc2626'} strokeWidth="1.2" opacity=".8"/>})}
 <polyline points={line(s9)} fill="none" stroke="#f59e0b" strokeWidth="1.6"/>
 <polyline points={line(e21)} fill="none" stroke="#2563eb" strokeWidth="1.6"/>
 {hc&&hover!==null&&<g stroke="currentColor" opacity=".55" strokeDasharray="4 4"><line x1={x(hi)} x2={x(hi)} y1={8} y2={H-28}/><line x1={pad} x2={W-pad} y1={y(hc.c)} y2={y(hc.c)}/><circle cx={x(hi)} cy={y(hc.c)} r="4" fill="currentColor" stroke="none"/></g>}
 </svg>
 {showMacd&&(()=>{const MH=90,vals=mac.hist.slice(Math.floor(a),Math.ceil(b)+1),mx=Math.max(...vals.map(Math.abs),...mac.line.slice(Math.floor(a),Math.ceil(b)+1).map(Math.abs),1e-9),my=(v:number)=>MH/2-v/mx*(MH/2-6);return <svg viewBox={'0 0 '+W+' '+MH} role="img" aria-label="MACD 12 26 9: histograma, linha e sinal" className="quantsvg macdsvg"><line x1={pad} x2={W-pad} y1={MH/2} y2={MH/2} stroke="currentColor" opacity=".25"/>{vis.map((c,j)=>{const i=Math.floor(a)+j,h=mac.hist[i];return <rect key={i} x={x(i)-bw/2} y={Math.min(my(0),my(h))} width={bw} height={Math.max(1,Math.abs(my(h)-my(0)))} fill="none" stroke={h>=0?'#16a34a':'#dc2626'} strokeWidth="1.2" opacity=".9"/>})}<polyline points={mac.line.map((v,i)=>i<a||i>b?'':x(i)+','+my(v)).filter(Boolean).join(' ')} fill="none" stroke="#2563eb" strokeWidth="1.6"/><polyline points={mac.signal.map((v,i)=>i<a||i>b?'':x(i)+','+my(v)).filter(Boolean).join(' ')} fill="none" stroke="#f59e0b" strokeWidth="1.6"/><text x={pad} y={14} fontSize="11" fill="currentColor" opacity=".7">MACD 12·26·9</text></svg>})()}
 <div className="row"><small>{labels[Math.min(labels.length-1,Math.floor(a)*per)]}</small><small style={{color:'#f59e0b'}}>SMA 9</small><small style={{color:'#2563eb'}}>EMA 21</small>{showBoll&&<small style={{color:'#9333ea'}}>Bollinger 20·2σ</small>}<small>Barras: movimento % (máx−mín)</small><small>{labels[Math.min(labels.length-1,Math.ceil(b)*per)]}</small></div>
 <div className="quantstats">{stats.map(([k,v])=><div key={k}><small>{k}</small><b>{v}</b></div>)}</div>
 <p className="muted">Arraste para mover · roda/pinça para zoom · cursor mostra abertura, máxima, mínima e fechamento. Candles agrupados dos registros reais da fonte; indicadores no navegador, não é recomendação de investimento.</p></div>
}

type PriceAlert={code:string,name:string,high:boolean,target:number}
function local<T>(k:string,v:T):T{try{const x=JSON.parse(localStorage.getItem(k)||'null');return x??v}catch{return v}}
function Watchlist({assets,live,current}:{assets:any[],live:any,current:string}){
 const [fav,setFav]=useState<string[]>([]),[alerts,setAlerts]=useState<PriceAlert[]>([]),[only,setOnly]=useState(false),[msg,setMsg]=useState('')
 useEffect(()=>{setFav(local<string[]>('wp:watchlist',[]).filter(x=>typeof x==='string'));setAlerts(local<PriceAlert[]>('wp:price-alerts',[]).filter(x=>x&&typeof x.code==='string'&&Number.isFinite(x.target)&&x.target>0))},[])
 const saveFav=(v:string[])=>{setFav(v);try{localStorage.setItem('wp:watchlist',JSON.stringify(v))}catch{setMsg('Lista válida apenas nesta aba.')}}
 const saveAlerts=(v:PriceAlert[])=>{setAlerts(v);try{localStorage.setItem('wp:price-alerts',JSON.stringify(v))}catch{setMsg('Alerta válido apenas nesta aba.')}}
 const shown=only?assets.filter(a=>fav.includes(a.code)):assets
 const priceOf=(code:string)=>{const a=assets.find(x=>x.code===code);return live?.[code]?.price||a?.price}
 return <div className="watchbox">
  <div className="row"><h2>Minha lista</h2><button aria-pressed={only} onClick={()=>setOnly(!only)}>{only?'Mostrar todos':'Só favoritos ('+fav.length+')'}</button></div>
  <div className="watch">{shown.length?shown.map(b=><div key={b.code} className="watchrow">
   <a href={pageUrl('/cotacoes/'+b.code)} aria-current={current===b.code?'page':undefined}><b>{b.name}<small className="watchdate">{compact(b)}</small></b><span>{priceText(b.i,live?.[b.code]?.price||b.price,true)}</span><strong className={b.change>0?'up':b.change<0?'down':'flat'}>{perc(b.change)}</strong></a>
   <button className="starbtn" aria-pressed={fav.includes(b.code)} aria-label={(fav.includes(b.code)?'Remover ':'Adicionar ')+b.name+(fav.includes(b.code)?' da':' à')+' minha lista'} onClick={()=>saveFav(fav.includes(b.code)?fav.filter(x=>x!==b.code):[...fav,b.code])}><Star size={18} fill={fav.includes(b.code)?'currentColor':'none'}/></button>
  </div>):<p className="muted">Nenhum favorito ainda. Toque na estrela de um ativo.</p>}</div>
  <form className="alertform" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),a=assets.find(x=>x.code===current),target=numeric(String(f.get('price')||''));if(!a||!(target>0)){setMsg('Informe um valor válido.');return}saveAlerts([...alerts,{code:a.code,name:a.name,high:f.get('side')==='up',target}]);setMsg('Alerta criado para '+a.name+'.');e.currentTarget.reset()}}>
   <b><Bell size={16}/> Alerta de preço · {assets.find(x=>x.code===current)?.name}</b>
   <select name="side" aria-label="Condição do alerta"><option value="up">Maior ou igual a</option><option value="down">Menor ou igual a</option></select>
   <input name="price" inputMode="decimal" required placeholder="Valor" aria-label="Valor do alerta"/>
   <button>Criar alerta</button>
  </form>
  <p className="muted">Salvos neste navegador. Conferidos com a página aberta, pelo último preço recebido da fonte — ações têm atraso mínimo de 15 minutos.</p>
  <div aria-live="polite">{msg&&<p role="status">{msg}</p>}{alerts.map((r,i)=>{const v=priceOf(r.code),hit=v!=null&&(r.high?v>=r.target:v<=r.target);return <p key={i} className="alertline">{r.name} {r.high?'≥':'≤'} {fmt(r.target)} · <b className={hit?'up':''}>{v==null?'Indisponível':hit?'Alvo atingido':'Aguardando · agora '+fmt(v)}</b> <button aria-label={'Excluir alerta de '+r.name} onClick={()=>saveAlerts(alerts.filter((_,j)=>j!==i))}>Excluir</button></p>})}</div>
 </div>
}
export function Market({ slug }: { slug: string }) {
  const {assets,edition,delayed,live}=useMarket()
  const a=assets.find(y=>y.code===slug)||assets.find(y=>y.code==='btc')||assets[0]
  const crypto=a.kind==='15min'
  const quoted=edition.feeds['negocio-'+a.code]
  const marketTime=a.kind==='dia'&&quoted&&brDay(Date.parse(quoted))===a.times.at(-1)&&a.source==='brapi · B3'?quoted:null
  const choices=crypto?[5,25,97]:[...new Set([5,10,a.series.length].filter(n=>n<=a.series.length))]
  const [count, num] = useState(0),
    v = a.series.slice(-count)
  const days=a.times.slice(-count)
  const directly=a.readAt&&a.readAt!==edition.quotes[a.code]?.readAt
  const warnings=edition.errors.filter(e=>{
    const code=e.split(' ')[0], asset=assets.find(m=>m.code===code)
    return !asset||asset.readAt===edition.quotes[code]?.readAt
  })
  const warning=warnings.some(x=>x.split(' ')[0]===a.code)
  const diff=(a.price/v[0]-1)*100
  if(slug && !assets.some(x=>x.code===slug)) return <div className="subpage"><h1>{slug.toUpperCase()}</h1><p>Cotação indisponível nesta edição. A página será atualizada quando houver dados.</p><a className="btn" href="./cotacoes.html">Ver demais cotações</a></div>
  return (
    <div className="subpage">
      <h1>Cotações</h1>
      <p className="intro">Coleta do portal em {stamp(edition.checkedAt)} · Horário de Brasília. Ações e Ibovespa têm atraso mínimo de 15 minutos.</p>
      {(delayed||warnings.length>0)&&<p className="device" role="status">{delayed?'Coleta em atraso.':'Algumas fontes não responderam.'} Exibindo os últimos dados válidos de cada fonte.</p>}
      <div className="marketgrid">
        <Watchlist assets={assets} live={live} current={a.code}/>
        <div className="panel">
          <span className="kicker">{a.title}</span>
          <div className="row">
            <h2 className="number">
              {priceText(a.i, a.price)}
              {!a.i ? ' pts' : ''}
            </h2>
            <b className={a.change > 0 ? 'up' : a.change < 0 ? 'down' : 'flat'}>{perc(a.change)} {crypto?'em 24h':'desde o registro anterior'}</b>
          </div>
          {crypto && live?.[a.code] && <p role="note">Último negócio recebido da Binance · {priceText(a.i,live[a.code].price)} · {stamp(live[a.code].time)} (fora do gráfico)</p>}
          <p className="market-note">
            {crypto?'Último intervalo encerrado':a.kind==='arquivo'?'Arquivo histórico':a.kind==='ptax'?'Boletim do Banco Central':a.kind==='tempo'?'Última cotação':'Última cotação disponível'} · {marketTime?stamp(marketTime)+' (Brasília)':observed(a)}<br/>
            {a.kind==='dia'&&<small>A consulta indica quando o portal buscou os dados. O preço pode ser de um pregão anterior. <a href="https://brapi.dev/faq/qual-a-diferenca-real-no-atraso-delay-dos-dados-entre-os-planos" target="_blank" rel="noreferrer">Entenda o atraso</a></small>}
            Fonte · <a href={a.url} target="_blank" rel="noreferrer">{a.source}</a>
            {a.readAt&&<small>{directly?'Consulta direta em ':'Consulta em '}{stamp(a.readAt)}{warning?' · Fonte indisponível na última tentativa':''}</small>}
          </p>
          <div className="chips">
            {choices.map((n) => (
              <button key={n} aria-pressed={n === (count||a.series.length)} onClick={() => num(n)}>
                {crypto?(n-1)/4+'h':n+(' registros')}
              </button>
            ))}
          </div>
          <QuantChart values={v} labels={days.map(d=>observed(a,d))} display={(n)=>priceText(a.i,n)} crypto={crypto}/>
          <p className="muted">
            Variação do período <b className={diff>0?'up':diff<0?'down':'flat'}>{perc(diff)}</b>
            {crypto?' · Fechamentos de 15 minutos em reais.':' · Conforme os registros da fonte.'}
          </p>
          <details>
            <summary>Histórico e fontes</summary>
            {days.map((d, i) => (
              <a
                className="history"
                key={d}
                href={a.kind==='arquivo'?sourceDay(+d.slice(-2)):a.url}
                target="_blank"
                rel="noreferrer"
              >
                {observed(a,d)}<span>{priceText(a.i, v[i])}</span>
              </a>
            ))}
          </details>
        </div>
      </div>
      <Heatmap />
    </div>
  )
}
function numeric(raw: string) {
  const s = raw.trim().replace(/^R\$\s*/, '')
  return /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)
    ? Number(s.replace(/\./g, '').replace(',', '.'))
    : /^\d+([.,]\d+)?$/.test(s)
      ? Number(s.replace(',', '.'))
      : NaN
}
function Field({
  name,
  value,
  set,
  more,
}: {
  name: string
  value: string
  set: (v: string) => void
  more?: string
}) {
  return (
    <label>
      {name}
      <input
        value={value}
        onChange={(e) => set(e.target.value)}
        inputMode="decimal"
        required
        autoComplete="off"
      />
      {more && <small>{more}</small>}
    </label>
  )
}
export function WalletPage({ data, busy, save }: Props) {
  const {assets}=useMarket()
  const [open, toggle] = useState(false),
    [code, pick] = useState('petr4'),
    [qty, setQty] = useState('10'),
    [cost, setCost] = useState(''),
    [err, error] = useState('')
  const shares = assets.slice(3,8),
    list = shares.filter((a) => data.positions[a.code])
  const total = list.reduce((s, a) => s + a.price * data.positions[a.code].qty, 0)
  const paid = list.reduce(
    (s, a) => s + data.positions[a.code].cost * data.positions[a.code].qty,
    0,
  )
  const risk=portfolioRisk(list.map(a=>a.price*data.positions[a.code].qty))
  const hist=portfolioSeries(list.map(a=>({qty:data.positions[a.code].qty,series:a.series})))
  function edit(key: string) {
    const v = data.positions[key]
    pick(key)
    toggle(true)
    setQty(String(v?.qty || 1))
    setCost(v ? String(v.cost).replace('.', ',') : '')
    error('')
  }
  const [removing, remove] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    const q = numeric(qty),
      c = numeric(cost)
    if (!Number.isInteger(q) || q <= 0 || q > 1e7 || !(c >= 0.01 && c <= 1e7))
      return error('Use uma quantidade inteira positiva e um preço válido a partir de R$ 0,01.')
    if (
      await save({ kind: 'positions', key: code, value: { qty: q, cost: c } }, 'Posição atualizada')
    )
      toggle(false)
  }
  return (
    <div className="subpage">
      <div className="row">
        <h1>Minha carteira</h1>
        <button
          className="btn"
          onClick={() => edit(shares.find((a) => !data.positions[a.code])?.code || 'petr4')}
        >
          <Plus size={18} />
          Adicionar posição
        </button>
      </div>
      <p className="intro">
        Acompanhamento pelo último preço disponível de cada ação, com atraso mínimo de 15 minutos. Não executa compras ou vendas.
      </p>
      <details className="wpbackup"><summary>Backup da carteira</summary>
      <p>O arquivo contém suas posições e preços em texto aberto. Guarde-o em local privado.</p>
      <a className="btn" download="carteira-worthpeak.json" href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({version:1,positions:data.positions}))}>Exportar JSON</a>
      <label>Importar JSON <input type="file" accept=".json" disabled={busy} onChange={async e=>{
        const file=e.currentTarget.files?.[0]
        e.currentTarget.value=''
        if(!file)return
        try{
          if(file.size>100000)throw Error()
          const obj=JSON.parse(await file.text())
          if(obj?.version!==1||!obj.positions||Array.isArray(obj.positions)||typeof obj.positions!=='object')throw Error()
          const rows=Object.entries(obj.positions)
          if(!rows.length||rows.some(([key,v]:[string,any])=>!shares.some(x=>x.code===key)||!Number.isInteger(v?.qty)||v.qty<1||v.qty>1e7||!Number.isFinite(v.cost)||v.cost<0.01||v.cost>1e7))throw Error()
          if(confirm('Importar '+rows.length+' posições? Ativos coincidentes serão substituídos.'))await save({kind:'restore',value:obj.positions},'Carteira importada')
        }catch{alert('Arquivo vazio, inválido ou com ativos indisponíveis.')}
      }}/></label></details>
      {open && (
        <form className="panel form" onSubmit={submit}>
          <div className="row">
            <h2>{data.positions[code] ? 'Editar posição' : 'Nova posição'}</h2>
            <button
              className="iconbtn"
              type="button"
              onClick={() => toggle(false)}
              aria-label="Cancelar"
            >
              <X />
            </button>
          </div>
          <div className="fields">
            <label>
              Ação
              <select value={code} onChange={(e) => edit(e.target.value)}>
                {shares.map((a) => (
                  <option value={a.code} key={a.code}>
                    {a.name} · {a.title}
                  </option>
                ))}
              </select>
            </label>
            <Field name="Quantidade total" value={qty} set={setQty} />
            <Field name="Preço médio (R$)" value={cost} set={setCost} />
          </div>
          {err && <p role="alert">{err}</p>}
          <button disabled={busy} className="btn">
            Salvar posição
          </button>
        </form>
      )}
      {list.length ? (
        <>
          <div className="summarygrid">
            {[
              ['Custo informado', paid],
              ['Valor pela última cotação', total],
              ['Variação bruta', total - paid],
            ].map(([t, n]) => (
              <div className="panel" key={t}>
                <small>{t}</small>
                <h2>{brl(Number(n))}</h2>
              </div>
            ))}
          </div>
          <div className="panel">
            <h2>Risco e concentração</h2>
            <div className="quantstats">
              <div><small>Maior posição</small><b>{fmt(risk.largest*100,1)}%</b></div>
              <div><small>Concentração (HHI)</small><b>{fmt(risk.hhi,3)}</b></div>
              <div><small>Ativos efetivos</small><b>{fmt(risk.effective,1)}</b></div>
              {hist.length>2&&<><div><small>Volatilidade anual*</small><b>{fmt(volatility(hist),1)}%</b></div>
              <div><small>Drawdown máx.*</small><b>{fmt(maxDrawdown(hist),2)}%</b></div>
              <div><small>VaR 95%*</small><b>{fmt(historicalVaR(hist),2)}%</b></div></>}
            </div>
            <p>{list.map((a,j)=><span key={a.code}>{a.name} <b>{fmt((risk.weights[j]||0)*100,1)}%</b>{j<list.length-1?' · ':''}</span>)}</p>
            <h3>Cenários: choque igual em todas as posições</h3>
            <div className="quantstats">{risk.scenarios.map(s=><div key={s.shock}><small>{s.shock>0?'+':''}{fmt(s.shock*100,0)}%</small><b>{brl(s.value)}</b><small className={s.delta>=0?'up':'down'}>{s.delta>=0?'+':''}{brl(s.delta)}</small></div>)}</div>
            <p className="muted">Cenário é conta, não previsão. *Histórico reconstruído dos registros reais de cada ação ({hist.length} registros alinhados), preços com atraso mínimo de 15 min; passado não garante futuro.</p>
          </div>
          {list.map((a) => {
            const h = data.positions[a.code]
            return (
              <div key={a.code} className="position">
                <div>
                  <a href={pageUrl('/cotacoes/' + a.code)}>
                    <b>{a.name}</b>
                  </a>
                  <small>
                    {h.qty} × {brl(h.cost)} de custo · {compact(a)}
                  </small>
                </div>
                <div>
                  <b>{brl(h.qty * a.price)}</b>
                  <small className={a.price >= h.cost ? 'up' : 'down'}>
                    {perc((a.price / h.cost - 1) * 100)}
                  </small>
                </div>
                <div className="actions">
                  {removing === a.code ? (
                    <>
                      <button
                        className="action"
                        disabled={busy}
                        onClick={async () => {
                          if (
                            await save(
                              { kind: 'positions', key: a.code, value: null },
                              'Posição removida',
                            )
                          ) {
                            remove('')
                            toggle(false)
                          }
                        }}
                      >
                        Confirmar remoção
                      </button>
                      <button aria-label="Cancelar" onClick={() => remove('')}>
                        <X />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="iconbtn"
                        aria-label="Editar posição"
                        onClick={() => edit(a.code)}
                      >
                        <Pencil size={18} />
                      </button>
                      <button
                        className="iconbtn"
                        aria-label="Remover posição"
                        onClick={() => remove(a.code)}
                      >
                        <Trash2 size={18} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
          <p className="muted">
            Cálculo bruto, sem dividendos, taxas ou impostos.{' '}
            <a href={pageUrl('/cotacoes')}>Ver cotações e fontes</a>
          </p>
        </>
      ) : (
        !open && (
          <div className="empty">
            <Wallet />
            <h2>Comece pela primeira ação</h2>
            <p>Informe o código, a quantidade e o preço médio para comparar com a última cotação.</p>
            <a href={pageUrl('/cotacoes')} className="btn">
              Ver cotações
            </a>
          </div>
        )
      )}
    </div>
  )
}
export function Toolset({ slug }: { slug: string }) {
  const {assets}=useMarket()
  const tabs = [
    ['juros', 'Juros compostos'],
    ['inflacao', 'Retorno real e inflação'],
    ['aposentadoria', 'Aposentadoria'],
    ['reserva', 'Reserva de emergência'],
    ['cambio', 'Conversor de moedas'],
  ]
  const mode = tabs.find((t) => t[0] === slug)?.[0] || 'juros'
  const [initial, setI] = useState('1000'),
    [dep, setD] = useState('100'),
    [rate, setR] = useState('1'),
    [months, setM] = useState('12'),
    [target, setT] = useState('6')
  const [amount, setAmount] = useState('100'),
    [currency, setCurrency] = useState('1'),
    [to, into] = useState('-1')
  const [infl, setInfl] = useState('4,5'),[age,setAge]=useState('30'),[retireAge,setRetireAge]=useState('60'),[annual,setAnnual]=useState('10')
  const rates = [1, assets[1].price, assets[2].price]
  const names = ['Real (BRL)', 'Dólar (USD)', 'Euro (EUR)']
  const money = (n: number, c: string) =>
    n.toLocaleString('pt-BR', { style: 'currency', currency: ['BRL', 'USD', 'EUR'][Number(c)] })
  const i = numeric(initial),
    d = numeric(dep),
    r = numeric(rate),
    m = numeric(months),
    t = numeric(target),
    v = numeric(amount),
    inf = numeric(infl), ag = numeric(age), rag = numeric(retireAge), ann = numeric(annual)
  const ok =
    mode === 'juros'
      ? [i, d, r, m].every((n) => n >= 0 && n <= 1e10) && Number.isInteger(m) && m <= 600 && r <= 15
      : mode === 'inflacao'
        ? [i,ann,inf,m].every(n=>Number.isFinite(n)) && i>=0 && i<=1e10 && ann>-50 && ann<=100 && inf>-50 && inf<=100 && Number.isInteger(m) && m>=0 && m<=600
        : mode === 'aposentadoria'
          ? [i,d,ann,inf,ag,rag].every(n=>Number.isFinite(n)) && i>=0 && d>=0 && i<=1e10 && d<=1e8 && ann>-50 && ann<=100 && inf>-50 && inf<=100 && Number.isInteger(ag) && Number.isInteger(rag) && ag>=0 && rag>ag && rag<=120
          : mode === 'reserva'
            ? i >= 0 && i <= 1e10 && d > 0 && d <= 1e10 && Number.isInteger(t) && t > 0 && t <= 120
            : v >= 0 && v <= 1e10
  const series = ok && mode === 'juros' ? compoundSeries(i,d,r/100,m) : [i]
  const realPct=realReturnPct(ann/100,inf/100)
  const nominalEnd=i*Math.pow(1+ann/100,m/12)
  const retire=retirement(ag,rag,i,d,ann/100,inf/100)
  const result = series[series.length - 1],
    paid = i + d * m,
    other = to === '-1' ? '0' : to
  const title = tabs.find((a) => a[0] === mode)![1]
  function select(c: string, set: (v: string) => void, label: string) {
    return (
      <label>
        {label}
        <select value={c} onChange={(e) => set(e.target.value)}>
          {names.map((s, i) => (
            <option key={s} value={i}>
              {s}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <div className="subpage">
      <h1>Ferramentas</h1>
      <div className="chips">
        {tabs.map(([s, title]) => (
          <a
            href={pageUrl('/ferramentas/' + s)}
            aria-current={s === mode ? 'page' : undefined}
            key={s}
          >
            {title}
          </a>
        ))}
      </div>
      <div className="toolgrid">
        <div className="panel form">
          <h2>{title}</h2>
          {mode === 'juros' ? (
            <>
              <Field name="Valor inicial (R$)" value={initial} set={setI} />
              <Field name="Aporte mensal (R$)" value={dep} set={setD} />
              <Field name="Taxa mensal (%)" value={rate} set={setR} />
              <Field name="Prazo em meses" value={months} set={setM} />
            </>
          ) : mode === 'inflacao' ? (
            <>
              <Field name="Valor aplicado (R$)" value={initial} set={setI} />
              <Field name="Rentabilidade nominal ao ano (%)" value={annual} set={setAnnual} />
              <Field name="Inflação ao ano (%)" value={infl} set={setInfl} more="Use a inflação que você espera; não é dado ao vivo." />
              <Field name="Prazo em meses" value={months} set={setM} />
            </>
          ) : mode === 'aposentadoria' ? (
            <>
              <Field name="Sua idade" value={age} set={setAge} />
              <Field name="Idade de aposentadoria" value={retireAge} set={setRetireAge} />
              <Field name="Já guardado (R$)" value={initial} set={setI} />
              <Field name="Aporte mensal (R$)" value={dep} set={setD} />
              <Field name="Rentabilidade nominal ao ano (%)" value={annual} set={setAnnual} />
              <Field name="Inflação ao ano (%)" value={infl} set={setInfl} />
            </>
          ) : mode === 'reserva' ? (
            <>
              <Field name="Reserva disponível (R$)" value={initial} set={setI} />
              <Field name="Despesas mensais essenciais (R$)" value={dep} set={setD} />
              <Field name="Meta em meses" value={target} set={setT} />
            </>
          ) : (
            <>
              <Field name="Valor a converter" value={amount} set={setAmount} />
              {select(currency, setCurrency, 'De')}
              {select(other, into, 'Para')}
              <button
                className="action"
                onClick={() => {
                  setCurrency(other)
                  into(currency)
                }}
              >
                Inverter moedas
              </button>
            </>
          )}
        </div>
        <div className="panel outcome" aria-live="polite">
          {!ok ? (
            <p role="alert">
              {mode === 'juros'
                ? 'Confira os valores. Use juros de 0 a 15% e prazo inteiro de 0 a 600 meses.'
                : mode === 'inflacao'
                  ? 'Confira valores, taxas entre -50% e 100% ao ano e prazo inteiro de 0 a 600 meses.'
                  : mode === 'aposentadoria'
                    ? 'Confira idades inteiras (aposentadoria depois da idade atual, até 120) e taxas entre -50% e 100%.'
                    : mode === 'reserva'
                      ? 'Informe despesas positivas e um prazo de 1 a 120 meses.'
                      : 'Confira o valor a converter.'}
            </p>
          ) : mode === 'juros' ? (
            <>
              <span className="kicker">Saldo estimado</span>
              <h2 className="number">{brl(result)}</h2>
              <p>
                Investido <b>{brl(paid)}</b> · Juros <b>{brl(result - paid)}</b>
              </p>
              {m > 0 && (
                <Graph values={series} labels={series.map((_, j) => 'Mês ' + j)} display={brl} />
              )}
              <p className="muted">
                Simulação bruta com juros fixos e aportes no fim de cada mês. Não desconta inflação,
                taxas ou impostos.
              </p>
            </>
          ) : mode === 'inflacao' ? (
            <>
              <span className="kicker">Retorno real ao ano</span>
              <h2 className="number">{fmt(realPct,2)}%</h2>
              <p>Nominal <b>{fmt(ann,2)}%</b> · Inflação <b>{fmt(inf,2)}%</b> · conta: (1+nominal)/(1+inflação)−1</p>
              <p>Em {m} meses: <b>{brl(nominalEnd)}</b> nominais = <b>{brl(purchasingPower(nominalEnd,inf/100,m/12))}</b> em poder de compra de hoje.</p>
              <p className="muted">Simulação com taxas fixas informadas por você. Não desconta taxas nem impostos e não garante rentabilidade.</p>
            </>
          ) : mode === 'aposentadoria' ? (
            <>
              <span className="kicker">Patrimônio aos {rag} anos ({retire.years} anos)</span>
              <h2 className="number">{brl(retire.real)}</h2>
              <p>Em poder de compra de hoje · nominal <b>{brl(retire.nominal)}</b> · investido <b>{brl(retire.invested)}</b></p>
              <p>Retorno real estimado <b>{fmt(retire.realAnnualPct,2)}% ao ano</b>{retire.monthlyIncomeReal>0&&<> · renda perpétua real ≈ <b>{brl(retire.monthlyIncomeReal)}/mês</b> sem consumir o principal</>}</p>
              <p className="muted">Aportes no fim de cada mês, taxas fixas informadas por você. Simulação, não promessa: rentabilidade e inflação reais variam.</p>
            </>
          ) : mode === 'reserva' ? (
            <>
              <span className="kicker">Cobertura estimada</span>
              <h2 className="number">{fmt(i / d, 1)} meses</h2>
              <progress value={Math.min(i, d * t)} max={d * t} />
              <p>Meta de {brl(d * t)}</p>
              <b>{i >= d * t ? 'Meta alcançada' : 'Faltam ' + brl(d * t - i)}</b>
              <p className="muted">Estimativa com custos constantes e sem rendimentos.</p>
            </>
          ) : (
            <>
              <span className="kicker">{money(v, currency)} equivalem a</span>
              <h2 className="number">{money((v * rates[+currency]) / rates[+other], other)}</h2>
              <p>
                1 {names[+currency].slice(-4, -1)} = {fmt(rates[+currency] / rates[+other], 4)}{' '}
                {names[+other].slice(-4, -1)}
              </p>
              <p className="muted">
                <a href={pageUrl('/cotacoes/usd')}>Dólar · {observed(assets[1])}</a> e <a href={pageUrl('/cotacoes/eur')}>euro · {observed(assets[2])}</a>. Conversão
                indicativa sem impostos ou tarifas.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
const localTime = (iso: string) => new Date(Date.parse(iso) - 10800000).toISOString().slice(0, 16)
export function Desk({ data, save, busy, now }: Props & { now: number }) {
  const [post, edit] = useState<Post | null>(null),
    [text, write] = useState(''),
    [time, when] = useState(''),
    [err, error] = useState('')
  function start(pre?: Post) {
    const a: Post = pre || {
      id: '',
      source: '',
      url: '',
      title: '',
      intro: '',
      body: [],
      cat: 'economia',
      tag: '',
      date: new Date().toISOString(),
      pic: 'saopaulo',
      status: 'rascunho',
      feature: false,
    }
    edit(a)
    when(localTime(a.date))
    write(a.body.join('\n\n'))
    error('')
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!post) return
    const status = ((e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') ||
      'rascunho') as Post['status']
    if (!Number.isFinite(Date.parse(time + ':00-03:00')))
      return error('Confira a data e o horário da publicação.')
    const id = post.id || 'wp-' + toSlug(post.title) + '-' + Date.now().toString(36)
    const value = {
      ...post,
      status,
      id,
      title: post.title.trim(),
      intro: post.intro.trim(),
      tag: post.tag.trim() || sections[post.cat],
      date: new Date(time + ':00-03:00').toISOString(),
      body: text
        .split(/\n+/)
        .map((p) => p.trim())
        .filter(Boolean),
      source: post.source.trim() || (post.url ? 'Fonte externa' : ''),
    }
    if (
      value.title.length < 3 ||
      value.intro.length < 3 ||
      !value.body.length ||
      value.body.some((p) => p.length > 6000) ||
      value.body.length > 100
    )
      return error('Confira título, resumo e texto. Use até 100 parágrafos de 6.000 caracteres.')
    if (JSON.stringify(value).length > 64500)
      return error('Seu texto é muito longo. Reduza o conteúdo antes de salvar.')
    if (
      await save(
        { kind: 'posts', key: id, value },
        status === 'publicada' ? 'Publicação registrada' : 'Texto salvo',
      )
    )
      edit(null)
  }
  const posts = Object.values(data.posts).sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  return (
    <div className="subpage desk">
      <div className="row">
        <h1>Redação pessoal</h1>
        {!post && (
          <button className="btn" onClick={() => start()}>
            <Plus size={19} />
            Nova matéria
          </button>
        )}
      </div>
      <p className="intro">
        Escreva para sua edição privada da WorthPeak. Estas publicações ficam neste navegador e não
        são compartilhadas com outros leitores.
      </p>
      {post ? (
        <form className="panel form" onSubmit={submit}>
          <label>
            Título
            <input
              required
              minLength={3}
              maxLength={170}
              value={post.title}
              onChange={(e) => edit({ ...post, title: e.target.value })}
            />
          </label>
          <label>
            Resumo
            <textarea
              required
              minLength={3}
              rows={2}
              maxLength={450}
              value={post.intro}
              onChange={(e) => edit({ ...post, intro: e.target.value })}
            />
          </label>
          <div className="fields">
            <label>
              Editoria
              <select value={post.cat} onChange={(e) => edit({ ...post, cat: e.target.value })}>
                {Object.entries(sections).map(([id, v]) => (
                  <option key={id} value={id}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Assunto
              <input
                value={post.tag}
                maxLength={50}
                placeholder={sections[post.cat]}
                onChange={(e) => edit({ ...post, tag: e.target.value })}
              />
            </label>
            <label>
              Publicação em Brasília
              <input
                required
                type="datetime-local"
                value={time}
                onChange={(e) => when(e.target.value)}
              />
            </label>
          </div>
          <label>
            Texto
            <textarea
              required
              rows={9}
              maxLength={32000}
              value={text}
              placeholder="Separe os parágrafos com Enter. Para subtítulos, comece a linha com #."
              onChange={(e) => write(e.target.value)}
            />
          </label>
          <div className="fields">
            <label>
              Crédito da fonte
              <input
                maxLength={100}
                value={post.source}
                onChange={(e) => edit({ ...post, source: e.target.value })}
              />
            </label>
            <label>
              Link da fonte
              <input
                maxLength={500}
                type="url"
                pattern="https://.*"
                placeholder="https://"
                value={post.url}
                onChange={(e) => edit({ ...post, url: e.target.value })}
              />
            </label>
          </div>
          <b>Imagem de capa</b>
          <div className="picgrid">
            {Object.entries(photos).map(([code, alt]) => (
              <button
                key={code}
                type="button"
                aria-pressed={post.pic === code}
                onClick={() => edit({ ...post, pic: code })}
              >
                <img src={'./img/' + code + '.webp'} alt={alt} />
              </button>
            ))}
          </div>
          <label className="inline">
            <input
              type="checkbox"
              checked={post.feature}
              onChange={(e) => edit({ ...post, feature: e.target.checked })}
            />
            Usar como manchete da capa quando publicada
          </label>
          {err && <p role="alert">{err}</p>}
          <div className="actions">
            <button disabled={busy} className="btn" value="publicada">
              {Date.parse(time + ':00-03:00') > now ? 'Agendar' : 'Publicar na minha edição'}
            </button>
            <button disabled={busy} className="action" value="rascunho">
              Salvar rascunho
            </button>
            {post.id && (
              <button disabled={busy} className="action" value="arquivada">
                Arquivar
              </button>
            )}
            <button type="button" className="action" onClick={() => edit(null)}>
              Cancelar
            </button>
          </div>
        </form>
      ) : posts.length ? (
        posts.map((v) => (
          <div className="position" key={v.id}>
            <div>
              <b>{v.title}</b>
              <small>
                {v.status === 'publicada' && Date.parse(v.date) > now ? 'agendada' : v.status} ·{' '}
                {strDate(v.date)} às {strDate(v.date, true)}
              </small>
            </div>
            <div className="actions">
              {v.status === 'publicada' && Date.parse(v.date) <= now && (
                <a className="action" href={pageUrl('/noticia/' + v.id)}>
                  Ler
                </a>
              )}
              <button className="action" onClick={() => start(v)}>
                <Pencil size={15} />
                Editar
              </button>
            </div>
          </div>
        ))
      ) : (
        <div className="empty">
          <Newspaper />
          <h2>Comece sua edição</h2>
          <p>Salve um rascunho ou programe uma matéria para entrar na sua capa.</p>
        </div>
      )}
    </div>
  )
}

import { SERIES, parseSgs, anualizarDiaria, juroReal, sgsUrl, focusUrl, parseFocus, COPOM_2027, proximoCopom, diasAte, heatStyle, type Ponto, type Focus } from './indicadores'
import { dated as fmtData, brDay as diaBr } from './edition'

export function Heatmap() {
  const { assets } = useMarket()
  const ordenados = [...assets].filter(a => Number.isFinite(a.change)).sort((x, y) => y.change - x.change)
  return (
    <section aria-label="Mapa de calor dos ativos">
      <h2>Mapa de calor</h2>
      <p className="muted">Variação real de cada ativo na edição: cripto em 24h; ações, Ibovespa e câmbio desde o registro anterior da fonte. Cor satura em ±5%.</p>
      <div className="heatgrid">
        {ordenados.map(a => (
          <a key={a.code} className="heattile" style={heatStyle(a.change)} href={pageUrl('/cotacoes/' + a.code)} title={a.source + ' · ' + compact(a)}>
            <b>{a.name}</b>
            <span>{priceText(a.i, a.price, true)}</span>
            <strong>{perc(a.change)}</strong>
            <small>{compact(a)}</small>
          </a>
        ))}
      </div>
    </section>
  )
}

type IndDados = { series: Record<string, Ponto[]>; focus: Focus[]; lidoEm: string }
export function Indicadores() {
  const hoje = diaBr(Date.now())
  const [dados, setDados] = useState<IndDados | null>(null)
  const [erro, setErro] = useState(false)
  useEffect(() => {
    let vivo = true
    try {
      const cache = JSON.parse(localStorage.getItem('wp:indicadores:1') || 'null')
      if (cache && Date.now() - Date.parse(cache.lidoEm) < 6 * 3600000) { setDados(cache); return }
    } catch {}
    const anoFocus = Number(hoje.slice(5, 7)) >= 11 ? Number(hoje.slice(0, 4)) + 1 : Number(hoje.slice(0, 4))
    const get = async (url: string) => { const r = await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(12000) }); if (!r.ok) throw Error(String(r.status)); return r.json() }
    // Uma série fora do ar não derruba a página: mostra o que respondeu.
    Promise.all([
      Promise.allSettled(SERIES.map(async s => [s.code, parseSgs(await get(sgsUrl(s.sgs, hoje, s.dias)), hoje)] as const)),
      Promise.allSettled(['IPCA', 'Selic', 'PIB Total', 'Câmbio'].map(async i => parseFocus(await get(focusUrl(i, anoFocus)), hoje))),
    ]).then(([series, focus]) => {
      if (!vivo) return
      const okSeries = series.filter((r): r is PromiseFulfilledResult<readonly [string, Ponto[]]> => r.status === 'fulfilled' && r.value[1].length > 0)
      const okFocus = focus.filter((r): r is PromiseFulfilledResult<Focus | null> => r.status === 'fulfilled').map(r => r.value).filter((f): f is Focus => !!f)
      if (!okSeries.length && !okFocus.length) { setErro(true); return }
      const d: IndDados = { series: Object.fromEntries(okSeries.map(r => r.value)), focus: okFocus, lidoEm: new Date().toISOString() }
      setDados(d)
      try { localStorage.setItem('wp:indicadores:1', JSON.stringify(d)) } catch {}
    })
    return () => { vivo = false }
  }, [])
  const ultimo = (code: string) => dados?.series[code]?.at(-1)
  const selic = ultimo('selic'), cdi = ultimo('cdi'), ipca12 = ultimo('ipca12')
  const cdiAno = cdi ? anualizarDiaria(cdi.valor) : null
  const real = selic && ipca12 ? juroReal(selic.valor, ipca12.valor) : null
  const prox = proximoCopom(hoje)
  const rotulo: Record<string, string> = { IPCA: 'IPCA', Selic: 'Selic fim do ano', 'PIB Total': 'PIB', 'Câmbio': 'Dólar fim do ano' }
  return (
    <div className="subpage">
      <h1>Indicadores econômicos</h1>
      <p className="intro">Dados oficiais do Banco Central (SGS e boletim Focus), lidos direto da fonte no seu navegador. Cada número mostra unidade e data de referência — sem estimativa disfarçada de fato.</p>
      {erro && <p className="device" role="status">O Banco Central não respondeu agora. Tente de novo em alguns minutos; nada aqui é inventado para preencher.</p>}
      {!dados && !erro && <p role="status">Consultando o Banco Central…</p>}
      {dados && (
        <>
          <div className="indgrid">
            {SERIES.map(s => {
              const p = ultimo(s.code)
              return (
                <article className="indcard" key={s.code}>
                  <span className="kicker">{s.nome}</span>
                  <strong className="number">{p ? fmt(p.valor, s.code === 'cdi' ? 4 : 2) + '%' : '—'}</strong>
                  <small>{s.unidade}{p ? ' · referência ' + fmtData(p.data) : ' · sem dado válido'}</small>
                  {s.code === 'cdi' && cdiAno != null && <small>Equivale a {fmt(cdiAno)}% ao ano (252 dias úteis)</small>}
                </article>
              )
            })}
            {real != null && (
              <article className="indcard">
                <span className="kicker">Juro real ex-post</span>
                <strong className="number">{fmt(real)}%</strong>
                <small>Selic meta contra IPCA de 12 meses: (1+Selic)/(1+IPCA)−1</small>
              </article>
            )}
          </div>
          <h2>Expectativas do mercado — Focus {dados.focus[0]?.referencia || ''}</h2>
          <p className="muted">Mediana das projeções coletadas pelo Banco Central. Expectativa não é decisão: quem define a Selic é o Copom.</p>
          <div className="indgrid">
            {dados.focus.map(f => (
              <article className="indcard" key={f.indicador}>
                <span className="kicker">{rotulo[f.indicador] || f.indicador}</span>
                <strong className="number">{f.indicador === 'Câmbio' ? 'R$ ' + fmt(f.mediana) : fmt(f.mediana) + '%'}</strong>
                <small>mediana · coleta de {fmtData(f.data)} · {f.respondentes} respondentes</small>
              </article>
            ))}
          </div>
          <p className="muted">Fonte: <a href="https://www.bcb.gov.br/estatisticas" target="_blank" rel="noreferrer">Banco Central — SGS</a> e <a href="https://www.bcb.gov.br/publicacoes/focus" target="_blank" rel="noreferrer">boletim Focus</a> · lido em {stamp(dados.lidoEm)} (Brasília).</p>
        </>
      )}
      <h2>Calendário econômico</h2>
      {prox && <p className="device" role="status">Próxima decisão do Copom: <b>{fmtData(prox[1])}</b> (reunião de {fmtData(prox[0])} e {fmtData(prox[1])}) — faltam {diasAte(hoje, prox[1])} dias. Comunicado após as 18h30.</p>}
      <div className="indgrid">
        {COPOM_2027.map(([ini, dec]) => (
          <article className="indcard" key={dec} aria-current={prox && dec === prox[1] ? 'date' : undefined}>
            <span className="kicker">Copom 2027</span>
            <strong>{fmtData(ini)} e {fmtData(dec)}</strong>
            <small>decisão da Selic em {fmtData(dec)}{dec < hoje ? ' · realizada' : ''}</small>
          </article>
        ))}
      </div>
      <p className="muted">Calendário oficial do Copom 2027 (Comunicado BCB nº 45.452, de 23/06/2026). O boletim Focus sai semanalmente, em geral às segundas; o IPCA é mensal, divulgado pelo IBGE. Datas podem mudar por decisão da instituição.</p>
      <Heatmap />
    </div>
  )
}
