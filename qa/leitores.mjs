import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium'})
try{
const p=await browser.newPage({serviceWorkers:'block'})
await p.routeWebSocket('**/*',s=>s.close())
await p.route('**/*',r=>{
 const u=new URL(r.request().url())
 if(u.hostname==='localhost'&&/^\/(img\/)?[\w.-]+$/.test(u.pathname))return r.fulfill({path:'portal-fonte/dist'+u.pathname})
 return r.abort()
})
for(const width of [390,1440]){
 await p.setViewportSize({width,height:860})
 for(const route of ['ultimas.html','busca.html?q=Protocolo%20Digital']){
  await p.goto('http://localhost/'+route)
  await p.waitForTimeout(550)
  const list=p.locator('.newsList h2')
  const titles=await list.allTextContents()
  console.log(width,route,titles.length,titles.slice(0,2))
  assert.ok(titles.some(x=>x.includes('Protocolo Digital da ANM')))
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  if(route==='ultimas.html'){
   assert.equal(await p.locator('.newsList h2').filter({hasText:'Protocolo Digital da ANM'}).locator('..').locator('..').locator('.listpic').count(),0)
   await p.screenshot({path:'docs/leitores/ultimas-'+width+'.jpg'})
  }
 }
}
}finally{await browser.close()}
