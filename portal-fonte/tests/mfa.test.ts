import test from 'node:test'
import assert from 'node:assert/strict'
import {factors,enroll,confirmCode} from '../src/mfa.ts'
const id='10000000-0000-4000-8000-000000000001'
test('primeiro cadastro explícito',async()=>{
 assert.deepEqual(await factors(async()=>({id})),[])
 assert.deepEqual(await enroll(async()=>({id,totp:{secret:'TESTE'}})),{id,secret:'TESTE'})
 await assert.rejects(enroll(async()=>({id})))
})
test('somente TOTP confirmado',async()=>{
 const f={id,status:'verified',factor_type:'totp'}
 assert.deepEqual(await factors(async()=>({id,factors:[f,{...f,status:'unverified'}]})),[{id}])
 await assert.rejects(factors(async()=>({id,factors:[{...f,factor_type:'phone'}]})))
})
test('código malformado é recusado localmente',async()=>{
 let calls=0
 await assert.rejects(confirmCode(async()=>calls++,id,'12345'))
 assert.equal(calls,0)
})
test('desafio e troca de sessão',async()=>{
 const calls=[]
 const session=await confirmCode(async(path,method,body)=>{
 calls.push([path,method,body])
 return calls.length===1?{id}:{access_token:'simulado',expires_in:600}
 },id,'012345')
 assert.equal(session.expires_in,600)
 assert.deepEqual(calls,[['/auth/v1/factors/'+id+'/challenge','POST',{}],['/auth/v1/factors/'+id+'/verify','POST',{challenge_id:id,code:'012345'}]])
})
test('falha ou sessão incompleta não libera acesso',async()=>{
 await assert.rejects(confirmCode(async()=>({id}),id,'111111'))
 await assert.rejects(confirmCode(async path=>{if(path.endsWith('/verify'))throw Error();return {id}},id,'123456'))
})
