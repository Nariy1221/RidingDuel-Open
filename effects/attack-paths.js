import * as T from 'three'
const S=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
const times=[.274,.438,.602,.848]
export const styles={
 44508094:0,24696097:170,97489701:171,52687916:159,70902743:5,73580471:14,
 50321796:111,25862681:139,70780151:124,74860293:162,60800381:1,7391448:9,
 14898066:48,9365703:4,11069680:189,63977008:3,97021916:8,36472900:2
}
// Root-to-claw / mouth offsets vary with the attack clip. Leave a visible
// flight lane beyond the outlet, even against a lunging melee opponent.
const castDistance={0:9.6,5:9.4,14:8.8,8:6.2,171:10.7,159:9.2,111:9.6,139:10.6,124:7.3,162:7.1}
export function firingLine(stage,id,side,goal,height,paired){
 const gap=castDistance[id]
 stage.x=side*Math.min(gap,Math.max(gap*.76,side*goal.x+gap))
 stage.z=paired?Math.min(-4,goal.z+2.5):Math.min(-3.8,goal.z+3.3)
 stage.y=Math.max(.14,goal.y-height*.48+(paired?0:height*.27))
 return Math.atan2(goal.x-stage.x,goal.z-stage.z)
}
const paths={
 171:({out,ret,go,back,draw,kick})=>[.95*out+1.54*ret,2.1*out*(1.3-go)+1.5*ret+.48*draw,-1.52*out+1.36*kick+1.12*ret,.24*out-.31*ret,-.31*draw+.22*kick+.16*ret,.15*ret],
 159:({out,ret,go,draw,back,age})=>{
  const ripple=[0,.055,.11].reduce((s,t)=>s+.16*S(t,t+.08,age)*(1-S(t+.08,t+.27,age)),0)
  return [.56*out+1.05*ret,.77*out+.42*draw+.82*ret,-1.42*out+.8*draw+ripple+.9*ret,.1*out-.16*ret,.14*draw-.19*ripple,.12*ret*(1-back)]
 },
 5:({out,ret,go,draw,kick})=>[.76*out+1.62*ret,.45*out+1.11*ret+.52*draw,-1.84*out+1.12*draw+.62*kick-.86*ret,.24*out-.38*ret,-.28*draw+.16*kick,.25*out-.38*ret],
 14:({out,ret,go,draw,back,kick})=>[2.12*out-1.32*ret,1.2*out+.84*draw+2.02*ret,.81*out-1.64*ret,.56*out-.62*ret,-.12*draw+.18*kick,.59*out+.72*ret*(1.4-back)],
 111:({out,ret,go,draw,kick,back})=>[1.28*out*Math.cos(Math.PI*go)+.94*draw-1.05*ret,1.2*out+.83*ret,-1.31*out+.72*draw-.85*kick+1.19*ret,.36*out-.28*ret,.19*kick,-.47*draw+.24*kick+.27*ret],
 139:({out,ret,go,draw,kick,back})=>[1.25*out+1.91*ret,2.34*out+1.18*draw+1.54*ret*(1.35-back),-.5*out+.58*kick-1.29*ret,.23*out-.37*ret,-.18*out+.19*ret,.26*ret],
 124:({out,ret,draw,age})=>{
  const shock=[0,.12,.24].reduce((s,t)=>s+S(t,t+.035,age)*(1-S(t+.035,t+.11,age)),0)
  return [.55*out+.62*ret,.68*out+.32*ret+.13*shock,.85*draw+.32*shock-.83*out,.16*out-.16*ret,-.18*draw+.1*shock,.12*ret]
 },
 9:({out,ret,draw,kick,back})=>[.74*out+.49*draw+1.18*ret,.2*out+.36*ret,-.85*out+.63*draw+.49*ret,.17*out-.21*ret,-.2*draw+.13*kick,.53*draw-.36*kick-.24*ret],
 48:({out,ret,draw,kick,go})=>[.64*out+.49*draw+.85*ret,.84*out+.39*draw+.28*ret,.47*draw-1.15*out+.81*ret,.22*out-.31*ret,-.34*draw+.29*kick,.34*draw-.19*kick],
 4:({out,ret,draw,kick,go,back})=>[1.17*out-.62*ret,.094*out+.16*ret,-1.79*out+1.64*ret,.39*out-.44*ret,.42*out-.24*kick,.21*draw-.37*ret],
 3:({out,ret,draw,kick,go,back})=>[.47*out+.54*ret,.39*out+.25*draw+.55*ret,.48*draw-.45*out+.48*ret,.27*out-.32*ret,.22*out-.24*kick,.32*draw-.19*ret],
 8:({out,ret,draw,kick,age})=>[.69*out+.61*ret+.27*kick,.5*out+.33*draw+.27*ret,-.37*out+.32*draw+.61*kick,.32*out-.42*ret,.24*draw-.32*kick,.52*draw-.48*kick],
 2:({out,ret,draw,kick,go,back})=>[.36*out-.38*ret,.64*out+.41*ret+.26*draw,-.6*out+.32*ret,.24*out-.39*ret,.57*out-.46*ret,.29*ret]
}

