import {readFile,writeFile,rename,mkdir} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'
import {collect} from '../src/collector.ts'
import {isEdition,empty} from '../src/edition.ts'
const file=resolve(process.argv[2]||'public/edicao.json')
let previous=empty()
try{previous=JSON.parse(await readFile(file,'utf8'));if(!isEdition(previous))throw Error('Arquivo de entrada inválido')}catch(e){if(e.code!=='ENOENT')throw e}
const {value,errors,updated}=await collect(previous,Date.now(),undefined,process.env.BRAPI_TOKEN||'')
if(!updated){console.error('Sem atualização. Edição anterior preservada.',errors);process.exitCode=1}
else{
 await mkdir(dirname(file),{recursive:true})
 await writeFile(file+'.temporario',JSON.stringify(value)+'\n')
 await rename(file+'.temporario',file)
 console.log(JSON.stringify({revisao:value.revision,verificacaoUTC:value.checkedAt,noticias:value.news.length,maisRecente:value.news[0].date,series:Object.fromEntries(Object.entries(value.quotes).map(([k,q])=>[k,q.points.at(-1)[0]])),falhas:errors}))
}
