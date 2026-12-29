import {readAudio} from './audio-buffer.js'
import {pressureBus} from './pressure-bus.js'
import {sideAudio} from './side-audio.js'
let lateralAudio
export function roadside(view){lateralAudio?.tick(enabled&&!document.hidden?view:null)}
import {acoustics} from './space-audio.js'
let space
import {encounter} from './encounter.mjs'
import {elapsed} from '../effects/time20.js'
// WC2011 review IDs and original 9xxx sounds, target RMS, max duration, playback ratio
const filenames={"9001": "fxWind.wav", "9002": "fxRoad.wav", "9003": "fxEdge.wav", "9004": "fxRail.wav", "9005": "fxMotor.wav", "2073": "fxRival.wav", "9011": "fxPass.wav", "9010": "fxWall.wav", "9012": "fxScrape.wav", "2071": "fxCrash.wav", "2155": "fxDraw.wav", "9013": "fxChange.wav", "9020": "fxSummon.wav", "9016": "fxAttack.wav", "2261": "fxBlock.wav", "2165": "fxDamage.wav"}
const clips={
 pass:[9011,.077,.56],wall:[9010,.066,.31],scrape:[9012,.102,.37],crash:[2071,.128,.72,.84],
 draw:[2155,.09,.245,.96],change:[9013,.079,.28,1.24],summon:[9020,.084,.52],followup:[9020,.056,.4,1.24],
 attack:[9016,.108,.46],block:[2261,.084,.54,.84],damage:[2165,.108,.51,.91],finish:[9010,.063,.31,.82]
}
let ctx,speech,drive,eventBus,master,enabled=true,speaking=false,until=0,dip=0,layers={},prev={},wall=false,ducked=false
const bank={},cool={},shots=new Set(),timers=new Set()
const clamp=x=>Math.max(0,Math.min(1,x))
const follow=(param,value,time=.065)=>param.setTargetAtTime(value,ctx.currentTime,time)
function music(low){
 if(low===ducked)return
 ducked=low
 window.parent.ridingMusic?.duck?.(low)
}
function gates(){
 if(!ctx)return
 const live=enabled&&!document.hidden
 follow(speech.gain,live?.87:0,.015)
 follow(eventBus.gain,live?1:0,.012)
}
// Place user levels after dynamic fades and ducking so neither overwrites the other.
const levels={speech:1,effect:1,road:1}
const buses=new WeakMap()
let active
function bus(c,key){
 if(!c.createGain)return c.destination
 let group=buses.get(c)
 if(!group)buses.set(c,group={})
 active=group
 if(!group[key]){
  const g=group[key]=c.createGain()
  g.gain.value=levels[key]
  g.connect(c===ctx?master:c.destination)
 }
 return group[key]
}
export function setVolume(key,value){
 if(!Object.hasOwn(levels,key))return
 levels[key]=clamp(value)
 const node=active?.[key]
 if(node){
  if(node.context.state==='running')node.gain.setTargetAtTime(levels[key],node.context.currentTime,.012)
  else node.gain.value=levels[key]
 }
}
export function effectOutput(c,key='effect'){init(c);return bus(c,key)}
export function output(c){if(!supported)return bus(c,'speech');init(c);return speech}
export function mute(off){enabled=!off;if(off)reset();gates()}
export function reset(){
 counters.clear();counterSource=null
 space?.clear();lateralAudio?.reset()
 for(const t of timers)clearTimeout(t)
 timers.clear()
 for(const s of shots)s.stop()
 shots.clear()
 if(ctx)follow(drive.gain,0,.015)
 prev={};wall=false;until=dip=0;music(false)
 for(const k in cool)delete cool[k]
}
// Dialogue may end early. Only collision voices use a fixed timer.
export function dialogue(on){speaking=on}
export function duck(ms){if(ctx)until=Math.max(until,ctx.currentTime+ms/1000)}
export function cue(name,delay=0,valid=()=>true,pan=0,passFx=null){
 if(!name||!enabled||!ctx||document.hidden)return false
 // Do not acknowledge a delayed latch that cannot play. The caller owns its fallback.
 if(name==='chaincatch'&&!bank.fxchaincatch)return false
 if(delay&&ctx.rdClock){ctx.rdClock.later(()=>{if(valid())cue(name,0,valid,pan,passFx)},delay);return true}
 if(delay){
  const timer=setTimeout(()=>{timers.delete(timer);if(valid())cue(name,0,valid,pan,passFx)},delay)
  timers.add(timer);return true
 }
 const t=ctx.currentTime
 if(name.startsWith('sync20:')){
  const [,n,l,d,anime,grouped]=name.split(':').map(Number)
  const count=Math.max(1,Math.min(12,n))
  const id=bank.fxepisode150?'dynamic'+count:'ring'+count
  if(bank.fxepisode150)bank['fx'+id]??=cutRing(ctx,bank.fxepisode150,count)
  const at=r=>elapsed(r,anime)+Math.max(0,d-elapsed(8,anime))
  sample(id,.46,.99,at(1.78),.045)
  if(grouped)sample('point',.72,.36,at(4.97),.1)
  else for(let i=0;i<l;i++)sample('point',l===1?.72:l===2?.59:.43,.36,at(4.97+i*Math.min(.23,1.37/Math.max(1,l-1))),.1)
  if(!bank.fxrise&&bank.fxpillar){
   const b=bank.fxpillar,n=Math.min(b.length,Math.round(ctx.sampleRate*.56))
   bank.fxrise=ctx.createBuffer(b.numberOfChannels,n,ctx.sampleRate)
   for(let i=0;i<b.numberOfChannels;i++)bank.fxrise.copyToChannel(b.getChannelData(i).slice(0,n).reverse(),i)
  }
  sample('rise',.31,.38,at(6.37),.04,.12)
  sample('pillar',.62,.52,at(6.94),.27)
  sample('clear',.4,.31,at(8.47),.2)
  return true
 }
 if(name.startsWith('sync:')){
  const [,rings,stars]=name.split(':').map(Number)
  return playSync(rings,stars)
 }
 if(samples[name]){
  if(t<(cool[name]||0))return true
  cool[name]=t+.045
  if(name.startsWith('sp')&&(speaking||t<until)){const [key,gain,length]=samples[name];return sample(key,gain*1.42,length)}
  return sample(...samples[name])
 }
 const spec=clips[name]
 if(!spec)return false
 const [id,rms,max,baseRate=1,loop=false]=spec
 const rate=passFx?.rate??baseRate
 if(t<(cool[name]||0))return true
 cool[name]=t+({wall:.45,rev:1.1,brake:.6,pass:.68,swerve:.48,loss:.7}[name]||.085)
 const b=bank[id],src=b?ctx.createBufferSource():ctx.createOscillator()
 if(b){src.buffer=b;src.loop=loop;src.playbackRate.value=rate}
 else {src.frequency.value=170+id%13*41;src.frequency.exponentialRampToValueAtTime(145,t+.12)}
 if(b&&ctx.rdClock)trackShot(src,rate)
 const dur=b?loop?max:Math.min(max,b.duration/rate)/(ctx.rdClock?.speed||1):.13
 const g=ctx.createGain(),p=ctx.createStereoPanner(),v=(b?Math.min(1.6,rms/b.rms):.086)*(passFx?.volume??1)
 p.pan.value=pan
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.005)
 g.gain.setValueAtTime(v,t+dur*.71);g.gain.linearRampToValueAtTime(0,t+dur)
 src.connect(g).connect(p).connect(['pass','wall','scrape','crash'].includes(name)?bus(ctx,'road'):eventBus)
 shots.add(src);src.onended=()=>shots.delete(src);src.start(t);src.stop(t+dur)
 if(!['panel','pass','stop'].includes(name))dip=Math.max(dip,t+dur*.84)
 return true
}
function texture(kind){
 const b=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=b.getChannelData(0)
 let low=0
 for(let i=0;i<d.length;i++){
  const t=i/ctx.sampleRate,n=Math.random()*2-1
  low+=.05*(n-low)
  d[i]=kind==='motor'?.46*Math.sin(t*628.3185)+.24*Math.sin(t*1256.637):
   kind==='flank'?low*2.2:kind==='wind'?low*2.9:kind==='road'?(n*.39+low)*(.72+.28*Math.sin(2*Math.PI*t*24)):
   kind==='edge'?low*1.6*(.6+.4*Math.cos(t*2*Math.PI*15)):low*1.4
 }
 return b
}
function layer(name,b,hz){
 const n=b.length,k=Math.floor(n*(name==='motor'?.1:.12)),buf=ctx.createBuffer(1,n-k,b.sampleRate),a=b.getChannelData(0),d=buf.getChannelData(0)
 d.set(a.subarray(k))
 for(let i=0;i<k;i++)d[n-2*k+i]+=i/k*(a[i]-d[n-2*k+i])
 const s=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter(),p=ctx.createStereoPanner()
 s.buffer=buf;s.loop=true;g.gain.value=0;f.frequency.value=hz
 s.connect(f).connect(g).connect(p).connect(drive);s.start()
 layers[name]?.src.stop()
 layers[name]={src:s,g:g.gain,pan:p.pan}
}
export function init(c){
 if(!supported||ctx)return
 ctx=c;master=c.createDynamicsCompressor()
 master.threshold.value=-9;master.knee.value=6;master.ratio.value=16;master.attack.value=.002;master.release.value=.15
 master.connect(c.destination)
 speech=c.createGain();drive=c.createGain();eventBus=c.createGain()
 speech.connect(bus(c,'speech'))
 drive.connect(bus(c,'road'))
 eventBus.connect(bus(c,'effect'))
 drive.gain.value=0;gates()
 const pressure=pressureBus(ctx,drive)
 space=acoustics(ctx,drive,bus(c,'road'),shots,pressure)
 lateralAudio=sideAudio(ctx,pressure,shots)
 for(const [name,hz] of Object.entries({motor:2100,foe:1550,wind:1700,road:3400,edge:4700,rail:5700,flank:1150}))
  layer(name,texture(name==='foe'?'motor':name),hz)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();gates()})
 window.addEventListener('pagehide',reset)
 for(const id of new Set([9005,2073,9001,9002,9003,9004,...Object.values(clips).map(c=>c[0])]))
 fetch('/assets/'+filenames[id]).then(r=>r.arrayBuffer()).then(b=>c.decodeAudioData(b)).then(b=>{
  const data=b.getChannelData(0)
  b.rms=Math.max(.04,Math.sqrt(data.reduce((s,x)=>s+x*x,0)/data.length))
  bank[id]=b
  if(id>=9001&&id<=9004)layer(['wind','road','edge','rail'][id-9001],b,3800)
  if(id===9005||id===2073)layer(id===9005?'motor':'foe',b,id===9005?2100:1550)
 }).catch(()=>{})
}
function set(name,v,rate,pan=0){
 const l=layers[name]
 follow(l.g,v,.044);follow(l.src.playbackRate,rate,.086);follow(l.pan,pan)
}
export function ride(on,r,w,brake,duel=false,manual=false,fall=null,track=null,meters,hideBeams=false){
 if(!ctx)return
 if(on!==enabled)mute(!on)
 const t=ctx.currentTime,live=enabled&&!document.hidden,dialog=speaking||t<until
 music(live&&(dialog||!!fall&&fall.age<10.6))
 if(!live||!r||fall)space.clear()
 if(fall){follow(drive.gain,0,.016);prev={};return}
 if(!live||!r){follow(drive.gain,0,live&&duel?.32:.04);prev={};wall=false;return}
 const focus=duel?(manual||Math.abs(r.x||0)>5.4?.90:.64):1
 const target=focus*(dialog?.64:1)*(t<dip?.78:1)
 follow(drive.gain,target,target<drive.gain.value?.074:duel?.38:.14)
 const v=r.speed||0,x=r.x||0,u=clamp(v/220),ax=Math.abs(x),side=Math.sign(x)
 const dt=Math.max(.001,t-(prev.t??t)),acc=(v-(prev.v??v))/dt
 const lateral=(x-(prev.x??x))/dt
 const turn=(prev.turn||0)+(clamp(Math.abs(lateral)/6.5)-(prev.turn||0))*(1-Math.exp(-dt*8))
 const lean=Math.tanh(lateral/6)
 space.update(track,meters,v,hideBeams)
 const e=encounter(r,t,prev)
 if(ax>=6.55&&!wall&&v>15){wall=true;cue('wall',0,undefined,side*.78)}
 if(ax<6.2)wall=false
 if(e.pass&&bank[9011])cue('pass',0,undefined,e.pass.pan,{
  rate:e.pass.rate,volume:e.pass.volume*(dialog?.54:1)*(t<dip?.67:1)
 })
 const load=w?1:brake?0:.28+clamp(acc/65)*.42
 const gear=[61,113,161,202].reduce((g,q)=>g+clamp((v-q+3)/6),0)
 set('motor',.163+.085*u+.077*load,.68+v*.0058-gear*.137+load*.21)
 set('foe',e.motor,(.73+(r.enemySpeed||0)*.0034)*e.pitch,e.pan)
 set('flank',e.wash,.72+u*.53,e.pan)
 set('wind',u*u*(.26+turn*.042),.69+u*.63,lean*.09)
 set('road',u*(.18+turn*.055+(brake?.148:0)),.58+u*.69,lean*.15)
 set('edge',clamp((ax-5.4)/.86)*clamp(v/55)*.285,.6+u*.8,side*.58)
 set('rail',clamp((ax-6.36)/.24)*clamp(v/55)*.35,.68+u*.34,side*.64)
 prev={v,x,t,turn,...e}
}



