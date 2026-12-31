import {allowed} from './edition.ts'
const keys=['transportes','turismo','mcom','planejamento','anvisa','anatel','aneel']
export const portais=new Map(keys.map(k=>[k,'https://www.gov.br/'+k+'/pt-br/assuntos/'+(k==='anvisa'?'noticias-anvisa':'noticias')]))
export function decodeFeed(bytes:Uint8Array,type=''){
 const prefix=new TextDecoder().decode(bytes.subarray(0,512))
 const encoding=/<\?xml[^>]*encoding=["']([^"']+)/i.exec(prefix)?.[1]||/charset=["']?([\w-]+)/i.exec(type+' '+prefix)?.[1]||'utf-8'
 if(!/^(utf-?8|iso-8859-1|windows-1252|us-ascii)$/i.test(encoding))throw Error('codificação')
 try{return new TextDecoder(encoding,{fatal:true}).decode(bytes).replace(/^\uFEFF/,'')}
 catch{throw Error('codificação')}
}
export function redirect(url:string,next:string){
 const target=new URL(next,url),origin=new URL(url)
 if(!next||!allowed(target.href,origin.hostname)||origin.hostname==='www.gov.br'&&target.pathname.split('/')[1]!==origin.pathname.split('/')[1])throw Error('redirect externo')
 return target.href
}
const attr=(el:string,key:string)=>new RegExp('(?:^|\\s)'+key+'\\s*=\\s*["\\\']([^"\\\']+)','i').exec(el)?.[1]?.replace(/&amp;/g,'&')
export function alternative(html:string,base:string){
 for(const [tag] of html.matchAll(/<link\s[^>]{1,2000}>/gi)){
  if(!/^(application\/(rss|atom)\+xml)$/i.test(attr(tag,'type')||'')||attr(tag,'rel')!=='alternate')continue
  try{return redirect(base,attr(tag,'href')||'')}catch{}
 }
}
function date(block:string){
 const iso=/<time[^>]*\bdatetime=["'](\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?(?:Z|[-+]\d\d:\d\d))["']/i.exec(block)?.[1]
 if(iso)return iso
 const br=block.replace(/<[^>]*>/g,' ').match(/\b(\d\d)\/(\d\d)\/(\d{4})\s+(?:às\s+)?(\d\d)[:h](\d\d)\b/i)
 if(!br)return ''
 const [,d,m,y,h,i]=br
 if(new Date(Date.UTC(+y,+m-1,+d)).toISOString().slice(0,10)!==y+'-'+m+'-'+d)return ''
 return y+'-'+m+'-'+d+'T'+h+':'+i+':00-03:00'
}
// Apenas chamadas com data própria. Não usar o horário de modificação da página de índice.
export function listFeed(html:string,base:string){
 const cards=html.split(/<(?:article\b|li\b[^>]{0,400}\bnoticia\b)/i).slice(1,61)
 const items:string[]=[]
 // Plone Volto serializa os cartões sem elementos article. Nunca avaliar scripts.
 const seen=new Set<string>()
 const records:{link:string,title:string,time:number}[]=[]
 // Os cartões Volto contêm objetos aninhados (image_scales).
 for(const m of html.matchAll(/\{\s*"@id"\s*:\s*"(?:[^"\\]|\\.){1,1500}"\s*,\s*"@type"\s*:\s*"News Item"/g)){
  const start=m.index!
  let quoted=false,depth=0,end=start
  for(;end<html.length&&end<start+32768;end++){
   const c=html[end]
   if(quoted&&c==='\\'){end++;continue}
   if(c==='"')quoted=!quoted
   if(quoted)continue
   if(c==='{')depth++
   if(c==='}'&&--depth===0)break
  }
  if(depth||html[end]!=='}')continue
  const obj=html.slice(start,end+1)
  try{
   const n=JSON.parse(obj)
   if(n.review_state!=='published'||typeof n.title!=='string'||typeof n.effective!=='string'||!/(Z|[+-]\d\d:\d\d)$/.test(n.effective))continue
   const link=redirect(base,n['@id']),time=Date.parse(n.effective)
   const path=new URL(link).pathname
   if(!Number.isFinite(time)||!(path.startsWith(new URL(base).pathname+'/')||base===portais.get('mcom')&&path.startsWith('/mcom/pt-br/noticias/'))||seen.has(link)||/[<>]/.test(n.title))continue
   seen.add(link);records.push({link,title:n.title.trim(),time})
  }catch{continue}
 }
 for(const n of records.sort((a,b)=>b.time-a.time).slice(0,25)){
  items.push('<item><title><![CDATA['+n.title+']]></title><link>'+n.link.replaceAll('&','&amp;')+'</link><pubDate>'+new Date(n.time).toISOString()+'</pubDate></item>')
 }
 for(const card of cards){
  const block=card.split(/<\/(?:article|li)>/i)[0]
  const stamp=date(block)
  if(!stamp||!Number.isFinite(Date.parse(stamp)))continue
  for(const [,tag,body] of block.matchAll(/<a\b([^>]{1,2000})>([\s\S]{1,1600}?)<\/a>/gi)){
   const title=body.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()
   if(title.length<18||title.includes(']]>'))continue
   try{
    const link=redirect(base,attr(tag,'href')||'')
    if(!new URL(link).pathname.startsWith(new URL(base).pathname+'/'))continue
    items.push('<item><title><![CDATA['+title+']]></title><link>'+link.replaceAll('&','&amp;')+'</link><pubDate>'+stamp+'</pubDate></item>')
    break
   }catch{}
  }
 }
 if(!items.length)throw Error('índice sem data válida')
 return '<rss><channel>'+items.join('')+'</channel></rss>'
}
