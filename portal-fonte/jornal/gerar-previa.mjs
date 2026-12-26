import { montarJornal } from './template.mjs'
import { writeFile } from 'node:fs/promises'
const edicao = await (await fetch('https://flppihmxqirwrfoxxkrw.supabase.co/functions/v1/worthpeak-edicao')).json()
const j = montarJornal(edicao, { periodo: 'manha', cancelarUrl: 'https://worthpeak.com.br/#cancelar-exemplo' })
await writeFile(new URL('../your_files/worthpeak-jornal/previa-edicao.html', import.meta.url), j.html)
await writeFile(new URL('../your_files/worthpeak-jornal/previa-edicao.txt', import.meta.url), 'Assunto: ' + j.assunto + '\n\n' + j.texto)
console.log(j.assunto, '| noticias', edicao.news.length, '| revisao', edicao.revision)
