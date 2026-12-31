import {readFile} from 'node:fs/promises'
import {diagnostico} from './defasagem.mjs'
import {feedURL} from '../src/source.ts'
async function ler(url){
 const r=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(18000)})
 if(!r.ok)throw Error('Leitura HTTP '+r.status)
 return r.json()
}
const repo=JSON.parse(await readFile(new URL('../../edicao.json',import.meta.url),'utf8'))
const rel=diagnostico(await ler(feedURL),repo,await ler('https://worthpeak.com.br/edicao.json'))
console.log(JSON.stringify({hora:new Date(),...rel},null,2))
for(const msg of rel.alertas)console.error('::error::'+msg)
if(rel.alertas.length)process.exitCode=1
