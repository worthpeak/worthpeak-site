import type {News} from './news'
export const topics:Record<string,[string,RegExp]>={
 tecnologia:['Tecnologia',/tecnologia|software|semicondutor|data center|computação|cibersegurança|inteligência artificial/i],
 'inteligencia-artificial':['Inteligência artificial',/[Ii]nteligência [Aa]rtificial|\bIA\b|modelos de linguagem|OpenAI/],
 brasil:['Brasil',/\bbrasil\b|brasileir[oa]s?\b|governo federal|municípios|congresso nacional/i],
 justica:['Justiça',/\b(STF|STJ|TST|CNJ)\b|tribunal|judiciário|justiça|sentença|decisão judicial/i],
 carreira:['Carreira',/carreira|emprego|mercado de trabalho|vaga[s]? de trabalho|concurso público|qualificação profissional/i],
}
export function inTopic(n:News,key:string){
 if(key==='autor-worthpeak')return !n.id.startsWith('ext-')&&!n.id.startsWith('wp-')&&!n.archive
 return topics[key]?.[1].test(n.title+' '+n.intro)??false
}
