// Todos os arquivos ficam no mesmo nível. A hospedagem pode usar uma subpasta.
export function pageUrl(route: string) {
  if (!route.startsWith('/')) return route
  // Permalink estático por matéria: página própria com título/meta/schema,
  // permanente no arquivo publicado. Links antigos noticia.html?id= seguem vivos.
  return './' + (route.slice(1).replaceAll('/', '--') || 'index') + '.html'
}
