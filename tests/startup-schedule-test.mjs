import assert from 'node:assert/strict'
import {startClient,attachStartup} from '../client/startup.js'
import {decodedPrint} from '../client/card-textures.js'
import {retryLater} from '../client/retry-cache.js'
import {movieSound} from '../client/movie-sound.js'
import {preload} from '../client/hud.js'

const saved={Image:globalThis.Image,fetch:globalThis.fetch,setTimeout,clearTimeout,
 CARD_SOURCES:globalThis.CARD_SOURCES,PACK_SOUNDS:globalThis.PACK_SOUNDS}
const tasks=new Map(),events=[]
const tick=()=>new Promise(resolve=>setImmediate(resolve))
try{
 globalThis.setTimeout=(fn,ms)=>{tasks.set(fn,ms);return fn}
 globalThis.clearTimeout=id=>tasks.delete(id)
 const fire=ms=>{
  const entries=[...tasks].filter(([,delay])=>delay===ms)
  assert.ok(entries.length)
  for(const [fn] of entries){tasks.delete(fn);fn()}
 }
 let finish,opened=false
 globalThis.CARD_SOURCES={back:['local']}
 globalThis.Image=class{
  naturalWidth=160
  naturalHeight=232
  decode(){return new Promise(resolve=>{finish=resolve})}
 }
 const normal=startClient(prints=>{
  opened=true
  assert.equal(decodedPrint(0).src,'local')
  attachStartup((...args)=>events.push(args))
  return prints
 })
 assert.equal(opened,false)
 finish()
 await normal
 assert.equal(opened,true)
 assert.equal(tasks.size,0)
 assert.equal(events[0][0],'startup-prints')
 assert.equal(events[0].length,2)

 // The head start expires independently from the soft lobby limit and
 // the actual decode lifetime. A delayed print remains usable afterwards.
 globalThis.CARD_SOURCES[511600373]=['late']
 let phase='waiting'
 const slow=startClient(async prints=>{
  phase='scene'
  await prints
  phase='joined'
 })
 await tick()
 assert.equal(phase,'waiting')
 fire(350);await tick()
 assert.equal(phase,'scene')
 fire(4000);await slow
 assert.equal(phase,'joined')
 assert.ok(events.some(([k])=>k==='print-preload-slow'))
 assert.equal(decodedPrint(511600373),undefined)
 finish();await tick()
 assert.equal(decodedPrint(511600373).src,'late')
 assert.equal(tasks.size,0)

 // A sibling still booting shares the same head start, never the full timeout.
 let proceed
 const split=startClient(()=>{phase='split'},()=>new Promise(resolve=>{proceed=resolve}))
 await tick()
 assert.equal(phase,'joined')
 proceed()
 await split
 assert.equal(phase,'split')
 const missing=startClient(()=>{phase='alone'},()=>new Promise(()=>{}))
 await tick()
 fire(350)
 await missing
 assert.equal(phase,'alone')
 assert.equal(tasks.size,0)

 await startClient(()=>{phase='isolated'},()=>{throw new DOMException('parent','SecurityError')})
 assert.equal(phase,'isolated')
 assert.equal(events.at(-1)[0],'startup-split-unavailable')
 assert.equal(tasks.size,0)

 const cache=new Map([['actor',1],['model',2]])
 retryLater(cache,'actor',1);retryLater(cache,'model',2)
 cache.set('actor',3)
 let fetches=0
 globalThis.PACK_SOUNDS=['temporary']
 globalThis.fetch=async()=>{
  if(!fetches++)throw Error('offline')
  return {arrayBuffer:async()=>new ArrayBuffer(2)}
 }
 const clip={},ctx={sampleRate:8000,createBuffer:(_,n)=>({getChannelData:()=>new Float32Array(n)}),decodeAudioData:async()=>clip}
 const first=await preload(ctx,'temporary')
 assert.notEqual(first,clip)
 assert.equal(await preload(ctx,'temporary'),first)
 fire(30000)
 assert.equal(cache.get('actor'),3)
 assert.equal(cache.has('model'),false)
 assert.equal(await preload(ctx,'temporary'),clip)
 assert.equal(await preload(ctx,'temporary'),clip)
 assert.equal(fetches,2)

 // Reuse one player across two occurrences. Expiring the shared fallback
 // must not replace a playing source, nor lock the next cue to the beep.
 fetches=0
 PACK_SOUNDS.push('repeat')
 const played=[]
 const player=movieSound({...ctx,resume:async()=>{},suspend:async()=>{},
  createBuffer:()=>({duration:.19,getChannelData:()=>new Float32Array(1520)}),
  createGain:()=>({gain:{},connect(){},disconnect(){}}),
  createBufferSource:()=>({playbackRate:{},start(){played.push(this.buffer)},stop(){},connect(){},disconnect(){}})
 },[[0,'repeat',500],[35000,'repeat',500]],{},()=>{})
 clip.duration=2
 player.set(false,1,true)
 player.tick(0);await tick();player.tick(1);player.tick(2)
 assert.equal(played.length,1)
 assert.notEqual(played[0],clip)
 assert.equal(fetches,1)
 fire(30000)
 player.tick(34000);player.tick(34001);await tick()
 player.tick(35000);player.tick(35001)
 assert.equal(fetches,2)
 assert.equal(played.length,2)
 assert.equal(played[1],clip)
 console.log('PASS replay retries expired voice once in the same player')
 console.log('PASS startup print priority, slow decode, diagnostic handoff and optional asset retry')
}finally{
 for(const [k,v] of Object.entries(saved))if(v===undefined)delete globalThis[k];else globalThis[k]=v
}
