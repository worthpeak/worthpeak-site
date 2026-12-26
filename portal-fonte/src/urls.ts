// Todos os arquivos ficam no mesmo nível. A hospedagem pode usar uma subpasta.
export function pageUrl(route: string) {
  if (!route.startsWith('/')) return route
  if (route.startsWith('/noticia/wp-') || route.startsWith('/noticia/ext-')) {
    return './noticia.html?id=' + encodeURIComponent(route.slice(9))
  }
  return './' + (route.slice(1).replaceAll('/', '--') || 'index') + '.html'
}
