import type {News} from './news'
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9%]+/g,' ').trim()
const photos:[RegExp,string][]=[
 [/bitcoin|btc|criptomoeda/,'bitcoin'],[/petroleo|petrobras|barril|gasolina/,'petroleo'],[/dolar|cambio/,'dolar'],[/ibovespa|bolsa de valores|pregao|b3\b/,'bolsa'],[/congresso|senado|deputados/,'congresso'],[/imovel|habitacao|moradia/,'casa'],[/supermercado|alimentos/,'compras'],[/varejo/,'varejo'],[/salario|previdencia|inss|selic|inflacao|renda|pix|beneficio|bolsa familia|divida|imposto/,'bolsa']]
const pools:Record<string,string[]>={bitcoin:['bitcoin','trader','celular','ny','bolsa'],petroleo:['petroleo','petroleo1','petroleo4','petroleo5'],dolar:['dolar','ny','real','saopaulo'],bolsa:['bolsa','bolsa1','trader','ny','saopaulo'],congresso:['congresso','congresso1','saopaulo'],casa:['casa','celular','reforma'],compras:['compras','compras4','compras5','varejo'],varejo:['varejo','compras5','compras4'],trader:['trader','bolsa','bolsa1'],celular:['celular','reforma','casa'],real:['real','dolar','reforma'],ny:['ny','bolsa','dolar'],saopaulo:['saopaulo','congresso1','bolsa'],reforma:['reforma','congresso','celular']}
const hash=(s:string)=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h}
const allPics=[...new Set(Object.values(pools).flat())]
export function illustration(n:News){
 if(n.img)return null
 const title=normalize(n.title)
 if(/incendio|mortes?|tragedia|acidente|assassinato/.test(title))return n.pic==='congresso'||n.pic==='congresso1'?n.pic:null
 // pic já atribuído (dedupe global, Stories, matéria interna) manda: ignorá-lo
 // fazia o cartão voltar à foto do pool do tema e duplicar na capa.
 if(n.pic&&allPics.includes(n.pic))return n.pic
 const theme=photos.find(([re])=>re.test(title))?.[1]||'bolsa'
 const pool=pools[theme]||[theme]
 return pool[hash(n.id+n.title)%pool.length]
}
// Ordem do dono (2026-12-28): sem foto real da matéria NÃO posta em
// capa/lista — nada de imagem temática no lugar. Matéria própria (interna)
// usa a foto dela. Plantão em texto é a única exceção.
// Logo/ícone/default NÃO é foto da matéria (print 22:43: logo gov.br gigante,
// microfone do BCE). Vale pra edição já publicada e pro robô.
export const fotoValida=(img?:string)=>!!img&&!/logo|logotipo|favicon|placeholder|avatar|sprite|social[-_]?default|default[-_]?(?:image|img|photo|thumb|social)|sem[-_]?foto|brasao|brasão|escudo|agenda[-_]?de[-_]?autoridades|[/_.-]icon[es]?[/_.-]|[/_.-]icone/i.test(img)
export const comFotoReal=(n:News)=>fotoValida(n.img)||!n.id.startsWith('ext-')
// Lixo de coleta (2026-12-30): FAQ/serviço do gov.br entrava como notícia —
// perguntas do Minha Casa Minha Vida, contratos/licitações/pregão (árvore
// /acesso-a-informacao/, nunca redação) e a previsão diária do Cemaden.
// Título-pergunta de redação (/noticia/, /noticias/) continua valendo;
// alerta grave do Cemaden (sem o padrão datado de rotina) também.
export const ehLixo=(title:string,url:string)=>{
 const t=normalize(title),u=(url||'').toLowerCase()
 if(/\/perguntas-frequentes\/|\/faq\//.test(u))return true
 if(/\/acesso-a-informacao\//.test(u)&&!/\/(noticias?|imprensa)\//.test(u))return true
 if(/^\d{2} \d{2} \d{4} previsao de riscos geo hidrologicos/.test(t))return true
 if(/^\d+ /.test(t)&&!/\/(noticias?|imprensa|comunicacao)\//.test(u))return true
 return false
}
// Capa só notícia de até 48h (plantão é a exceção). Matéria própria evergreen fica.
// Capa é finanças (print 23:04): agenda de autoridade é spam, cultura/educação
// fora — salvo quando o título é dinheiro no bolso (salário, imposto, preço...).
export const relevanteCapa=(n:News)=>{
 // Print 23:59: boletim automático com foto genérica e matéria interna
 // evergreen não são notícia da capa. Destaque/lista: externa real.
 if(!n.id.startsWith('ext-'))return false
 if(ehLixo(n.title,n.url))return false
 const t=normalize(n.title),src=normalize(n.source||''),tag=normalize(n.tag||'')
 if(/^agenda de\b/.test(t)||/boletim automatico/.test(tag))return false
 if(/politica de mulheres|\bmulheres\b|precos minimos da uva|suco de uva|\buva\b/.test(t))return false
 const bolso=/\b(salario|imposto|tribut\w*|credito|juros|selic|inflacao|ipca|inss|aposentadoria|beneficio|abono|pix|dolar|bolsa|invest\w*|dividendos?|orcamento|divida|fgts|renda|emprego|desemprego|pib|exporta\w*|importa\w*|tarifa\w*|petroleo|petrobras|banco|financ\w*|econom\w*|mercado|negocios?|empresa|varejo|comercio|industria|agro|energia|combustivel|gasolina|lci|lca|malha fina|imposto de renda|\bir\b)\b/.test(t)
 if(/ministerio da cultura|ministerio da educacao/.test(src)&&!/\b(salario|imposto|precos?|credito|inss|beneficio)\b/.test(t))return false
 if(/cultura|audiovisual|rouanet|educacao|curriculo|enem|escola|universidade|\barte\b|artista|museu|teatro|cinema|livro|esporte|futebol/.test(t+' '+src)&&!/\b(salario|imposto|inss|beneficio|credito)\b/.test(t))return false
 return bolso&&['economia','mercados','negocios','investimentos','financas','cripto','politica'].includes(n.cat)
}
export const recente48=(n:News,now=Date.now())=>!n.id.startsWith('ext-')||now-Date.parse(n.date)<=48*3600000
// Nunca repetir foto: ocorrência seguinte da mesma foto sai da lista,
// em vez de ganhar temática inventada.
// Mesma campanha/infográfico com URL só mudando número (print 23:48: Reforma
// Casa Brasil 2x, whatsapp-image-2026-12-23... noticia-mcid-n-2489/2490):
// chave sem dígitos/uuid colapsa as variantes; slug diferente continua distinto.
export const fotoChave=(n:News)=>n.img?n.img.toLowerCase().replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/g,'').replace(/\d+/g,'').replace(/[-_]+/g,'-'):n.pic
export function dedupeImages(list:News[]){
 const used=new Set<string>()
 return list.filter(n=>{
  const key=fotoChave(n)
  if(used.has(key))return false
  used.add(key);return true
 })
}
export function curate(news:News[]){
 const titles=new Set<string>(),urls=new Set<string>()
 news=[...news].sort((a,b)=>Number(!!b.img)-Number(!!a.img))
 return news.flatMap(n=>{
  const title=normalize(n.title)
  if(ehLixo(n.title,n.url||''))return []
  if(title.length<12||!n.source?.trim()||/<[^>]+>|&lt;|https?:\/\/|\b(?:src|href)=/i.test(n.title))return []
  if(!n.url || !URL.canParse(n.url))return []
  const u=new URL(n.url)
  if(!['https:','http:'].includes(u.protocol))return []
  for(const k of [...u.searchParams.keys()])if(/^(utm_|fbclid|gclid)/i.test(k))u.searchParams.delete(k)
  u.hash=''
  const key=u.href.replace(/\/$/,'')
  if(titles.has(title)||urls.has(key)||[...titles].some(t=>similarTitle(t,title)))return []
  titles.add(title);urls.add(key)
  return [{...n,intro:/<[^>]+>|&lt;|https?:\/\/|\b(?:src|href)=|\.svg/i.test(n.intro)?'Consulte a publicação original de '+n.source+'.':n.intro}]
 })
}
export function breaking(news:News[],now:number){
 return news.find(n=>n.id.startsWith('ext-')&&now>=Date.parse(n.date)&&now-Date.parse(n.date)<3600000&&/^(urgente|plantão)\s*[:—-]/i.test(n.title))
}

// Liberação gradual: notícia externa entra uma a cada 5 min, em ordem
// cronológica da publicação na fonte. Determinístico (sem estado): cada item
// libera na própria data ou 5 min depois do anterior, o que for maior —
// backlog antigo já nasce liberado e a coleta do robô não atrasa.
// Urgente/plantão fura a fila e não ocupa vaga.
export const RELEASE_MS=300000
export function releaseQueue(news:News[],now:number){
 const ordered=[...news].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)||a.id.localeCompare(b.id))
 const released:News[]=[]
 let prev=-Infinity,queued=0,nextRelease:number|undefined
 for(const n of ordered){
  const date=Date.parse(n.date)
  const urgent=/^(urgente|plantão)\s*[:—-]/i.test(n.title)
  const at=urgent?date:Math.max(date,prev+RELEASE_MS)
  if(!urgent)prev=at
  if(at<=now)released.push(n)
  else{queued++;if(nextRelease===undefined)nextRelease=at}
 }
 return {released,queued,nextRelease}
}

