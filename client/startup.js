// Keep the public opening textures ahead of modules that construct the road,
// request large assets and start GPU compilation during module evaluation.
import {loadCards} from './card-textures.js'

const early=[]
let record=(...entry)=>early.push(entry)
export function attachStartup(log){
 record=log
 for(const entry of early)log(...entry)
 early.length=0
}
export function startClient(open,join){
 const start=performance.now()
 const prints=loadCards([511600373,511600374],(...entry)=>record(...entry))
  .then(()=>record('startup-prints',Math.round(performance.now()-start)))
 // A missing print must not serialize the full lobby timeout with scene loading.
 // The client still joins the original batch before opening the room.
 // A cross-origin or closing parent may not expose the optional handshake.
 const priority=join?prints.then(async()=>{
  try{await join()}catch{record('startup-split-unavailable')}
 }):prints
 let timer
 return Promise.race([priority,new Promise(resolve=>{timer=setTimeout(resolve,350)})])
  .finally(()=>clearTimeout(timer))
  // The preset batch joins the same four-second opening window.
  .then(()=>open(prints,ids=>loadCards(ids,undefined,Math.max(0,4000-(performance.now()-start)))))
}
