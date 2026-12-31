import {readFile,access} from 'node:fs/promises'
import {isEdition} from '../src/edition.ts'
import {feedURL} from '../src/source.ts'
const root='https://worthpeak.com.br/'
const file=p=>readFile(new URL('../dist/'+p,import.meta.url),'utf8')
async function get(url){
 const r=await fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(18000)})
 if(!r.ok)throw Error('Consulta pública HTTP '+r.status)
 return r.text()
}
function routes(xml){
 const links=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]))
 if(!links.length||links.some(u=>u.origin+'/'!==root||u.search||u.hash))throw Error('Mapa inválido ou de outro domínio')
 return new Set(links.map(u=>u.pathname.slice(1)||'index.html'))
}
const local=JSON.parse(await file('edicao.json'))
const live=JSON.parse(await get(root+'edicao.json'))
const server=JSON.parse(await get(feedURL))
if(![local,live,server].every(isEdition))throw Error('Edição inválida')
const old=routes(await get(root+'sitemap.xml')),next=routes(await file('sitemap.xml'))
const missing=[...old].filter(v=>!next.has(v))
for(const p of next)await access(new URL('../dist/'+p,import.meta.url))
const stale=Date.parse(local.checkedAt)<Date.parse(live.checkedAt)
const ids=new Set(local.news.map(x=>x.id))
const ahead=server.news.filter(x=>!ids.has(x.id)).length
console.log(JSON.stringify({consulta:new Date(),pacote:local.revision,publica:live.revision,dinamica:server.revision,rotasPublicas:old.size,rotasPacote:next.size,ausentes:missing,pacoteMaisAntigo:stale,noticiasDinamicasForaDoPacote:ahead,errosDoServidor:server.errors},null,2))
if(stale||missing.length)process.exitCode=1
