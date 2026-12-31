import {mkdir,access} from 'node:fs/promises'
import {comparar} from './paineis.mjs'
const out='capturas/comparacoes'
await mkdir(out,{recursive:true})
const pages={index:'home',economia:'categories-economia','noticia--bitcoin-e-real':null}
for(const [w,h] of [[320,700],[360,800],[390,844],[412,915],[768,1024],[1024,768],[1366,768],[1440,900],[1920,1080],[2560,1440]]){
 for(const [name,ref] of Object.entries(pages)){
  const local=i=>'capturas/v3/'+i+'-'+w+'-'+name+'.jpg'
  for(let i=1;i<=5;i++)await comparar([local(i-1),local(i)],w,out+'/'+w+'-'+name+'-etapa-'+i+'.jpg')
  if(!ref)continue
  const file='capturas/referencia/'+ref+'-'+w+'x'+h+'.jpg'
  try{await access(file)}catch(e){if(e.code==='ENOENT')continue;throw e}
  await comparar([local(5),file],w,out+'/'+w+'-'+name+'-referencia.jpg')
 }
}
