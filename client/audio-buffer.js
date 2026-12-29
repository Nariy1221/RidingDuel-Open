// Bound both the network and the decode. Web Audio cannot cancel an
// in-flight decode, so only the winner may publish a buffer to its caller.
export async function readAudio(ctx,url,ms=4000,priority='auto'){
 const controller=new AbortController()
 let timer
 try{
  const timeout=new Promise((_,reject)=>{
   timer=setTimeout(()=>{
    controller.abort()
    reject(Error('音频载入超时'))
   },ms)
  })
  const clip=fetch(url,{signal:controller.signal,priority}).then(r=>{
   if(r.ok===false)throw Error('音频不可用')
   return r.arrayBuffer()
  }).then(bytes=>{
   controller.signal.throwIfAborted()
   return ctx.decodeAudioData(bytes)
  })
  return await Promise.race([clip,timeout])
 }finally{clearTimeout(timer)}
}
