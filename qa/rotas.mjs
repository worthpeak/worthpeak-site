import {preservarRotas} from '../automacao/preservar-rotas.mjs'
import {mkdtemp,writeFile,mkdir,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=await mkdtemp(join(tmpdir(),'wp-rotas-'))
try{
 const old=pathToFileURL(root+'/'),dest=new URL('novo/',old)
 await mkdir(dest)
 const page='noticia--teste.html',map=new URL('sitemap.xml',dest)
 await writeFile(new URL(page,old),'teste')
 const xml='<loc>https://worthpeak.com.br/'+page+'</loc>'
 await writeFile(map,xml)
 await assert.rejects(preservarRotas(old,dest),/bloqueada/)
 await writeFile(new URL(page,dest),'teste')
 await writeFile(map,'<urlset/>')
 await assert.rejects(preservarRotas(old,dest),/bloqueada/)
 await writeFile(map,xml)
 assert.equal(await preservarRotas(old,dest),1)
 console.log('OK · bloqueios de arquivo e mapa ausentes, cópia completa aceita')
}finally{await rm(root,{recursive:true,force:true})}
