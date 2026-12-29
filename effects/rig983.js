import {pose32,light32} from './pose32.js'
import {pose26,light26} from './pose26.js'
import {pose20,align20,light20} from './pose20.js'
import {pose13,stretch13,light13} from './pose13.js'
import {effect60} from './rays1060.js'
import {steel67} from './steel67.js'
import {bow67} from './bow67.js'
import {perform76,align76,chain76} from './perform76.js'
import {marks84} from './marks84.js'
import {accents98} from './accents98.js'
import {pose07,resonate,lights07} from './pose07.js'
import {pose98,align98} from './pose98.js'
import {cast84,axis84,launch84} from './cast84.js'
import {fighters67} from './fighters67.js'
import {accents} from './flare1052.js'
import {localLight} from './light1042.js'
import {dragons} from './majestic1028.js'
import motion996 from './motion996.js'
import * as T from 'three'
import {spec983} from './spec983.js'
import {warrior} from './warrior983.js'
import {abyss} from './abyss983.js'
import {quick} from './quick983.js'
const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const V=()=>new T.Vector3()
import {accents76} from './fx76.js'
// Native flight Wait and the formation both carry the whole body.
// Recenter only the shared vertical translation, without touching bone rotations.
function flightWait(r,spec){
 const wait=r.rose?.wait??r.wii60?.wait,root=r.names.indexOf('GlobalSRT')
 if(!wait||!spec.majestic||spec.fighter||root<0)return null
 const n=wait.length-(r.wii60?1:0),y=root*12+7
 if(n<2)return null
 const heights=wait.slice(0,n).map(frame=>frame[y])
 if(!(Math.max(...heights)-Math.min(...heights)>1e-5))return null
 const mean=heights.reduce((s,h)=>s+h,0)/n
 return {wait,n,y,mean}
}
export function rig983(o,track,calibration=false){
 const data=o.actor,k=data.code,r=data.rig983,spec=spec983[k],melee=k!==20932152&&!spec.range
 const motion=pose32[k]??pose26[k]??pose20[k]??pose13[k]??pose07[k]??motion996[k===63184228?63184227:0]??pose98[k]??cast84[k]??perform76[k]??fighters67[k]??dragons[k]??motion996[k]??(k===74892653?warrior:k===9753964?abyss:quick)
 const {pos}=track,f=data.clips.idle[0],rest=new Float32Array(pos.array.length)
 const idx=new Uint16Array(r.j.flat()),w=new Float32Array(r.w.flat())
 const stride=k===97021916?6:4
 if(idx.length!==stride*pos.count||w.length!==idx.length||r.names.length>100)throw Error('rig983 weights')
 const mats=r.names.map(()=>new T.Matrix4()),origins=r.center.map(p=>V().fromArray(p)),palette=new Float32Array(12*mats.length)
 for(let j=0;j<rest.length;j++)rest[j]=f[j%3]+f[6][j]*f[3+j%3]
 if(spec.unit32)o.localLight=light32(o,point)
 else if(spec.unit26)o.localLight=light26(o,point)
 else if(spec.majestic)o.localLight=effect60(o,point)??accents(o,r,point)??localLight(o,track,r,rest)
 const flight=calibration?null:flightWait(r,spec),cruiseManaged=!!flight
 const claw60=k===87451661?r.names.map(()=>new T.Matrix4()):null
 const base60=r.wii60?new T.Matrix4():null,pivot60=V(),combined60=new T.Matrix4()
 // Share transition weights with the pose sampler, including interrupted actions.
 function actionMix(attack,x,death,u){
  if(r.rose)return death?S(0,.18,u):attack?S(0,.09,x)*(1-S(.91,1,x)):0
  return death?S(0,.2,u):attack?S(0,.126,x)*(1-S(.87,1,x)):0
 }
 function waitShift(t,attack,x,death,u,entry,enter){
  const {wait,n,y,mean}=flight,phase=Math.max(0,t*30)%n,j=Math.floor(phase)
  // Rose's baked summon blends the complete mesh later. Its attack/death
  // samples the unmixed Wait on integer frames, unlike the Wii matrix mixer.
  const fraction=r.rose&&(attack||death)?0:phase-j
  const offset=T.MathUtils.lerp(wait[j][y],wait[(j+1)%wait.length][y],fraction)-mean
  return offset*(entry&&base60?enter:1-actionMix(attack,x,death,u))
 }
 function nativePose(t,x,attack,death,u,i,entry,enter){
  const a=r.wii60,frames=entry?a.enter:death?a.death:attack?a.attack:a.wait
  const phase=Math.max(0,t*30)%(a.wait.length-1),j=Math.floor(phase)
  const f=entry?Math.min(u*30,frames.length-1):attack?(x<spec.hit?x*spec.key/spec.hit:spec.key+(x-spec.hit)*(frames.length-1-spec.key)/(1-spec.hit)):death?(frames.length-1)*Math.max(0,Math.min(1,u)):phase
  const h=Math.min(frames.length-1,Math.max(0,f)),l=Math.floor(h)
  const src=frames[l],dst=frames[Math.min(l+1,frames.length-1)],mix=entry?1-enter:actionMix(attack,x,death,u)
  for(let z=0;z<12;z++){
   const n=12*i+z,home=T.MathUtils.lerp(a.wait[j][n],a.wait[j+1][n],phase-j)
   base60.elements[(z%4)*4+Math.floor(z/4)]=T.MathUtils.lerp(home,T.MathUtils.lerp(src[n],dst[n],h-l),mix)
  }
  return pivot60.copy(origins[i]).applyMatrix4(base60)
 }
 const euler=new T.Euler(),temp=V(),D=Math.PI/180
 const names=r.names,lead=spec.lead,marks=r.anchors
 function point(n=lead){
  if(!arguments.length&&[30983281,88643579].includes(k))return point('Jaw').lerp(point('Tip'),.5)
  const ids=marks.indices[n],p=V()
  if(ids?.length){for(const i of ids)p.add(temp.fromBufferAttribute(pos,i));return p.divideScalar(ids.length)}
  const mark=marks.points[n];return p.fromArray(mark.p).applyMatrix4(mats[names.indexOf(mark.bone)])
 }
 function neutral(name){
  const p=V(),ids=marks.indices[name]
  for(const i of ids)p.add(temp.fromArray(rest,i*3))
  return p.divideScalar(ids.length)
 }
 const bow=k===42810973?bow67(o,r,mats,origins,palette,point,neutral):null
 if(spec.unit20)o.localLight=light20(o,point)
 if(spec.unit13)o.localLight=light13(o,point)
 if(spec.unit07)o.localLight=lights07(o,point)
 if(spec.unit98)o.localLight=accents98(o,track,r,rest,point)
 if(spec.unit84)o.localLight=marks84(o,point)
 if(spec.unit76)o.localLight=accents76(o,point)
 const ballIndex=names.indexOf('Ball'),support=k===8487449?Array.from({length:pos.count},(_,i)=>i).filter(i=>idx[4*i]===ballIndex):null
 let savedSupport,soleNow
 function saveSupport(){
  if(support)savedSupport={q:new T.Quaternion().setFromRotationMatrix(mats[ballIndex]),p:soleNow?.clone()}
 }
 function placeBall(){
  if(!support)return
  const m=mats[ballIndex],center=soleNow.clone().sub(V().set(0,.10,0).applyQuaternion(o.quaternion.clone().invert()))
  m.setPosition(0,0,0);m.setPosition(center.sub(origins[ballIndex].clone().applyMatrix4(m)))
  for(const i of support)temp.fromArray(rest,i*3).applyMatrix4(m).toArray(pos.array,i*3)
 }
 if(spec.fighter&&!spec.unit76&&!spec.unit84&&!spec.unit98&&!spec.unit07&&!spec.unit13&&!spec.unit20&&!spec.unit26&&!spec.unit32)o.localLight=bow??steel67(o,point)
 const gun=k!==20932152?null:neutral("Muzzle"),bore=k!==20932152?null:gun.clone().sub(neutral("AxisRear")).normalize()
 let gait=0,roll76=0
 let aim,snapshot,abort,priorPhase=0
 function axis(){return point().sub(point(spec.back)).normalize()}
 let bank=1,speed,turn,accel,last,signal,cast,prior,prev,hitStart,hitType
 function reset(){gait=0;savedSupport=soleNow=null;roll76=0;bank=1;aim=snapshot=abort=null;priorPhase=0;speed=turn=accel=0;last=signal=prior=prev=hitStart=hitType=null;cast=-1}
 reset()
 function step(dt,i,cue){
  const v=i.speed||0
  speed=T.MathUtils.damp(speed,S(15,220,v),6,dt)
  turn=T.MathUtils.damp(turn,T.MathUtils.clamp((i.steer||0)+70*(i.bend||0),-1,1),7,dt)
  accel=T.MathUtils.damp(accel,T.MathUtils.clamp((v-(last??v))/Math.max(1,dt*80),-1,1),5,dt)
  if(k===8487449)roll76=(roll76+dt*(.82+9*speed))%(2*Math.PI)
  if(k===97204936)gait=(gait+dt*(4.1+11*speed))%(2*Math.PI)
  last=v
  if(cue&&cue!==signal){cast=0;signal=cue}
  else if(cast>=0)cast+=dt
 }
 function pose(t,u,clip,tail=16/30){
  const attack=clip==='Attack',entry=clip==='Summon',hit=clip==='Hit',death=clip==='Death',away=clip==='Material'||clip==='Away'
  const x=attack?u:0,native=entry&&spec.native
  const enter=native?S(spec.intro,spec.intro+tail,u):entry?Math.min(1,u/(spec.majestic?spec.intro:.1+tail)):1
  const body={},move=[0,0,0],put=(n,a=0,b=0,c=0)=>{const v=body[n]??=[0,0,0];v[0]+=a;v[1]+=b;v[2]+=c}
  const hurt=hit?S(.08,.23,u)*(1-S(.28,.93,u)):death?S(0,.16,u)*(1-S(.2,.64,u)):0
  const fall=death?S(.12,.85,u):away?S(0,.92,u):0
  const magic=spec.fighter&&((hit&&![77087109,97021916,36472900].includes(k))||death||away)?0:away&&spec.majestic?S(.01,.17,u)*(1-S(.29,.68,u)):away&&k===74892653?S(0,.24,u)*(1-S(.34,.76,u)):cast<0||spec.noEffect||k===20932152?0:S(0,.34,cast)*(1-S(.47,1.09,cast))*(spec.fighter&&attack?1-S(0,.21,x):1)
  const guard=o.guard||0
  const idle=(1-S(0,.18,x)+S(.81,1,x))*S(.42,1,enter)*(1-fall)
  motion({cruiseManaged,names,k,t,x,effect98:signal?.slot98,reason:o.perform983?.reason,gait,cast,enter,clip,u,bank,attack,speed,turn,accel,guard,magic,hurt,fall,away,idle,put,move,S,body})
  if(native){
   for(const row of [move,...Object.values(body)])for(let i=0;i<3;i++)row[i]*=enter
  }
  const impact=hit||death||away
  {
   if(impact&&hitType!==clip){
    saveSupport();hitStart=prev;hitType=clip;snapshot=pos.array.slice()
   }
   if(!clip&&prior==='Attack'&&priorPhase>.04&&priorPhase<.97){saveSupport();abort={t,v:pos.array.slice()}}
   if(clip)abort=null
   if(spec.majestic&&prior==='Summon'&&!entry&&!impact){saveSupport();abort={t,v:pos.array.slice()}}
   if(!attack&&prior==='Attack'&&priorPhase>.66)bank*=-1
   if(attack)priorPhase=x
  }
  if(!impact&&clip){hitType=null;hitStart=null}
  if(claw60)for(let i=0;i<names.length;i++){
   nativePose(t,x,attack,death,u,i,entry,enter);claw60[i].copy(base60)
  }
  const blend=impact&&hitStart?1-S(hit?.15/1.32:0,hit?.32:.26,u):0
  for(let i=0;i<names.length;i++){
   const a=body[names[i]]??[0,0,0],p=base60?nativePose(t,x,attack,death,u,i,entry,enter):origins[i],m=mats[i]
   if(blend){const q=hitStart.body[names[i]]||[0,0,0];for(let l=0;l<3;l++)a[l]+=(q[l]-a[l])*blend}
   m.makeRotationFromEuler(euler.set(a[0]*D,a[1]*D,a[2]*D,'ZYX'))
   temp.copy(p).applyMatrix4(m).multiplyScalar(-1).add(p)
   if(!i){if(blend)for(let l=0;l<3;l++)move[l]+=(hitStart.move[l]-move[l])*blend
    temp.x+=move[0];temp.y+=move[1];temp.z+=move[2]
    if(flight)temp.y-=waitShift(t,attack,x,death,u,entry,enter)
   }
   m.setPosition(temp);if(r.parents[i]>=0)m.premultiply(mats[r.parents[i]])
   // Prop tracks are independent of the arm hierarchy in Wii files.
   // Parent only our steering deltas to the corresponding animated grip.
   if(k===7391448&&i===48)m.copy(mats[16])
   if(k===97021916&&(i===41||i===42))m.copy(mats[i===41?20:32])
   // The off-hand shares triangles with the holster. Brace its glove against
   // the belt, easing the constraint up the arm rather than tearing the seam.
   if(k===20932152&&['Arm.R','Elbow.R','Wrist.R','Pouch.R'].includes(names[i])){
    const f=names[i]==='Arm.R'?.3:names[i]==='Elbow.R'?.72:.96
    const hip=mats[names.indexOf('Hip')]
    const rotation=new T.Quaternion().setFromRotationMatrix(m).slerp(new T.Quaternion().setFromRotationMatrix(hip),f)
    const pivot=p.clone().applyMatrix4(m).lerp(p.clone().applyMatrix4(hip),f)
    m.makeRotationFromQuaternion(rotation)
    m.setPosition(pivot.sub(temp.copy(p).applyMatrix4(m)))
   }
   if(k===20932152&&names[i]==='Wrist.L'&&attack){
    const strength=S(.18,.323,x)*(1-S(.47,.523,x))
    const pivot=p.clone().applyMatrix4(m),base=bore.clone().transformDirection(m)
    const dir=base.clone(),muzzle=gun.clone().applyMatrix4(m).sub(pivot)
    const q=new T.Quaternion()
    if(aim)for(let j=0;j<5;j++){
     dir.copy(aim).sub(pivot).sub(muzzle.clone().applyQuaternion(q)).normalize()
     q.setFromUnitVectors(base,dir)
    }else q.setFromUnitVectors(base,V().set(0,0,1))
    const rot=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().slerp(q,strength))
    rot.setPosition(temp.copy(pivot).applyMatrix4(rot).multiplyScalar(-1).add(pivot))
    m.premultiply(rot)
   }
   if(claw60&&attack&&['LBicep','LForearm','LHand'].includes(names[i])){
    const id=names[i],tip=id==='LHand'
    const pivot=p.clone().applyMatrix4(m)
    const end=tip?V().fromArray(marks.points['Spur.L'].p).applyMatrix4(claw60[i]):origins[i+1].clone().applyMatrix4(claw60[i+1])
    const axis=end.applyMatrix4(m).sub(pivot).normalize()
    const swing=S(.423,.633,x),release=1-S(.657,.889,x)
    const q=id==='LBicep'?0:id==='LForearm'?1:2
    const direction=aim?aim.clone().sub(pivot).normalize():V().set(0,0,1)
    direction.x+=1.38-1.49*swing+.14*q
    direction.y+=.94-1.46*swing+(q===1?.18:0)
    direction.normalize()
    const weight=S(.24+.049*q,.527+.034*q,x)*release
    const rotation=new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(axis,direction),weight*(tip?.74:.91))
    const rot=new T.Matrix4().makeRotationFromQuaternion(rotation)
    rot.setPosition(temp.copy(pivot).applyMatrix4(rot).multiplyScalar(-1).add(pivot))
    m.premultiply(rot)
   }
   if(k===2403771&&attack&&names[i]==='UdeLeft2'){
    const pivot=p.clone().applyMatrix4(m),axis=V().fromArray(marks.points['Tool.L'].p).applyMatrix4(m).sub(pivot).normalize()
    const dir=aim?aim.clone().sub(pivot).normalize():V().set(0,0,1)
    const q=new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(axis,dir),S(.27,.54,x)*(1-S(.69,.92,x)))
    const rot=new T.Matrix4().makeRotationFromQuaternion(q)
    rot.setPosition(temp.copy(pivot).applyMatrix4(rot).multiplyScalar(-1).add(pivot))
    m.premultiply(rot)
   }
   if(!spec.unit26&&spec.majestic&&!spec.fighter&&!base60&&k!==88643579&&k!==73580471&&k!==2403771&&attack&&names[i]===marks.points.Jaw?.bone){
    const u=S(spec.hit-.23,spec.hit-.067,x)*(1-S(spec.hit+.069,spec.hit+.205,x))
    if(u){
     const src=V( ).set(k===67030233?-.17:0,k===7841112?-.45:k===67030233?-.56:-.16,1).transformDirection(m)
     const pivot=p.clone().applyMatrix4(m),mouth=V().fromArray(marks.points.Jaw.p).applyMatrix4(m)
     const forward=aim?aim.clone().sub(mouth).normalize():V().set(0,0,1)
     const rotation=new T.Quaternion().setFromUnitVectors(src,forward)
     const q=new T.Quaternion().slerp(rotation,u*Math.min(1,.70/Math.max(.01,src.angleTo(forward))))
     const rot=new T.Matrix4().makeRotationFromQuaternion(q)
     rot.setPosition(temp.copy(pivot).applyMatrix4(rot).multiplyScalar(-1).add(pivot))
     m.premultiply(rot)
    }
   }
   if(k===73580471){
    const a=r.rose,frames=death?a.death:attack?a.attack:a.wait
    const q=attack?Math.min(192,x<.59?x*96/.59:96+(x-.59)*96/.41):death?40*Math.min(1,u):Math.max(0,t*30)%96
    const j=Math.floor(q),src=frames[j],dst=frames[(j+1)%frames.length],mix=attack||death?actionMix(attack,x,death,u):1
    const b=new T.Matrix4(),h=12*i
    for(let l=0;l<12;l++){
     const wait=a.wait[Math.floor(Math.max(0,t*30)%96)][h+l]
     b.elements[(l%4)*4+Math.floor(l/4)]=T.MathUtils.lerp(wait,T.MathUtils.lerp(src[h+l],dst[h+l],q-j),mix)
    }
    m.clone().multiply(b).elements.forEach((v,j)=>{if(j%4!==3)palette[12*i+4*(j%4)+Math.floor(j/4)]=v})
    continue
   }
   if(k===8487449&&names[i]==='Ball'){
    const sole=V().fromArray(marks.points['Sole.R'].p).applyMatrix4(mats[names.indexOf('Foot.R')])
    sole.y-=.10
    m.makeRotationX(-roll76-2*Math.PI*S(.08,.72,x))
    m.setPosition(sole.sub(p.clone().applyMatrix4(m)))
   }
   if(k===3431737)chain76(names[i],m,p,{x,t,idle,speed,turn,S,fall})
   if(spec.unit20)align20(k,names[i],m,mats,names,marks,x,S)
   if(k===11747708)stretch13(m,p,names[i],body)
   if(k===83445539)resonate(names[i],m,mats,names,marks,x,S,magic)
   if(spec.unit26&&attack&&aim&&(k===52687916?[20,28,38]:k===50321796?[41]:[]).includes(i)){
    const pivot=p.clone().applyMatrix4(m),dst=aim.clone().sub(pivot).normalize()
    const src=V().set(0,0,1).transformDirection(m)
    const q=new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(src,dst),S(.36,.55,x)*(1-S(.68,.84,x))*Math.min(1,.65/Math.max(.001,src.angleTo(dst))))
    const rot=new T.Matrix4().makeRotationFromQuaternion(q)
    m.premultiply(rot.setPosition(temp.copy(pivot).applyMatrix4(rot).negate().add(pivot)))
   }
   if(spec.unit98)align98(k,names[i],m,p,x,S,marks,magic,enter)
   if(spec.unit84)axis84(k,names[i],m,p,x,S,marks)
   if(spec.unit76)align76(k,names[i],m,p,x,S,marks)
   if(k===80321197&&names[i]==='Hand.R'){
    const pivot=p.clone().applyMatrix4(m),q=S(.46,.602,x)*(1-S(.66,.87,x))
    const turn=new T.Matrix4().makeRotationY(-.64*q).multiply(new T.Matrix4().makeRotationX(.48*q))
    turn.setPosition(temp.copy(pivot).applyMatrix4(turn).multiplyScalar(-1).add(pivot))
    m.premultiply(turn)
   }
   if(k===59771339&&names[i]==='Hand.L'){const pivot=p.clone().applyMatrix4(m),r=new T.Matrix4().makeRotationX(.56*S(.50,.619,x)*(1-S(.65,.824,x)));r.setPosition(temp.copy(pivot).applyMatrix4(r).multiplyScalar(-1).add(pivot));m.premultiply(r)}
   const e=base60?combined60.multiplyMatrices(m,base60).elements:m.elements
   for(let a=0;a<3;a++)for(let b=0;b<4;b++)palette[12*i+4*a+b]=e[b*4+a]
  }
  bow?.solve(x,magic,aim)
  if(!impact){prev={body,move};if(!clip&&prior!=='Hit'&&prior!=='Death')hitType=null}
  prior=clip
  const v=pos.array
  for(let j=0,h=0;j<v.length;j+=3,h+=stride){
   const x=rest[j],y=rest[j+1],z=rest[j+2]
   let a=0,b=0,c=0
   for(let l=h;l<h+stride;l++){
    const weight=w[l];if(!weight)continue
    const m=12*idx[l],p=palette
    a+=weight*(p[m]*x+p[m+1]*y+p[m+2]*z+p[m+3])
    b+=weight*(p[m+4]*x+p[m+5]*y+p[m+6]*z+p[m+7])
    c+=weight*(p[m+8]*x+p[m+9]*y+p[m+10]*z+p[m+11])
   }
   v[j]=a;v[j+1]=b;v[j+2]=c
  }
  if(k===19299793)o.localLight.update(t,x,magic,entry?u:-1,fall,hurt,clip,u)
  if(k===74892653){
   // Plant on the lower boot during compression and allow the jump through impact.
   const plant=S(.035,.27,x)*(1-S(.45,.61,x))
   if(plant){
    let bottom=Infinity
    for(let i=1;i<v.length;i+=3)bottom=Math.min(bottom,v[i])
    const dy=(.008-bottom)*plant
    for(let i=1;i<v.length;i+=3)v[i]+=dy
    for(const m of mats)m.elements[13]+=dy
   }
  }
  // Keep the solved wrist and planted boot through the interrupt frame as well.
  if(blend&&snapshot)for(let i=0;i<v.length;i++)v[i]+=blend*(snapshot[i]-v[i])
  if(abort){
   const a=1-S(0,.18,Math.max(0,t-abort.t))
   if(a>0)for(let i=0;i<v.length;i++)v[i]+=a*(abort.v[i]-v[i])
   else abort=null
  }
  if(native&&!base60&&enter<1){
   const f=Math.min(data.clips.enter.length-1,30*u),i=Math.floor(f),a=data.clips.enter[i],b=data.clips.enter[Math.min(i+1,data.clips.enter.length-1)]
   for(let j=0;j<v.length;j++){
    const n=j%3,src=a[n]+a[n+3]*a[6][j],dst=b[n]+b[n+3]*b[6][j]
    v[j]=T.MathUtils.lerp(src+(dst-src)*(f-i),v[j],enter)
   }
  }
  if(support){
   soleNow=point('Sole.R')
   const a=abort?1-S(0,.18,Math.max(0,t-abort.t)):blend
   if(a&&savedSupport?.p){
    soleNow.lerp(savedSupport.p,a)
    const m=mats[ballIndex]
    m.makeRotationFromQuaternion(new T.Quaternion().setFromRotationMatrix(m).slerp(savedSupport.q,a))
   }
   placeBall()
  }
  if(k!==19299793)o.localLight?.update(t,x,magic,entry?u:-1,fall,hurt,clip,u)
  pos.needsUpdate=true
  return enter
 }
 function contact(goal,t){
  const approach=S(-.68,-.19,t)*(1-S(.115,.56,t))
  if(!approach)return
  const tip=point(),reach=V().fromArray(spec.reach),size=o.scale.x
  // Weapon arcs pass through a fixed strike plane. Only correct residual error
  // at contact, otherwise pulling the actor opposite its blade cancels the swing.
  if(spec.fighter){
   const pitch=Math.atan2(reach.y,reach.z)-Math.asin(T.MathUtils.clamp((goal.y-.106)/(size*Math.hypot(reach.y,reach.z)),0,1))
   const axis=V().set(0,0,1).applyQuaternion(o.quaternion)
   o.quaternion.slerp(new T.Quaternion().setFromAxisAngle(V().set(0,1,0),Math.atan2(axis.x,axis.z)),S(-.39,-.052,t)*(1-S(.074,.4,t)))
   o.rotateX(approach*T.MathUtils.clamp(pitch+(spec.dive??.03),-.43,1.23))
   if(reach.distanceToSquared(tip)<.0004)reach.lerp(tip,S(-.05,0,t)*(1-S(0,.06,t)))
   reach.z+=.073*(1-S(-.32,0,t)+S(.03,.32,t))
   o.position.lerp(goal.clone().sub(reach.multiplyScalar(size).applyQuaternion(o.quaternion)),approach)
   placeBall()
   o.clearRoad(.035)
   return
  }
  const settle=S(-.13,-.012,t)*(1-S(.016,.17,t))
  const ang=Math.atan2(reach.y,reach.z)-Math.asin(T.MathUtils.clamp((goal.y-.06)/(size*Math.hypot(reach.y,reach.z)),0,1))
  o.rotateX(approach*T.MathUtils.clamp(ang+(spec.dive??(motion996[k] ? .18 : .11)),-.3,motion996[k]?1.38:1.12))
  reach.lerp(tip,settle)
  reach.z+=.105*(1-S(-.29,0,t)+S(.03,.27,t))
  o.position.lerp(goal.clone().sub(reach.multiplyScalar(size).applyQuaternion(o.quaternion)),approach)
  o.clearRoad(.035)
 }
 return {cruiseManaged,flight84:k===3429238?launch84(o,point,pos,idx,names,mats,S):null,spec,step,reset,target(p){aim=p},pose,contact,point,melee,mats,axis:k===20932152?axis:spec.range?()=>aim?aim.clone().sub(point()).normalize():V().set(0,0,1):null}
}
