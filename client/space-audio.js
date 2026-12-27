import {layouts} from '../racing/wii-routes.mjs'

// Read existing longitudinal clearances, never traverse the rendered duel scene.
const cache=new WeakMap()
const clamp=x=>Math.max(0,Math.min(1,x))
export function spans(track){
 if(cache.has(track))return cache.get(track)
 const L=track.route.length, list=[]
 function add(a,b,kind,amount=1){list.push({a,b,kind,amount})}
 const layout=layouts.get(track.id)
 if(layout){
  let start=null,low=12,last=-Infinity
  for(let m=0;m<=Math.ceil(L)+5;m++){
   const h=m<L?layout.clearance(m):12
   if(h<11.8){start??=m;last=m;low=Math.min(h,low)}
   if(start!==null&&m-last>4){
    const length=last+1-start
    add(start,last+1,length<5?'arch':length<90||low>8.5?'bridge':'tunnel',.52+.48*clamp((11-low)/6))
    start=null;low=12
   }
  }
 }else if(track.id==='wrgp-anime'){
  // Stadium roof sections and overhead gantries in track metres.
  for(const [a,b] of [[104,130],[167,187],[230,250]])add(a,b,'bridge')
  for(const m of [545,1220,2190,3140,4510,5380])add(m,m,'arch')
 }else if(track.id==='wrgp-circuit'||track.id==='earthbound-condor'){
  // Same station conversion as the district renderer, including module rounding.
  const gp=track.id==='wrgp-circuit',unit=L/(128*Math.round(L*1.85/128))
  const at=s=>(gp?850:1320)+s*unit
  if(gp){
   for(const [a,b] of [[1280,1536],[5888,9088]])add(at(a),at(b),'tunnel')
   for(let s=1536;s<5888;s+=512)add(at(s+98),at(s+110),'bridge',.86)
   for(const s of [-824,55,445,982,5875,9136,13102,16040])add(at(s),at(s),'arch')
   for(let m=96/1.85;m<L;m+=96/1.85)
    if((m>=at(1536)&&m<at(5888))||m>=at(13056))add(m,m,'arch',.71)
  }else{
   for(const s of [160,800,1952,3142,3526,3910,4294,4678,5062])add(at(s-6),at(s+6),'bridge',.86)
  }
 }
 // Treat gantries attached to a bridge or portal as one structure.
 const kept=[]
 for(const item of list.sort((a,b)=>b.amount-a.amount)){
  if(item.kind==='arch'&&kept.some(v=>item.a>=v.a-13&&item.a<=v.b+13))continue
  kept.push(item)
 }
 cache.set(track,kept)
 return kept
}

export function spaceAt(track,m,previous,hideBeams=false){
 let room=0,entry=null
 if(!track||!Number.isFinite(m))return {room,entry}
 const L=track.route.length
 const cross=z=>Number.isFinite(previous)&&previous<z&&z<=m&&m-previous<=18
 function hit(kind,amount){
  if(!entry||entry.amount<amount)entry={kind,amount}
 }
 if(cross(track.sprint?.gateMeters))hit('arch',1)
 if(track.id==='classic'&&!hideBeams&&cross(40+72*Math.floor((m-40)/72)))hit('arch',.84)
 for(const {a,b,kind,amount} of spans(track)){
  const from=a+Math.floor((m-a)/L)*L,end=from+b-a
  if(cross(from))hit(kind,amount)
  if(kind==='arch')continue
  if(m>=from&&m<end)room=Math.max(room,amount*(kind==='bridge'?.43:1))
  if(kind==='tunnel'&&cross(end))hit('exit',amount*.55)
 }
 return {room,entry}
}

// Short filtered air pulse and stereo early reflections. Only the drive bus feeds this return.
export function acoustics(ctx,drive,master,shots,pressure=drive){
 const wet=ctx.createGain()
 wet.gain.value=0;wet.connect(master)
 for(const [delay,side] of [[.046,-.76],[.079,.76]]){
  const tap=ctx.createDelay(.2),lp=ctx.createBiquadFilter(),pan=ctx.createStereoPanner(),feedback=ctx.createGain()
  tap.delayTime.value=delay;pan.pan.value=side;lp.frequency.value=2850;feedback.gain.value=.43
  drive.connect(tap).connect(lp).connect(pan).connect(wet)
  lp.connect(feedback).connect(tap)
 }
 const air=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.8),ctx.sampleRate)
 const data=air.getChannelData(0)
 let low=0
 for(let i=0;i<data.length;i++){
  const white=Math.random()*2-1
  low+=.105*(white-low)
  data[i]=low*2.3+.12*white
 }
 let lastTrack,meters,time,cool=0,level=0
 function clear(){
  if(!lastTrack&&!level&&time===undefined)return
  lastTrack=null;meters=time=undefined;cool=level=0
  wet.gain.setTargetAtTime(0,ctx.currentTime,.012)
 }
 function update(track,m,v,hidden){
  const t=ctx.currentTime
  const prev=track===lastTrack&&t-time<.25?meters:undefined
  const {room,entry}=spaceAt(track,m,prev,hidden)
  lastTrack=track;meters=m;time=t
  if(level!==room){
   wet.gain.setTargetAtTime(room*.32,t,room>level?.052:.135)
   level=room
  }
  if(!entry||v<60||t<cool)return
  const power=clamp((v-55)/160),{kind,amount}=entry
  const duration=({arch:.235,bridge:.46,tunnel:.52,exit:.34})[kind]*(1.21-.47*power)
  const hz=({arch:1850,bridge:890,tunnel:1160,exit:2250})[kind]
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain()
  src.buffer=air;src.playbackRate.value=.82+.38*power
  filter.frequency.setValueAtTime(hz*.42,t)
  filter.frequency.exponentialRampToValueAtTime(hz*(.85+power*.55),t+duration*.22)
  filter.frequency.exponentialRampToValueAtTime(hz*.32,t+duration)
  const peak=(kind==='arch'?.32:.44)*amount*Math.pow(power,1.35)
  g.gain.setValueAtTime(0,t)
  g.gain.linearRampToValueAtTime(peak,t+duration*.18)
  g.gain.linearRampToValueAtTime(peak*.48,t+duration*.49)
  g.gain.exponentialRampToValueAtTime(.0001,t+duration)
  src.connect(filter).connect(g).connect(pressure)
  shots.add(src);src.onended=()=>shots.delete(src)
  src.start(t);src.stop(t+duration)
  cool=t+.19
 }
 return {update,clear}
}
