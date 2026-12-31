import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium'})
try{
 const p=await browser.newPage({serviceWorkers:'block'})
 p.setDefaultTimeout(5000)
 const id='10000000-0000-4000-8000-000000000001'
 let enrolled=false,reads=0,invalid=false
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.routeWebSocket('**/*',ws=>ws.close())
 await p.route('**/*',async r=>{
 const req=r.request(),u=new URL(req.url()),path=u.pathname
 if(u.hostname==='localhost'&&!path.includes('..')&&/^\/[\w.-]+$/.test(path.replace('/img/', '/'))){
 try{return await r.fulfill({path:'portal-fonte/dist-homologacao'+path})}catch{return r.abort()}
 }
 const send=(json,status=200)=>r.fulfill({json,status,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET, POST, PATCH, OPTIONS'}})
 if(req.method()==='OPTIONS')return send({})
 if(path.endsWith('/token'))return send({access_token:'first',expires_in:600})
 if(path.endsWith('/user'))return send({id,factors:enrolled?[{id,status:'verified',factor_type:'totp'}]:[]})
 if(path.endsWith('/factors'))return send({id,totp:{secret:'SOMENTE-TESTE'}})
 if(path.endsWith('/challenge'))return send({id})
 if(path.endsWith('/verify')){
 if(req.postDataJSON().code!=='012345')return send({},422)
 enrolled=true;return send({access_token:'second',expires_in:600})
 }
 if(path.endsWith('/logout'))return send({})
 if(path.startsWith('/rest/')){
 reads++;if(req.headers().authorization!=='Bearer second')invalid=true
 return send(path.endsWith('wp_equipe')?[{papel:'editor'}]:[])
 }
 return r.abort()
 })
 for(const width of [390,1440]){
 await p.setViewportSize({width,height:850})
 await p.goto('http://localhost/index.html')
 await p.evaluate(()=>document.fonts.ready)
 await p.waitForTimeout(1250)
 await p.screenshot({path:'docs/final/capa-'+width+'.jpg'})
 await p.goto('http://localhost/redacao.html')
 const c=p.locator('.central')
 await c.locator('summary').first().click()
 await c.locator('[name=publica]').fill('sb_publishable_demo')
 await c.locator('[name=email]').fill('demo@example.invalid')
 await c.locator('[name=senha]').fill('simulado')
 await c.getByText('Entrar',{exact:true}).click()
 if(!enrolled)await c.getByText('Configurar autenticador',{exact:true}).click()
 const input=c.locator('[name=code]')
 await input.fill('000000')
 const before=reads
 await c.getByText('Verificar código').click()
 await c.getByText(/Verificação não concluída/).waitFor()
 assert.equal(reads,before)
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.screenshot({path:'docs/final/acesso-'+width+'.jpg'})
 await input.fill('012345')
 await c.getByText('Verificar código').click()
 await c.getByText('Sair',{exact:true}).click()
 await c.locator('[name=senha]').waitFor()
 assert.ok(reads>before&&!invalid)
 console.log(width,'OK · código recusado, acesso confirmado e saída')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
