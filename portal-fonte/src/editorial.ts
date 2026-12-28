import type {News} from './news'
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9%]+/g,' ').trim()
const photos:[RegExp,string][]=[
 [/bitcoin|btc|criptomoeda/,'bitcoin'],[/petroleo|petrobras|barril|gasolina/,'petroleo'],[/dolar|cambio/,'dolar'],[/ibovespa|bolsa de valores|pregao|b3\b/,'bolsa'],[/congresso|senado|deputados/,'congresso'],[/imovel|habitacao|moradia/,'casa'],[/supermercado|alimentos/,'compras'],[/varejo/,'varejo'],[/salario|previdencia|inss|selic|inflacao|renda|pix|beneficio|bolsa familia|divida|imposto/,'bolsa']]
const pools:Record<string,string[]>={bitcoin:['bitcoin','trader','celular','ny','bolsa'],petroleo:['petroleo','petroleo1','petroleo4','petroleo5'],dolar:['dolar','ny','real','saopaulo'],bolsa:['bolsa','bolsa1','trader','ny','saopaulo'],congresso:['congresso','congresso1','saopaulo'],casa:['casa','celular','reforma'],compras:['compras','compras4','compras5','varejo'],varejo:['varejo','compras5','compras4'],trader:['trader','bolsa','bolsa1'],celular:['celular','reforma','casa'],real:['real','dolar','reforma'],ny:['ny','bolsa','dolar'],saopaulo:['saopaulo','congresso1','bolsa'],reforma:['reforma','congresso','celular']}
const hash=(s:string)=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h}
export function illustration(n:News){
 if(n.img)return null
 const title=normalize(n.title)
 if(/incendio|mortes?|tragedia|acidente|assassinato/.test(title))return null
 const theme=photos.find(([re])=>re.test(title))?.[1]||n.pic||'bolsa'
 if(n.pic&&(pools[theme]||[]).includes(n.pic))return n.pic
 if(n.pic&&Object.values(pools).flat().includes(n.pic)&&n.pic!==theme&&!photos.some(([re])=>re.test(title)))return n.pic
 const pool=pools[theme]||[theme]
 return pool[hash(n.id+n.title)%pool.length]
}
// Nunca repetir a mesma imagem temática na lista: troca repetida pela alternativa menos usada do pool.
export function dedupeImages(list:News[]){
 const used=new Map<string,number>()
 return list.map(n=>{
  if(n.img){used.set(n.img,(used.get(n.img)||0)+1);return n}
  if(/incendio|mortes?|tragedia|acidente|assassinato/.test(normalize(n.title)))return {...n,pic:'congresso'}
  const first=illustration(n);if(!first)return n
  const title=normalize(n.title)
  const theme=photos.find(([re])=>re.test(title))?.[1]||n.pic||'bolsa'
  const pool=[...(pools[theme]||[theme]),...Object.values(pools).flat()]
  const pick=[...new Set(pool)].sort((a,b)=>(used.get(a)||0)-(used.get(b)||0))[0]||first
  used.set(pick,(used.get(pick)||0)+1)
  return {...n,pic:pick}
 })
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
