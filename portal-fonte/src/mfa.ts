type Api=(path:string,method?:string,body?:unknown)=>Promise<any>
export type Factor={id:string,secret?:string}
const valid=(id:unknown)=>typeof id==='string'&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)
export async function factors(api:Api):Promise<Factor[]>{
 const user=await api('/auth/v1/user')
 if(!valid(user?.id))throw Error()
 const verified=(user.factors??[]).filter(f=>f.status==='verified')
 const list=verified.filter(f=>f.factor_type==='totp'&&valid(f.id)).map(f=>({id:f.id}))
 if(verified.length&&!list.length)throw Error()
 return list
}
export async function enroll(api:Api,backup=false):Promise<Factor>{
 const f=await api('/auth/v1/factors','POST',{factor_type:'totp',issuer:'WorthPeak',...(backup?{friendly_name:'Reserva '+crypto.randomUUID().slice(0,8)}:{})})
 if(!valid(f?.id)||typeof f.totp?.secret!=='string'||!f.totp.secret)throw Error()
 return {id:f.id,secret:f.totp.secret}
}
export async function confirmCode(api:Api,id:string,code:string){
 if(!valid(id)||!/^\d{6}$/.test(code))throw Error()
 const base='/auth/v1/factors/'+id
 const challenge=await api(base+'/challenge','POST',{})
 if(!valid(challenge?.id))throw Error()
 const result=await api(base+'/verify','POST',{challenge_id:challenge.id,code})
 if(typeof result?.access_token!=='string'||!result.access_token||!Number.isSafeInteger(result.expires_in)||result.expires_in<=0)throw Error()
 return result
}
