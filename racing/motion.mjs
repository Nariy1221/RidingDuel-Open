// Show both riders at the same simulation time. Keep one network tick in
// reserve so that wheel speed, the road and the distance readout agree.
export function timeline(seat){
 const samples=[]
 let offset=Infinity,time=-Infinity,lastMeters=-Infinity,coastAt=null
 function add({stamp,race,stage,game},now){
  if(coastAt!=null||!Number.isFinite(stamp)||!race)return
  // The final state often repeats the last pace stamp. Arm before deduplication,
  // and ignore the trailing pace tick a CPU win can send after that state.
  if(stage==='end'&&(game?.winner===0||game?.winner===1)&&
     game.events.some(e=>e.kind==='damage'&&e.n>0&&e.p!==game.winner&&game.sides[e.p].lp===0))coastAt=now
  if(samples.at(-1)?.stamp>=stamp)return
  offset=Math.min(offset,now-stamp)
  samples.push({stamp,race})
  if(samples.length>8)samples.shift()
 }
 function read(now){
  if(!samples.length)return null
  const latest=samples.at(-1)
  const target=Math.max(time,samples[0].stamp,now-offset-70)
  time=Math.min(latest.stamp,target)
  // Only a confirmed knockout can coast past the disconnect guard. Never
  // catch up a stale packet's entire silence in the first frame of the shot.
  const limit=.25+(coastAt==null?0:Math.max(0,now-coastAt)/1000)
  const extra=target>latest.stamp?Math.min(limit,(target-latest.stamp)/1000):0
  while(samples.length>1&&samples[1].stamp<=time)samples.shift()
  const [a,b=a]=samples
  const u=(time-a.stamp)/(b.stamp-a.stamp||1)
  const riders=a.race.map((r,i)=>{
   const end=b.race[i]
   const mix=key=>r[key]+(end[key]-r[key])*u
   const speed=mix('speed')
   return {...r,meters:mix('meters')+(extra?speed/3.6*extra:0),speed,x:mix('x')}
  })
  const own=riders[seat],other=riders[1-seat]
  // Never pull own bike backwards if brief extrapolation slightly overshot the incoming server packet.
  const meters=Math.max(lastMeters,own.meters)
  lastMeters=meters
  return {meters,gap:own.meters-other.meters,v:own.speed,otherV:other.speed,
   x:own.x,otherX:other.x,own,other}
 }
 return {add,read}
}
export function closingLabel({gap,v,otherV}){
 const rate=(v-otherV)/3.6
 if(Math.abs(rate)<.28)return '同速'
 if(Math.abs(gap)<.45)return rate>0?'我方更快':'对方更快'
 const action=gap*rate>0?'间距拉开':gap>0?'对方追近':'我方追近'
 return action+' '+Math.abs(rate).toFixed(1)+' m/s'
}

export function collisionVoice(jack,clips=[]){
 if(!jack?.contact)return
 const hard=Math.abs(jack.change)>=30||Math.abs(jack.kick)>=1.85
 return clips[(hard?2:0)+(jack.contact-1)%2]
}
