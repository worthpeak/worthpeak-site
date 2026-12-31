import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium'})
try{
 const p=await b.newPage({serviceWorkers:'block'})
 await p.clock.install()
 p.setDefaultTimeout(4000)
 const id='10000000-0000-4000-8000-000000000001'
 const backup='20000000-0000-4000-8000-000000000002'
 let registered=true,created=0
 let mode='limite',reads=0,wrong=0
 await p.routeWebSocket('**/*',ws=>ws.close())
 await p.route('**/*',async r=>{
  const req=r.request(),u=new URL(req.url()),path=u.pathname
  if(u.hostname==='localhost'&&/^\/(img\/)?[\w.-]+$/.test(path))return r.fulfill({path:'portal-fonte/dist-homologacao'+path})
  if(!/^\/(auth|rest)\/v1\//.test(path))return r.abort()
  if(u.origin!=='https://aaaaaaaaaaaaaaaaaaaa.supabase.co'){wrong++;return r.abort()}
  const send=(json,status=200)=>r.fulfill({json,status,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET, POST, OPTIONS'}})
  if(req.method()==='OPTIONS')return send({})
  if(path.endsWith('/token'))return send({access_token:'first',expires_in:600})
  if(path.endsWith('/factors')){
   if(req.headers().authorization!=='Bearer second'||!req.postDataJSON().friendly_name)wrong++
   created++
   return send({id:backup,totp:{secret:'EXEMPLO-RESERVA'}})
  }
  if(path.endsWith('/user'))return send({id,factors:[{id,status:'verified',factor_type:'totp'},{id:backup,status:registered?'verified':'unverified',factor_type:'totp'},{id:'30000000-0000-4000-8000-000000000003',status:'unverified',factor_type:'totp'}]})
  if(mode!=='limite'&&mode!=='principal'&&path.includes('/factors/')&&!path.includes('/'+backup+'/'))wrong++
  if(path.endsWith('/verify')&&mode==='invalido')return send({},422)
  if(path.endsWith('/verify')&&mode==='cadastro')registered=true
  if(path.endsWith('/challenge'))return send({id})
  if(path.endsWith('/verify'))return mode==='limite'?send({},429):send({access_token:'second',expires_in:60})
  if(path.startsWith('/rest/')){
   reads++
   if(req.headers().authorization!=='Bearer second')wrong++
   return send(path.endsWith('wp_equipe')?[{papel:'editor'}]:[])
  }
  return r.abort()
 })
 await p.goto('http://localhost/redacao.html')
 const c=p.locator('.central')
 await c.locator('summary').first().click()
 const senha=c.locator('[name=senha]'),code=c.locator('[name=code]')
 async function login(){
  await c.locator('[name=publica]').fill('sb_publishable_demo')
  await c.locator('[name=email]').fill('demo@example.invalid')
  await senha.fill('simulado')
  await c.getByText('Entrar',{exact:true}).click()
  await code.waitFor()
 }
 async function verify(){
  await code.fill('012345')
  await c.getByText('Verificar código').click()
 }
 await login();await verify()
 await c.getByText(/Muitas tentativas/).waitFor()
 await c.getByText('Cancelar',{exact:true}).click()
 await senha.waitFor()
 assert.equal(reads,0)
 console.log('OK · limite HTTP 429 e cancelamento')
 await login()
 await p.clock.fastForward(301000)
 await senha.waitFor()
 assert.equal(reads,0)
 console.log('OK · desafio expirado sem leitura editorial')
 mode='invalido'
 await login()
 const select=c.locator('select[name=factor]')
 assert.equal(await select.locator('option').count(),2)
 await code.fill('123456')
 await select.selectOption(backup)
 assert.equal(await code.inputValue(),'')
 await verify()
 await c.getByText(/Verificação não concluída/).waitFor()
 assert.equal(await select.inputValue(),backup)
 assert.equal(await code.inputValue(),'')
 assert.equal(reads,0)
 console.log('OK · dispositivo pendente oculto, código limpo e reserva mantida após erro')
 mode='ok'
 await verify()
 await c.getByText('Sair',{exact:true}).waitFor()
 console.log('OK · acesso com segundo fator previamente cadastrado')
 await p.clock.fastForward(61000)
 await senha.waitFor()
 assert.ok(reads>0)
 assert.equal(wrong,0)
 console.log('OK · sessão encerrada no vencimento do token e chamadas Auth/REST isoladas')
 registered=false
 mode='principal'
 await login();await verify()
 const add=c.getByText('Adicionar autenticador reserva',{exact:true})
 await add.click()
 await c.getByText('EXEMPLO-RESERVA',{exact:true}).waitFor()
 mode='invalido'
 await verify()
 await c.getByText(/Verificação não concluída/).waitFor()
 assert.equal(registered,false)
 mode='cadastro'
 await verify()
 await c.getByText(/Autenticador reserva confirmado/).waitFor()
 assert.equal(await c.locator('code').count(),0)
 await add.click()
 await c.getByText(/exatamente um autenticador/).waitFor()
 assert.equal(created,1)
 await p.clock.fastForward(61000)
 await login()
 await select.selectOption(backup)
 await verify()
 await c.getByText('Sair',{exact:true}).waitFor()
 assert.equal(wrong,0)
 console.log('OK · cadastro autenticado, recusa de código inválido, confirmação, bloqueio de duplicata e novo login com a reserva')
}finally{await b.close()}
