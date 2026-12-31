// Usar uma cópia de homologação. Requer Playwright com Chromium.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
const [base,stage='depois']=process.argv.slice(2)
const origin=new URL(base).origin
const ref=origin==='https://notjournal.com.br'
const dir='capturas/'+stage
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({chromiumSandbox:true,executablePath:process.env.CHROME_PATH||'/opt/google/chrome/chrome'})
const errors=[],metrics=[]
try{
 const page=await browser.newPage({serviceWorkers:'block'})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.route('**/*',r=>{
  const url=new URL(r.request().url())
  if(r.request().method()!=='GET'||(!ref&&url.origin!==origin&&r.request().resourceType()!=='image'))return r.abort()
  return r.continue()
 })
 await page.routeWebSocket(/.*/,socket=>socket.close())
 const paths=ref?['','categories/economia','colunistas']:['index','ultimas','economia','busca','sobre','redacao','cotacoes','painel','status','ferramentas','indicadores','contato','salvos','carteira','anuncie','privacidade','termos','noticia--bitcoin-e-real'].map(x=>x+'.html')
 for(const path of paths)for(const [width,height] of [[320,700],[360,800],[390,844],[412,915],[768,1024],[1024,768],[1366,768],[1440,900],[1920,1080],[2560,1440]]){
  await page.setViewportSize({width,height})
  await page.goto(new URL(path,base).href,{waitUntil:'domcontentloaded'})
  await page.evaluate(()=>document.fonts.ready)
  const name=(path||'home').replaceAll('/','-')+'-'+width+'x'+height
  metrics.push({name,layout:await page.evaluate(()=>[...document.querySelectorAll('header,nav,main,h1,h2,footer')].map(el=>{
    const s=getComputedStyle(el),{width,height,x,y}=el.getBoundingClientRect()
    return {tag:el.tagName,width,height,x,y,font:s.fontFamily,size:s.fontSize,weight:s.fontWeight,line:s.lineHeight,color:s.color,padding:s.padding,margin:s.margin}
  }))})
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))errors.push(name+' excede a tela')
  await page.screenshot({path:dir+'/'+name+'.jpg',quality:84,fullPage:true})
 }
}finally{
 await browser.close()
 await writeFile(dir+'/relatorio.json',JSON.stringify({metrics,errors},null,2))
}
if(errors.length)process.exitCode=1
