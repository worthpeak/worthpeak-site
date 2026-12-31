import {isEdition} from '../src/edition.ts'
import {feedURL} from '../src/source.ts'
async function ler(url){
 const r=await fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error('HTTP '+r.status)
 const e=await r.json()
 if(!isEdition(e))throw Error('Edição inválida')
 return e
}
const dynamic=await ler(feedURL)
const file=await ler('https://worthpeak.com.br/edicao.json')
const ids=new Set(file.news.map(n=>n.id))
const resumo=e=>({revisao:e.revision,coleta:e.checkedAt,noticias:e.news.length,erros:e.errors.length})
console.log(JSON.stringify({consultadoEm:new Date().toISOString(),supabase:resumo(dynamic),estatica:resumo(file),diferencaMinutos:Math.round((Date.parse(dynamic.checkedAt)-Date.parse(file.checkedAt))/60000),somenteDinamica:dynamic.news.filter(n=>!ids.has(n.id)).map(n=>n.id),series:Object.keys(dynamic.quotes).length},null,2))
