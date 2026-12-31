import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {criarPublicadorMeta,publicarMeta} from '../robo/meta.mjs'
import {resumoReservas} from '../robo/reservas.mjs'
const pauta={id:'post',horario:new Date().toISOString(),formato:'feed',aprovada:true,credito:'Teste',legenda:'Teste',imagens:[{url:'https://example.invalid/a.jpg',width:1080,height:1350,autorizada:true}]}
test('Recibo perdido na última chamada não permite reenvio após reiniciar',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'wp-meta-'))
 t.after(()=>rm(dir,{recursive:true,force:true}))
 const env={META_RESERVAS:dir,META_ATIVA:'sim',META_ACCESS_TOKEN:'fake',META_CONTA:'42',META_VERSAO:'v27.0',META_ORIGEM_MIDIA:'https://example.invalid'}
 let finais=0
 const mock=async url=>{
  if(url.endsWith('/media_publish')&&++finais===1)throw Error('resposta perdida')
  return Response.json({id:'123',status_code:'FINISHED'})
 }
 await assert.rejects(criarPublicadorMeta(env,mock)(pauta),/perdida/)
 await assert.rejects(criarPublicadorMeta(env,mock)(pauta),/reservada/)
 assert.equal(finais,1)
 await criarPublicadorMeta(env,mock)({...pauta,id:'outro'})
 await writeFile(join(dir,'a'.repeat(64)+'.publicada'),'{')
 assert.deepEqual(await resumoReservas(dir),{total:3,confirmadas:1,incertas:1,semConfirmacao:0,inconsistentes:1})
})
test('Processamento demorado cancela publicação fora da janela',async t=>{
 let now=Date.parse(pauta.horario)
 t.mock.method(Date,'now',()=>now)
 let calls=0
 const io={reservar:async()=>true,post:async()=>{calls++;return {id:'1'}},status:async()=>{now+=900001;return 'FINISHED'}}
 await assert.rejects(publicarMeta(pauta,{ativada:true,conta:'42',versao:'v27.0',origem:'https://example.invalid'},io),/Janela encerrada/)
 assert.equal(calls,1)
})
