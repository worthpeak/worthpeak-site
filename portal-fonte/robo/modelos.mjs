import {mkdir,appendFile,writeFile} from 'node:fs/promises'
import {join,isAbsolute} from 'node:path'
const urls={
 groq:'https://api.groq.com/openai/v1/chat/completions',
 gemini:'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
 local:'http://127.0.0.1:11434/v1/chat/completions'
}
export function criarModelo(env=process.env,transport=fetch,clock=Date.now){
 const {WP_IA_PROVEDOR:p,WP_IA_CHAVE:key,WP_IA_MODELO:model,WP_IA_LOG:dir}=env
 if(env.WP_IA_ATIVA!=='sim')return undefined
 const quota=Number(env.WP_IA_LIMITE_DIA)
 if(!Object.hasOwn(urls,p)||!model||!dir||!isAbsolute(dir)||!Number.isInteger(quota)||quota<1||quota>100||p!=='local'&&!key)throw Error('Configuração IA incompleta')
 let next=0
 return async({regras,dados,signal})=>{
  const now=clock()
  if(now<next||signal.aborted)throw Error('Intervalo IA')
  if(typeof dados!=='string'||dados.length>3000)throw Error('Entrada inválida')
  next=now+20000
  const day=new Date(now).toISOString().slice(0,10)
  const folder=join(dir,day)
  await mkdir(folder,{recursive:true,mode:0o700})
  let slot=0
  for(let i=1;i<=quota;i++){
   try{await writeFile(join(folder,String(i)),String(now),{flag:'wx',mode:0o600});slot=i;break}
   catch(e){if(e.code!=='EEXIST')throw e}
  }
  if(!slot)throw Error('Cota diária')
  const registro={hora:new Date(now).toISOString(),slot,provedor:p,modelo:model,estado:'erro'}
  try{
   const response=await transport(urls[p],{method:'POST',signal,redirect:'error',credentials:'omit',
    headers:{'Content-Type':'application/json',...(p==='local'?{}:{Authorization:'Bearer '+key})},
    body:JSON.stringify({model,temperature:0,max_tokens:480,messages:[
     {role:'system',content:regras+' Corrija a gramática sem alterar o sentido. Preserve negações. Responda somente JSON com campos titulo, subtitulo, resumo, categoria, legenda e evidencia. evidencia deve ser um trecho literal da entrada.'},
     {role:'user',content:dados}]})})
   registro.http=response.status
   if(!response.ok){if(response.status===429||response.status>=500)next=now+300000;throw Error('Sem resposta válida')}
   const payload=await response.json()
   const text=payload.choices?.[0]?.message?.content
   if(typeof text!=='string'||text.length>6500)throw Error('Formato')
   const result=JSON.parse(text)
   if(Number.isSafeInteger(payload.usage?.total_tokens))registro.tokens=payload.usage.total_tokens
   const source=JSON.parse(dados)
   if(typeof result.evidencia!=='string'||result.evidencia.trim().length<12||![source.titulo,source.resumo].some(t=>t?.includes(result.evidencia)))throw Error('Sem evidência')
   registro.estado='recebido'
   return result
  }finally{
   await appendFile(join(folder,'processamento.jsonl'),JSON.stringify(registro)+'\n',{mode:0o600})
  }
 }
}
