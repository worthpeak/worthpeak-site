import {readdir,readFile} from 'node:fs/promises'
export async function preservarRotas(anterior,nova){
 const nomes=async pasta=>(await readdir(pasta,{withFileTypes:true})).filter(e=>e.isFile()&&/^noticia--.+\.html$/.test(e.name)).map(e=>e.name)
 const existentes=await nomes(anterior)
 const gerados=new Set(await nomes(nova))
 const xml=await readFile(new URL('sitemap.xml',nova),'utf8')
 const mapa=new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]))
 const faltam=existentes.filter(x=>!gerados.has(x)||!mapa.has('https://worthpeak.com.br/'+x))
 if(faltam.length)throw Error('Cópia bloqueada. Matérias ausentes no pacote ou mapa: '+faltam.slice(0,10).join(', '))
 return existentes.length
}
