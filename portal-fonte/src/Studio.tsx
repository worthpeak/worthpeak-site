import {useEffect,useRef,useState} from 'react'
import type {News} from './news'
import {agenda,type Arte} from './agenda'
import {diagram,crop,chamada,scoreImage} from './artLayout'

export default function Studio({items}:{items:News[]}){
 const [saved,refresh]=useState<Arte[]>([]),[warning,notify]=useState('')
 useEffect(()=>{agenda('listar').then(refresh).catch(()=>notify('Agenda indisponível neste navegador.'))},[])
 const [id,select]=useState(items[0]?.id)
 const news=items.find(n=>n.id===id)||items[0]
 if(!news)return null
 return <details className="studio"><summary>Estúdio do Instagram</summary>
 <label>Matéria<select value={news.id} onChange={e=>select(e.target.value)}>{items.map(n=><option key={n.id} value={n.id}>{n.title}</option>)}</select></label>
 <Artwork key={news.id} news={news} refresh={refresh}/>
 <h3>Calendário local · artes aprovadas</h3>
 <p>{warning||(!saved.length?'Ainda não há artes salvas.':'Horário local. A publicação é manual.')}</p>
 {saved.map(a=><details key={a.key}><summary>{new Date(a.time).toLocaleString('pt-BR')} · {a.format} {a.slide||''} · {a.title}</summary>
 <p>{a.caption}</p>
 <button className="btn" onClick={()=>{
   const url=URL.createObjectURL(a.imagem),link=document.createElement('a')
   link.href=url;link.download='WP-'+a.time.slice(0,10)+'-'+a.slide+'.png';link.click()
   setTimeout(()=>URL.revokeObjectURL(url),60000)
 }}>Baixar PNG</button>
 <button className="btn" onClick={()=>{if(confirm('Remover a arte da agenda local?'))agenda('remover',a).then(refresh).catch(()=>notify('Não foi possível remover a arte.'))}}>Remover</button>
 </details>)}</details>
}

