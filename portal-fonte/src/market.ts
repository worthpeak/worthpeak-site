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
    const times=q.points.map(p=>p[0]),series=q.points.map(p=>p[1]),price=series.at(-1)!
    const base=q.kind==='15min'?series[0]:series.at(-2)!
    return {...a,series,price,times,change:(price/base-1)*100,source:q.source,kind:q.kind,url:q.url,readAt:q.readAt,title:q.kind==='ptax'?a.name+' · PTAX de venda':q.kind==='tempo'?a.name+' · tempo real':a.title}
  })
}
export const observed=(a:MarketAsset,t=a.times.at(-1)!)=>a.kind==='dia'||a.kind==='arquivo'?dated(t):stamp(t)
export function compact(a:MarketAsset){
  const t=a.times.at(-1)!,day=dated(a.kind==='15min'?brDay(Date.parse(t)):t).slice(0,5)
  if(a.kind==='15min')return day+' · '+hour(t)
  if(a.kind==='tempo')return day+' · '+hour(t)
  return (a.kind==='ptax'?'PTAX':a.kind==='arquivo'?'Arquivo':'Fech.')+' · '+day
}
type Board={assets:MarketAsset[],edition:Edition,delayed:boolean}
export const Exchange=createContext<Board>({} as Board)
export const useMarket=()=>useContext(Exchange)
export function useEdition(initial:Edition=snapshot,serverTime:number){
  const [edition,set]=useState(initial)
  const [clock,now]=useState(serverTime)
  useEffect(()=>{
    let active=true,reading=false
    const apply=(v:Edition)=>{
      if(!active||!isEdition(v))return
      set(before=>Date.parse(v.checkedAt)>Date.parse(before.checkedAt)?v:before)
    }
    try{const saved=localStorage.getItem('wp:edicao:1');if(saved)apply(JSON.parse(saved))}catch{}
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
    return ()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',refresh);window.removeEventListener('online',refresh)}
  },[])
  useEffect(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem('wp:edicao:1')||'null')
      if(!isEdition(saved)||Date.parse(saved.checkedAt)<Date.parse(edition.checkedAt))localStorage.setItem('wp:edicao:1',JSON.stringify(edition))
    }catch{}
  },[edition])
  const [direct,remember]=useState<Record<string,Quotes>>({})
  const editionRef=useRef(edition);editionRef.current=edition
  useEffect(()=>{
    // Tempo real das criptos: preco a cada segundo via WebSocket publico da Binance.
    let ws:WebSocket|null=null,closed=false,retry=0
    const codes:Record<string,string>={BTCBRL:'btc',ETHBRL:'eth',SOLBRL:'sol',XRPBRL:'xrp'}
    const connect=()=>{
      if(closed)return
      ws=new WebSocket('wss://stream.binance.com:9443/stream?streams=btcbrl@miniTicker/ethbrl@miniTicker/solbrl@miniTicker/xrpbrl@miniTicker')
      ws.onmessage=ev=>{
        try{
          const msg=JSON.parse(ev.data),d=msg.data,code=codes[d?.s],price=Number(d?.c)
          if(!code||!(price>0))return
          remember(old=>{
            const base=old[code]||editionRef.current.quotes[code]
            if(!base)return old
            const points=base.points.map((p,i)=>i===base.points.length-1?[p[0],price] as [string,number]:p)
            return {...old,[code]:{...base,points,readAt:new Date().toISOString()}}
          })
        }catch{}
      }
      ws.onclose=()=>{if(!closed)retry=window.setTimeout(connect,5000)}
      ws.onerror=()=>{try{ws?.close()}catch{}}
    }
    connect()
    return ()=>{closed=true;clearTimeout(retry);try{ws?.close()}catch{}}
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
  return {assets,edition,delayed:clock-Date.parse(edition.checkedAt)>2700000}
}
