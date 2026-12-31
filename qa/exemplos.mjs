import sharp from 'sharp'
import {diagram} from '../portal-fonte/src/artLayout.ts'
import {mkdir} from 'node:fs/promises'
const dir=new URL('../exemplos/',import.meta.url)
await mkdir(dir,{recursive:true})
const cases=[
 ['economia','Negócios','Feed vertical',1350,1,'P-79 atinge produção de 180 mil barris por dia em Búzios'],
 ['urgente','Urgente','Quadrado',1080,1,'Janeiro de 2027 terá bandeira verde na conta de luz'],
 ['carrossel-01','Entenda','Carrossel',1350,1,'O que significa a bandeira verde em janeiro?'],
 ['carrossel-02','Entenda','Carrossel',1350,2,'Não há cobrança extra pela bandeira tarifária']
]
const svg=(w,h,s)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+s+'</svg>')
const txt=(x,y,size,t,col='white',font='Liberation Sans')=>'<text font-family="'+font+'" font-weight="bold" fill="'+col+'" x="'+x+'" y="'+y+'" font-size="'+size+'">'+t+'</text>'
const previews=[]
for(const [id,tag,format,h,num,t] of cases){
 const photo=id==='economia'
 const sky=id==='urgente'?'#ece7db':num===1?'#102c34':'#dddace'
 const line=sky==='#102c34'?'#a5d8c3':'#183731'
 const tower=(x,y,z)=>`<g stroke="${line}" fill="none" stroke-width="5" transform="translate(${x} ${y}) scale(${z})">
 <path d="M-110 620 L-44 242 -70 140 0 0 70 140 44 242 110 620 M-110 620 L75 430 -58 314 44 242 -70 140 33 76 -33 76 70 140 -44 242 56 314 -75 430 110 620 M-58 314H58 M-75 430H75 M-120 95H120L84 125H-84Z M-140 202H140L104 227H-104Z"/>
 <path d="M-120 95v30 M120 95v30 M-140 202v28 M140 202v28" stroke-width="9"/>
 <path d="M-680 310Q-380 300 -120 125 M-680 400Q-380 390 -140 230 M120 125Q400 290 700 250 M140 230Q400 385 700 360" stroke-width="3"/></g>`
 const base=photo?await sharp(new URL('../img/petroleo5.webp',import.meta.url).pathname).resize(1080,h/2).png().toBuffer():
 svg(1080,h/2,'<rect width="1080" height="100%" fill="'+sky+'"/>'+txt(64,113,30,'ENERGIA   /   JAN 2027',line)+
 (id==='urgente'?tower(764,30,1.13)+tower(236,276,.58):num===1?tower(612,94,1.38)+tower(119,427,.44):txt(50,440,232,'R$ 0',line)+txt(69,487,29,'DE ADICIONAL PELA BANDEIRA',line)+tower(950,292,.70)))
 const layers=diagram(tag,format,h,num,t,(s,size)=>s.length*size*.59,true)
 if(!layers)throw Error(id)
 const overlay=svg(1080,h,layers.map(l=>l.type==='rect'?'<rect x="'+l.x+'" y="'+l.y+'" width="'+l.w+'" height="'+l.h+'" fill="'+l.color+'"/>':txt(l.x,l.y,l.size,l.value,l.color,l.font)).join('')+txt(64,53,23,'WP   /   EXEMPLO DE ARQUIVO   ·   DEZ 2026',photo?'white':line)+(photo?'<rect y="620" width="1080" height="55" fill="#111"/>'+txt(62,656,23,'Foto ilustrativa   ·   Holstein at Dusk, CC0   ·   Plataforma diferente da P-79'):''))
 const dest=new URL(id+'.png',dir).pathname
 await sharp({create:{width:1080,height:h,channels:3,background:'#101010'}}).composite([{input:base,top:0,left:0},{input:overlay}]).png().toFile(dest)
 previews.push({input:await sharp(dest).resize(270).png().toBuffer(),left:previews.length*280,top:0})
}
await sharp({create:{width:1110,height:338,channels:3,background:'#ddd'}}).composite(previews).png().toFile(new URL('previa.png',dir).pathname)
