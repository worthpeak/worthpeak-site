import type { News } from './news'
import {allowed,brDay,empty,isPrice,isEdition,ms15,type Edition,type Quotes,type Point} from './edition.ts'
export type Input = {key:string, url:string, source:string, section:string, filtro?:boolean, caminho?:string}
const ebc='https://agenciabrasil.ebc.com.br/rss/'
const gov=(orgao:string)=>'https://www.gov.br/'+orgao+'/rss.xml'
export const channels:Input[]=[
 {key:'economia',url:ebc+'economia/feed.xml',source:'Agência Brasil',section:'economia'},
  {key:'ultimas',url:ebc+'ultimasnoticias/feed.xml',source:'Agência Brasil',section:'economia',filtro:true},
   {key:'mundo',url:ebc+'internacional/feed.xml',source:'Agência Brasil',section:'mundo',filtro:true},
    {key:'politica',url:ebc+'politica/feed.xml',source:'Agência Brasil',section:'politica',filtro:true},
     {key:'camara',url:'https://www.camara.leg.br/noticias/rss/dinamico/ECONOMIA',source:'Agência Câmara',section:'politica'},
      {key:'senado',url:'https://www12.senado.leg.br/noticias/rss.xml',source:'Agência Senado',section:'politica',filtro:true},
       {key:'ibge',url:'https://agenciadenoticias.ibge.gov.br/agencia-rss',source:'IBGE',section:'economia'},
        {key:'bcb',url:'https://www.bcb.gov.br/api/feed/sitebcb/sitefeeds/notasImprensa',source:'Banco Central',section:'mercados'},
         {key:'cvm-decisoes',url:'https://conteudo.cvm.gov.br/feed/decisoes.xml',source:'CVM',section:'mercados'},
          {key:'cvm-legislacao',url:'https://conteudo.cvm.gov.br/feed/legislacao.xml',source:'CVM',section:'mercados'},
           {key:'receita',url:'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/ultimas-noticias/RSS',source:'Receita Federal',section:'financas'},
            {key:'fazenda',url:gov('fazenda'),source:'Ministério da Fazenda',section:'economia',caminho:'/noticias|/imprensa/'},
             {key:'planalto',url:gov('planalto'),source:'Planalto',section:'politica',filtro:true,caminho:'/noticias|/imprensa/'},
              {key:'secom',url:gov('secom'),source:'Secom',section:'politica',filtro:true,caminho:'/noticias|/imprensa/'},
               {key:'mdic',url:gov('mdic'),source:'MDIC',section:'negocios',caminho:'/noticias|/imprensa/'},
                {key:'anp',url:gov('anp'),source:'ANP',section:'negocios',caminho:'noticias-comunicados'},
                 {key:'trabalho',url:gov('trabalho-e-emprego'),source:'Ministério do Trabalho',section:'economia'},
                  {key:'previdencia',url:gov('previdencia'),source:'Previdência Social',section:'financas',filtro:true,caminho:'/noticias|/imprensa/'},
                   {key:'ipea',url:'https://www.ipea.gov.br/portal/categorias/45-todas-as-noticias/noticias?format=feed&type=rss',source:'Ipea',section:'economia'},
                                        {key:'siscomex-exp',url:'https://www.gov.br/siscomex/pt-br/noticias/noticias-siscomex-exportacao/noticias-siscomex-exportacao/RSS',source:'Siscomex',section:'negocios'},
                      {key:'onu',url:'https://news.un.org/feed/subscribe/pt/news/all/rss.xml',source:'ONU News',section:'mundo',filtro:true},
 {key:'bce',url:'https://www.ecb.europa.eu/rss/press.xml',source:'Banco Central Europeu',section:'mercados'},
 {key:'fed',url:'https://www.federalreserve.gov/feeds/press_all.xml',source:'Federal Reserve',section:'mercados'},
 {key:'sebrae',url:'https://agenciasebrae.com.br/feed/',source:'Agência Sebrae',section:'negocios'},
 {key:'siscomex-imp',url:'https://www.gov.br/siscomex/pt-br/noticias/noticias-siscomex-importacao/noticias-siscomex-importacao/RSS',source:'Siscomex',section:'negocios'},
 {key:'energia',url:gov('mme'),source:'Ministério de Minas e Energia',section:'negocios',caminho:'/noticias'},
 {key:'saude',url:gov('saude'),source:'Ministério da Saúde',section:'economia'},
 {key:'mec',url:gov('mec'),source:'Ministério da Educação',section:'economia'},
 {key:'agricultura',url:gov('agricultura'),source:'Ministério da Agricultura',section:'negocios'},
 {key:'transportes',url:gov('transportes'),source:'Ministério dos Transportes',section:'negocios'},
 {key:'cidades',url:gov('cidades'),source:'Ministério das Cidades',section:'economia'},
 {key:'defesa',url:gov('defesa'),source:'Ministério da Defesa',section:'politica'},
 {key:'cultura',url:gov('cultura'),source:'Ministério da Cultura',section:'economia'},
 {key:'turismo',url:gov('turismo'),source:'Ministério do Turismo',section:'negocios'},
 {key:'mcom',url:gov('mcom'),source:'Ministério das Comunicações',section:'negocios'},
 {key:'mma',url:gov('mma'),source:'Ministério do Meio Ambiente',section:'economia'},
 {key:'planejamento',url:gov('planejamento'),source:'Ministério do Planejamento',section:'economia'},
 {key:'mds',url:gov('mds'),source:'Desenvolvimento Social',section:'economia'},
 {key:'mcti',url:gov('mcti'),source:'Ciência e Tecnologia',section:'negocios'},
 {key:'inss',url:gov('inss'),source:'INSS',section:'financas'},
 {key:'anvisa',url:gov('anvisa'),source:'Anvisa',section:'negocios'},
 {key:'anatel',url:gov('anatel'),source:'Anatel',section:'negocios'},
 {key:'aneel',url:gov('aneel'),source:'Aneel',section:'negocios'},
 {key:'antt',url:gov('antt'),source:'ANTT',section:'negocios'},
 {key:'pf',url:gov('pf'),source:'Polícia Federal',section:'politica',filtro:true},
 {key:'ibama',url:gov('ibama'),source:'Ibama',section:'economia',filtro:true},
 {key:'anm',url:gov('anm'),source:'ANM',section:'negocios'},
 {key:'cemaden',url:gov('cemaden'),source:'Cemaden',section:'economia',filtro:true},
 {key:'mre',url:gov('mre'),source:'Itamaraty',section:'mundo',filtro:true},
 {key:'cade',url:gov('cade'),source:'Cade',section:'negocios'},
 {key:'ans',url:gov('ans'),source:'ANS',section:'negocios',filtro:true},
 {key:'inmetro',url:gov('inmetro'),source:'Inmetro',section:'negocios',filtro:true},
 {key:'conab',url:gov('conab'),source:'Conab',section:'negocios'},
 {key:'gestao',url:gov('gestao'),source:'Ministério da Gestão',section:'economia',filtro:true},
 {key:'cgu',url:gov('cgu'),source:'CGU',section:'politica',filtro:true},
 {key:'sec',url:'https://www.sec.gov/news/pressreleases.rss',source:'SEC (EUA)',section:'mercados',filtro:true},
 {key:'inpi',url:gov('inpi'),source:'INPI',section:'negocios',filtro:true},
 {key:'icmbio',url:gov('icmbio'),source:'ICMBio',section:'economia',filtro:true},
 {key:'inpe',url:gov('inpe'),source:'INPE',section:'negocios',filtro:true},
 {key:'cnpq',url:gov('cnpq'),source:'CNPq',section:'negocios',filtro:true},
 {key:'inep',url:gov('inep'),source:'Inep',section:'economia',filtro:true},
 {key:'agu',url:gov('agu'),source:'AGU',section:'politica',filtro:true},
 {key:'pgfn',url:gov('pgfn'),source:'PGFN',section:'financas',filtro:true},
 {key:'aeb',url:gov('aeb'),source:'Agência Espacial Brasileira',section:'negocios',filtro:true},
 {key:'bis',url:'https://www.bis.org/doclist/all_pressrels.rss',source:'BIS',section:'mercados',filtro:true},
 {key:'direitoshumanos',url:gov('direitoshumanos'),source:'Direitos Humanos',section:'politica',filtro:true},
 {key:'casacivil',url:gov('casacivil'),source:'Casa Civil',section:'politica',filtro:true},
 {key:'gsi',url:gov('gsi'),source:'GSI',section:'politica',filtro:true},
 {key:'sudam',url:gov('sudam'),source:'Sudam',section:'economia',filtro:true},
 {key:'suframa',url:gov('suframa'),source:'Suframa',section:'negocios',filtro:true},
 {key:'boe',url:'https://www.bankofengland.co.uk/rss/news',source:'Banco da Inglaterra',section:'mercados',filtro:true},
 {key:'boj',url:'https://www.boj.or.jp/en/rss/whatsnew.xml',source:'Banco do Japão',section:'mercados',filtro:true},
 {key:'boc',url:'https://www.bankofcanada.ca/feed/',source:'Banco do Canadá',section:'mercados',filtro:true},
 {key:'wto',url:'https://www.wto.org/library/rss/latest_news_e.xml',source:'OMC',section:'mundo',filtro:true},
 {key:'who',url:'https://www.who.int/rss-feeds/news-english.xml',source:'OMS',section:'mundo',filtro:true},
 {key:'comissao-europeia',url:'https://ec.europa.eu/commission/presscorner/api/rss?language=en',source:'Comissão Europeia',section:'mundo',filtro:true},
 {key:'bea',url:'https://www.bea.gov/rss.xml',source:'BEA (EUA)',section:'mercados',filtro:true},
 {key:'cftc',url:'https://www.cftc.gov/RSS/RSSGP/rssgp.xml',source:'CFTC (EUA)',section:'mercados',filtro:true},
 {key:'fed-discursos',url:'https://www.federalreserve.gov/feeds/speeches.xml',source:'Federal Reserve',section:'mercados',filtro:true},
 {key:'fed-monetaria',url:'https://www.federalreserve.gov/feeds/press_monetary.xml',source:'Federal Reserve',section:'mercados',filtro:true},
 {key:'bce-stats',url:'https://www.ecb.europa.eu/rss/statpress.html',source:'Banco Central Europeu',section:'mercados',filtro:true},
 {key:'cnc',url:'https://www.portaldocomercio.org.br/feed/',source:'CNC',section:'negocios',filtro:true},
 {key:'sba',url:'https://www.sba.gov/rss',source:'SBA (EUA)',section:'negocios',filtro:true},
 {key:'gao',url:'https://www.gao.gov/rss/reports.xml',source:'GAO (EUA)',section:'mundo',filtro:true},
 {key:'tesouro-uk',url:'https://www.gov.uk/government/organisations/hm-treasury.atom',source:'Tesouro do Reino Unido',section:'mercados',filtro:true},
 {key:'ebc-geral',url:ebc+'geral/feed.xml',source:'Agência Brasil',section:'economia',filtro:true},
 {key:'ebc-saude',url:ebc+'saude/feed.xml',source:'Agência Brasil',section:'economia',filtro:true},
 {key:'ebc-educacao',url:ebc+'educacao/feed.xml',source:'Agência Brasil',section:'economia',filtro:true},
 {key:'ebc-meioambiente',url:ebc+'meio-ambiente/feed.xml',source:'Agência Brasil',section:'economia',filtro:true},
 {key:'ebc-ciencia',url:ebc+'ciencia-tecnologia/feed.xml',source:'Agência Brasil',section:'negocios',filtro:true},
 {key:'ebc-direitos',url:ebc+'direitos-humanos/feed.xml',source:'Agência Brasil',section:'politica',filtro:true},
 {key:'camara-agro',url:'https://www.camara.leg.br/noticias/rss/dinamico/AGROPECUARIA',source:'Agência Câmara',section:'negocios',filtro:true},
 {key:'camara-consumidor',url:'https://www.camara.leg.br/noticias/rss/dinamico/CONSUMIDOR',source:'Agência Câmara',section:'financas',filtro:true},
 {key:'camara-industria',url:'https://www.camara.leg.br/noticias/rss/dinamico/INDUSTRIA-E-COMERCIO',source:'Agência Câmara',section:'negocios',filtro:true},
 {key:'camara-infra',url:'https://www.camara.leg.br/noticias/rss/dinamico/INFRAESTRUTURA',source:'Agência Câmara',section:'negocios',filtro:true},
 {key:'camara-trabalho',url:'https://www.camara.leg.br/noticias/rss/dinamico/TRABALHO-E-PREVIDENCIA',source:'Agência Câmara',section:'financas',filtro:true},
 {key:'camara-transporte',url:'https://www.camara.leg.br/noticias/rss/dinamico/TRANSPORTE-E-TRANSITO',source:'Agência Câmara',section:'negocios',filtro:true},
 {key:'camara-turismo',url:'https://www.camara.leg.br/noticias/rss/dinamico/TURISMO',source:'Agência Câmara',section:'negocios',filtro:true},
 {key:'camara-admin',url:'https://www.camara.leg.br/noticias/rss/dinamico/ADMINISTRACAO-PUBLICA',source:'Agência Câmara',section:'politica',filtro:true},
 {key:'camara-ciencia',url:'https://www.camara.leg.br/noticias/rss/dinamico/CIENCIA-E-TECNOLOGIA',source:'Agência Câmara',section:'negocios',filtro:true},
 {key:'camara-ambiente',url:'https://www.camara.leg.br/noticias/rss/dinamico/MEIO-AMBIENTE',source:'Agência Câmara',section:'economia',filtro:true},
 {key:'camara-saude',url:'https://www.camara.leg.br/noticias/rss/dinamico/SAUDE',source:'Agência Câmara',section:'economia',filtro:true},
 {key:'camara-educacao',url:'https://www.camara.leg.br/noticias/rss/dinamico/EDUCACAO',source:'Agência Câmara',section:'economia',filtro:true},
                      ]
                      const plain=(s:string)=>{
                        const char:Record<string,string>={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',hellip:'…',rsquo:'’',lsquo:'‘',ldquo:'“',rdquo:'”'}
                          const decode=(x:string)=>x.replace(/&(#x[\da-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi,(all,key:string)=>{
                              if(key[0]!=='#')return Object.hasOwn(char,key)?char[key]:all
                                  const n=key[1]==='x'?parseInt(key.slice(2),16):parseInt(key.slice(1),10)
                                      return n>0&&n<=0x10ffff?String.fromCodePoint(n):' '
                                        })
                                          return decode(decode(s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1'))).replace(/<[^>]{0,1800}>/g,' ').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g,' ').replace(/\s+/g,' ').trim()
                                          }
                                          const fold=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
                                          function keyOf(s:string) {
                                            let a=2166136261,b=5381
                                              for(const c of s){a=Math.imul(a^c.charCodeAt(0),16777619);b=Math.imul(b,33)^c.charCodeAt(0)}
                                                return 'ext-'+(a>>>0).toString(36)+'-'+(b>>>0).toString(36)
                                                }
                                                const finances=/econom|empres|credito|energia|consumid|preco|divida|selic|dolar|comerc|petrole|tribut|renda|orcamento|invest|emprego|pib\b|salar|arrecada|impost|inflac|exporta|financ|petrobras|combust|juros|tarifa|aposent|inss|pix\b|bolsa|pagamento|mercado|previdenc|fiscal|agro|industr|banco|\bmei\b|bovespa|moeda|varejo|bitcoin|cripto|trabalh|imoveis|licenc|ambiental|desastre|riscos geo|chuva|seca\b|reservatorio|saneamento/
                                                export function classify(headline:string, section:string) {
                                                  const t=fold(headline)
                                                    let cat=section,pic=section==='politica'?'congresso':'saopaulo'
                                                      if(/bitcoin|criptomoe|ethereum|solana|stablecoin|\bxrp\b/.test(t)){cat='cripto';pic='bitcoin'}
                                                        else if(/petrole|petrobras|plataforma p |gasolina|refinaria|combust/.test(t)){pic='petroleo';cat='negocios'}
                                                          else if(/\bdolar|cambio|moeda|\beuro\b/.test(t)){pic='dolar';cat='mercados'}
                                                            else if(/esim|aplicativo/.test(t)){pic='celular';cat='negocios'}
                                                              else if(/eletric|energia a consum/.test(t)){pic='casa'}
                                                                else if(/ipca|infla|alimento|compras|cesta basica/.test(t)){pic='compras'}
                                                                  else if(/\bacoes\b|ibovespa|bovespa|bolsa de valores|bolsa brasileira/.test(t)){cat='mercados';pic='bolsa'}
                                                                    else if(/fundos|renda fixa|poupanca|tesouro direto|investidor|dividendo|debenture|\betf\b|\bfii\b|previdencia privada/.test(t)){cat='investimentos';pic='trader'}
                                                                      else if(/imovel|imoveis|habitacao|minha casa/.test(t)){cat='financas';pic='casa'}
                                                                        else if(/cartao|pix\b|pagamento digital/.test(t)){cat='financas';pic='celular'}
                                                                          else if(/comerc|export|varejo|produto|devolver|encomenda/.test(t)){pic='varejo';cat='negocios'}
                                                                            else if(/fgts|aposent|divida|tribut|salar|inss|irpf|\bmei\b|pagamento|renda|reais|imposto/.test(t)){pic='real';cat=section==='politica'?'politica':'financas'}
                                                                              else if(/senado|camara|leis|congresso|governo|projeto|orcamento|estatal/.test(t))pic='congresso'
                                                                                else if(/eua\b|estados unidos/.test(t))pic='ny'
                                                                                  else if(section==='mundo')pic='trader'
                                                                                    const tag=({mercados:'Mercados',investimentos:'Investimentos',financas:'Minhas finanças',economia:'Economia',negocios:'Negócios',politica:'Política',cripto:'Cripto',mundo:'Mundo'} as Record<string,string>)[cat]
                                                                                      return {cat,pic,tag}
                                                                                      }
                                                                                      export function parseRss(text:string,feed:Input,now:number){
                                                                                       if(!/<(rss|rdf:RDF|feed)\b/i.test(text)||/<!DOCTYPE|<!ENTITY/i.test(text)) throw Error('RSS inválido')
                                                                                        const result:News[]=[];let filtrados=0
                                                                                         const parts=text.split(/<(?:item|entry)\b[^>]*>/i).slice(1,41)
                                                                                          for(const part of parts){
                                                                                             const item=part.split(/<\/(?:item|entry)>/i)[0]
                                                                                                const field=(name:string)=>plain(new RegExp('<'+name+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+name+'>','i').exec(item)?.[1]||'')
                                                                                                   const title=field('title')
                                                                                                      let url=(field('link')||field('guid')||(/<link[^>]*href="([^"]+)"/i.exec(item)?.[1]||'')).replace(/^http:/i,'https:').replace('gov.br//','gov.br/')
                                                                                                         const tm=Date.parse(field('pubDate')||field('dc:date')||field('published')||field('updated'))
                                                                                                            if(/^agenda de\b/i.test(title))continue
                                                                                                               if(title.length<18||title.length>197||/\.(pdf|png|jpe?g|zip|docx?|xlsx?|webp)$/i.test(title))continue
                                                                                                               if(url.endsWith('/view'))continue
                                                                                                                  if(feed.caminho&&!feed.caminho.split('|').some(c=>url.includes(c)))continue
                                                                                                                     let hostOk=false; try{hostOk=allowed(url,new URL(feed.url).hostname)||(allowed(url)&&new URL(url).hostname==='www.cvm.gov.br')}catch{continue}
                                                                                                                        if(!hostOk||!(tm<=now&&tm>now-35*86400000))continue
                                                                                                                           if(/Reuters|Associated Press|Agência Lusa|France.Presse/i.test(field('dc:creator')))continue
                                                                                                                              if(feed.filtro&&!finances.test(fold(title))){filtrados++;continue}
                                                                                                                                 const h=new URL(url);h.search='';h.hash='';h.pathname=h.pathname.replace(/\/{2,}/g,'/')
                                                                                                                                    const quote=(field('description')||field('summary')||field('content')).replace(/\s*(Notícias relacionadas|Leia também|>>).*$/i,'')
                                                                                                                                       const line=quote.match(/^.{40,230}?[.!?](?=\s|$)/)?.[0] || (quote.length<=220?quote:quote.slice(0,198).replace(/\s+\S*$/,'')+'…')
                                                                                                                                          const intro=line.length>7&&line!==title?line:'Confira a publicação original em '+feed.source+'.'
                                                                                                                                             const fotoRss=(/<(?:media:content|media:thumbnail|enclosure)[^>]+url="([^"]+)"/i.exec(item)?.[1]||/<img[^>]+src="([^"]+)"/i.exec(item)?.[1]||'').replace(/&amp;/g,'&').replace(/^http:/i,'https:')
                                                                                                                                             const img=fotoRss&&allowed(fotoRss)&&!/logo|logotipo|favicon|placeholder|avatar|sprite|social[-_]?default|default[-_]?(?:image|img|photo|thumb|social)|sem[-_]?foto|brasao|escudo|agenda[-_]?de[-_]?autoridades|[/_.-]icon[es]?[/_.-]|[/_.-]icone|ico_|marca/i.test(fotoRss)?fotoRss:undefined
                                                                                                                                             result.push({id:keyOf(h.href),title,intro,url:h.href,body:[],source:feed.source,date:new Date(tm).toISOString(),...(img?{img}:{}),...classify(title,feed.section)})
                                                                                                                                              }
                                                                                                                                               if(!result.length&&!filtrados)throw Error('sem dados válidos')
                                                                                                                                                return result
                                                                                                                                                }
                                                                                                                                                export function mergeNews(current:News[],old:News[]){
                                                                                                                                                 const ids=new Set<string>(),kept:News[]=[]
                                                                                                                                                 const words=(s:string)=>new Set(fold(s).split(' ').filter(w=>w.length>3))
                                                                                                                                                 const similar=(a:string,b:string)=>{const A=words(a),B=words(b);if(A.size<4||B.size<4)return false;const i=[...A].filter(w=>B.has(w)).length;return i/Math.min(A.size,B.size)>=0.8}
                                                                                                                                                  return [...current,...old].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).filter(n=>{if(ids.has(n.id)||kept.some(k=>similar(k.title,n.title)))return false;ids.add(n.id);kept.push(n);return true}).slice(0,120)
                                                                                                                                                  }
                                                                                                                                                  export function cryptoPoints(arr:unknown,at:number):Point[]{
                                                                                                                                                   if(!Array.isArray(arr))throw Error('formato')
                                                                                                                                                    const m=new Map<number,number>()
                                                                                                                                                     for(const row of arr){
                                                                                                                                                        if(!Array.isArray(row))continue
                                                                                                                                                           const [t,open,high,low,close,,end]=row,v=Number(close)
                                                                                                                                                              if(!Number.isInteger(t)||t%ms15||end!==t+ms15-1||end>=at||!isPrice(v)||!(v<=Number(high)&&v>=Number(low)&&Number(open)>0))continue
                                                                                                                                                                 m.set(t+ms15,v)
                                                                                                                                                                  }
                                                                                                                                                                   const points=[...m].sort((a,b)=>a[0]-b[0]).slice(-97)
                                                                                                                                                                    if(points.length!==97||at-points[96][0]>2*ms15||points[96][0]-points[0][0]!==96*ms15) throw Error('série desatualizada ou incompleta')
                                                                                                                                                                     return points.map(([t,v])=>[new Date(t).toISOString(),v])
                                                                                                                                                                     }
                                                                                                                                                                     type PtaxRow={dataHoraCotacao:string,cotacaoVenda:number,tipoBoletim:string}
                                                                                                                                                                     export function fxPoints(list:PtaxRow[],at:number):Point[]{
                                                                                                                                                                      const days=new Map<string,Point>()
                                                                                                                                                                       for(const r of list){
                                                                                                                                                                         if(!/^\d{4}-\d{2}-\d{2} \d\d:\d\d:\d\d/.test(r.dataHoraCotacao)||!isPrice(r.cotacaoVenda))continue
                                                                                                                                                                           const when=r.dataHoraCotacao.slice(0,19).replace(' ','T')+'-03:00',key=when.slice(0,10)
                                                                                                                                                                             if(Date.parse(when)<=at&&(!days.has(key)||days.get(key)![0]<when))days.set(key,[when,r.cotacaoVenda])
                                                                                                                                                                              }
                                                                                                                                                                               return [...days.values()].sort((a,b)=>a[0].localeCompare(b[0])).slice(-22)
                                                                                                                                                                               }
                                                                                                                                                                               function weekday(day:string){
 const d=new Date(day+'T12:00:00Z').getUTCDay()
 return d>=1&&d<=5
}
export function stockPoints(data:{results?:{symbol:string,historicalDataPrice?:{date:number,close:number}[]}[]},symbol:string,at:number):Point[]{
                                                                                                                                                                                const stock=data.results?.find(x=>x.symbol===symbol)
                                                                                                                                                                                 if(!stock?.historicalDataPrice)throw Error('símbolo')
                                                                                                                                                                                  const days=new Map<string,number>()
                                                                                                                                                                                   for(const d of stock.historicalDataPrice){
                                                                                                                                                                                     if(!isPrice(d.close)||!Number.isFinite(d.date)||d.date*1000>at||d.date*1000<at-65*86400000)continue
                                                                                                                                                                                       const day=new Date(d.date*1000).toISOString().slice(0,10)
                                                                                                                                                                                         if(weekday(day)&&day<brDay(at))days.set(day,d.close)
                                                                                                                                                                                          }
                                                                                                                                                                                           return [...days].sort((a,b)=>a[0].localeCompare(b[0])).slice(-22)
                                                                                                                                                                                           }
                                                                                                                                                                                           type Loader=(url:string, token?:string)=>Promise<string>
                                                                                                                                                                                           async function read(url:string,token?:string) {
                                                                                                                                                                                            if(!allowed(url)) throw Error('origem')
                                                                                                                                                                                             const ctrl=new AbortController(), abort=setTimeout(()=>ctrl.abort(),10000)
                                                                                                                                                                                              try{
                                                                                                                                                                                                const headers:Record<string,string>={'User-Agent':'WorthPeak/1.0 (+https://worthpeak.com.br)',Accept:'application/json, application/rss+xml, application/xml, text/xml, */*'}
                                                                                                                                                                                                  if(token&&new URL(url).hostname==='brapi.dev') headers.Authorization='Bearer '+token
                                                                                                                                                                                                    const res=await fetch(url,{signal:ctrl.signal,headers,redirect:'error'})
                                                                                                                                                                                                      if(!res.ok||!res.body)throw Error('HTTP '+res.status)
                                                                                                                                                                                                        const reader=res.body.getReader(),decoder=new TextDecoder()
                                                                                                                                                                                                          let data='',bytes=0
                                                                                                                                                                                                            while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.length;if(bytes>1200000){await reader.cancel();throw Error('tamanho')}; data+=decoder.decode(value,{stream:true})}
                                                                                                                                                                                                              return data+decoder.decode()
                                                                                                                                                                                                               } finally {clearTimeout(abort)}
                                                                                                                                                                                                               }
                                                                                                                                                                                                               export function fxLive(data:Record<string,{bid:string,create_date:string}>,code:string,prev:Point[],at:number):Point[]{
 const row=data[code.toUpperCase()+'BRL'],v=Number(row?.bid)
 if(!row||!isPrice(v)||!/^\d{4}-\d{2}-\d{2} \d\d:\d\d:\d\d/.test(row.create_date))throw Error('cambio')
 const when=row.create_date.replace(' ','T')+'-03:00'
 if(Date.parse(when)>at||Date.parse(when)<at-10*86400000||prev.some(p=>Date.parse(p[0])>=Date.parse(when)))throw Error('cambio antigo')
 const map=new Map(prev);map.set(when,v)
 return [...map].sort((a,b)=>Date.parse(a[0])-Date.parse(b[0])).slice(-22)
}
export function stockLive(data:{results?:{symbol:string,regularMarketPrice:number,regularMarketTime:string}[]},symbol:string,prev:Point[],at:number):Point[]{
 const row=data.results?.find(x=>x.symbol===symbol)
 if(!row||!isPrice(row.regularMarketPrice)||!(Date.parse(row.regularMarketTime)<=at))throw Error('pregao')
 const day=brDay(Date.parse(row.regularMarketTime)),map=new Map(prev.filter(([d])=>weekday(d)))
 if(!weekday(day)||day<(prev.at(-1)?.[0]||''))throw Error('fora do pregão')
 map.set(day,row.regularMarketPrice)
 return [...map].sort((a,b)=>a[0].localeCompare(b[0])).slice(-22)
}
const mmdd=(at:number)=>brDay(at).split('-').slice(1).join('-')+'-'+brDay(at).slice(0,4)
                                                                                                                                                                                                               const minute=60000
const coins={btc:'Bitcoin',eth:'Ethereum',sol:'Solana',xrp:'XRP'}
const money=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:4})
function alertFor(code,rows,now,old,pair='BRL'){
 const end=Math.floor(now/minute)*minute
 const prices=new Map()
 for(const [start,,high,low,close,volume,last] of rows){
  if(last===start+minute-1 && last<end && Number(volume)>0 && isPrice(+close)
     && +low<=+close && +close<=+high) prices.set(last+1,+close)
 }
 const before=prices.get(end-5*minute),after=prices.get(end)
 if(!before||!after)throw Error('Fechamento ausente')
 const change=(after-before)*100/before
 if(Math.abs(change)<2)return
 const prefix='ext-alerta-'+code+'-'+(change<0?'queda':'alta')+'-'
 if(old.some(n=>n.id.startsWith(prefix)&&end-Date.parse(n.date)<30*minute))return
 const date=new Date(end).toISOString()
 const time=new Date(end).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'})
 const price=v=>pair==='BRL'?money.format(v):v.toLocaleString('pt-BR',{maximumFractionDigits:8})+' USDT'
 return {id:prefix+end,cat:'cripto',tag:'Plantão',pic:'bitcoin',date,body:[],
  title:'Plantão: '+coins[code]+' ('+code.toUpperCase()+'/'+pair+')'+(change<0?' cai ':' sobe ')+Math.abs(change).toFixed(2).replace('.',',')+'% em cinco minutos na Binance às '+time+' (Brasília)',
  intro:'O preço passou de '+price(before)+' para '+price(after)+' no par '+code.toUpperCase()+'/'+pair+'. Cálculo automático com fechamentos de um minuto na Binance.',
  source:'Binance',url:api(code,pair)+'&endTime='+(end-1)}
}
function api(code,pair){return 'https://data-api.binance.vision/api/v3/klines?symbol='+code.toUpperCase() +pair+'&interval=1m&limit=8'}


