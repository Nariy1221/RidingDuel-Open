import motion996 from './motion996.js'
import * as T from 'three'
import {spec983} from './spec983.js'
import {warrior} from './warrior983.js'
import {abyss} from './abyss983.js'
import {quick} from './quick983.js'
const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const V=()=>new T.Vector3()
export function rig983(o,track){
 const data=o.actor,k=data.code,r=data.rig983,spec=spec983[k],melee=k!==20932152&&!spec.range
 const motion=motion996[k]??(k===74892653?warrior:k===9753964?abyss:quick)
 const {pos}=track,f=data.clips.idle[0],rest=new Float32Array(pos.array.length)
 const idx=new Uint16Array(r.j.flat()),w=new Float32Array(r.w.flat())
 if(idx.length!==4*pos.count||w.length!==idx.length||r.names.length>100)throw Error('rig983 weights')
 const mats=r.names.map(()=>new T.Matrix4()),origins=r.center.map(p=>V().fromArray(p)),palette=new Float32Array(12*mats.length)
 for(let j=0;j<rest.length;j++)rest[j]=f[j%3]+f[6][j]*f[3+j%3]
 const euler=new T.Euler(),temp=V(),D=Math.PI/180
 const names=r.names,lead=spec.lead,marks=r.anchors
 function point(n=lead){
  const ids=marks.indices[n],p=V()
  if(ids?.length){for(const i of ids)p.add(temp.fromBufferAttribute(pos,i));return p.divideScalar(ids.length)}
  const mark=marks.points[n];return p.fromArray(mark.p).applyMatrix4(mats[names.indexOf(mark.bone)])
 }
 function neutral(name){
  const p=V(),ids=marks.indices[name]
  for(const i of ids)p.add(temp.fromArray(rest,i*3))
  return p.divideScalar(ids.length)
 }
 const gun=k!==20932152?null:neutral("Muzzle"),bore=k!==20932152?null:gun.clone().sub(neutral("AxisRear")).normalize()
 let aim,snapshot,abort,priorPhase=0
 function axis(){return point().sub(point(spec.back)).normalize()}
 let speed,turn,accel,last,signal,cast,prior,prev,hitStart,hitType
 function reset(){aim=snapshot=abort=null;priorPhase=0;speed=turn=accel=0;last=signal=prior=prev=hitStart=hitType=null;cast=-1}
 reset()
 function step(dt,i,cue){
  const v=i.speed||0
  speed=T.MathUtils.damp(speed,S(15,220,v),6,dt)
  turn=T.MathUtils.damp(turn,T.MathUtils.clamp((i.steer||0)+70*(i.bend||0),-1,1),7,dt)
  accel=T.MathUtils.damp(accel,T.MathUtils.clamp((v-(last??v))/Math.max(1,dt*80),-1,1),5,dt)
  last=v
  if(cue&&cue!==signal){cast=0;signal=cue}
  else if(cast>=0)cast+=dt
 }
 function pose(t,u,clip,tail=16/30){
  const attack=clip==='Attack',entry=clip==='Summon',hit=clip==='Hit',death=clip==='Death',away=clip==='Material'||clip==='Away'
  const x=attack?u:0,enter=entry?Math.min(1,u/(.1+tail)):1
  const body={},move=[0,0,0],put=(n,a=0,b=0,c=0)=>{const v=body[n]??=[0,0,0];v[0]+=a;v[1]+=b;v[2]+=c}
  const hurt=hit?S(.08,.23,u)*(1-S(.28,.93,u)):death?S(0,.16,u)*(1-S(.2,.64,u)):0
  const fall=death?S(.12,.85,u):away?S(0,.92,u):0
  const magic=away&&k===74892653?S(0,.24,u)*(1-S(.34,.76,u)):cast<0||spec.noEffect||k===20932152?0:S(0,.34,cast)*(1-S(.47,1.09,cast))
  const guard=o.guard||0
  const idle=(1-S(0,.18,x)+S(.81,1,x))*S(.42,1,enter)*(1-fall)
  motion({k,t,x,enter,attack,speed,turn,accel,guard,magic,hurt,fall,away,idle,put,move,S,body})
  const impact=hit||death||away
  {
   if(impact&&hitType!==clip){
    hitStart=prev;hitType=clip;snapshot=pos.array.slice()
   }
   if(!clip&&prior==='Attack'&&priorPhase>.04&&priorPhase<.97)abort={t,v:pos.array.slice()}
   if(clip)abort=null
   if(attack)priorPhase=x
  }
  if(!impact&&clip){hitType=null;hitStart=null}
  const blend=impact&&hitStart?1-S(hit?.113:0,hit?.32:.26,u):0
  for(let i=0;i<names.length;i++){
   const a=body[names[i]]??[0,0,0],p=origins[i],m=mats[i]
   if(blend){const q=hitStart.body[names[i]]||[0,0,0];for(let l=0;l<3;l++)a[l]+=(q[l]-a[l])*blend}
   m.makeRotationFromEuler(euler.set(a[0]*D,a[1]*D,a[2]*D,'ZYX'))
   temp.copy(p).applyMatrix4(m).multiplyScalar(-1).add(p)
   if(!i){if(blend)for(let l=0;l<3;l++)move[l]+=(hitStart.move[l]-move[l])*blend
    temp.x+=move[0];temp.y+=move[1];temp.z+=move[2]}
   m.setPosition(temp);if(r.parents[i]>=0)m.premultiply(mats[r.parents[i]])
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
   const e=m.elements
   for(let a=0;a<3;a++)for(let b=0;b<4;b++)palette[12*i+4*a+b]=e[b*4+a]
  }
  if(!impact){prev={body,move};if(!clip&&prior!=='Hit'&&prior!=='Death')hitType=null}
  prior=clip
  const v=pos.array
  for(let j=0,h=0;j<v.length;j+=3,h+=4){
   const x=rest[j],y=rest[j+1],z=rest[j+2]
   let a=0,b=0,c=0
   for(let l=h;l<h+4;l++){
    const weight=w[l];if(!weight)continue
    const m=12*idx[l],p=palette
    a+=weight*(p[m]*x+p[m+1]*y+p[m+2]*z+p[m+3])
    b+=weight*(p[m+4]*x+p[m+5]*y+p[m+6]*z+p[m+7])
    c+=weight*(p[m+8]*x+p[m+9]*y+p[m+10]*z+p[m+11])
   }
   v[j]=a;v[j+1]=b;v[j+2]=c
  }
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
  pos.needsUpdate=true
  return enter
 }
 function contact(goal,t){
  const approach=S(-.68,-.19,t)*(1-S(.115,.56,t))
  if(!approach)return
  const tip=point(),reach=V().fromArray(spec.reach),size=o.scale.x
  const settle=S(-.13,-.012,t)*(1-S(.016,.17,t))
  const ang=Math.atan2(reach.y,reach.z)-Math.asin(T.MathUtils.clamp((goal.y-.06)/(size*Math.hypot(reach.y,reach.z)),0,1))
  o.rotateX(approach*T.MathUtils.clamp(ang+(spec.dive??(motion996[k] ? .18 : .11)),-.3,motion996[k]?1.38:1.12))
  reach.lerp(tip,settle)
  reach.z+=.105*(1-S(-.29,0,t)+S(.03,.27,t))
  o.position.lerp(goal.clone().sub(reach.multiplyScalar(size).applyQuaternion(o.quaternion)),approach)
  o.clearRoad(.035)
 }
 return {spec,step,reset,target(p){aim=p},pose,contact,point,melee,mats,axis:k===20932152?axis:spec.range?()=>aim?aim.clone().sub(point()).normalize():V().set(0,0,1):null}
}
