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
export async function readEdition():Promise<Edition>{
  if(latest&&Date.now()<nextCheck)return latest
  try{
    const url=feedURL+(latest?'?apos='+encodeURIComponent(latest.checkedAt):'')
    const current=await json(url)
    if(isEdition(current)){
      if(!latest||Date.parse(current.checkedAt)>Date.parse(latest.checkedAt))latest=current
      const stamp=Date.parse(latest.checkedAt)
      nextCheck=Math.floor(stamp/900000)*900000+900000+140000
      return latest
    }
  }catch{}
  if(latest)return latest
  return json('./edicao.json')
}
