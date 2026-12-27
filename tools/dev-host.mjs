import {fork} from 'node:child_process'
// Only the local developer launcher can request a clean rebuild.
let port=process.env.PORT
function launch(){
 const child=fork(new URL('../server/server.mjs',import.meta.url),[],{
  env:{...process.env,RD_DEV:'1',PORT:port||'21142'},execArgv:['--no-warnings']
 })
 let reload=false
 child.on('message',m=>{if(m?.restart&&m.port){reload=true;port=String(m.port)}})
 child.on('exit',code=>{if(reload)launch();else process.exitCode=code??1})
}
launch()
