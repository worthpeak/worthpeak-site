import {useState,useEffect} from 'react'
type Row=[string,number,number,number,number]
type Data={assets:Record<string,{rows:Row[],kind:string,url:string,div:[string,number][]}>,macro:Record<string,[string,number,string]>,crypto:[string,number,number,string,number][],events:[string,string][],at:string,failed:string[]}
const num=(n:number)=>n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})
const pts=(n:number)=>Math.round(n).toLocaleString('pt-BR')
const date=(x:string)=>x.includes('-')?x.slice(0,10).split('-').reverse().join('/'):x
const pct=(v:number)=><strong style={{color:v<0?'#ac2138':'#007455'}}>{v>0?'+':''}{num(v)}%</strong>
const change=(a:Row[])=>(a.at(-1)![4]/a.at(-2)![4]-1)*100
type Rule={name:string,high:boolean,target:number}
export default function Painel(){
 const [d,set]=useState<Data>(),[err,error]=useState(false),[asset,choose]=useState('Ibovespa'),[period,range]=useState(63),[pos,point]=useState(-1),[rules,update]=useState<Rule[]>([]),[msg,tell]=useState('')
 useEffect(()=>{
 try{const a=JSON.parse(localStorage.getItem('wp-alerts')||'[]');if(Array.isArray(a))update(a.filter(x=>typeof x?.name==='string'&&Number.isFinite(x.target)))}catch{}
 async function load(){try{const r=await fetch('./mercado.json',{cache:'no-cache',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error();const v=await r.json();if(!v.assets || !v.macro || !Array.isArray(v.failed))throw Error()
 const entries=Object.entries(v.assets as Data['assets'])
 const valid=entries.filter(([,a])=>Array.isArray(a?.rows)&&a.rows.length>=2&&
   a.rows.every(r=>Array.isArray(r)&&typeof r[0]==='string'&&r.length>=5&&r.slice(1,5).every(Number.isFinite))&&a.rows.at(-2)![4]>0)
 if(!valid.length)throw Error()
 const assets=Object.fromEntries(valid.map(([name,a])=>[name,{...a,div:Array.isArray(a.div)?a.div:[]}]))
 choose(before=>assets[before]?before:assets.Ibovespa?'Ibovespa':valid[0][0])
 set({...v,assets});error(valid.length!==entries.length)}catch{error(true)}}
 load();const t=setInterval(load,300000);return()=>clearInterval(t)
 },[])
 function save(a:Rule[]){update(a);try{localStorage.setItem('wp-alerts',JSON.stringify(a));tell('')}catch{tell('Alteração válida apenas nesta aba.')}}
 if(!d)return <section className="empty"><h1>Painel de mercado</h1>
 <p role="status">{err?'O histórico não carregou. Consulte as cotações disponíveis ou tente novamente.':'Carregando o histórico…'}</p>
 {err&&<><a className="btn" href="./cotacoes.html">Ver cotações</a><button className="btn" onClick={()=>location.reload()}>Tentar novamente</button></>}</section>
 const data=d.assets[asset]||d.assets.Ibovespa||Object.values(d.assets)[0], rows=data.rows.slice(-period),last=rows.at(-1)!,current=rows[pos]||last
 const closes=rows.map(x=>x[4]),cMin=Math.min(...closes),cMax=Math.max(...closes),pad=(cMax-cMin||cMax*.01)*.12,low=cMin-pad,high=cMax+pad,y=(p:number)=>10+220*(high-Math.min(high,Math.max(low,p)))/(high-low||1),w=820/rows.length
 const stocks=Object.keys(d.assets).filter(k=>d.assets[k].kind==='Ações').sort((a,b)=>change(d.assets[b].rows)-change(d.assets[a].rows))
 const tile=(k:string)=>{const a=d.assets[k];return <button key={k} onClick={()=>{choose(k);point(-1);document.getElementById('grafico')?.scrollIntoView()}}><b>{k}</b><span>{a.kind==='Índices'?pts(a.rows.at(-1)![4]):num(a.rows.at(-1)![4])}</span>{pct(change(a.rows))}<small>{date(a.rows.at(-1)![0])}</small></button>}
 return <div className="wp2"><h1>Painel de mercado</h1>
 <p>Coleta de {new Date(d.at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})} · Brasília. Variações do dia entre os dois últimos registros diários.</p>
 {(err||Date.now()-Date.parse(d.at)>7200000||d.failed.length>0)&&<p role="status">Atualização parcial ou atrasada. Confira as datas. {d.failed.join(', ')}</p>}
 <div className="tiles">{['Ibovespa','Nasdaq','S&P 500','Dow Jones'].filter(k=>d.assets[k]).map(tile)}</div>
 <section id="grafico"><div className="wpbar" style={{justifyContent:'flex-start'}}><select aria-label="Selecionar ativo" value={asset} onChange={e=>{choose(e.target.value);point(-1)}}>{['Índices','Ações','FIIs'].map(kind=><optgroup key={kind} label={kind}>{Object.keys(d.assets).filter(k=>d.assets[k].kind===kind).sort().map(k=><option key={k}>{k}</option>)}</optgroup>)}</select>
 {[21,63,126,252,1260].map((n,i)=><button key={n} aria-pressed={period===n} onClick={()=>{range(n);point(-1)}}>{['1M','3M','6M','1A','5A'][i]}</button>)}</div>
 <h2>{asset} · {data.kind==='Índices'?pts(last[4])+' pts':'R$ '+num(last[4])} {pct(change(data.rows))} <small>no dia</small> · {pct((last[4]/rows[0][4]-1)*100)} <small>em {['1M','3M','6M','1A','5A'][[21,63,126,252,1260].indexOf(period)]}</small></h2>
 <p>{date(current[0])} · Abertura {data.kind==='Índices'?pts(current[1]):num(current[1])} · Máxima {data.kind==='Índices'?pts(current[2]):num(current[2])} · Mínima {data.kind==='Índices'?pts(current[3]):num(current[3])} · Fechamento {data.kind==='Índices'?pts(current[4]):num(current[4])}</p>
 <svg viewBox="0 0 820 240" width="100%" role="img" aria-label="Velas diárias" onPointerMove={e=>{let b=e.currentTarget.getBoundingClientRect();point(Math.floor((e.clientX-b.left)/b.width*rows.length))}}>
 {[10,65,120,175,230].map(y=><path key={y} d={'M0 '+y+'h820'} stroke="#e0e4ea"/>)}
 {rows.map((r,i)=>{const x=(i+.5)*w,c=r[4]>=r[1]?'#007654':'#bd2343';return <g key={r[0]} stroke={c}><path strokeWidth={Math.min(1,w)} d={'M'+x+' '+y(r[2])+'V'+y(r[3])}/><path strokeWidth={w*.7} d={'M'+x+' '+y(r[1])+'V'+(y(r[4])===y(r[1])?y(r[4])+1:y(r[4]))}/></g>})}
 {pos>=0&&<path stroke="#333" strokeDasharray="4 3" d={'M'+((pos+.5)*w)+' 0v240'}/>}</svg>
 <input aria-label="Pregão" type="range" min="0" max={rows.length-1} value={pos<0?rows.length-1:pos} onChange={e=>point(+e.target.value)}/>
 <p>{date(rows[0][0])} a {date(last[0])} · {rows.length} registros · Períodos aproximados por pregões · <a href={data.url}>Yahoo Finance</a></p>
 {data.kind!=='Índices'&&<details><summary>Proventos por cota ou ação · datas ex</summary>{data.div.length?data.div.map(([t,v],i)=><p key={i}>{date(t)} · R$ {num(v)}</p>):'Sem registros.'}</details>}</section>
 <h2>Alertas de preço</h2><p>Condições verificadas nesta página aberta a cada 5 minutos, usando o último registro diário disponível. Salvas neste navegador.</p>
 <form className="wpbar" onSubmit={e=>{e.preventDefault();let f=new FormData(e.currentTarget);const target=Number(f.get('price'));if(target>0&&Number.isFinite(target))save([...rules,{name:asset,high:f.get('side')==='up',target}])}}><b>{asset}</b><select aria-label="Condição" name="side"><option value="up">Maior ou igual a</option><option value="down">Menor ou igual a</option></select><input name="price" type="number" min="0.0001" step="any" required placeholder="Valor" aria-label="Valor"/><button>Criar alerta</button></form>
 <div aria-live="polite">{msg}{rules.map((r,i)=>{const v=d.assets[r.name]?.rows?.at(-1)?.[4];return <p key={i}>{r.name} {r.high?'≥':'≤'} {num(r.target)} · <b>{!v?'Indisponível':(r.high?v>=r.target:v<=r.target)?'Alvo atingido':'Aguardando'}</b> <button onClick={()=>save(rules.filter((_,j)=>j!==i))}>Excluir</button></p>})}</div>
 <h2>Altas e baixas · {stocks.length} ações acompanhadas</h2><div className="tiles">{stocks.map(tile)}</div>
 <h2>Fundos imobiliários</h2><div className="tiles">{Object.keys(d.assets).filter(k=>d.assets[k].kind==='FIIs').map(tile)}</div>
 <h2>Indicadores brasileiros</h2><div className="tiles">{Object.entries(d.macro).map(([k,[t,v,u]])=><a key={k} href={u}>{k}<b>{num(v)}%</b>{date(t)} · {k.startsWith('PIB')?'IBGE':'BCB'}</a>)}</div>
 <h2>Agenda econômica · IBGE</h2>{d.events?.map(([t,n],i)=><p className="line" key={i}><b>{date(t)}</b> {n}</p>)}<a href="https://servicodados.ibge.gov.br/api/v3/calendario">Calendário do IBGE</a>
 <h2>Criptomoedas por capitalização</h2><p>CoinGecko · preços em reais e variação em 24 horas · {date(d.crypto?.[0]?.[3]||'')}</p>
 {d.crypto?.map(([k,p,v,t,n])=><div className="line wpbar" key={n}><b>{n}. {k}</b><span>R$ {num(p)}</span>{pct(v)}</div>)}</div>
}