// A foto é opcional. Ordene as notícias financeiras pela data do fato publicado.
export function frontPage(news: News[],now=Date.now()) {
 const todas=news.filter(a=>relevanteCapa(a)&&!/incendio|tragedia|assassinato|acidente fatal|massacre|\bmortes?\b|mataram|riscos geo hidrologicos/.test(normalize(a.title)))
  .sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))
 const ranked=todas.filter(a=>recente48(a,now))
 const ehFinanceira=(a:News)=>['mercados','investimentos','financas','cripto'].includes(a.cat)||
  /\b(econom\w*|tribut\w*|renda|previdencia|inss|juros|selic|pib|credito|ipca|precos?|invest\w*|banco|bc|tarifa\w*|petroleo|petrobras|dolar|emprego|inflacao|bolsa|orcamento|fundos?|dividendos?|exporta\w*|fiscal|pix|salario minimo|abono|lci|lca|malha fina|imposto de renda|\bir\b)\b/.test(normalize(a.title))
 const comFoto=ranked.filter(comFotoReal)
 // Destaque velho (2026-12-30): janela de 6h ancorada na mais nova relevante
 // deixava financeira antiga passar na frente da notícia nova com foto
 // (LCI/IR nem entrava no filtro). Agora: nova primeiro; financeira só
 // desempata entre as com foto de até 3h da mais nova com foto.
 const newestFoto=Date.parse(comFoto[0]?.date||'')
 const perto=comFoto.filter(a=>newestFoto-Date.parse(a.date)<=3*3600000)
 const lead=perto.find(ehFinanceira)||comFoto[0]||ranked[0]
 const ordered=[...new Set([lead,...comFoto,...(comFoto.length?[]:ranked)].filter(Boolean))] as News[]
 const seen=new Set([lead?.source])
 const diverse=perto.filter(a=>a!==lead&&!seen.has(a.source)&&seen.add(a.source)).slice(0,2)
 const rest=ordered.filter(a=>a!==lead&&!diverse.includes(a))
 return {lead,wire:[...diverse,...rest],latest:[...news].filter(a=>a.id.startsWith('ext-')&&!ehLixo(a.title,a.url)&&!/^agenda de\b|\bmortes?\b|tragedia/.test(normalize(a.title))).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,8)}
}

