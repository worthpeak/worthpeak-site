import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {isDeepStrictEqual} from 'node:util'
import {setTimeout as esperar} from 'node:timers/promises'
import {isEdition} from '../src/edition.ts'

export async function confirmar(alvo,ler,pausa=esperar){
 if(!isEdition(alvo))throw Error('Edição de referência inválida')
 let motivo
 for(const atraso of [0,10000,20000,30000,60000,60000]){
  if(atraso)await pausa(atraso)
  try{
   const site=await ler()
   if(!isEdition(site)){motivo='arquivo inválido';continue}
   if(isDeepStrictEqual(site,alvo))return 'confirmada'
   if(site.revision>alvo.revision&&Date.parse(site.checkedAt)>Date.parse(alvo.checkedAt))return 'superada por edição mais recente'
   motivo=site.revision===alvo.revision?'mesma revisão com conteúdo divergente':'edição pública atrasada ou inconsistente'
  }catch{motivo='falha de leitura'}
 }
 throw Error('Sincronização não confirmada após seis consultas: '+motivo)
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const alvo=JSON.parse(await readFile(new URL('../../edicao.json',import.meta.url),'utf8'))
 const resultado=await confirmar(alvo,async()=>{
  const r=await fetch('https://worthpeak.com.br/edicao.json',{redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)})
  if(!r.ok)throw Error()
  return r.json()
 })
 console.log('Edição estática',alvo.revision,resultado)
}
