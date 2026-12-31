import {isEdition,type Edition} from './edition'
import {feedURL} from './source'
let latest:Edition|undefined, nextCheck=0

async function json(url:string){
  const response=await fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(12000)})
  if(response.status===204&&latest)return latest
  if(!response.ok)throw Error('Sem acesso à edição')
  const body=await response.text()
  if(body.length>450000)throw Error('Edição inválida')
  return JSON.parse(body)
}
let pending:Promise<Edition>|undefined
export function readEdition():Promise<Edition>{
  if(!pending)pending=loadEdition().finally(()=>{pending=undefined})
  return pending
}
async function loadEdition():Promise<Edition>{
  if(latest&&Date.now()<nextCheck)return latest
  try{
    const url=feedURL+(latest?'?apos='+encodeURIComponent(latest.checkedAt):'')
    const current=await json(url)
    if(isEdition(current)){
      if(!latest||Date.parse(current.checkedAt)>Date.parse(latest.checkedAt))latest=current
      nextCheck=Date.now()+45000
      if(Date.now()-Date.parse(latest.checkedAt)<300000)return latest
    }
  }catch{}
  // A edição estática pode ter sido atualizada durante uma queda do feed.
  try{
    const local=await json('./edicao.json')
    if(isEdition(local)&&(!latest||Date.parse(local.checkedAt)>Date.parse(latest.checkedAt)))latest=local
  }catch{}
  if(latest)return latest
  throw Error('Não foi possível carregar a edição')
}
