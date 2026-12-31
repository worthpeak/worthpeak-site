import {isEdition} from '../src/edition.ts'
export function medir(origem,destino){
 if(!isEdition(origem)||!isEdition(destino))throw Error('Edição inválida')
 const ids=new Set(destino.news.map(n=>n.id))
 return {minutos:Math.round((Date.parse(origem.checkedAt)-Date.parse(destino.checkedAt))/60000),ausentes:origem.news.filter(n=>!ids.has(n.id)).length}
}
export function diagnostico(api,repo,site){
 const coleta=medir(api,repo),publicacao=medir(repo,site),total=medir(api,site)
 const alertas=[]
 if(coleta.minutos>90)alertas.push('Repositório atrasado em relação à coleta')
 if(publicacao.minutos>0&&total.minutos>90)alertas.push('Site atrás do repositório')
 if(total.minutos>90)alertas.push('Edição pública desatualizada')
 return {revisoes:[api.revision,repo.revision,site.revision],coleta,publicacao,total,alertas}
}