// Brasília. Uma consulta de histórico e quatro de preço por ativo e dia útil.
export function stockSlot(at:number){
 const local=new Date(at-3*3600000)
 if(!weekday(brDay(at)))return ''
 const hour=local.getUTCHours()
 if(hour===8)return 'historico'
 if([10,12,14,16,18].includes(hour))return 'preco'
 return ''
}
export async function collect(prev:Edition=empty(), at=Date.now(), get:Loader=read, token='') {
                                                                                                                                                                                                                const checkedAt=new Date(at).toISOString()
                                                                                                                                                                                                                 const feeds={...prev.feeds}, quotes={...prev.quotes}, errors:string[]=[]
                                                                                                                                                                                                                  for(const [code,q] of Object.entries(quotes)){
  if(q.kind!=='dia')continue
  const points=q.points.filter(([d])=>weekday(d))
  if(points.length!==q.points.length&&points.length>=5){
   quotes[code]={...q,points,source:'brapi · série diária'}
   delete feeds['negocio-'+code]
  }
 }
 const headlines:News[]=[]
                                                                                                                                                                                                                   let ok=0
                                                                                                                                                                                                                    async function source(key:string,fn:()=>Promise<void>){
                                                                                                                                                                                                                      try{await fn();feeds[key]=checkedAt;ok++}
                                                                                                                                                                                                                        catch(e){const m=e instanceof Error&&/^HTTP \d{3}$/.test(e.message)?' ('+e.message+')':'';errors.push(key+m)}
                                                                                                                                                                                                                         }
                                                                                                                                                                                                                          function put(key:string,kind:Quotes['kind'],source:string,url:string,points:Point[]) {
                                                                                                                                                                                                                            const last=points.at(-1)?.[0]
                                                                                                                                                                                                                              if(!last||points.length<5||Date.parse(last)<at-10*86400000)throw Error('série antiga')
  if(Date.parse(last)<Date.parse(quotes[key]?.points.at(-1)?.[0]||''))return
                                                                                                                                                                                                                                quotes[key]={source,kind,url,points,readAt:checkedAt}
                                                                                                                                                                                                                                 }
                                                                                                                                                                                                                                  const fast=!!prev.news.length && new Date(at).getUTCMinutes()%6!==0
 await Promise.all(Object.keys(coins).map(code=>source('alerta-'+code,async()=>{
  const load=async pair=>alertFor(code,JSON.parse(await get(api(code,pair))),at,prev.news,pair)
  let item
  try{item=await load('BRL')}catch{
   item=await load('USDT')
   feeds['usdt-'+code]=checkedAt
  }
  if(item)headlines.push(item)
 }))
)
 const secondary=new Set(['transportes','turismo','mcom','planejamento','anvisa','anatel','aneel'])
 const failed=(key:string)=>prev.errors.find(msg=>msg.split(' ')[0]===key)
 const backup='geral-ebc'
 if([...secondary].some(failed)){
  await source(backup,async()=>{
   const channel={key:backup,url:ebc+'geral/feed.xml',source:'Agência Brasil',section:'economia'}
   const items=parseRss(await get(channel.url),channel,at)
   const sector=/energia|eletric|tarifa|telecom|telefonia|internet|transporte|pedagio|frete|turismo|orcamento|medicamento|anatel|aneel|anvisa/
   for(const n of items){
    const t=fold(n.title)
    if(sector.test(t)&&finances.test(t))headlines.push(n)
   }
  })
 }
 if(fast){
  await Promise.all(channels.filter(c=>['economia','bcb','ibge','camara','fazenda','cvm-decisoes'].includes(c.key)).map(c=>source(c.key,async()=>{
   headlines.push(...parseRss(await get(c.url),c,at))
  })))
  if(!ok)return {value:prev,updated:false,errors}
  const keep=prev.errors.filter(k=>k.split(" ")[0]!==backup&&!k.startsWith('alerta-')&&!/^(economia|bcb|ibge|camara|fazenda|cvm-decisoes)\b/.test(k))
  const value:Edition={...prev,revision:prev.revision+1,checkedAt,quotes,feeds,errors:[...keep,...errors],news:mergeNews(headlines,prev.news)}
  if(!isEdition(value)||JSON.stringify(value).length>450000)throw Error('Edição inválida')
  return {value,updated:true,errors}
 }
 const tasks=[...channels.filter(input=>{
  if(!secondary.has(input.key))return true
  const attempt='attempt-rss-'+input.key
  const failure=failed(input.key)
  if(failure&&at-Date.parse(feeds[attempt]||'')<30*60000){
   errors.push(failure)
   return false
  }
  feeds[attempt]=checkedAt
  return true
 }).map(input=>()=>source(input.key,async()=>{
                                                                                                                                                                                                                                      headlines.push(...parseRss(await get(input.url),input,at))
                                                                                                                                                                                                                                        })),
                                                                                                                                                                                                                                          ...['btc','eth','sol','xrp'].map(code=>()=>source(code,async()=>{
                                                                                                                                                                                                                                              const url='https://data-api.binance.vision/api/v3/klines?symbol='+code.toUpperCase()+'BRL&interval=15m&limit=99'
                                                                                                                                                                                                                                                  put(code,'15min','Binance · '+code.toUpperCase()+'/BRL',url,cryptoPoints(JSON.parse(await get(url)),at))
                                                                                                                                                                                                                                                    })),
                                                                                                                                                                                                                                                      ...['usd','eur'].map(code=>()=>source(code,async()=>{
                                                                                                                                                                                                                                                          const url="https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoMoedaPeriodo(moeda=@moeda,dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)?@moeda='"+code.toUpperCase()+"'&@dataInicial='"+mmdd(at-36*86400000)+"'&@dataFinalCotacao='"+mmdd(at)+"'&$format=json"
                                                                                                                                                                                                                                                              put(code,'ptax','Banco Central · PTAX de venda',url,fxPoints(JSON.parse(await get(url)).value,at))
                                                                                                                                                                                                                                                                }))]
                                                                                                                                                                                                                                                                 // Limita conexões por execução. As consultas a ações são sequenciais e usam apenas o histórico D-1.
                                                                                                                                                                                                                                                                  for(let i=0;i<tasks.length;i+=5)await Promise.all(tasks.slice(i,i+5).map(fn=>fn()))
 await source('cambio-tempo',async()=>{
    const url='https://open.er-api.com/v6/latest/USD'
    const data=JSON.parse(await get(url))
    const quando=new Date((data.time_last_update_unix||0)*1000).toISOString()
    const valores:Record<string,number>={usd:data.rates?.BRL,eur:data.rates?.BRL&&data.rates?.EUR?data.rates.BRL/data.rates.EUR:NaN}
    for(const code of ['usd','eur']){
      const prevPoints=quotes[code]?.points||prev.quotes[code]?.points||[]
      const valor=valores[code]
      if(prevPoints.length>=5&&Number.isFinite(valor)&&valor>0){
        const pontos=prevPoints.filter(([d])=>d<quando.slice(0,10))
        put(code,'tempo','ExchangeRate · câmbio comercial',url,[...pontos,[quando,Math.round(valor*10000)/10000]])
      }
    }
  })
                                                                                                                                                                                                                                                                   const stocks:Record<string,string>={petr4:'PETR4',vale3:'VALE3',itub4:'ITUB4',mglu3:'MGLU3',...(token?{ibov:'^BVSP',bbdc4:'BBDC4',abev3:'ABEV3'}:{})}
                                                                                                                                                                                                                                                                    const slot=stockSlot(at)
 const slotTime=checkedAt.slice(0,13)
 const due=slot&&feeds['attempt-bolsa']?.slice(0,13)!==slotTime
 if(due)feeds['attempt-bolsa']=checkedAt
 if(due&&slot==='historico')for(const [code,symbol] of Object.entries(stocks)){
                                                                                                                                                                                                                                                                      const attempt='consulta-'+code
                                                                                                                                                                                                                                                                        if(at-Date.parse(feeds[attempt]||feeds[code]||'')<6*3600000){
                                                                                                                                                                                                                                                                            const lastError=prev.errors.find(reason=>reason.split(' ')[0]===code)
                                                                                                                                                                                                                                                                                if(lastError)errors.push(lastError)
                                                                                                                                                                                                                                                                                    continue
                                                                                                                                                                                                                                                                                      }
                                                                                                                                                                                                                                                                                        feeds[attempt]=checkedAt
                                                                                                                                                                                                                                                                                          await source(code,async()=>{
                                                                                                                                                                                                                                                                                              const url='https://brapi.dev/api/quote/'+encodeURIComponent(symbol)+'?range=1mo&interval=1d'
                                                                                                                                                                                                                                                                                                  put(code,'dia','brapi · fechamento D-1',url,stockPoints(JSON.parse(await get(url,token)),symbol,at))
                                                                                                                                                                                                                                                                                                    })
                                                                                                                                                                                                                                                                                                     }
                                                                                                                                                                                                                                                                                                      if(!due||slot!=='historico'){
  for(const reason of prev.errors)if(Object.hasOwn(stocks,reason.split(' ')[0]))errors.push(reason)
 }
 if(!due||slot!=='preco'){
  for(const reason of prev.errors)if(reason.split(' ')[0]==='pregao')errors.push(reason)
 }else await source('pregao',async()=>{
  const symbols=Object.entries(stocks).filter(([code])=>quotes[code]||prev.quotes[code])
  if(!symbols.length)throw Error('sem acoes')
  let algum=false
  for(const [code,symbol] of symbols){
    const url='https://brapi.dev/api/quote/'+encodeURIComponent(symbol)
    try{const data=JSON.parse(await get(url,token));const points=stockLive(data,symbol,(quotes[code]||prev.quotes[code]).points,at)
 const when=new Date(data.results.find(r=>r.symbol===symbol).regularMarketTime).toISOString()
 if(when<(feeds['negocio-'+code]||''))continue
 put(code,'dia','brapi · B3',url,points)
 if(quotes[code]?.url===url)feeds['negocio-'+code]=when
 algum=true}catch{}
  }
  if(!algum)throw Error('pregao')
 })
 await source('fotos',async()=>{
  const fotoOk=(img?:string)=>!!img&&!/logo|logotipo|favicon|placeholder|avatar|sprite|social[-_]?default|default[-_]?(?:image|img|photo|thumb|social)|sem[-_]?foto|brasao|escudo|agenda[-_]?de[-_]?autoridades|[/_.-]icon[es]?[/_.-]|[/_.-]icone/i.test(img)
  for(const n of headlines){if(!fotoOk(n.img))delete n.img;const antiga=prev.news.find(o=>o.id===n.id);if(!n.img&&fotoOk(antiga?.img))n.img=antiga!.img}
  const vistos=new Set<string>()
  const alvos=[...headlines].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).filter(n=>!n.img&&!vistos.has(n.id)&&vistos.add(n.id)).slice(0,120)
  for(let i=0;i<alvos.length;i+=12)await Promise.all(alvos.slice(i,i+12).map(async n=>{
    try{
      const ctrl=new AbortController(),abort=setTimeout(()=>ctrl.abort(),15000)
      const res=await fetch(n.url,{signal:ctrl.signal,headers:{'User-Agent':'Mozilla/5.0 WorthPeak/1.0 (+https://worthpeak.com.br)',Accept:'text/html'}}).finally(()=>clearTimeout(abort))
      if(!res.ok||!res.body)return
      const reader=res.body.getReader(),decoder=new TextDecoder();let html=''
      while(html.length<600000){const {value,done}=await reader.read();if(done)break;html+=decoder.decode(value,{stream:true})}
      await reader.cancel().catch(()=>{})
      const cand=[...html.matchAll(/property=["'](?:og|twitter):image(?::(?:url|secure_url|src))?["'][^>]*content=["']([^"']+)["']/gi),...html.matchAll(/content=["']([^"']+)["'][^>]*property=["'](?:og|twitter):image(?::(?:url|secure_url|src))?["']/gi),...html.matchAll(/"image"\s*:\s*(?:\[\s*)?"([^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/gi),...html.matchAll(/"image"\s*:\s*\{[^}]*"url"\s*:\s*"([^"]+)"/gi),...html.matchAll(/rel=["']image_src["'][^>]*href=["']([^"']+)["']/gi),...html.matchAll(/<img[^>]+src=["']([^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/gi),...html.matchAll(/<img[^>]+(?:data-src|data-lazy-src)=[\"']([^\"']+\.(?:jpg|jpeg|png|webp)[^\"']*)[\"']/gi),...html.matchAll(/srcset=[\"']([^\"'\s,]+\.(?:jpg|jpeg|png|webp)[^\"'\s,]*)/gi)].map(m=>m[1].replace(/\\\//g,'/'))
      for(const c of cand){try{const foto=new URL(c.replace(/&amp;/g,'&'),n.url).href.replace(/^http:/i,'https:');if(allowed(foto)&&!/logo|ico_|marca|icon|favicon|placeholder|sem[-_]?foto|brasao|escudo|agenda[-_]?de[-_]?autoridades|default|avatar|sprite/i.test(foto)){n.img=foto;break}}catch{}}
    }catch{}
  }))
  if(!headlines.length)throw Error('sem manchetes')
 })
 await source('vigia',async()=>{
  const xml=await get('https://www.infomoney.com.br/feed/')
  const titulos=[...xml.matchAll(/<item>[\s\S]*?<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/g)].map(m=>fold(m[1]))
  const palavras=(s:string)=>new Set(fold(s).split(/[^a-z0-9]+/).filter(w=>w.length>3))
  for(const n of headlines){
    const minhas=palavras(n.title)
    if(titulos.some(titulo=>[...palavras(titulo)].filter(w=>minhas.has(w)).length>=3))n.tag='Em alta'
  }
 })
 if(!ok)return {value:prev,updated:false,errors}
                                                                                                                                                                                                                                                                                                       const value:Edition={version:1,revision:prev.revision+1,checkedAt,news:mergeNews(headlines,prev.news),quotes,feeds,errors:errors.sort()}
                                                                                                                                                                                                                                                                                                        if(!isEdition(value)||JSON.stringify(value).length>450000||!Object.keys(quotes).length)throw Error('Primeira edição incompleta ou inconsistente. Última versão preservada.')
                                                                                                                                                                                                                                                                                                         return {value,updated:true,errors}
                                                                                                                                                                                                                                                                                                         }
                                                                                                                                                                                                                                                                                                         
