import assert from 'node:assert/strict'
import {loadCards,decodedPrint} from '../client/card-textures.js'
import {preload} from '../client/hud.js'
import {musicControl} from '../client/music.js'

let release,tries=0
globalThis.CARD_SOURCES={back:['transient'],1:['broken','valid'],2:['stalled']}
globalThis.Image=class{
 naturalWidth=160
 naturalHeight=232
 decode(){
  if(this.src==='stalled')return new Promise(resolve=>{release=resolve})
  if(this.src==='transient'&&!tries++)return Promise.reject(Error('temporary'))
  if(this.src==='broken')return Promise.reject(Error('image'))
  return Promise.resolve()
 }
 removeAttribute(){this.cancelled=true}
}
globalThis.PACK_SOUNDS=['broken','stalled']
const ctx={sampleRate:8000,createBuffer:(_,size)=>({getChannelData:()=>new Float32Array(size)}),
 decodeAudioData:async()=>{throw Error('decode')}}
globalThis.fetch=async(url,{signal})=>{
 if(url.endsWith('stalled.wav'))return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)))
 return {arrayBuffer:async()=>new ArrayBuffer(4)}
}
const [bad,slow]=await Promise.all([preload(ctx,'broken'),preload(ctx,'stalled'),loadCards([1,2])])
assert.equal(decodedPrint(1).src,'valid')
assert.equal(decodedPrint(2),undefined)
assert.equal(decodedPrint(0).src,'transient')
assert.equal(tries,2)
release()
await new Promise(resolve=>setImmediate(resolve))
assert.equal(decodedPrint(2).src,'stalled')
for(const buf of [bad,slow])assert.equal(buf.getChannelData().length,1520)

// The network can complete while Web Audio never finishes decoding.
// Only the fallback may reach this countdown, even after a late resolution.
{
 let finish
 PACK_SOUNDS.push('start1')
 const audio={...ctx,decodeAudioData:()=>new Promise(resolve=>{finish=resolve})}
 const request=globalThis.fetch
 let priority
 globalThis.fetch=(url,options)=>{priority=options.priority;return request(url,options)}
 const intro=preload(audio,'start1')
 globalThis.fetch=request
 assert.equal(priority,'high')
 assert.equal(preload(audio,'start1'),intro)
 const fallback=await intro
 assert.equal(fallback.getChannelData().length,17600)
 finish({duration:8})
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(await preload(audio,'start1'),fallback)
}
const owner=new EventTarget(),played=[]
let timeout
Object.assign(owner,{Event,Audio:class{
 getAttribute(){return this.src}
 play(){played.push(this.src);return new Promise(()=>{})}
 pause(){played.push('pause')}
},fetch:async()=>({json:async()=>['/music/1.mp3','/music/2.mp3']}),
 setTimeout:fn=>{timeout=fn},clearTimeout:()=>{timeout=null}})
globalThis.window=owner
const slider={parentElement:{},nextElementSibling:{}}
globalThis.document={getElementById:()=>slider}
musicControl({ownerDocument:document,setAttribute(){}})()
await new Promise(resolve=>setImmediate(resolve))
timeout()
timeout()
assert.deepEqual(played,['/music/1.mp3','/music/2.mp3','pause'])
console.log('PASS damaged and stalled card art, voice fallback and music timeout without retry loop')

// Use a controlled AudioContext. Count active sources, including scheduled draws.
{
 const {callout,playDraw,silence}=await import('../client/hud.js')
 const tick=()=>new Promise(resolve=>setImmediate(resolve))
 const starts=[],stops=[],active=new Set()
 let peak=0
 globalThis.fetch=async url=>url.includes('slowChatter')?new Promise(()=>{}):{arrayBuffer:async()=>url.split('/').pop().slice(0,-4)}
 const audio={...ctx,currentTime:0,decodeAudioData:async key=>({key,duration:2}),
  createGain:()=>({gain:{},connect(){},disconnect(){}}),
  createBufferSource:()=>({
   connect(){},disconnect(){},
   start(){active.add(this);peak=Math.max(peak,active.size);starts.push(this.buffer.key)},
   stop(){if(active.has(this)){stops.push(this.buffer.key);this.finish()}},
   finish(){active.delete(this);this.onended()}
  })}
 const end=async()=>{assert.equal(active.size,1);[...active][0].finish();await tick()}
 PACK_SOUNDS.push('chat','reaction','draw','tune','name','effect','slowChatter')
 callout(audio,'chat',true);await tick()
 callout(audio,'reaction','reaction');await tick()
 playDraw(audio,'draw',.01,()=>true);await tick()
 callout(audio,'tune');callout(audio,'name');callout(audio,'effect')
 await tick()
 playDraw(audio,'draw',0,()=>true);callout(audio,'reaction','reaction')
 await end();await end();await end()
 assert.deepEqual(starts,['chat','reaction','draw','tune','name','effect'])
 assert.deepEqual(stops,['chat','reaction','draw'])
 audio.currentTime=7.99
 callout(audio,'chat',true);await tick();assert.equal(active.size,0)
 audio.currentTime=8
 callout(audio,'slowChatter',true);await tick()
 callout(audio,'tune');await tick()
 assert.equal(starts.at(-1),'tune')
 callout(audio,'effect');silence();await tick()
 assert.equal(active.size,0)
 assert.equal(starts.length,7)
 playDraw(audio,'draw',-.2,()=>true);await tick()
 assert.equal(active.size,0)
 callout(audio,'name');await tick();await end()
 assert.equal(starts.at(-1),'name')
 // No card IDs: an explanation may finish in quiet play, yield to a
 // new effect, or lose its turn before the first word.
 const base=starts.length
 callout(audio,'effect','explain')
 callout(audio,'reaction','effect');await tick()
 assert.deepEqual(starts.slice(base),['reaction'])
 callout(audio,'effect','effect');await tick()
 assert.equal(stops.at(-1),'reaction')
 callout(audio,'chat',true);await tick()
 assert.equal(starts.at(-1),'effect')
 callout(audio,'name');await tick()
 assert.equal(stops.at(-1),'effect')
 assert.equal(starts.at(-1),'name')
 await end()
 callout(audio,'effect','effect');await tick()
 audio.currentTime+=1.65
 callout(audio,'name');await tick()
 assert.equal(starts.at(-1),'effect')
 await end()
 assert.equal(starts.at(-1),'name')
 await end()
 callout(audio,'tune');await tick()
 callout(audio,'effect','effect');await tick()
 audio.currentTime+=1
 await end()
 assert.equal(starts.at(-1),'tune')
 assert.equal(active.size,0)
 callout(audio,'slowChatter','effect')
 callout(audio,'name');await tick()
 assert.equal(starts.at(-1),'name')
 await end()
 callout(audio,'effect','explain');silence();await tick()
 assert.equal(active.size,0)
 PACK_SOUNDS.push('endTurn','myTurn')
 callout(audio,'endTurn','routine');await tick()
 callout(audio,'myTurn','handoff');await tick()
 assert.equal(starts.at(-1),'endTurn')
 await end()
 assert.equal(starts.at(-1),'myTurn')
 await end()
 callout(audio,'tune');await tick()
 callout(audio,'myTurn','handoff');await end()
 assert.equal(starts.at(-1),'tune')
 assert.equal(active.size,0)
 assert.equal(peak,1)
 console.log('PASS effect replacement, grace, tail, stale cue, slow decode and reset')
 console.log('PASS single speech source, draw deadline, protected chant and chain, slow chatter, mute and restart')
}
