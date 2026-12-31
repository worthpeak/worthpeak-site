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
for(const width of [320,390,768,1440]){
 await p.setViewportSize({width,height:880})
 for(const route of ['index','ultimas','redacao']){
  await p.goto('http://localhost/'+route+'.html')
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(230)
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+width)
  if(route==='redacao'){
   assert.equal(await p.locator('.central').count(),0)
   assert.equal(await p.getByText('Estúdio do Instagram',{exact:true}).count(),1)
  }
  if(route==='index')await p.screenshot({path:'docs/rc42/capa-'+width+'.jpg'})
  console.log(width,route,'OK')
 }
}
}finally{await browser.close()}