// Impacto no bolso: só número detectável no título/resumo da fonte, conta mostrada. Sem número, sem linha.
const brl=(v:number)=>'R$ '+v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})
const num=(s:string)=>Number(s.replace(/\./g,'').replace(',','.'))
export function impact(n:News):string|null{
 const t=n.title+' '+n.intro, f=normalize(t)
 const money=[...t.matchAll(/R\$\s*([\d.]+(?:,\d{1,2})?)/g)].map(m=>num(m[1])).filter(v=>v>0)
 const pct=t.match(/(\d+(?:,\d+)?)\s*%/)?.[1]
 if(/salario minimo/.test(f)&&money.length){
  const novo=Math.max(...money),ant=Math.min(...money)
  return money.length>1&&novo>ant?`No bolso: piso de ${brl(novo)}/mês, ${brl(novo-ant)} a mais; base do INSS e de benefícios.`:`No bolso: piso de ${brl(novo)}/mês; base do INSS e de benefícios.`
 }
 if(/\bselic\b/.test(f)&&pct){const v=num(pct);if(v>0&&v<40)return `No bolso: Selic a ${pct}% ao ano = ${brl(1000*v/100)} brutos/ano em R$ 1.000 aplicados à taxa, antes de imposto.`}
 if(/\bdolar\b/.test(f)&&money.length){const v=money.find(x=>x>2&&x<15);if(v)return `No bolso: US$ 100 custam ${brl(v*100)} na cotação citada.`}
 if(/(inss|aposentadoria|beneficio|previdencia)/.test(f)&&pct){const v=num(pct);if(v>0&&v<40)return `No bolso: reajuste de ${pct}% leva benefício de R$ 1.000 a ${brl(1000*(1+v/100))}.`}
 if(/(imposto|aliquota|tribut)/.test(f)&&pct){const v=num(pct);if(v>0&&v<=100)return `No bolso: alíquota de ${pct}% = ${brl(1000*v/100)} sobre cada R$ 1.000 tributados.`}
 if(/(inflacao|ipca)/.test(f)&&pct){const v=num(pct);if(v>0&&v<40)return `No bolso: inflação de ${pct}% corrói ${brl(1000*v/100)} de cada R$ 1.000 no período citado.`}
 return null
}
// Título similar (mesma notícia, outra fonte): Jaccard de palavras significativas >= 0,72
const words=(s:string)=>new Set(normalize(s).split(' ').filter(w=>w.length>3))
export function similarTitle(a:string,b:string){
 const A=words(a),B=words(b);if(A.size<4||B.size<4)return false
 const inter=[...A].filter(w=>B.has(w)).length
 return inter/Math.min(A.size,B.size)>=0.8
}
