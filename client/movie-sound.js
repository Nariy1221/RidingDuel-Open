import {preload,silence} from './hud.js'
import * as mix from './duel-audio.js'

// Use the actual selected clips and start/stop offsets. Never record audio data.
export function movieSound(ctx,voices,clock,record){
 const decoded=new WeakMap(),live=new Map()
 let muted=true,paused=true,rate=1,at=0
 const clips=voices.filter(v=>PACK_SOUNDS.includes(v[1])&&v[2]>0).sort((a,b)=>a[0]-b[0])
 const warm=key=>{
  // The shared loader owns retries. A new promise after cooldown must
  // not inherit the previous fallback or replace a cue already playing.
  const job=preload(ctx,key)
  if(!decoded.has(job)){
   decoded.set(job,null)
   job.then(buffer=>decoded.set(job,buffer),()=>{})
  }
  return decoded.get(job)
 }
 function set(stop,speed,sound){
  muted=!sound;paused=stop;rate=speed
  if(muted){
   for(const src of live.values())src.stop()
   live.clear();silence()
  }
  for(const src of live.values())src.playbackRate.value=rate
  for(const [src,base] of ctx.rdShots)src.playbackRate.value=rate*base
  if(stop||muted)ctx.suspend().catch(()=>{})
  else ctx.resume().catch(()=>{})
 }
 function tick(t){
  while(at<clips.length&&clips[at][0]+clips[at][2]<=t)at++
  for(const [cue,src] of live)if(t>=cue[0]+cue[2]){
   src.stop();live.delete(cue)
  }
  for(let j=at;j<clips.length&&clips[j][0]<=t+4000;j++){
   const cue=clips[j],[start,key,,bump]=cue
   if(live.has(cue))continue
   const buffer=warm(key)
   if(muted||paused||!buffer||t<start||t>=start+cue[2]||t>=start+buffer.duration*1000)continue
   const src=ctx.createBufferSource(),gain=ctx.createGain()
   src.buffer=buffer;src.playbackRate.value=rate;gain.gain.value=bump?.55:.76
   src.connect(gain);gain.connect(mix.output(ctx))
   src.onended=()=>{src.disconnect();gain.disconnect()}
   live.set(cue,src)
   src.start(0,(t-start)/1000)
   mix.duck((start+cue[2]-t)/rate)
   record('movie-voice',start,Math.round(t),j)
  }
 }
 ctx.rdClock=clock
 ctx.rdShots=new Map()
 mix.prepare(ctx)?.catch(()=>{})
 return {set,tick,hasVoices:clips.length>0}
}
