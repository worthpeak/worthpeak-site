// O histórico conserva as rotas de matérias que saíram da edição corrente.
export function preservar(arquivo,anterior,nova){
 if(!Array.isArray(arquivo))throw Error('Histórico inválido')
 const ativos=new Set(nova.news.map(n=>n.id))
 const registros=new Map(arquivo.map(n=>[n.id,n]))
 if(registros.size!==arquivo.length)throw Error('Histórico com IDs duplicados')
 for(const n of anterior.news){
  if(!ativos.has(n.id))registros.set(n.id,{...n,archive:true})
 }
 return [...registros.values()]
}
