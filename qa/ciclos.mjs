// Homologação local sem servidor HTTP, sem rede externa ou dados de leitor.
import {chromium} from 'playwright'
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dist=new URL('../portal-fonte/dist/',import.meta.url)
const out=new URL('../capturas/v3/',import.meta.url)
const screens=[[320,700],[360,800],[390,844],[412,915],[768,1024],[1024,768],[1366,768],[1440,900],[1920,1080],[2560,1440]]
const base='https://qa.worthpeak.invalid/'
const css=await readFile(new URL('estilos.css',dist),'utf8')
const versions=css.split(/(?=\/\* V3 etapa [1-5])/)
assert.equal(versions.length,6)
const pages=(await readdir(dist)).filter(f=>f.endsWith('.html'))
const browser=await chromium.launch({chromiumSandbox:true,executablePath:process.env.CHROME_PATH||'/opt/google/chrome/chrome'})
const events=[],metrics=[]
const marca=process.env.WP_MARCA
let saved=[]
if(marca&&process.env.WP_RETOMAR){
 try{const data=JSON.parse(await readFile(new URL('resultado.json',out),'utf8'));if(data.marca===marca&&!data.events.length)saved=data.metrics}catch{}
}
let cycle=0
try{
 const page=await browser.newPage({serviceWorkers:'block'})
 page.setDefaultTimeout(6000)
 page.on('pageerror',e=>events.push([page.url(),e.message]))
 page.on('console',e=>{if(e.type()==='error')events.push([page.url(),e.text()])})
 await page.routeWebSocket(/.*/,s=>s.close())
 await page.route('**/*',async route=>{
  const r=route.request(),url=new URL(r.url())
  if(r.method()!=='GET')return route.fulfill({status:403})
  if(!url.href.startsWith(base)){
   if(r.resourceType()==='image')return route.fulfill({status:404})
   return route.fulfill({status:503,headers:{'access-control-allow-origin':'*'}})
  }
  if(url.pathname==='/estilos.css')return route.fulfill({contentType:'text/css',body:versions.slice(0,cycle+1).join('')})
  const path=url.pathname.slice(1)||'index.html'
  if(path.includes('..'))return route.abort()
  if(!/^[a-z0-9._-]+(\/[a-z0-9._-]+)*$/i.test(path)||path.includes('..'))return route.abort()
  await route.fulfill({path:new URL(path,dist).pathname}).catch(()=>route.fulfill({status:404}))
 })
 await mkdir(out,{recursive:true})
 for(cycle=0;cycle<=5;cycle++){
  for(const [width,height] of screens){
   await page.setViewportSize({width,height})
   for(const name of ['index','noticia--bitcoin-e-real','economia']){
    const old=saved.find(m=>m.cycle===cycle&&m.width===width&&m.name===name&&!m.overflow)
    if(old){
     const photo=await readFile(new URL(cycle+'-'+width+'-'+name+'.jpg',out)).catch(()=>null)
     if(photo?.length>4&&photo.readUInt16BE(photo.length-2)===0xffd9){metrics.push(old);continue}
    }
    await page.goto(base+name+'.html')
    await page.evaluate(()=>document.fonts.ready)
    const info=await page.evaluate(()=>({
     overflow:document.documentElement.scrollWidth>innerWidth,
     layout:[...document.querySelectorAll('header,main,h1,footer')].map(n=>{
      const {width,height,x,y}=n.getBoundingClientRect(),s=getComputedStyle(n)
      return {width,height,x,y,tag:n.tagName,font:s.fontFamily,size:s.fontSize,weight:s.fontWeight,line:s.lineHeight}
     })
    }))
    await page.screenshot({path:new URL(cycle+'-'+width+'-'+name+'.jpg',out).pathname,fullPage:true,quality:82})
    metrics.push({cycle,name,width,...info})
    await writeFile(new URL('resultado.json',out),JSON.stringify({metrics,events,marca},null,2))
    console.log(metrics.length+'/180',cycle,width,name)
   }
  }
 }
 cycle=5
 await page.setViewportSize({width:390,height:844})
 for(const f of pages){
  await page.goto(base+f)
  if(f.startsWith('noticia--'))assert.ok(await page.locator('article h1').count(),f)
 }
 await page.goto(base)
 await page.getByRole('button',{name:'Abrir menu'}).first().click()
 await page.locator('dialog[open]').waitFor()
 await page.keyboard.press('Escape')
 await page.getByRole('button',{name:'Buscar',exact:true}).first().click()
 await page.locator('dialog input').first().fill('economia')
 await page.keyboard.press('Enter')
 await page.waitForURL('**/busca.html*')
 await page.goto(base+'redacao.html')
 await page.getByText('Estúdio do Instagram',{exact:true}).click()
 await page.locator('.art canvas').waitFor()
 await page.locator('.art input[type=file]').setInputFiles(new URL('img/petroleo5.webp',dist).pathname)
 await page.locator('.art input[maxlength="120"]').fill('Holstein at Dusk, CC0')
 await page.locator('.art textarea').first().fill('Teste de diagramação')
 await page.locator('.art input[type=checkbox]').check()
 await page.getByRole('button',{name:'Exportar PNG'}).waitFor()
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Exportar PNG'}).click()])
 await download.saveAs(new URL('exportacao.png',out).pathname)
 await page.goto(base+'index.html')
 await page.getByRole('button',{name:/Editorias/}).first().click()
 await page.locator('#subjects').waitFor()
 await page.locator('.hero h1').evaluate(e=>{e.textContent='Economia '.repeat(30)})
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.equal(metrics.filter(m=>m.cycle===5&&m.overflow).length,0)
}finally{
 await writeFile(new URL('resultado.json',out),JSON.stringify({metrics,events,marca},null,2))
 await browser.close()
}
