import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {once} from 'node:events'

// Let the OS reserve the port and read the actual origin from the server.
export async function testServer({maps=false,fixture=false,pack='',replayDir='',movieDir=process.env.RD_TEST_MOVIE_DIR||''}={}){
 const cwd=fileURLToPath(new URL('.',import.meta.url))
 const child=spawn(process.execPath,['--no-warnings',...maps?['--import',new URL('./map-fixture.mjs',import.meta.url).href]:[],...fixture?['--import',new URL('./fixture.mjs',import.meta.url).href]:[],'../server/server.mjs'],{
  cwd,env:{...process.env,PORT:'0',RD_PACK:pack,RD_MOVIE_DIR:movieDir,RD_REPLAY_DIR:replayDir},stdio:['ignore','pipe','inherit'],windowsHide:true
 })
 const kill=()=>child.kill()
 process.once('exit',kill)
 async function close(){
  process.off('exit',kill)
  if(child.exitCode!==null||child.signalCode!==null||!child.pid)return
  const stop=once(child,'exit')
  kill()
  await stop
 }
 let timer
 try{
  const origin=await new Promise((resolve,reject)=>{
   let out=''
   timer=setTimeout(()=>reject(Error('Server startup timeout')),20000)
   child.once('error',reject)
   child.once('exit',code=>reject(Error('Server exited early: '+code)))
   child.stdout.setEncoding('utf8')
   function line(data){
    out+=data
    const match=out.match(/http:\/\/127\.0\.0\.1:\d+(?=\/play)/)
    if(match){child.stdout.off('data',line);child.stdout.resume();resolve(match[0])}
   }
   child.stdout.on('data',line)
  })
  return {origin,port:Number(new URL(origin).port),close}
 }catch(error){await close();throw error}
 finally{clearTimeout(timer)}
}
