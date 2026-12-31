import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const edicao=JSON.parse(await readFile('edicao.json'))
let handler
globalThis.Deno={env:{get:key=>({SUPABASE_URL:'https://local.invalid',SUPABASE_SERVICE_ROLE_KEY:'simulado'})[key]},serve:f=>{handler=f}}
globalThis.fetch=async (url,options)=>{
 assert.ok(url.startsWith('https://local.invalid/rest/v1/wp_portal_buffer?'))
 assert.equal(options.method,'GET')
 return Response.json([{edicao}])
}
await import('../servidor/worthpeak-edicao/index.ts')
const call=query=>handler(new Request('https://local.invalid/'+query))
assert.equal((await (await call('')).json()).revision,edicao.revision)
assert.equal((await call('?apos='+encodeURIComponent(edicao.checkedAt))).status,204)
assert.equal((await (await call('?resumo=1')).json()).noticias,edicao.news.length)
console.log('GET integral, condicional e resumo com banco simulado OK',edicao.revision)