export function bendRoute(g,id,side,go,back,age,t,plan){
 const out=Math.sin(Math.PI*go),ret=Math.sin(Math.PI*back)
 const draw=S(-.72,-.29,age)*(1-S(-.29,-.035,age))
 const kick=S(.018,.155,age)*(1-S(.155,.54,age))
 const p=g.position,r=g.rotation
 if(paths[id]){
  const [x,y,z,bank,pitch,twist]=paths[id]({out,ret,draw,kick,age,go,back})
  p.x+=side*x;p.y+=y;p.z+=z
  r.x+=pitch;r.y+=side*twist;r.z+=side*bank
  return
 }
 if(id===189){
  p.x+=side*(1.08*out+1.36*ret+.52*draw)
  p.z+=.5*draw-1.37*out+.88*ret
  p.y+=.39*out+.72*ret+.16*kick
  r.z+=side*(.26*out-.38*ret+.1*draw)
  r.x+=-.16*draw+.21*out-.14*ret
  r.y+=side*(.18*out-.35*ret)
  return
 }
 const dragon=id===0,heavy=id===162,launch=plan.launch,prep=draw
 if(dragon){
  // Climb off the inner wing, dip into the shot, bank out along a wider arc.
  p.x+=side*(1.58*out+2.36*ret)
  p.z+=.86*out-2.45*ret*(1.2-back)
  p.y+=out*(1.35-2.05*go)+ret*(2.5-1.3*back)
  r.z+=side*(.46*out-.64*ret)
  r.x+=-.22*out+.28*ret*Math.cos(Math.PI*back)
  r.y+=side*(.25*out-.55*ret)
  const recoil=S(0,.14,age)*(1-S(.14,.55,age))
  p.z+=.45*recoil;r.x-=.09*recoil
 }else if(heavy){
  p.x+=side*(.36*prep+.57*out+.84*ret)
  p.z+=.38*prep-.48*out+.47*ret
  p.y+=.16*out+.24*ret-.1*prep
  r.z+=side*(.10*out-.14*ret)
  for(const [i,u] of times.entries()){
   const dt=t-(launch+u*plan.span-.105*plan.span)
   const recoil=S(.004,.077,dt)*(1-S(.077,i===3?.29:.177,dt))
   p.x+=side*recoil*(i===3?.46:.23);p.z+=.11*recoil
   r.z+=(i%2?1:-1)*.064*recoil
  }
 }else{
  const wind=S(-.52,-.23,age)*(1-S(-.23,-.03,age))
  const brake=S(.04,.2,age)*(1-S(.2,.62,age))
  p.x+=side*(.48*prep+.8*out+.45*wind+.96*ret-.20*brake)
  p.z+=.48*prep-.91*out+ret*(1.65-1.22*back)
  p.y+=.46*out+.53*ret-.12*prep-.12*wind
  r.z+=side*(.21*out+.18*wind-.29*ret-.13*brake)
  r.x+=-.14*prep+.17*out-.12*ret
  r.y+=side*(.19*wind-.22*brake-.33*ret)
 }
 p.y=Math.max(.025,p.y)
}

