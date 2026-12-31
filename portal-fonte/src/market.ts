import {createContext, useContext, useEffect, useMemo, useRef, useState} from 'react'
import {assets as archive, rows, sourceDay, type Asset} from './quotes'
import {dated,stamp,hour,brDay,isEdition,type Edition,type Quotes} from './edition'
import seed from '../public/edicao.json'
import {readEdition} from './refresh'
import {directQuote,eligible,overlay} from './direct'
import {ms15} from './edition'

export const snapshot=seed as unknown as Edition
export type MarketAsset=Asset & {kind:Quotes['kind']|'arquivo',times:string[],source:string,url:string,readAt:string}
export function compose(e:Edition):MarketAsset[]{
  const list:MarketAsset[]=archive.map(a=>({...a,kind:'arquivo',source:'Estadão Conteúdo / UOL',url:sourceDay(23),readAt:'',times:rows.map(row=>'2026-12-'+String(row[0]).padStart(2,'0'))}))
  for(const [i,code,name,title] of [[8,'btc','Bitcoin','Bitcoin em reais'],[9,'eth','Ethereum','Ethereum em reais'],[10,'sol','Solana','Solana em reais'],[11,'xrp','XRP','XRP em reais']] as const){
    if(e.quotes[code])list.push({i,code,name,title,series:[],times:[],price:0,change:0,source:'',url:'',readAt:'',kind:'15min'})
  }
  if(e.quotes.mglu3)list.push({i:12,code:'mglu3',name:'MGLU3',title:'Magazine Luiza',series:[],times:[],price:0,change:0,source:'',url:'',readAt:'',kind:'dia'})
  return list.map(a=>{
    const q=e.quotes[a.code]
    if(!q)return a
    const points=q.kind==='dia'?q.points.filter(([day])=>{
      const d=new Date(day+'T12:00:00Z').getUTCDay()
      return d>=1&&d<=5
    }):q.points
    if(points.length<2)return a
    const times=points.map(p=>p[0]),series=points.map(p=>p[1]),price=series.at(-1)!
    const base=q.kind==='15min'?series[0]:series.at(-2)!
    return {...a,series,price,times,change:(price/base-1)*100,source:q.source,kind:q.kind,url:q.url,readAt:q.readAt,title:q.kind==='ptax'?a.name+' · PTAX de venda':q.kind==='tempo'?a.name+' · última cotação':a.title}
  })
}
export const latency=(a:MarketAsset,live=false)=>live?'ao vivo':a.kind==='15min'?'série 15 min':a.kind==='tempo'?'comercial':a.kind==='ptax'?'PTAX BCB':a.kind==='arquivo'?'arquivo':'B3 · atraso 15 min'
export const observed=(a:MarketAsset,t=a.times.at(-1)!)=>a.kind==='dia'||a.kind==='arquivo'?dated(t):stamp(t)
export function compact(a:MarketAsset){
  const t=a.times.at(-1)!,day=dated(t.includes('T')?brDay(Date.parse(t)):t).slice(0,5)
  if(a.kind==='15min')return day+' · '+hour(t)
  if(a.kind==='tempo')return day+' · '+hour(t)
  return (a.kind==='ptax'?'PTAX':a.kind==='arquivo'?'Arquivo':'B3')+' · '+day
}
type Board={live?:Record<string,{price:number,time:string}>,assets:MarketAsset[],edition:Edition,delayed:boolean}
export const Exchange=createContext<Board>({} as Board)
export const useMarket=()=>useContext(Exchange)
function savedEdition():Edition|undefined{
  try{
    const value=JSON.parse(localStorage.getItem('wp:edicao:1')||'null')
    if(isEdition(value))return value
  }catch{} // Leitura indisponível ou arquivo incompleto.
}
export function useEdition(initial:Edition=snapshot,serverTime:number){
  const [edition,set]=useState(initial)
  const [clock,now]=useState(serverTime)
  useEffect(()=>{
    let active=true,reading=false,pending:Edition|undefined
    // Edicao nova inserindo noticia no topo empurra quem esta lendo rolando
    // (iOS nao tem scroll anchoring): so aplica perto do topo, ou ja nas
    // paginas de mercado. Preco ao vivo segue pelo WebSocket, sem travar.
    const mercado=/cotacoes|indicadores|painel/.test(location.pathname)
    const applyNow=(v:Edition)=>set(before=>Date.parse(v.checkedAt)>Date.parse(before.checkedAt)?v:before)
    const apply=(v:Edition)=>{
      if(!active||!isEdition(v))return
      if(mercado||window.scrollY<500){pending=undefined;applyNow(v)}
      else if(!pending||Date.parse(v.checkedAt)>Date.parse(pending.checkedAt))pending=v
    }
    const onScroll=()=>{if(pending&&window.scrollY<500){const v=pending;pending=undefined;applyNow(v)}}
    window.addEventListener('scroll',onScroll,{passive:true})
    const saved=savedEdition()
    if(saved)applyNow(saved)
    async function refresh(){
      now(Date.now())
      if(document.hidden||reading)return
      reading=true
      try{apply(await readEdition())}catch{}finally{reading=false}
    }
    refresh()
    const timer=window.setInterval(refresh,60000)
    document.addEventListener('visibilitychange',refresh)
    window.addEventListener('online',refresh)
    return ()=>{active=false;clearInterval(timer);window.removeEventListener('scroll',onScroll);document.removeEventListener('visibilitychange',refresh);window.removeEventListener('online',refresh)}
  },[])
  useEffect(()=>{
    try{
      const saved=savedEdition()
      if(isEdition(edition)&&(!saved||Date.parse(saved.checkedAt)<Date.parse(edition.checkedAt)))localStorage.setItem('wp:edicao:1',JSON.stringify(edition))
    }catch{}
  },[edition])
  const [live,setLive]=useState<Record<string,{price:number,time:string}>>({})
  const [direct,remember]=useState<Record<string,Quotes>>({})
  const editionRef=useRef(edition);editionRef.current=edition
  useEffect(()=>{
    // Tempo real das criptos: preco a cada segundo via WebSocket publico da Binance.
    let ws:WebSocket|null=null,closed=false,retry=0,attempt=0
    const codes:Record<string,string>={BTCBRL:'btc',ETHBRL:'eth',SOLBRL:'sol',XRPBRL:'xrp'}
    const connect=()=>{
      if(closed)return
      const reconnect=()=>{if(!closed)retry=window.setTimeout(connect,Math.min(60000,3000*2**Math.min(attempt++,5)))}
      try{ws=new WebSocket('wss://stream.binance.com:9443/stream?streams=btcbrl@miniTicker/ethbrl@miniTicker/solbrl@miniTicker/xrpbrl@miniTicker')}catch{reconnect();return}
      ws.onmessage=ev=>{
        try{
          const msg=JSON.parse(ev.data),d=msg.data,code=codes[d?.s],price=Number(d?.c)
          if(!code||!(price>0))return
          if(closed||!Number.isFinite(price)||!Number.isFinite(d.E)||Math.abs(Date.now()-d.E)>60000)return
          attempt=0
          setLive(old=>({...old,[code]:{price,time:new Date(d.E).toISOString()}}))
        }catch{}
      }
      ws.onclose=()=>{setLive({});reconnect()}
      ws.onerror=()=>{try{ws?.close()}catch{}}
    }
    connect()
    const expire=window.setInterval(()=>setLive(old=>{
      const entries=Object.entries(old).filter(([,v])=>Date.now()-Date.parse(v.time)<=60000)
      return entries.length===Object.keys(old).length?old:Object.fromEntries(entries)
    }),10000)
    return ()=>{closed=true;clearInterval(expire);clearTimeout(retry);try{ws?.close()}catch{}}
  },[])
  useEffect(()=>{
    // Cambio comercial em tempo real direto no navegador do leitor (a fonte limita o IP do servidor).
    let closed=false
    const pull=async()=>{
      if(closed||document.hidden)return
      try{
        const r=await fetch('https://economia.awesomeapi.com.br/last/USD-BRL,EUR-BRL',{credentials:'omit',cache:'no-store'})
        if(!r.ok)return
        const data=await r.json()
        remember(old=>{
          const next={...old}
          for(const code of ['usd','eur'] as const){
            const row=data[code.toUpperCase()+'BRL'],price=Number(row?.bid)
            const base=old[code]||editionRef.current.quotes[code]
            if(!base||!(price>0)||!/^\d{4}-\d{2}-\d{2} \d\d:\d\d:\d\d/.test(row.create_date))continue
            const when=row.create_date.replace(' ','T')+'-03:00'
            if(!Number.isFinite(price)||!Number.isFinite(Date.parse(when))||Date.parse(when)>Date.now()+60000||Date.parse(when)<=Date.parse(base.points.at(-1)![0]))continue
            next[code]={...base,kind:'tempo',source:'AwesomeAPI · câmbio comercial',url:'https://economia.awesomeapi.com.br/last/USD-BRL,EUR-BRL',points:[...base.points,[when,price] as [string,number]].slice(-22),readAt:new Date().toISOString()}
          }
          return next
        })
      }catch{}
    }
    pull();const timer=window.setInterval(pull,60000)
    return ()=>{closed=true;clearInterval(timer)}
  },[])
  const attempted=useRef<Record<string,number>>({})
  useEffect(()=>{
    const slot=Math.floor((clock-60000)/ms15)
    if(document.hidden)return
    for(const code of eligible(edition,clock)){
      if(attempted.current[code]===slot)continue
      attempted.current[code]=slot
      directQuote(code,clock).then(q=>remember(old=>!old[code]||Date.parse(old[code].readAt)<clock?{...old,[code]:q}:old)).catch(()=>{})
    }
  },[edition,clock])
  const assets=useMemo(()=>compose(overlay(edition,direct)),[edition,direct])
  return {assets,edition,live,delayed:clock-Date.parse(edition.checkedAt)>300000}
}
