import {inkTarget} from './ink-target.mjs'
import {beats} from './beats.mjs'
import {cruiseInsideBonus} from './track-physics.mjs'
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
export function recordPlay(race,game,timing=beats(game)){
 let delay=0
 for(const [j,e] of game.events.entries()){
  delay+=timing[j]/1000
  if(e.kind==='damage'&&e.n>0){
   const factor={effect:.48,battle:.8,direct:1}[e.hit]??.5
   race[e.p].impulses.push({delay,loss:factor*(23+40*Math.min(1,e.n/3000))})
  }
 }
 for(const p of [0,1])race[p].sp=game.sides[p].sp
}
// Resolve hard contact at the body boundary. Release the stored lateral
// impulse over a short spring stroke, even if both riders keep steering in.
const width=1.85,length=4.05,stroke=.44
function rebound(r,h,oldX){
 r.cool=Math.max(0,(r.cool||0)-h)
 if(!r.kick||r.age>=stroke)return
 const u=r.age/stroke,v=Math.min(1,(r.age+h)/stroke)
 const commanded=(r.x-oldX)*r.kick<0?(r.x-oldX)*u**3:r.x-oldX
 const spring=t=>(1-Math.cos(Math.PI*t))/2
 r.x=clamp(oldX+commanded+r.kick*(spring(v)-spring(u)),-6.7,6.7)
 r.age+=h
}
function impact(r,kind,kick,change){
 r.contact=(r.contact||0)+1
 r.impact=kind;r.cool=.72;r.kick=kick;r.age=0
 const old=r.speed
 r.speed=clamp(old+change,Math.min(old,65),240)
 r.change=Math.round(r.speed-old)
}
export function moveBikes(race,dt,integrate,afterStep){
 const n=Math.max(1,Math.ceil(dt*90)),h=dt/n
 const [a,b]=race
 for(let i=0;i<n;i++){
  const ax=a.x,bx=b.x,dx=bx-ax,dz=b.meters-a.meters
  integrate(h)
  rebound(a,h,ax);rebound(b,h,bx)
  if(Math.abs(a.x-b.x)<width&&Math.abs(a.meters-b.meters)<length)resolveContact(a,b,dx,dz,h)
  afterStep?.(i,n)
 }
}
function resolveContact(a,b,dx,dz,h){
  const hit=!a.cool&&!b.cool
  if(Math.abs(dx)>=width-1e-6||Math.abs(dz)<length-1e-6){
   const sign=dx>=0?1:-1
   const push=clamp((Math.abs(dx)-Math.abs(b.x-a.x))/h,0,14)
   const center=clamp((a.x+b.x)/2,-6.7+width/2,6.7-width/2)
   a.x=center-sign*width/2;b.x=center+sign*width/2
   if(hit){
    const kick=1.05+.09*push,loss=16+1.65*push
    impact(a,'侧撞',-sign*kick,-loss)
    impact(b,'侧撞',sign*kick,-loss)
   }
  }else{
   const [front,back]=dz>0?[b,a]:[a,b]
   back.meters=front.meters-length
   const closing=Math.max(0,back.speed-front.speed)
   if(hit){
    const dir=Math.sign(back.x-front.x)||(back===a?-1:1)
    const recoil=clamp(.48+closing*.012,.48,1.2)
    impact(front,'被追尾',-dir*recoil,Math.min(24,8+closing*.28))
    impact(back,'追尾',dir*recoil,-closing-Math.min(34,14+closing*.38))
   }else back.speed=Math.min(front.speed,back.speed)
  }
}
export function advance(race,keys,dt,route=null){
 moveBikes(race,dt,h=>cruise(race,keys,h,route))
}
function cruise(race,keys,dt,route=null){
 const gap=race[0].meters-race[1].meters
 const fallbackBend=route?0:Math.cos(((race[0].meters+race[1].meters)*.5-230)/126)
 const desired=race.map((r,p)=>{
  const k=keys[p],behind=p?gap:-gap
  // Ease into lane keeping on release, including the opening sprint handoff.
  r.laneAge=k.manual?0:Math.min(.6,(r.laneAge||0)+dt)
  const u=r.laneAge/.6
  const correction=((p?1.85:-1.85)-r.x)*(1-Math.exp(-dt*1.25*u*u*(3-2*u)))
  r.x=k.manual?clamp(r.x+(k.steer||0)*dt*6.4,-6.7,6.7):r.x+clamp(correction,-4*dt,4*dt)
  const pedal=k.manual?Number(!!k.gas)-Number(!!k.brake):0
  const inside=route?cruiseInsideBonus(route,r.meters,r.x):-clamp(r.x/2,-1,1)*fallbackBend*4.5
  // A short tow builds behind the other bike and fades as the riders pass.
  const tow=clamp((behind-1.5)*1.6,0,10)*clamp((24-behind)/10,0,1)
  r.tow+=(tow-r.tow)*(1-Math.exp(-dt*1.7))
  r.loss*=Math.exp(-dt*1.65)
  for(const hit of r.impulses)if((hit.delay-=dt)<=0){
   r.loss=Math.min(85,r.loss+hit.loss)
   r.speed=Math.max(65,r.speed-hit.loss*.7)
  }
  r.impulses=r.impulses.filter(h=>h.delay>0)
  return clamp(145+6*r.sp+(pedal<0?65:44)*pedal+inside+r.tow-r.loss,65,240)
 })
 // Each rider keeps their own speed. Drafting only works within the slipstream.
 race.forEach((r,p)=>{
  const target=desired[p]
  inkTarget.set(r,keys[p].manual&&keys[p].gas&&!keys[p].brake?target:0)
  const before=r.speed
  r.speed+=(target-r.speed)*(1-Math.exp(-dt*1.7))
  r.meters+=(before+r.speed)*dt/7.2
 })
}
export function frame(race){
 return race.map(({speed,meters,x,contact,impact,kick,change})=>({speed,meters,x,contact,impact,kick,change}))
}
