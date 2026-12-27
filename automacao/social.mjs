import fs from 'node:fs'
const env=process.env
const file='automacao/publicadas.json'
const seen=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):[]
const posts=JSON.parse(fs.readFileSync('social.json'))
const p=posts.filter(p=>!seen.includes(p.url)&&Date.parse(p.date)<=Date.now()&&Date.now()-Date.parse(p.date)<86400000&&/^https:\/\/worthpeak\.com\.br\/noticia--[a-z0-9-]+\.html$/.test(p.url)).at(-1)
if(!p){console.log('Sem matéria nova nas últimas 24 horas.');process.exit(0)}
const text=p.title+'\n\n'+p.summary+'\n\n'+p.url+'?utm_source=telegram&utm_medium=social&utm_campaign=noticias'
if(env.PUBLICAR!=='sim'){console.log('Prévia',text);process.exit(0)}
if(!env.TELEGRAM_TOKEN||!env.TELEGRAM_CANAL)throw Error('Credenciais ausentes')
const r=await fetch('https://api.telegram.org/bot'+env.TELEGRAM_TOKEN+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:env.TELEGRAM_CANAL,text}),signal:AbortSignal.timeout(12000),redirect:'error'}).catch(()=>null)
if(!r?.ok||!(await r.json()).ok)throw Error('Envio não confirmado. Confira o canal antes de repetir.')
fs.writeFileSync(file,JSON.stringify([...seen,p.url]))
