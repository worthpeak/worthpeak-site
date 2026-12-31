// Todos os arquivos ficam no mesmo nível. A hospedagem pode usar uma subpasta.
export function pageUrl(route: string) {
  if (!route.startsWith('/')) return route
  // Permalink estático por matéria: página própria com título/meta/schema,
  // permanente no arquivo publicado. Links antigos noticia.html?id= seguem vivos.
  return './' + (route.slice(1).replaceAll('/', '--') || 'index') + '.html'
}

import seed from '../public/edicao.json'
const staticNews=new Set(seed.news.map(n=>n.id))
// Itens recebidos após o build ainda não têm HTML individual no servidor.
export function articleRoute(n:{id:string,archive?:boolean}){
 if(n.id.startsWith('wp-')||n.id.startsWith('ext-')&&!staticNews.has(n.id)&&!n.archive)
  return './noticia.html?id='+encodeURIComponent(n.id)
 return '/noticia/'+n.id
}
