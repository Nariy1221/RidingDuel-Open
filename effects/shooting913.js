import {decodeBuffer} from './decode-buffer.mjs'
import {makeFX} from './weapon.js'
import * as T from 'three'
const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion(),M=T.MathUtils,S=(a,b,x)=>M.smoothstep(x,a,b)
const typed=(s,C=Float32Array)=>new C(decodeBuffer(s))
export async function shooting913(){
 const res=await fetch('/shooting913.json',{signal:AbortSignal.timeout(8000)})
 if(!res.ok)throw Error('913')
 const data=await res.json(),loader=new T.TextureLoader()
 data.images=await Promise.all(data.images.map(async src=>{
  const m=await loader.loadAsync(src)
  m.flipY=false;m.colorSpace=T.SRGBColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4
  return m
 }))
 // The mesh already faces down the lane. The gate and camera use the world-facing path.
 data.entry.path=data.entry.path.map(x=>V(...x).applyAxisAngle(V(0,1,0),Math.PI+.18578).toArray())
 data.entry.aim=data.entry.path[0]
 data.skin=data.parts.map(p=>typed(p[4]))
 data.parts=data.parts.map(([id,uv,index,ao])=>[id,typed(uv),Array.from(typed(index,Uint16Array)),typed(ao)])
 data.clips={enter:{length:180},idle:[null]}
 data.poses=typed(data.poses);data.pivot=typed(data.pivot)
 return data
}
const bones=140,rad=Math.PI/180
export function rig913(o,tracks){
 const {parents,poses,pivot,skin}=o.actor
 const mat=parents.map(()=>new T.Matrix4()),palette=new Float32Array(bones*12)
 const q=Q(),r=Q(),nextQ=Q(),e=new T.Euler(),p=V(),one=V(1,1,1),v=V()
 for(const tr of tracks){
  tr.norm=new T.BufferAttribute(new Float32Array(tr.pos.array.length),3).setUsage(T.DynamicDrawUsage)
  tr.geometry.setAttribute('normal',tr.norm)
 }
 let speed,drive,bank,look,clock,phase,fold,fast,coast,hips,leg,kind,age,loss
 const curls=new Float32Array(18)
 function reset(i=0){
  clock=i*.29;phase=i*.13;speed=undefined
  drive=bank=look=fold=fast=coast=hips=leg=age=loss=0;kind='';curls.fill(0)
  clear()
 }
 function step(dt,input){
  const force=dt>0?M.clamp((input.speed-(speed??input.speed))/dt/58,-1,1):0
  speed=input.speed
  const loops=Math.max(1,Math.ceil(dt*90)),h=dt/loops,d=(a,b,k)=>M.damp(a,b,k,h)
  for(let n=0;n<loops;n++){
   clock+=h;age+=h
   fast=d(fast,S(40,225,speed),4);drive=d(drive,force,9);hips=d(hips,drive,5);leg=d(leg,hips,4)
   look=d(look,M.clamp(Math.tanh(input.bend*135)+input.steer*.8,-1,1),11)
   bank=d(bank,look,5)
   for(let j=0;j<18;j++)curls[j]=d(curls[j],j?curls[j-1]:bank,17)
   fold=d(fold,input.tight||0,6)
   phase+=h*(.39+.19*fast+.26*Math.abs(drive)+.12*Math.abs(bank))
   coast=d(coast,(.3+.68*fast)*(1-S(.15,.8,Math.abs(drive)+.65*Math.abs(look)))*S(.05,.52,Math.sin(clock*1.85)),5)
  }
 }
 function cue(k){kind=k;age=0}
 function pose(u,clip,dive=0,banking=0){
  const enter=clip==='Summon',back=clip==='Back',away=clip==='Away',death=clip==='Death',hit=clip==='Hit'||death
  const frame=enter?Math.min(179,u*30):180,i=Math.floor(frame),j=Math.min(179,i+1)
  const f=frame-i,mix=enter?S(6,7.18,u):1
  const anim=i*980,next=j*980,base=180*980
  const kick=hit?Math.sin(Math.PI*S(death?0:.105,death?.46:.74,u)):0
  if(!death)loss=0
  if(death)loss=S(.12,.84,u)
  const burst=kind==='nullify'?S(.08,.47,age)*(1-S(.62,1.28,age)):0
  const fan=kind==='read'?S(0,.45,age)*(1-S(1.1,2.1,age)):0
  const brace=kind==='evade'?S(0,.46,age)*(1-S(1.1,1.9,age)):0
  const uncoil=back?1-S(.02,.74,u):0
  const diveT=Math.max(dive,away?S(.06,.53,u):0,uncoil)
  const tuck=Math.min(1,o.guard*.37+fold*.42+diveT*.72+fast*.13+brace*.32)
  const time=phase*Math.PI*2
  const stroke=(1-coast*.94)*(1-diveT)*Math.sin(time)
  const turn=bank*(1-diveT),bend=look*(1-diveT)
  const body=7*drive+6*hips-5*fast+stroke*2+kick*22+loss*42+burst*14-11*fan-12*brace+10*o.guard
  // World-axis changes are applied at each anatomical pivot. Finger chains inherit the palm.
  for(let b=0;b<bones;b++){
   const k=b*7,A=anim+k,B=next+k,H=base+k
   p.fromArray(poses,H);q.fromArray(poses,H+3)
   if(enter&&mix<1){
    p.lerp(v.fromArray(poses,A).lerp(one.fromArray(poses,B),f),1-mix);one.setScalar(1)
    r.fromArray(poses,A+3).slerp(nextQ.fromArray(poses,B+3),f)
    q.slerp(r,1-mix)
   }else if(diveT){
    p.lerp(v.fromArray(poses,H+980),diveT);q.slerp(r.fromArray(poses,H+983),diveT)
   }
   let x=0,y=0,z=0
   if(b===1){
    p.y+=mix*(.009*stroke+.006*Math.sin(clock*2.6)-.011*drive+.026*fan+.04*burst-.072*loss)
    x=body;z=22*turn+banking+kick*10+loss*53+12*brace;y=6*bend-6*kick
   }else if(b===73||b===74){x=-2*hips-5*burst-5*fan+5*kick;y=2*bend}
   else if(b>=98&&b<=105){x=-.69*drive-.52*stroke-1.7*burst-1.4*brace+loss*3.5;y=1.4*bend;z=-1.5*turn}
   else if(b===106){x=-3*drive+.9*Math.sin(clock*3)-6*burst;y=6*bend;z=-7*turn}
   else if(b===111||b===115||b===112||b===116){
    const side=b<115?1:-1,root=b===111||b===115
    y=side*(root?10*tuck:18*tuck)
    z=side*(root?11*stroke+3*coast-7*hips+10*fan+9*burst-16*loss:8*Math.sin(time-.68)*(1-coast)*(1-diveT)-6*tuck+6*fan-11*loss)+turn*4
   }else if(b===120||b===77){x=-15*drive+14*tuck-19*burst-13*fan+17*loss;z=(b===120?1:-1)*(8*fan+14*burst-6*tuck)}
   else if(b===121||b===78){x=11*leg+9*brace+5*burst}
   else if(b===4||b===48){x=10*hips+9*leg+7*diveT-9*kick-15*loss;z=4*turn}
   else if(b===6||b===50){x=-9*leg-5*tuck}
   else if(b===8||b===52)x=7*leg+Math.sin(time-.7)*2
   else if(b>=28&&b<=45){
    const n=b-28
    x=-body*.046+1.04*Math.sin(time-.29*n)+1.03*leg
    y=-1.45*curls[n]-3.85*(turn-curls[n])+1.4*Math.sin(clock*2.45-.33*n)
    z=-turn*.58
   }
   const parent=parents[b]
   if(parent>=0){
    p.applyQuaternion(worldQ[parent]).add(worldP[parent]);q.premultiply(worldQ[parent])
   }
   if(mix>0&&(x||y||z))q.premultiply(r.setFromEuler(e.set(x*rad*mix,y*rad*mix,z*rad*mix,'YXZ')))
   worldP[b].copy(p);worldQ[b].copy(q)
   const a=mat[b].compose(p,q,one).elements,h=b*12,l=b*3
   for(let t=0;t<3;t++){
    const o=h+t*4
    palette[o]=a[t];palette[o+1]=a[t+4];palette[o+2]=a[t+8]
    palette[o+3]=a[t+12]-a[t]*pivot[l]-a[t+4]*pivot[l+1]-a[t+8]*pivot[l+2]
   }
  }
  for(let n=0;n<tracks.length;n++){
   const tr=tracks[n],a=tr.pos.array,N=tr.norm.array,s=skin[n],m=palette
   for(let h=0,l=0;h<a.length;h+=3,l+=14){
    const x=s[l],y=s[l+1],z=s[l+2],u=s[l+3],v=s[l+4],w=s[l+5]
    let X=0,Y=0,Z=0,U=0,B=0,C=0
    for(let j=0;j<4;j++){
     const weight=s[l+10+j];if(!weight)continue
     const b=s[l+6+j]*12
     X+=weight*(m[b]*x+m[b+1]*y+m[b+2]*z+m[b+3])
     Y+=weight*(m[b+4]*x+m[b+5]*y+m[b+6]*z+m[b+7])
     Z+=weight*(m[b+8]*x+m[b+9]*y+m[b+10]*z+m[b+11])
     U+=weight*(m[b]*u+m[b+1]*v+m[b+2]*w)
     B+=weight*(m[b+4]*u+m[b+5]*v+m[b+6]*w)
     C+=weight*(m[b+8]*u+m[b+9]*v+m[b+10]*w)
    }
    a[h]=X;a[h+1]=Y;a[h+2]=Z;N[h]=U;N[h+1]=B;N[h+2]=C
   }
   tr.pos.needsUpdate=tr.norm.needsUpdate=true
   tr.geometry.boundingSphere=null
  }
  if(dive===0){
   const flare=burst+.55*fan+.72*brace
   if(flare>.01&&!enter&&!away&&!back&&!death){
    const centre=worldP[97]
    fx.glow(centre,.078,flare,burst?0x83fff0:0x529bff)
    for(let j=0;j<2;j++){
     const k=(age*1.66+j*.5)%1
     fx.piece('ring',centre.clone().add(V(0,0,.12*k)),V(1,1,1).multiplyScalar(.09+.28*k),0x77fafa,flare*(1-k))
    }
   }
   if(away||back||enter&&u<1.82){
    const power=enter?1-S(1.18,1.81,u):away?S(.05,.4,u)*(1-S(.54,.94,u)):S(0,.22,u)*(1-S(.48,.83,u))
    if(power>.01){
     const direction=worldP[106].clone().sub(worldP[2]).normalize()
     for(const bone of [111,115,114,118]){
      const a=worldP[bone]
      fx.piece('trail',a.clone().addScaledVector(direction,-.29*power),V(.011,.011,.6*power),0x76f9ff,power*.68,direction)
     }
     fx.glow(worldP[106],.048,power*.8)
    }
   }
  }
  return mix
 }
 const worldP=parents.map(()=>V()),worldQ=parents.map(Q)
 const fx=makeFX(o,0x6feaff)
 const body=o.children[0],palette913=[0xff6352,0xffcc50,0x54eb9b,0x9787ff],copies=[]
 let pilotTracks
 function echoes(){
  if(copies.length)return
  for(const color of palette913){
   const g=new T.Group();o.add(g);copies.push(g)
   for(const {geometry,material} of tracks){
    const m=new T.Mesh(geometry,new T.MeshBasicMaterial({map:material.map,side:T.DoubleSide,color:new T.Color(color).multiplyScalar(1.48),transparent:true,opacity:.86,depthWrite:true,alphaTest:.08}))
    m.frustumCulled=false;g.add(m)
   }
  }
  pilotTracks=tracks.map(tr=>{
   const geometry=tr.geometry.clone()
   return {geometry,pos:geometry.attributes.position,norm:geometry.attributes.normal}
  })
 }
 const lanes=[[-.44,.32,.16],[.46,.31,-.15],[-.46,-.04,-.27],[.49,-.05,.24]]
 function clear(){
  fx?.clear()
  body.position.setScalar(0);body.quaternion.identity()
  for(const g of copies)g.visible=false
 }
 function flight(u,goal,pilot=4,count=1,smooth=true,formed=false,opening=1,fade=1){
  const main=pilot===4,landing=main?.315:.56,pass=(u-landing)/(1-landing)
  const f=.63*S(.02,1,u/landing)+.37*Math.min(1,u/landing)**3,prep=S(.02,.46,u/landing),back=S(.02,.98,pass)
  const delta=(1-back)*prep
  if(count>1)echoes()
  for(let i=0;i<copies.length;i++){
   const g=copies[i],s=S(i*.065,.72+i*.065,opening)
   g.visible=i>=pilot&&i<count-1&&s>.001
   if(!g.visible)continue
   g.scale.setScalar((.45+.15*(pilot===i?f:0))*s)
   g.position.fromArray(lanes[i]).multiplyScalar(s)
   g.position.y+=.11+.023*Math.sin(clock*3+i)
   g.rotation.set(-.08,.06*Math.sign(g.position.x),.23*Math.sign(g.position.x))
   for(const [j,m] of g.children.entries()){
    m.geometry=tracks[j].geometry
    m.material.opacity=.87*s*(i===pilot?fade*(1-S(.01,.43,pass)):1)
   }
  }
  if(!u)return
  const group=main?body:copies[pilot]
  if(!group?.visible)return
  o.updateMatrix()
  const old=tracks
  if(!main){
   tracks=pilotTracks
   group.children.forEach((m,i)=>m.geometry=tracks[i].geometry)
  }
  pose(null,null,delta,(main?-1:pilot%2?1:-1)*18*Math.sin(Math.PI*f))
  tracks=old
  const size=group.scale.x,nose=worldP[106].clone().add(V(0,0,.046)).multiplyScalar(size)
  const origin=group.position.clone(),base=origin.clone().add(V(0,.21*size,0))
  const dir=goal.clone().sub(base).normalize()
  const turn=Q().setFromUnitVectors(V(0,0,1),dir)
  const travel=goal.clone().sub(nose.clone().applyQuaternion(turn))
  const lift=Math.sin(Math.PI*f)
  group.position.lerp(travel,f)
  group.position.y+=lift*(main?.26:.18)
  group.position.x+=lift*(pilot%2?.12:-.12)
  group.quaternion.slerp(turn,S(.08,.84,u/landing))
  if(pass>0){
   const overshoot=main?Math.sin(Math.PI*back)*.43+.13*(1-Math.exp(-21*pass))*(1-back):.34*(1-Math.exp(-8*pass))
   group.position.addScaledVector(dir,overshoot)
   if(main){
    const arc=Math.sin(Math.PI*back)
    group.position.lerp(origin,S(.12,.94,back))
    group.position.y+=arc*1.04
    group.position.x+=arc*.19
    group.quaternion.slerp(Q(),S(.15,.95,back)).multiply(Q().setFromEuler(e.set(-Math.PI*2*back,0,.38*arc,'YXZ')))
   }
  }
  group.updateMatrix()
  const combined=new T.Matrix4().multiplyMatrices(o.matrix,group.matrix).elements
  let min=Infinity
  for(const {pos} of (main?tracks:pilotTracks)){
   const a=pos.array
   for(let i=0;i<a.length;i+=3)min=Math.min(min,combined[1]*a[i]+combined[5]*a[i+1]+combined[9]*a[i+2]+combined[13])
  }
  if(min<.015&&o.scale.y>0)group.position.y+=(.015-min)/o.scale.y
  if(fx){
   group.updateMatrix()
   const hue=main?0x67edff:palette913[pilot]
   const power=delta*(main?1-S(.34,.89,pass):1-S(0,.39,pass))
   const axis=V(0,0,1).applyQuaternion(group.quaternion)
   const head=worldP[106].clone().applyMatrix4(group.matrix)
   fx.glow(head,.049*size,power*.95,hue)
   for(const b of [111,115,114,118]){
    const a=worldP[b].clone().applyMatrix4(group.matrix)
    const l=(b===111||b===115?.73:.48)*size*power
    fx.piece('trail',a.clone().addScaledVector(axis,-l*.5),V(.012*size,.012*size,l),hue,power*.94,axis)
    fx.piece('trail',a.clone().addScaledVector(axis,-l*.35),V(.005*size,.005*size,l*.7),0xfaffff,power,axis)
   }
   if(pass>=0&&pass<.19){
    const r=pass/.19
    fx.piece('ring',goal,V(1,1,1).multiplyScalar(.064+.31*r),hue,1-r,axis)
    fx.glow(goal,.12,1-r,hue)
   }
  }
 }
 function dispose(){
  fx?.dispose()
  for(const g of copies){for(const m of g.children)m.material.dispose();g.removeFromParent()}
  for(const t of pilotTracks??[])t.geometry.dispose()
 }
 o.flight=flight;o.flightBodies=copies
 reset()
 return {step,pose,cue,reset,clear,worldP,dispose}
}
