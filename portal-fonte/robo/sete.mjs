import {portais} from '../src/fontes.ts'
import {channels,readChannel} from '../src/collector.ts'
for(const key of portais.keys()){
 try{
 const channel=channels.find(c=>c.key===key)
 const {via,items}=await readChannel(channel,Date.now())
 console.log(JSON.stringify({key,via,total:items.length}))
 if(!items.length)process.exitCode=1
 }catch(e){console.log(JSON.stringify({key,erro:e.message.slice(0,90)}));process.exitCode=1}
}
