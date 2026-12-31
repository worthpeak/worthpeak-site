import {preservar} from './historico.mjs'
import {health} from "./saude.mjs"
import {reports} from "./boletim.mjs"
import {feedURL} from '../src/source.ts'
import {isEdition} from '../src/edition.ts'
import {readFile,writeFile,rename} from 'node:fs/promises'
const r=await fetch(feedURL,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(18000)})
if(!r.ok)throw Error('Falha de leitura '+r.status)
const v=await r.json()
if(!isEdition(v))throw Error('Edição inválida')
const delay=Math.floor((Date.now()-Date.parse(v.checkedAt))/60000)
console.log(JSON.stringify({revisao:v.revision,verificacaoUTC:v.checkedAt,minutos:delay,noticias:v.news.length,maisRecente:v.news[0].date,series:Object.fromEntries(Object.entries(v.quotes).map(([k,q])=>[k,q.points.at(-1)])),falhas:v.errors}))
const status=health(v)
for(const w of status.warnings)console.warn('::warning::'+w)
for(const error of status.errors)console.error('::error::'+error)
if(status.errors.length)process.exitCode=1
else if(process.argv.includes('--salvar')){
 const file='public/edicao.json'
 const older=JSON.parse(await readFile(file,'utf8'))
 if(Date.parse(v.checkedAt)>Date.parse(older.checkedAt)){
   if(!isEdition(older)||!v.news.length)throw Error('Edição anterior inválida ou nova edição vazia')
   const historico='src/arquivo.json'
   const antigo=JSON.parse(await readFile(historico,'utf8'))
   const salvo=preservar(antigo,older,v)
   if(JSON.stringify(antigo)!==JSON.stringify(salvo)){
     await writeFile(historico+'.temporario',JSON.stringify(salvo,null,2)+'\n')
     await rename(historico+'.temporario',historico)
   }
   await writeFile(file+'.temporario',JSON.stringify(v)+'\n')
   await rename(file+'.temporario',file)
 }
 const archive='src/boletins.json'
 const items=JSON.parse(await readFile(archive,'utf8'))
 const panel=JSON.parse(await readFile("public/mercado.json","utf8"))
 const batch=reports(Date.parse(v.checkedAt)>=Date.parse(older.checkedAt)?v:older,panel,items)
 if(batch.length){
  await writeFile(archive+'.temporario',JSON.stringify([...items,...batch],null,2)+'\n')
  await rename(archive+'.temporario',archive)
  console.log('Boletim gerado',batch.map(a=>a.id))
 }
}