const V=(...p)=>new T.Vector3(...p),arc=t=>Math.sin(Math.PI*t)
const prior=s=>[0,1,162,189].includes(s.id)
function previous(s,stage,plan,t,defense){
 const g=s.g,home=V(...s.sample(t).slice(0,3)),side=s.sign
 const {start,launch,hit,finish,lastHit,returned}=plan
 const age=t-hit
 const dragon=s.id===0,heavy=s.id===162
 const prep=S(start,start+.19,t)*(1-S(start+.19,launch+.03,t))
 const go=S(start+(dragon?.02:.13),launch+(dragon?.33:heavy?.025:.31),t)
 const back=S(finish-(dragon?.39:heavy?.07:.21),returned,t)
 const out=arc(go),ret=arc(back),w=go*(1-back)
 g.position.copy(home).lerp(stage,w)
 const p=g.position,r=g.rotation
 if(dragon){
  // Climb off the inner wing, dip into the shot, bank out along a wider arc.
  p.x+=side*(1.58*out+2.36*ret)
  p.z+=.86*out-2.45*ret*(1.2-back)
  p.y+=out*(1.35-2.05*go)+ret*(2.5-1.3*back)
  r.z+=side*(.46*out-.64*ret)
  r.x+=-.22*out+.28*ret*Math.cos(Math.PI*back)
  r.y+=side*(.25*out-.55*ret)
  const recoil=S(0,.14,age)*(1-S(.14,.55,age))
  p.z+=.45*recoil;r.x-=.09*recoil
 }else if(heavy){
  p.x+=side*(.36*prep+.57*out+.84*ret)
  p.z+=.38*prep-.48*out+.47*ret
  p.y+=.16*out+.24*ret-.1*prep
  r.z+=side*(.10*out-.14*ret)
  for(const [i,u] of times.entries()){
   const dt=t-(launch+u*plan.span-.105*plan.span)
   const recoil=S(.004,.077,dt)*(1-S(.077,i===3?.29:.177,dt))
   p.x+=side*recoil*(i===3?.46:.23);p.z+=.11*recoil
   r.z+=(i%2?1:-1)*.064*recoil
  }
 }else{
  const wind=S(-.52,-.23,age)*(1-S(-.23,-.03,age))
  const brake=S(.04,.2,age)*(1-S(.2,.62,age))
  p.x+=side*(.48*prep+.8*out+.45*wind+.96*ret-.20*brake)
  p.z+=.48*prep-.91*out+ret*(1.65-1.22*back)
  p.y+=.46*out+.53*ret-.12*prep-.12*wind
  r.z+=side*(.21*out+.18*wind-.29*ret-.13*brake)
  r.x+=-.14*prep+.17*out-.12*ret
  r.y+=side*(.19*wind-.22*brake-.33*ret)
 }
 p.y=Math.max(.025,p.y)
}
export function pursuitRoute(s,stage,plan,t,defense){
 if(prior(s))return previous(s,stage,plan,t,defense)
 const {start,launch,finish,returned,hit}=plan
 const g=s.g,id=s.id,age=t-hit
 if(id===170)return
 const air=s.i%5<2
 const hold=id===4?.26:id===2?.22:air?.02:.13
 const stop=id===48?launch+.025:Math.min(launch+(air?.31:id===4?.5:.28),hit-.29)
 const go=S(start+hold,stop,t),back=S(finish-(id===48?0:air?.28:.1),returned,t)
 const out=arc(go),ret=arc(back),draw=S(-.72,-.29,age)*(1-S(-.29,-.035,age))
 const kick=S(.018,.155,age)*(1-S(.155,.54,age))
 const [x,y,z,bank,pitch,twist]=paths[id]({out,ret,draw,kick,age,go,back})
 const origin=V(...s.sample(t).slice(0,3))
 const p=g.position.copy(origin).lerp(stage,go*(1-back))
 p.x+=s.sign*x;p.y+=y;p.z+=z
 g.rotation.x+=pitch;g.rotation.y+=s.sign*twist;g.rotation.z+=s.sign*bank
}

export function glide30(s,stop,t,side=1){
 const g=s.g
 const go=S(-1.68,-.105,t),back=S(.1,1.86,t)
 const wind=S(-1.92,-1.6,t)*(1-S(-1.6,-1.18,t))
 const fire=S(-.51,-.25,t)*(1-S(-.25,-.02,t))
 const brake=S(.02,.22,t)*(1-S(.22,.56,t))
 const out=arc(go),ret=arc(back)
 g.position.lerp(stop,go*(1-back))
 g.position.x-=side*(.32*wind+1.08*out+.52*fire+1.36*ret+.38*brake)
 g.position.z+=.5*wind-1.37*out+.88*ret
 g.position.y+=.39*out+.72*ret+.16*brake
 g.rotation.z+=side*(.26*out-.38*ret+.1*fire)
 g.rotation.x+=-.16*wind+.21*out-.14*brake
 g.rotation.y+=side*(.18*out-.35*ret)
}
