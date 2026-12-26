// Copia o portal gerado (portal-fonte/dist) para a raiz do site.
// Preserva /plataforma/, /app/ e todo o resto: só escreve arquivos do portal.
import { cp, readdir, rm } from 'node:fs/promises'

const dist = new URL('../portal-fonte/dist/', import.meta.url)
const raiz = new URL('../', import.meta.url)
const gerados = new Set(await readdir(dist))
// Remove páginas de notícia antigas que saíram da edição atual
for (const f of await readdir(raiz)) {
  if (f.startsWith('noticia--') && f.endsWith('.html') && !gerados.has(f)) {
    await rm(new URL(f, raiz))
    console.log('removida página antiga: ' + f)
  }
}
await cp(dist, raiz, { recursive: true })
console.log('portal publicado na raiz: ' + gerados.size + ' itens')
