import assert from 'node:assert/strict'
import {loadCards,decodedPrint} from '../client/card-textures.js'
import {preload} from '../client/hud.js'
import {musicControl} from '../client/music.js'

globalThis.CARD_SOURCES={1:['broken','valid'],2:['stalled']}
globalThis.Image=class{
 naturalWidth=160
 naturalHeight=232
 decode(){
  if(this.src==='stalled')return new Promise(()=>{})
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
for(const buf of [bad,slow])assert.equal(buf.getChannelData().length,1520)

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
