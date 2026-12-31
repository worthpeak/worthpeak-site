import {readdir,readFile} from 'node:fs/promises'
import {relative,join,extname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const root=fileURLToPath(new URL('../../',import.meta.url))
const blocked=/^(?:\.env(?:\..*)?|\.envrc|\.npmrc|id_rsa|id_ed25519|credentials\.json|service.account.*\.json|.*\.(?:pem|p12|pfx|jks|key|sqlite3?|dump|har|tfstate|kdbx))$/i
const secret=/(?:sb_secret_[\w-]{15,}|gh[pousr]_[\w]{25,}|github_pat_[\w]{30,}|sk-(?:proj-)?[\w-]{28,}|AKIA[A-Z0-9]{16}|-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|(?:postgres(?:ql)?):\/\/[^\s/:]+:[^\s@]{5,}@|(?:RESEND_API_KEY|META_ACCESS_TOKEN|SUPABASE_SERVICE_ROLE_KEY|BRAPI_TOKEN|WP_IA_CHAVE)\s*[:=]\s*["']?[A-Za-z0-9_-]{15,})/
export function segredo(s){
 if(secret.test(s))return true
 for(const [,payload] of s.matchAll(/eyJ[\w-]{8,}\.([\w-]{12,})\.[\w-]{12,}/g)){
  try{if(JSON.parse(Buffer.from(payload,'base64url').toString()).role==='service_role')return true}catch{}
 }
 return false
}
export function politica(s){
 const c=s.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/i)?.[1]||''
 const scripts=c.match(/(?:^|;\s*)script-src ([^;]+)/)?.[1]
 if(!scripts||/unsafe-inline|unsafe-eval|\*/.test(scripts.replaceAll('https://*.',''))||!c.includes("object-src 'none'")||!c.includes("base-uri 'none'")||!c.includes('form-action '))return false
 for(const [,attrs,body] of s.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
  if(/\bsrc=|type="application\/ld\+json"/i.test(attrs))continue
  if(!scripts.includes("'sha256-"+createHash('sha256').update(body).digest('base64')+"'"))return false
 }
 return !/<[a-z][^>]*\son(?:click|error|load|submit)\s*=/i.test(s)
}
async function check(){
 const errors=[]
 let files=0,pages=0
 async function walk(folder){
  for(const f of await readdir(folder,{withFileTypes:true})){
   if(['.git','node_modules','validacao','capturas','relatorios-lighthouse'].includes(f.name))continue
   const path=join(folder,f.name),id=relative(root,path)
   if(f.isSymbolicLink()){errors.push(id+' (link simbólico)');continue}
   if(f.isDirectory()){await walk(path);continue}
   if(blocked.test(f.name)&&f.name!=='.env.example'){errors.push(id+' (arquivo privado)');continue}
   if(!/\.(?:m?js|cjs|jsx|tsx?|json|html|css|toml|ya?ml|py|sh|sql|md|txt|xml|map|webmanifest|example)$/i.test(id))continue
   files++
   const content=await readFile(path,'utf8')
   if(f.name!=='.env.example'&&segredo(content))errors.push(id+' (possível segredo)')
   if(id.startsWith('portal-fonte/dist/')&&extname(id)==='.html'){
    pages++
    if(!politica(content))errors.push(id+' (política de conteúdo)')
   }
  }
 }
 await walk(root)
 console.log(files,'arquivos de texto verificados;',pages,'páginas verificadas.')
 if(errors.length||!pages){console.error(errors.slice(0,10),errors.length,'pendências. Não publicar.');process.exitCode=1}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await check()
