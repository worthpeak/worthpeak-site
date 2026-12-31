import {chromium} from 'playwright'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {feedURL} from '../portal-fonte/src/source.ts'
const old=JSON.parse(await readFile('portal-fonte/dist/edicao.json'))
const live=process.argv[2]?JSON.parse(await readFile(process.argv[2])):await (await fetch(feedURL,{signal:AbortSignal.timeout(15000)})).json()
const diff=live.news.filter(n=>!old.news.some(x=>x.id===n.id))
assert.ok(diff.length,'Aguarde uma edição com novas notícias')
console.log('Estática',old.revision,'Dinâmica',live.revision,live.checkedAt,'Novos IDs',diff.length)
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium'})
try{
const p=await b.newPage({serviceWorkers:'block',viewport:{width:1280,height:800}})
p.setDefaultTimeout(4500)
let mode='online',calls=0
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.routeWebSocket('**/*',s=>s.close())
await p.route('**/*',async r=>{
 const u=new URL(r.request().url())
 if(u.hostname==='localhost'&&/^\/(img\/)?[\w.-]+$/.test(u.pathname))return r.fulfill({path:'portal-fonte/dist'+u.pathname})
 if(u.origin+u.pathname===feedURL){
 calls++
 if(mode==='offline')return r.abort()
 return r.fulfill({headers:{'access-control-allow-origin':'*'},json:mode==='online'?live:old})
 }
 return r.abort()
})
const url='http://localhost/index.html'
const check=async()=>p.waitForFunction(v=>{try{return JSON.parse(localStorage.getItem('wp:edicao:1')||'null')?.revision===v}catch{return false}},live.revision)
for(const state of ['online','offline','atrasada','corrompida']){
 mode=state==='corrompida'?'online':state
 if(state==='corrompida')await p.evaluate(()=>localStorage.setItem('wp:edicao:1','{'))
 const before=calls
 await p.goto(url)
 await check()
 await p.waitForTimeout(550)
 const body=await p.locator('main').innerText()
 const shown=diff.filter(n=>body.toLowerCase().includes(n.title.toLowerCase()))
 console.log(state,shown.length,'novas manchetes visíveis',shown[0]?.title)
 assert.ok(calls>before&&shown.length)
 if(state==='online')await p.screenshot({path:'docs/sincronia/capa.jpg'})
}
assert.deepEqual(errors,[])
}finally{await b.close()}
