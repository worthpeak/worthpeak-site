import {test} from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {mkdtemp,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {comparar} from './paineis.mjs'
test('Comparação preserva o final da página longa e a largura da página curta',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'wp-paineis-'))
 try{
  const file=join(dir,'painel.jpg')
  const make=(height,background)=>sharp({create:{width:320,height,channels:3,background}}).png().toBuffer()
  const info=await comparar(await Promise.all([make(3000,'red'),make(700,'blue')]),320,file)
  assert.deepEqual([info.width,info.height],[660,3000])
  const pixel=(left,top)=>sharp(file).extract({left,top,width:1,height:1}).raw().toBuffer()
  assert.ok((await pixel(10,2999))[0]>240)
  assert.ok((await pixel(650,680))[2]>240)
  assert.ok((await pixel(650,1000))[1]>180)
 }finally{await rm(dir,{recursive:true,force:true})}
})
