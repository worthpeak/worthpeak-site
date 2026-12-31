import {readdir,readFile} from 'node:fs/promises'
import {join,isAbsolute} from 'node:path'
import {pathToFileURL} from 'node:url'

export async function resumoReservas(dir){
 if(!dir||!isAbsolute(dir))throw Error('Informe o diretório privado')
 const filas=new Map()
 for(const file of await readdir(dir,{withFileTypes:true})){
  const m=/^([0-9a-f]{64})\.(reserva|tentativa|publicada)$/.exec(file.name)
  if(!m)continue
  const item=filas.get(m[1])||{}
  filas.set(m[1],item)
  try{
   if(!file.isFile())throw Error()
   const data=JSON.parse(await readFile(join(dir,file.name),'utf8'))
   const field={tentativa:'creation_id',publicada:'id'}[m[2]]
   if(!Number.isFinite(Date.parse(data.hora))||(field&&!/^\d+$/.test(data[field])))throw Error()
   item[m[2]]=true
  }catch{item.invalido=true}
 }
 const out={total:filas.size,confirmadas:0,incertas:0,semConfirmacao:0,inconsistentes:0}
 for(const f of filas.values()){
  if(f.invalido||!f.reserva)out.inconsistentes++
  else if(f.publicada)out.confirmadas++
  else if(f.tentativa)out.incertas++
  else out.semConfirmacao++
 }
 return out
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{console.log(JSON.stringify(await resumoReservas(process.env.META_RESERVAS)))}
 catch{console.error('Não foi possível ler as reservas privadas.');process.exitCode=1}
}
