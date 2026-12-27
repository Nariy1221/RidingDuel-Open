import {decodeBuffer} from './decode-buffer.mjs'
import * as T from 'three'
import {sample,seconds} from './driver915.mjs'
const M=T.MathUtils,S=(a,b,u)=>M.smoothstep(u,a,b)
const typed=(s,C=Float32Array)=>new C(decodeBuffer(s))
export async function load915(){
 const r=await fetch('/converter915.json',{signal:AbortSignal.timeout(6000)})
 if(!r.ok)throw Error('915')
 const d=await r.json(),loader=new T.TextureLoader()
 for(const key in d.bank)d.bank[key]=typed(d.bank[key])
 d.images=await Promise.all(d.images.map(async src=>{
  const m=await loader.loadAsync(src)
  m.flipY=false;m.colorSpace=T.SRGBColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping
  return m
 }))
 d.rigid=d.parts.map(p=>typed(p[4]))
 d.parts=d.parts.map(([id,uv,index])=>[id,typed(uv),Array.from(typed(index,Uint16Array))])
 d.clips={idle:[null],enter:{length:24}}
 return d
}
const V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion()
export function runner915(root,tracks){
 const {parents,bank,rigid}=root.actor
 const joints=parents.map(()=>V()),rot=parents.map(Q),palette=parents.map(()=>new T.Matrix4())
 const v=V(),w=V(),aim=V(),turn=Q(),other=Q(),bias=Q(),angles=new T.Euler(),unit=V(1,1,1)
 for(const t of tracks){
  t.norm=new T.BufferAttribute(new Float32Array(t.pos.array.length),3).setUsage(T.DynamicDrawUsage)
  t.geometry.setAttribute('normal',t.norm)
 }
 let speed,run,acc,lean,turnIn,head,load,heel,idle,phase,fallen,previousHit
 function reset(slot=0){
  speed=undefined;run=acc=lean=turnIn=head=load=heel=idle=fallen=previousHit=0
  phase=(slot*.317)%1
 }
 reset()
 function step(dt,input){
  const kph=Math.max(0,input.speed),force=dt>0?M.clamp((kph-(speed??kph))/dt/60,-1,1):0
  const target=M.clamp(input.steer*.8+Math.tanh(input.bend*138),-1,1)*S(6,65,kph)
  speed=kph
  idle=(idle+dt/seconds('Idle'))%1
  phase=(phase+dt*S(0,19,speed)/seconds('Run',speed))%1
  run=M.damp(run,S(0,26,speed),10,dt)
  acc=M.damp(acc,force,11,dt);load=M.damp(load,acc,6,dt)
  heel=M.damp(heel,load,4,dt)
  turnIn=M.damp(turnIn,target,10,dt);lean=M.damp(lean,turnIn,6,dt)
  head=M.damp(head,target,14,dt)
 }
 function read(k,b,[i,j,t],p,q){
  const a=bank[k],A=7*(19*i+b),B=7*(19*j+b)
  p.fromArray(a,A).lerp(w.fromArray(a,B),t)
  q.fromArray(a,A+3).slerp(other.fromArray(a,B+3),t)
 }
 function pose(u,clip,weight=1){
  const attack=clip==='Attack',dying=clip==='Death',hit=dying||clip==='Hit',entry=clip==='Summon'
  const mix=entry?S(.42,1.29,u):1
  if(!dying)fallen=0
  const a=attack?u:0,strike=S(.26,.445,a)*(1-S(.485,.71,a))
  const wind=S(.01,.23,a)*(1-S(.25,.406,a))
  const shock=hit?dying?Math.max(previousHit*(1-S(.0,.35,u)),S(.01,.19,u)*(1-.38*S(.22,.7,u))):S(.105,.24,u)*(1-S(.25,.65,u)):0
  if(hit&&!dying)previousHit=shock
  else if(!hit&&clip!=='Attack')previousHit=0
  if(dying)fallen=S(.06,.78,u)
  const alpha=attack?S(.01,.22,a)*(1-S(.68,.99,a))*weight:hit?Math.min(1,shock+fallen):0
  const slow=sample('Idle',idle),stride=sample('Run',phase)
  const snap=sample(attack?'Punch':'Hit',attack?a:hit?Math.min(.66,u*.85):0)
  const pace=run*mix*(1-root.guard*.58),leaning=lean*(1-alpha)
  const rush=(S(30,250,speed||0)*.18+acc*.22+load*.1)*pace*(1-alpha)
  const squat=(.045*wind+.031*shock+.024*Math.abs(leaning)+.10*root.guard)
  for(let i=0;i<19;i++){
   const p=joints[i],q=rot[i],up=parents[i]
   read('Idle',i,slow,p,q)
   read('Run',i,stride,v,turn)
   p.lerp(v,pace);q.slerp(turn,pace)
   if(alpha){
    read(attack?'Punch':'Hit',i,snap,v,turn)
    const blend=alpha*(i===9||i===16||i===10||i===17?.83:1)
    p.lerp(v,blend);q.slerp(turn,blend)
   }
   let x=0,y=0,z=0
   if(i===0){
    p.x+=-.025*leaning+.025*wind-.024*strike
    p.z+=.067*strike-.04*wind-.08*shock
    y=.17*strike-.15*wind
    x=-.6*fallen;z=.87*fallen
   }
   if(i===1){
    x=rush+.29*strike-.24*wind-.45*shock+.16*root.guard
    y=.24*strike-.24*wind+.17*shock+.05*turnIn
    z=.32*leaning-.22*shock-.19*strike
    p.y-=squat*.39
   }
   if(i===2){x=-.24*load*(1-alpha)+.15*strike;y=.2*strike-.16*wind;z=.08*turnIn*(1-alpha)}
   if(i===3){x=-rush*.62-.24*strike+.15*shock;y=.29*head*(1-alpha)-.38*strike;z=-.21*leaning}
   if(i===6||i===13){x=heel*.16*(1-alpha)+.24*root.guard;z=(i===6?1:-1)*.11*shock}
   if(i===9||i===16){x=-.13*load*(1-alpha)-squat*1.75;z=.046*leaning}
   if(i===10||i===17)x=squat*3.5
   if(i===11||i===18)x=.09*heel*(1-alpha)-squat*1.75
   if(x||y||z)q.premultiply(bias.setFromEuler(angles.set(x,y,z,'YXZ')))
   if(up>=0){p.applyQuaternion(rot[up]).add(joints[up]);q.premultiply(rot[up])}
   if(strike>0&&(i===13||i===14||i===15)){
    const src=i===15?v.set(0,.087488,.041629):i===14?v.set(-.287,.892,.349):v.fromArray(bank.Idle,(i+1)*7)
    src.normalize().applyQuaternion(q)
    if(i===13)aim.set(-.36,-.25,1)
    if(i===14)aim.set(0,0,1)
    if(i===15)aim.set(0,0,1)
    turn.setFromUnitVectors(src,aim.normalize())
    q.premultiply(other.identity().slerp(turn,strike))
   }
   palette[i].compose(p,q,unit)
  }
  let floor=Infinity,feet=Infinity
  for(let i=0;i<tracks.length;i++){
   const {pos,norm,geometry}=tracks[i],s=rigid[i],P=pos.array,N=norm.array
   for(let j=0,k=0;j<P.length;j+=3,k+=7){
    const id=s[k+6],m=palette[id].elements,x=s[k],y=s[k+1],z=s[k+2]
    P[j]=m[0]*x+m[4]*y+m[8]*z+m[12]
    P[j+1]=m[1]*x+m[5]*y+m[9]*z+m[13]
    P[j+2]=m[2]*x+m[6]*y+m[10]*z+m[14]
    for(let b=0;b<3;b++)N[j+b]=m[b]*s[k+3]+m[4+b]*s[k+4]+m[8+b]*s[k+5]
    if(id===11||id===18)feet=Math.min(feet,P[j+1])
    floor=Math.min(floor,P[j+1])
   }
   pos.needsUpdate=norm.needsUpdate=true;geometry.boundingSphere=null
  }
  const bottom=dying?floor:feet
  for(const p of joints)p.y-=bottom
  for(const {pos} of tracks)for(let j=1;j<pos.array.length;j+=3)pos.array[j]-=bottom
  return mix
 }
 // Leading metal contact of the three-prong assembly, in right forearm space.
 function fist(){return V(-.132051,.302801,.084718).applyQuaternion(rot[14]).add(joints[14])}
 return {pose,step,reset,fist,joints,get phase(){return phase}}
}

