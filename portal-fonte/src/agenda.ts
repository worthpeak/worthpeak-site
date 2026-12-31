export type Arte={key:string,time:string,title:string,caption:string,format:string,slide:number,imagem:Blob}
export function agenda(action:'listar'|'salvar'|'remover',item?:Arte):Promise<Arte[]>{
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('wp-estudio',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('artes',{keyPath:'key'})
  req.onerror=()=>reject(req.error)
  req.onblocked=()=>reject(Error('bloqueio'))
  req.onsuccess=()=>{
   const db=req.result
   const tx=db.transaction('artes',action==='listar'?'readonly':'readwrite')
   const store=tx.objectStore('artes')
   if(item&&action==='salvar')store.add(item)
   if(item&&action==='remover')store.delete(item.key)
   const list=store.getAll()
   tx.oncomplete=()=>{db.close();resolve(list.result.sort((a,b)=>a.time.localeCompare(b.time)||a.slide-b.slide))}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
