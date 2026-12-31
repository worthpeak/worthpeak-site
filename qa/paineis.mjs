import sharp from 'sharp'

// Mantém a mesma escala nas duas capturas e completa apenas o espaço restante.
export async function comparar(files,width,dest){
 const size=Math.min(1080,width)
 const panels=await Promise.all(files.map(async(file,i)=>{
  const {data,info}=await sharp(file).resize({width:size}).png().toBuffer({resolveWithObject:true})
  return {input:data,height:info.height,left:i*(size+20),top:0}
 }))
 const height=Math.max(...panels.map(p=>p.height))
 return sharp({create:{width:2*size+20,height,channels:3,background:'#ccc'}})
  .composite(panels.map(({input,left,top})=>({input,left,top})))
  .jpeg({quality:88}).toFile(dest)
}
