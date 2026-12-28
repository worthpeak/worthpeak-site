import type {News} from './news'
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9%]+/g,' ').trim()
const photos:[RegExp,string][]=[
 [/bitcoin|btc|criptomoeda/,'bitcoin'],[/petroleo|petrobras|barril|gasolina/,'petroleo'],[/dolar|cambio/,'dolar'],[/ibovespa|bolsa de valores|pregao|b3\b/,'bolsa'],[/congresso|senado|deputados/,'congresso'],[/imovel|habitacao|moradia/,'casa'],[/supermercado|alimentos/,'compras'],[/varejo/,'varejo'],[/salario|previdencia|inss|selic|inflacao|renda|pix|beneficio|bolsa familia|divida|imposto/,'bolsa']]
export function illustration(n:News){
 if(n.img)return null
 const title=normalize(n.title)
 if(/incendio|mortes?|tragedia|acidente|assassinato/.test(title))return null
 return photos.find(([re])=>re.test(title))?.[1]||n.pic||'bolsa'
}
export function curate(news:News[]){
 const titles=new Set<string>(),urls=new Set<string>()
 news=[...news].sort((a,b)=>Number(!!b.img)-Number(!!a.img))
 return news.flatMap(n=>{
  const title=normalize(n.title)
  if(title.length<12||!n.source?.trim()||/<[^>]+>|&lt;|https?:\/\/|\b(?:src|href)=/i.test(n.title))return []
  const u=new URL(n.url!)
  for(const k of [...u.searchParams.keys()])if(/^(utm_|fbclid|gclid)/i.test(k))u.searchParams.delete(k)
  u.hash=''
  const key=u.href.replace(/\/$/,'')
  if(titles.has(title)||urls.has(key))return []
  titles.add(title);urls.add(key)
  return [{...n,intro:/<[^>]+>|&lt;|https?:\/\/|\b(?:src|href)=|\.svg/i.test(n.intro)?'Consulte a publicação original de '+n.source+'.':n.intro}]
 })
}
export function breaking(news:News[],now:number){
 return news.find(n=>n.id.startsWith('ext-')&&now>=Date.parse(n.date)&&now-Date.parse(n.date)<3600000&&/^(urgente|plantão)\s*[:—-]/i.test(n.title))
}
