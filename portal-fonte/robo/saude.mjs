const sources=['economia','bcb','ibge','camara','fazenda','cvm-decisoes']
const coins=['btc','eth','sol','xrp'].map(c=>'alerta-'+c)
export function health(edition,now=Date.now()){
 const late=(time,minutes)=>{
  const age=now-Date.parse(time)
  return !Number.isFinite(age)||age>=minutes*60000||age< -60000
 }
 const errors=[],warnings=[]
 if(late(edition.checkedAt,5))errors.push('Edição sem coleta válida nos últimos 5 minutos')
 for(const [name,keys] of [['Notícias',sources],['Cripto',coins]]){
  const stale=keys.filter(k=>late(edition.feeds[k],10))
  if(stale.length===keys.length)errors.push(name+' sem atualização há pelo menos 10 minutos')
  else if(stale.length)warnings.push(name+' com atualização parcial em '+stale.join(', '))
 }
 return {errors,warnings}
}
