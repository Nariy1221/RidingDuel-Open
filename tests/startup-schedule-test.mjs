import assert from 'node:assert/strict'
import {startClient,attachStartup} from '../client/startup.js'
import {decodedPrint,loadCards,prefetchCards} from '../client/card-textures.js'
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
 let joined=false
 const duplicate=loadCards([511600373]).then(()=>{joined=true})
 await tick()
 assert.equal(joined,false,'pending decode treated as complete')
 fire(350);await tick()
 assert.equal(phase,'scene')
 fire(4000);await slow;await duplicate
 assert.equal(joined,true)
 await loadCards([511600373])
 assert.ok(![...tasks.values()].includes(4000),'expired preload restarted the lobby wait')
 assert.equal(phase,'joined')
 assert.ok(events.some(([k])=>k==='print-preload-slow'))
 assert.equal(decodedPrint(511600373),undefined)
 finish();await tick()
 assert.equal(decodedPrint(511600373).src,'late')
 assert.equal(tasks.size,0)

 // A chain may prefetch before a viewer actually needs this card.
 let calls=0
 const decodes={}
 globalThis.Image=class{
  naturalWidth=160
  naturalHeight=232
  decode(){calls++;return new Promise(resolve=>{decodes[this.src]=resolve})}
 }
 CARD_SOURCES[11]=['one'];CARD_SOURCES[12]=['two']
 const background=prefetchCards([11])
 assert.ok(![...tasks.values()].includes(4000))
 const pair=loadCards([11,12])
 let oneDone=false
 const one=loadCards([11]).then(()=>{oneDone=true})
 await tick()
 assert.equal(oneDone,false)
 assert.equal(calls,2)
 assert.equal([...tasks.values()].filter(n=>n===4000).length,1)
 decodes.one()
 await background;await one
 assert.equal(decodedPrint(11).src,'one')
 assert.equal(decodedPrint(12),undefined)
 decodes.two();await pair
 assert.equal(tasks.size,0)

 // Two opening batches share an absolute deadline even for disjoint IDs.
 const now=Object.getOwnPropertyDescriptor(performance,'now')
 let elapsed=0
 Object.defineProperty(performance,'now',{configurable:true,value:()=>elapsed})
 try{
  CARD_SOURCES[13]=['preset']
  const opening=startClient(async (prints,openingCards)=>{
   await prints
   elapsed=3100
   await openingCards([13])
  })
  await tick()
  fire(900);await opening
  assert.equal(decodedPrint(13),undefined)
  decodes.preset();await tick()
  assert.equal(decodedPrint(13).src,'preset')
  assert.equal(tasks.size,0)
 }finally{
  if(now)Object.defineProperty(performance,'now',now)
  else delete performance.now
 }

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
