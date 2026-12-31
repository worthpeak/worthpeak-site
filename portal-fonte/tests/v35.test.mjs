import {test} from 'node:test'
import assert from 'node:assert/strict'
import {conciliar,rascunhos} from '../robo/homologar.mjs'
import {prepararMeta} from '../robo/meta.mjs'
import {readFileSync} from 'node:fs'
const e=JSON.parse(readFileSync(new URL('../public/edicao.json',import.meta.url)))
const dados={edicoes:[{edicao:'tarde',destinatarios:3,falhas:1}],recibos:['a','a','b'].map(recibo=>({edicao:'tarde',recibo}))}
const ev=(email_id,type)=>({type:'email.'+type,data:{email_id}})
test('Sem comprovante, aceite fica pendente',()=>assert.equal(conciliar({...dados,eventos:[]})[0].pendentes,3))
test('Eventos duplicados e estranhos não aumentam entregas',()=>{
 const [x]=conciliar({...dados,eventos:[ev('a','delivered'),ev('a','delivered'),ev('b','bounced'),ev('z','delivered')]})
 assert.deepEqual([x.entregues,x.devolvidos,x.pendentes,x.semRecibo],[1,1,1,1])
})
test('Conflito não confirma entrega',()=>assert.equal(conciliar({...dados,eventos:[ev('a','delivered'),ev('a','failed')]})[0].conflitos,1))
test('Mesmo recibo em duas edições é recusado',()=>assert.throws(()=>conciliar({edicoes:[...dados.edicoes,{edicao:'noite',destinatarios:1,falhas:0}],recibos:[...dados.recibos,{edicao:'noite',recibo:'a'}],eventos:[]})))
const now=Date.parse(e.checkedAt)
test('Minutas usam fontes distintas e ficam bloqueadas para publicação',async()=>{
 const {posts}=await rascunhos(e,undefined,now)
 assert.equal(new Set(posts.map(p=>p.fonte)).size,3)
 for(const p of posts)await assert.rejects(prepararMeta(p,{versao:'v1.0',conta:'123',origem:'https://example.org'}),/Revisão/)
})
test('Conteúdo antigo não gera posts',async()=>assert.equal((await rascunhos(e,undefined,now+49*3600000)).posts.length,0))
test('Modelo indisponível preserva revisão humana',async()=>{
 const r=await rascunhos(e,async()=>{throw Error()},now)
 assert.equal(r.ia,'sem sugestão validada')
 assert.equal(r.posts[0].aprovada,false)
})
test('Estrutura de mídia aprovada é validada sem requisição',async()=>{
 const r=await prepararMeta({id:'teste',aprovada:true,credito:'Equipe',legenda:'Teste',formato:'feed',imagens:[{url:'https://example.org/a.jpg',width:1080,height:1350,autorizada:true}]},{versao:'v1.0',conta:'123',origem:'https://example.org'})
 assert.equal(r.itens.length,1)
})
test('Atraso fica pendente e deixa de contar após entrega em qualquer ordem',()=>{
 const atraso=ev('a','delivery_delayed'),ok=ev('a','delivered')
 const resumo=eventos=>conciliar({...dados,eventos})[0]
 assert.equal(resumo([atraso,atraso]).atrasados,1)
 for(const lista of [[ok,atraso],[atraso,ok]]){
  const x=resumo(lista)
  assert.deepEqual([x.atrasados,x.entregues,x.pendentes],[0,1,2])
 }
})
test('Supressão e falha não contam como devolução',()=>{
 const [x]=conciliar({...dados,eventos:[ev('a','failed'),ev('b','suppressed'),ev('b','suppressed')]})
 assert.deepEqual([x.falhasProvedor,x.suprimidos,x.devolvidos,x.pendentes],[1,1,0,1])
})
test('Envio aceito e abertura não são confirmação de entrega',()=>{
 const [x]=conciliar({...dados,eventos:[ev('a','sent'),ev('b','opened')]})
 assert.equal(x.pendentes,3)
 assert.equal(x.entregues,0)
})