function Artwork({news:n,refresh}:{news:News,refresh:(rows:Arte[])=>void}){
 const [slide,number]=useState(1),[credit,creditPhoto]=useState('')
 const [title,edit]=useState(chamada(n.title)),[tag,change]=useState(n.cat==='negocios'?'Negócios':n.cat==='economia'?'Economia':'Notícias')
 const [format,resize]=useState('Feed vertical'),[photo,set]=useState<ImageBitmap>()
 const [caption,write]=useState(chamada(n.title)+'\n'+(n.intro&&n.intro!==n.title?n.intro+'\n':'')+(n.source?'Fonte — '+n.source+'\n':'')+(n.url||''))
 const [approved,approve]=useState(false),[error,warn]=useState(''),[issue,report]=useState('')
 const [time,schedule]=useState(''),[status,message]=useState('')
 const ref=useRef<HTMLCanvasElement>(null),sequence=useRef(0)
 const h=format==='Stories'?1920:format==='Quadrado'?1080:1350
 useEffect(()=>()=>photo?.close(),[photo])
 useEffect(()=>()=>{sequence.current++},[])
 useEffect(()=>{
  const c=ref.current!,ctx=c.getContext('2d')!
  const area=Math.round(h*.5)
  ctx.fillStyle='#0a0a0a';ctx.fillRect(0,0,1080,h)
  const coords=photo&&crop(photo.width,photo.height,area)
  const layers=diagram(tag,format,h,slide,title,(text,size,font)=>{
   ctx.font='bold '+size+'px '+font
   return ctx.measureText(text).width
  },!!n.archive)
  if(!layers)return warn('Encurte o título para caber sem cortes.')
  if(!photo||!coords)return warn('Escolha uma foto autorizada com no mínimo 1080 × '+area+' px.')
  ctx.drawImage(photo,coords[0],coords[1],coords[2],coords[3],0,0,1080,area)
  for(const l of layers){
   ctx.fillStyle=l.color
   if(l.type==='rect')ctx.fillRect(l.x,l.y,l.w,l.h)
   else{ctx.font='bold '+l.size+'px '+l.font;ctx.fillText(l.value,l.x,l.y)}
  }
  warn('')
 },[photo,tag,title,h,format,slide])
 const valid=approved&&photo&&!error&&!issue&&caption.trim()&&credit.trim()&&(format!=='Carrossel'||Number.isInteger(slide)&&slide>=1&&slide<=10)
 async function plan(){
  try{
   if(!valid||!(Date.parse(time)>Date.now()))throw Error()
   const pos=format==='Carrossel'?slide:0
   const imagem=await new Promise<Blob>((ok,fail)=>ref.current!.toBlob(blob=>blob?ok(blob):fail()))
   refresh(await agenda('salvar',{key:[n.id,time,format,pos].join('/'),time:new Date(time).toISOString(),title,format,slide:pos,caption:caption+'\nImagem — '+credit,imagem}))
   message('Arte guardada no calendário deste navegador.')
  }catch{message('Confira a data futura, a existência de outro slide no mesmo horário e o espaço local.')}
 }
 return <div className="art" onChange={()=>{approve(false);message('')}}>
 <div>
 <label>Modelo editorial<select value={format==='Carrossel'?'explicativo':tag==='Urgente'?'urgente':'economia'} onChange={e=>{
  const kind=e.target.value
  resize(kind==='explicativo'?'Carrossel':'Feed vertical')
  change(kind==='urgente'?'Urgente':kind==='economia'?'Economia':'Entenda')
 }}><option value="economia">Economia e negócios</option><option value="urgente">Notícia urgente</option><option value="explicativo">Carrossel explicativo</option></select></label>
 <label>Formato<select value={format} onChange={e=>resize(e.target.value)}>{['Feed vertical','Quadrado','Stories','Carrossel'].map(s=><option key={s}>{s}</option>)}</select></label>
 {format==='Carrossel'&&<label>Número do slide<input type="number" min={1} max={10} value={slide} onChange={e=>number(Number(e.target.value))}/></label>}
 <label>Chamada<select value={tag} onChange={e=>change(e.target.value)}>{['Notícias','Entenda','Urgente','Economia','Política','Tecnologia','Negócios'].map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Manchete<textarea value={title} maxLength={230} onChange={e=>edit(e.target.value)}/></label>
 <label>Imagens autorizadas · até oito opções<input type="file" multiple accept="image/jpeg,image/webp,image/png" onChange={async e=>{
  const files=Array.from(e.target.files||[]),current=++sequence.current
  set(undefined);report('');creditPhoto('')
  let best:ImageBitmap|undefined,points=-1,name=''
  for(const f of files.slice(0,8)){
   if(f.size>12000000||!/^image\/(jpeg|png|webp)$/.test(f.type))continue
   try{
    const image=await createImageBitmap(f)
    if(current!==sequence.current){image.close();best?.close();return}
    const score=scoreImage(image.width,image.height,h/2)
    if(score>points){best?.close();best=image;points=score;name=f.name}else image.close()
   }catch{}
  }
  if(current!==sequence.current){best?.close();return}
  approve(false)
  if(best){set(best);message('Foto selecionada pelo enquadramento e resolução — '+name)}
  else report('Confira resolução, formato e tamanho máximo de 12 MB por imagem.')
 }}/></label>
 <label>Crédito e licença da foto<input value={credit} required maxLength={120} onChange={e=>creditPhoto(e.target.value)}/></label>
 <label>Legenda<textarea value={caption} maxLength={2200} onChange={e=>write(e.target.value)}/></label>
 <label>Agenda local<input type="datetime-local" value={time} onChange={e=>schedule(e.target.value)}/></label>
 <label><input type="checkbox" checked={approved} onChange={e=>{e.stopPropagation();approve(e.target.checked)}}/> Revisei os fatos e confirmo os direitos da imagem</label>
 <p role="status">{issue||error||status}</p>
 <button className="btn" disabled={!valid} onClick={()=>{
  const a=document.createElement('a');a.href=ref.current!.toDataURL();a.download='WP-'+n.id+'-'+format+'-'+slide+'.png';a.click()
 }}>Exportar PNG</button>
 <button className="btn" disabled={!valid} onClick={()=>{
  const a=document.createElement('a');a.href=ref.current!.toDataURL('image/jpeg',.96);a.download='WP-'+n.id+'-'+format+'-'+slide+'.jpg';a.click()
 }}>Exportar JPEG</button>
 <button className="btn" disabled={!valid||!time} onClick={plan}>Salvar arte aprovada</button>
 {format==='Carrossel'&&<p>Exporte cada slide na ordem de publicação.</p>}
 </div>
 <canvas width="1080" height={h} ref={ref} aria-label="Prévia da arte"/>
 </div>
}
