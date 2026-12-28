import {original} from '../server/diagnostics.mjs'
import {spawn} from 'node:child_process'
import {createWriteStream} from 'node:fs'
import {pipeline} from 'node:stream/promises'
import {once} from 'node:events'

function size(bytes){
 return bytes>=1048576?(bytes/1048576).toFixed(2)+' MiB':(bytes/1024).toFixed(1)+' KiB'
}

// Pinned archives have known lengths even when the mirror uses chunked transfer.
export async function download(url,file,{total,timeout=300,limit,signal,onProgress,compressed=false}={}){
 const args=['-fsSL','--connect-timeout','8','--speed-time','15','--speed-limit','8192','--max-time',String(timeout)]
 if(compressed)args.push('--compressed')
 if(limit)args.push('--max-filesize',String(limit))
 const child=spawn(process.platform==='win32'?'curl.exe':'curl',[...args,url],{stdio:['ignore','pipe','pipe']})
 let stderr=''
 child.stderr.setEncoding('utf8').on('data',text=>{stderr+=text})
 child.on('close',()=>{if(stderr.trim())original(stderr.trim())})
 const cancel=()=>child.kill()
 signal?.addEventListener('abort',cancel,{once:true})
 const target=createWriteStream(file)
 if(compressed&&total){
  let bytes=0
  child.stdout.on('data',chunk=>{
   bytes+=chunk.length
   if(bytes>total)child.stdout.destroy(Error('解压后的文件超出预期大小'))
  })
 }
 const tty=process.stdout.isTTY
 let start=performance.now(),last=start,previous=0
 function report(done){
  const now=performance.now(),bytes=target.bytesWritten
  const speed=(bytes-(done?0:previous))*1000/Math.max(1,now-(done?start:last))
  if(onProgress&&!onProgress(bytes,done)){last=now;previous=bytes;return}
  const percent=done?'100%':total?Math.min(99,Math.floor(bytes*100/total))+'%':''
  const progress=total&&(!done||bytes===total)?size(bytes)+' / '+size(total):size(bytes)
  const line='  '+percent.padStart(4)+'  '+progress+'  '+(done?'平均 ':'')+size(speed)+'/s'
  if(tty)process.stdout.write('\r'+line.padEnd(64)+(done?'\n':''))
  else console.log(line)
  last=now;previous=bytes
 }
 const timer=setInterval(()=>report(false),tty?500:2000)
 try{
  const [[code]]=await Promise.all([once(child,'close'),pipeline(child.stdout,target)])
  if(code!==0)throw Error('curl '+code)
  report(true)
 }catch(err){
  if(child.exitCode===null)child.kill()
  if(tty&&!signal?.aborted)process.stdout.write('\n')
  throw err
 }finally{clearInterval(timer);signal?.removeEventListener('abort',cancel)}
}
