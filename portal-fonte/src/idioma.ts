// Triagem conservadora para a capa, sem alterar o acervo.
export function foraDaCapa(title:string,url?:string){
 if(url && /\/(?:en|es|en-us|es-es|english|espanol)(?:\/|$)/i.test(url))return true
 const tokens=title.toLowerCase().match(/[\p{L}]+/gu)||[]
 const markers=new Set('the and for with under from federalreserve agencies release regulations thresholds enforcement approves sanctions el los las del en sanciona edición'.split(' '))
 return new Set(tokens.filter(t=>markers.has(t))).size>=2
}
