// Copia o portal gerado (portal-fonte/dist) para a raiz do site.
// Preserva /plataforma/, /app/ e todo o resto: só escreve arquivos do portal.
import {preservarRotas} from './preservar-rotas.mjs'
import { cp, readdir } from 'node:fs/promises'

const dist = new URL('../portal-fonte/dist/', import.meta.url)
const raiz = new URL('../', import.meta.url)
const gerados = new Set(await readdir(dist))
// Rotas de matérias já publicadas são arquivo permanente: nunca remover.
console.log('Matérias anteriores preservadas:',await preservarRotas(raiz,dist))
await cp(dist, raiz, { recursive: true })
console.log('portal publicado na raiz: ' + gerados.size + ' itens')