// Reserve a lane while the rider passes, retaining the chosen side until clear.
export function clearBikes915(cards,s,me,foe){
 let vehicles
 for(const o of cards.children){
  if(!(o.runner||o.formula)||!o.visible)continue
  vehicles??=[me,foe].map(b=>{
   b.updateMatrixWorld(true)
   const box=new T.Box3(),part=new T.Box3()
   b.traverseVisible(m=>{
    if(!m.isMesh||!m.geometry.attributes.position||m.material?.depthWrite===false) return
    if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
    part.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)
    if(part.max.x-part.min.x<4&&part.max.z-part.min.z<6)box.union(part)
   })
   return box
  })
  o.updateMatrixWorld(true)
  const body=new T.Box3().setFromObject(o.children[0],true)
  const key=o.userData.p*10+o.userData.i
  const lane=o.lane915??=[0,0]
  for(const [j,b] of vehicles.entries()){
   const dz=Math.max(b.min.z-body.max.z,body.min.z-b.max.z)
   const dx=Math.max(b.min.x-body.max.x,body.min.x-b.max.x)
   if(dz>2.6||dx>2.6||b.max.y<body.min.y||b.min.y>body.max.y){lane[j]=0;continue}
   if(s.action===key){
    // Keep the near edge free for the direct strike.
    if(s.target<0&&j!==o.userData.p)continue
    const lift=Math.max(0,b.max.y+.08-body.min.y)*(1-S(.02,o.formula ? .54 : 1.4,Math.max(dx,dz)))
    o.position.y+=lift;body.translate(V(0,lift,0));continue
   }
   lane[j]||=o.position.x<(b.min.x+b.max.x)*.5?-1:1
   const right=lane[j]>0
   const delta=right?Math.max(0,b.max.x+.08-body.min.x):Math.min(0,b.min.x-.08-body.max.x)
   const push=delta*(1-S(.04,2.6,dz))
   o.position.x+=push;body.translate(V(push,0,0))
  }
  const owner=o.userData.p?foe:me
  o.followX=o.position.x-owner.position.x;o.followZ=o.position.z-owner.position.z
 }
}
