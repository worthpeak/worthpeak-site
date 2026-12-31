export function fit(text:string,measure:(s:string,size:number)=>number,height:number){
 const words=text.trim().split(/\s+/)
 if(!text.trim())return null
 for(let size=78;size>=40;size-=2){
  const lines:string[]=[]
  let line=''
  for(const word of words){
   const next=line?line+' '+word:word
   if(measure(next,size)>936){lines.push(line);line=word}
   else line=next
  }
  lines.push(line)
  if(lines.every(l=>l&&measure(l,size)<=936)&&lines.length*size*1.1<=height)return {size,lines}
 }
 return null
}

export function crop(w:number,h:number,target:number){
 if(w<1080||h<target)return null
 const scale=Math.min(w/1080,h/target)
 return [(w-1080*scale)/2,(h-target*scale)/2,1080*scale,target*scale] as const
}

export function scoreImage(width:number,height:number,area:number){
 const rect=crop(width,height,area)
 if(!rect||width*height>40000000)return -1
 return rect[2]*rect[3]/(width*height)+Math.min(2,rect[2]/1080)*.05
}
export function chamada(s:string){
 const text=s.trim().replace(/\s+/g,' ').replace(/\s+([,.:;!?])/g,'$1')
 return text.replace(/\.$/,'')
}

export type Layer={type:'rect',x:number,y:number,w:number,h:number,color:string}|{type:'text',x:number,y:number,size:number,font:string,value:string,color:string}
export function template(tag:string,format:string){
 return format==='Carrossel'?'carrossel':tag==='Urgente'?'urgente':'economia'
}
export function diagram(tag:string,format:string,h:number,slide:number,title:string,measure:(text:string,size:number,font:string)=>number,archive=false){
 const mode=template(tag,format),light=mode==='economia',ink=light?'#101010':'white',paper=light?'#f6f5f0':'#101010'
 const serif='Georgia, Liberation Serif, serif',sans='Arial, Liberation Sans, sans-serif'
 const area=h/2,low=h===1920?250:54
 const layers:Layer[]=[]
 const box=(x:number,y:number,w:number,h:number,color:string)=>layers.push({type:'rect',x,y,w,h,color})
 const label=(value:string,x:number,y:number,size:number,font:string,color:string)=>layers.push({type:'text',value,x,y,size,font,color})
 box(0,area,1080,h-area,paper)
 const tone=mode==='urgente'?'#d82929':ink
 box(64,area+38,88,64,tone)
 label('WP',73,area+84,41,serif,mode==='urgente'?'white':paper)
 label(tag.toUpperCase(),175,area+82,30,sans,ink)
 label(mode==='carrossel'?String(slide).padStart(2,'0'):archive?'ARQUIVO':'WorthPeak',mode==='carrossel'?956:865,area+82,24,sans,ink)
 box(64,area+128,952,mode==='urgente'?6:2,tone)
 const font=mode==='economia'?serif:sans
 const layout=fit(title,(s,size)=>measure(s,size,font),h-area-154-low)
 if(!layout)return null
 const {size,lines}=layout
 lines.forEach((s,i)=>label(s,64,area+153+size*(1+i*1.1),size,font,ink))
 return layers
}
