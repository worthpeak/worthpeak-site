import {sections} from './news'
import {topics,inTopic} from './topics'
import {comFotoReal} from './editorial'
import {useEffect,useRef,useState} from 'react'
import type {News} from './news'
import {pageUrl} from './urls'
import posts from './instagram.json'

export function Instagram(){
 const valid=posts.filter((p:{url:string,image:string,title:string})=>/^https:\/\/www\.instagram\.com\/(p|reel)\/[\w-]+\/$/.test(p.url)&&/^\.\/img\/[\w-]+\.(webp|jpg|avif)$/.test(p.image)&&p.title.trim())
 if(!valid.length)return null
 return <section className="insta"><h2>Hoje no Instagram</h2><div>{valid.map(p=><a href={p.url} key={p.url} rel="noopener noreferrer" target="_blank"><img alt={p.title} loading="lazy" src={p.image}/></a>)}</div></section>
}

export function ReadingProgress(){
 const ref=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const el=ref.current!,article=el.closest('article')!
  function update(){
   const r=article.getBoundingClientRect()
   el.style.transform='scaleX('+Math.max(0,Math.min(1,(innerHeight-r.top)/Math.max(1,r.height)))+')'
  }
  const observer=new ResizeObserver(update)
  observer.observe(article)
  addEventListener('scroll',update,{passive:true})
  addEventListener('resize',update)
  return ()=>{observer.disconnect();removeEventListener('scroll',update);removeEventListener('resize',update)}
 },[])
 return <div className="readingLine" aria-hidden="true" ref={ref}/>
}

export function Topics({items}:{items:News[]}){
 const [open,setOpen]=useState(false)
 const subjects=Object.keys(topics).filter(key=>items.some(n=>comFotoReal(n)&&inTopic(n,key)))
 return <div className="ednav wrap">
  <a href="./sobre.html">Quem somos</a>
  <button aria-expanded={open} aria-controls="subjects" onClick={()=>setOpen(!open)}>Editorias {open?'−':'+'}</button>
  <a href="#newsletter">Newsletter</a>
  <div id="subjects" hidden={!open}>
   {Object.entries(sections).filter(([key])=>items.some(n=>n.cat===key)).map(([key,label])=><a key={key} href={pageUrl('/'+key)}>{label}</a>)}
   {subjects.map(key=><a key={key} href={pageUrl('/'+key)}>{topics[key][0]}</a>)}
  </div>
 </div>
}

