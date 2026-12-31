import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {revisar} from '../robo/revisao.mjs'
import {criarModelo} from '../robo/modelos.mjs'
const n={title:'Receita da empresa atingiu R$ 12 milhões',intro:'O resultado teve variação de −2,5% no trimestre.',source:'Teste',date:'2025-01-01',url:'https://example.invalid'}
const base={titulo:n.title,subtitulo:n.title,resumo:n.intro,categoria:'Economia',legenda:n.title,evidencia:n.title}
for(const valor of ['US$ 12 milhões','R$ 12 bilhões','+2,5%','2,5%','-2,5 pontos percentuais','12'])test('Revisão manual para '+valor,async()=>{
 const r=await revisar(n,async()=>({...base,legenda:'Resultado de '+valor}))
 assert.equal(r.sugestao,null)
 assert.ok(r.alertas.includes('Valor ou unidade divergente'))
})
test('Aceita sinal equivalente e mantém revisão humana',async()=>{
 const r=await revisar(n,async()=>({...base,legenda:'Resultado de -2,5 %'}))
 assert.ok(r.sugestao)
 assert.equal(r.estado,'revisao')
})
test('Entrada longa não é truncada nem enviada',async()=>{
 let calls=0
 const r=await revisar({...n,url:n.url+'/'+'x'.repeat(3000)},async()=>calls++)
 assert.equal(calls,0)
 assert.equal(r.sugestao,null)
})
test('Chamadas simultâneas respeitam intervalo por instância',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'wp-ia-'))
 t.after(()=>rm(dir,{recursive:true,force:true}))
 let calls=0
 const model=criarModelo({WP_IA_ATIVA:'sim',WP_IA_PROVEDOR:'local',WP_IA_MODELO:'mock',WP_IA_LOG:dir,WP_IA_LIMITE_DIA:'3'},async()=>{
  calls++
  return Response.json({choices:[{message:{content:JSON.stringify(base)}}]})
 })
 const rows=await Promise.all([revisar(n,model),revisar(n,model)])
 assert.equal(calls,1)
 assert.equal(rows.filter(r=>r.sugestao).length,1)
})