const samples={
 hurt0:['hurt0',.85],hurt1:['hurt1',.85],fall0:['fall0',.94,10.85],fall1:['fall1',.94,10.85],
 chaincatch:['chaincatch',.78],chainfree:['chainfree',.69],chaincut:['chaincut',.32],
 spSlow:['m10',.93,.19],spMid:['m10',.92,.123],spFast:['m10',.91,.093],spLast:['m10',1,.285],
 set:['set'],pair:['pair'],open:['open'],glow:['glow'],panel:['panel',.85],syncPanel:['panel',.78,.335],
 shatter:['shatter',.85],pop:['m7',.66,.19],roll:['m8',.9,.8],
 stop:['m9',.96],zero:['m10',.96],ping:['m10']
}
const keys=[...new Set([...Object.values(samples).map(a=>a[0]),'pillar','clear','point',...Array.from({length:12},(_,i)=>'ring'+(i+1))])]
// Older packs and the built-in fallback keep their original speech and tones.
export const supported=typeof PACK_SOUNDS!=='undefined'&&
 [...Object.values(filenames).map(n=>n.slice(0,-4)),...keys.map(k=>'fx'+k)].every(k=>PACK_SOUNDS.includes(k))
let preparing
export function prepare(c){
 if(!supported)return
 init(c)
 if(!preparing&&!bank.fxepisode150&&typeof HAS_RING_SAMPLE!=='undefined'&&HAS_RING_SAMPLE){
  readAudio(c,'/assets/episode150.wav')
   .then(b=>{if(b.duration>1)bank.fxepisode150=b}).catch(()=>{})
 }
 if(!preparing)preparing=Promise.allSettled(keys.map(async key=>{
  const id='fx'+key
  if(!bank[id])bank[id]=await readAudio(c,'/assets/'+id+'.wav')
 })).then(results=>{
  // Keep successful samples. Retry only missing ones on the next gesture.
  if(results.some(r=>r.status==='rejected'))preparing=null
 })
 return preparing
}
function trackShot(src,base){
 ctx.rdShots.set(src,base)
 src.playbackRate.value=base*ctx.rdClock.speed
 src.addEventListener('ended',()=>ctx.rdShots.delete(src),{once:true})
}
function sample(key,volume=1,cut=10,offset=0,fade=.025,attack=0){
 const b=bank['fx'+key]
 if(!b)return false
 if(ctx.rdClock&&offset){ctx.rdClock.later(()=>sample(key,volume,cut,0,fade,attack),offset*1000);return true}
 const src=ctx.createBufferSource(),g=ctx.createGain(),t=ctx.currentTime+offset,d=Math.min(b.duration,cut)/(ctx.rdClock?.speed||1)
 if(ctx.rdClock)trackShot(src,1)
 src.buffer=b
 if(attack){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+attack)}
 else g.gain.value=volume
 g.gain.setValueAtTime(volume,t+Math.max(0,d-fade));g.gain.linearRampToValueAtTime(0,t+d)
 src.connect(g).connect(eventBus);shots.add(src);src.onended=()=>shots.delete(src);src.start(t,0,Math.min(b.duration,cut))
 dip=Math.max(dip,t+d*.82)
 return true
}
// LP costs and multiple simultaneous stat changes can overlap. They all
// use the same rolling sample, released by the last visible counter.
const counters=new Set()
let counterSource
export function numberRoll(owner,on,settled=false,c=ctx){
 if(!on){
  if(!counters.delete(owner)||counters.size)return
  const active=counterSource
  counterSource=null
  if(!active)return
  const {src,gain}=active,t=src.context.currentTime
  gain.gain.cancelScheduledValues(t)
  gain.gain.setTargetAtTime(0,t,.004)
  src.stop(t+.018)
  if(settled)dialSound(c,settled==='zero'?'zero':'stop')
  return
 }
 if(!c||!enabled||document.hidden||c.state!=='running'||counters.has(owner))return
 counters.add(owner)
 if(counterSource)return
 const gain=c.createGain(),t=c.currentTime
 const src=bank.fxm8?c.createBufferSource():c.createOscillator()
 if(bank.fxm8){
  src.buffer=bank.fxm8
  src.loop=true;src.loopStart=.08;src.loopEnd=Math.min(.96,src.buffer.duration)
  gain.gain.value=0
  gain.gain.linearRampToValueAtTime(.82,t+.009)
  dip=Math.max(dip,t+.67)
 }else{
  src.frequency.value=2150
  gain.gain.value=.0001
  for(let at=t;at<t+1;at+=.052){
   gain.gain.linearRampToValueAtTime(.014,at+.004)
   gain.gain.exponentialRampToValueAtTime(.0001,at+.03)
  }
 }
 src.connect(gain).connect(eventBus??effectOutput(c))
 counterSource={src,gain}
 shots.add(src)
 src.onended=()=>shots.delete(src)
 src.start()
 // Bound the lifetime even if the renderer stops producing frames.
 src.stop(t+2)
}
export function dialSound(c,kind){
 if(!c||!enabled||document.hidden||c.state!=='running')return
 if(kind==='zero')return cue('zero')
 const stop=kind==='stop'
 if(supported&&bank[stop?'fxm9':'fxpanel'])return stop?sample('m9',.88):cue(kind)
 // Short electronic feedback for bare clients and unavailable samples.
 const src=c.createOscillator(),gain=c.createGain(),t=c.currentTime,end=t+(stop?.085:.125)
 src.frequency.value=stop?1290:880
 src.frequency.exponentialRampToValueAtTime(stop?720:1720,end)
 gain.gain.value=.0001
 gain.gain.linearRampToValueAtTime(.036,t+.005)
 gain.gain.exponentialRampToValueAtTime(.0001,end)
 src.connect(gain).connect(eventBus??effectOutput(c))
 shots.add(src);src.onended=()=>shots.delete(src)
 src.start();src.stop(end)
}
function playSync(rings,stars){
 if(!bank.fxpillar)return false
 if(!bank.fxrise){
  const b=bank.fxpillar,n=Math.min(b.length,Math.round(ctx.sampleRate*.56))
  bank.fxrise=ctx.createBuffer(b.numberOfChannels,n,ctx.sampleRate)
  for(let i=0;i<b.numberOfChannels;i++)bank.fxrise.copyToChannel(b.getChannelData(i).slice(0,n).reverse(),i)
 }
 sample('ring'+rings,.91,.94,.24,.085)
 for(let j=0;j<stars;j++)sample('point',stars===1?.72:stars===2?.59:.43,.36,.24+.085*j,.1)
 sample('rise',.31,.56,.915,.045,.27)
 sample('pillar',.62,.52,1.41,.27)
 sample('clear',.4,.31,1.74,.2)
 return true
}


import {cutRing} from './ring150.js'
