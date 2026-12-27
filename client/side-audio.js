import {sideScan} from './side-scan.js'
export function sideAudio(ctx,drive,shots){
 const scan=sideScan(),sat=x=>Math.max(0,Math.min(1,x))
 const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 const data=noise.getChannelData(0)
 let low=0
 for(let i=0;i<data.length;i++){
  const w=Math.random()*2-1
  low+=.105*(w-low)
  data[i]=low*2.1+w*.085
 }
 const channels=[-1,1].map(side=>{
  const pan=ctx.createStereoPanner(),wall=ctx.createGain(),filter=ctx.createBiquadFilter(),src=ctx.createBufferSource()
  pan.pan.value=side*.91;pan.connect(drive)
  wall.gain.value=0;filter.frequency.value=1350
  src.buffer=noise;src.loop=true
  src.connect(filter).connect(wall).connect(pan);src.start(0,side>0?.67:0)
  // Independent offsets prevent paired poles from repeating a single center hit.
  const air=ctx.createBufferSource(),hp=ctx.createBiquadFilter(),lp=ctx.createBiquadFilter(),lamp=ctx.createGain()
  hp.type='highpass';hp.frequency.value=410;hp.Q.value=.52
  lp.frequency.value=3000;lp.Q.value=.52
  lamp.gain.value=0
  air.buffer=noise;air.loop=true;air.playbackRate.value=side>0?1.07:1.03
  air.connect(hp).connect(lp).connect(lamp).connect(pan)
  air.start(0,side>0?1.29:.34)
  return {pan,src,wall:wall.gain,next:0,lamp:lamp.gain,tone:lp.frequency,lastLamp:0}
 })
 let last,stamp=-1,track
 function reset(){
  if(last===undefined)return
  for(const c of channels){c.wall.setTargetAtTime(0,ctx.currentTime,.024);c.next=0;c.lamp.setTargetAtTime(0,ctx.currentTime,.04);c.lastLamp=0}
  last=track=undefined;stamp=-1
 }
 function tick(view){
  const now=ctx.currentTime
  if(!view||view.speed<34){reset();return}
  if(view.track!==track||now-stamp>.24||view.m<last-.2||view.m-last>16)reset()
  if(now-stamp<.038)return
  const step=last===undefined?0:view.m-last
  last=view.m;stamp=now;track=view.track
  const power=sat((view.speed-34)/176)**1.34
  const readings=scan(view,step)
  const level=.55*power*sat((view.speed-55)/35)/Math.max(1,Math.hypot(readings[0].lamp,readings[1].lamp))
  for(let i=0;i<2;i++){
   const {pulse,size,wall}=readings[i],c=channels[i]
   const pressure=readings[i].lamp*level
   c.lamp.setTargetAtTime(pressure,now,pressure>c.lastLamp?.046:.083)
   c.tone.setTargetAtTime(2200+1100*power+1350*readings[i].lamp,now,.064)
   c.lastLamp=pressure
   c.wall.setTargetAtTime(power*wall*.21,now,.085)
   c.src.playbackRate.setTargetAtTime(.69+.55*power,now,.09)
   if(step<=0||pulse<.025||now<c.next||view.speed<60)continue
   const src=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter()
   const wide=sat((size-.5)/3),duration=(.158+.125*wide)*(1.25-.49*power)
   const peak=(.51+.14*wide)*power*pulse
   const hz=(2800-1400*wide)*(.62+.52*power)
   src.buffer=noise;src.playbackRate.value=.87+.36*power
   f.frequency.setValueAtTime(hz*.5,now)
   f.frequency.exponentialRampToValueAtTime(hz,now+duration*.19)
   f.frequency.exponentialRampToValueAtTime(hz*.24,now+duration)
   g.gain.setValueAtTime(0,now)
   g.gain.linearRampToValueAtTime(peak,now+duration*.19)
   g.gain.exponentialRampToValueAtTime(.0001,now+duration)
   src.connect(f).connect(g).connect(c.pan)
   shots.add(src);src.onended=()=>shots.delete(src)
   src.start(now,Math.random()*1.4);src.stop(now+duration)
   c.next=now+.16
  }
 }
 return {tick,reset}
}
