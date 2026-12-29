import {makeFX} from './weapon.js'
import * as T from 'three'
const tones=[0xff595e,0xffc139,0x55ff98,0x8182ff,0x66deff]
const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
export function meteorEvent(s,e,seat,old){
 if(e.kind==='chain'&&e.code===24696097&&e.zone===4){
  s.starSource=e.slot===0||e.slot==null?{p:e.p,i:e.i}:null
  ;(s.cometCues??=new Map()).set(10*(e.p^seat)+e.i,['read','nullify','evade'][e.slot])
 }
 if(e.kind==='reveal'&&e.adjust&&s.starSource?.p===e.p){
  const {i}=s.starSource
  if(old?.sides?.[e.p]?.field?.[i]?.code===24696097){
   s.stars??={}
   s.stars[(e.p^seat)*10+i]={count:e.count,used:0}
  }
  s.starSource=null
 }
 if(!s.stars)return
 if(e.kind==='phase'&&e.phase===512){s.stars=null;return}
 const key=(e.p^seat)*10+e.i
 if(e.kind==='leave')delete s.stars[key]
 const grant=s.stars[key]
 if(grant&&['strike','block','standDown'].includes(e.kind)){
  grant.spent=grant.used
  if(e.kind!=='strike'&&grant.used>0&&grant.used<grant.count){
   grant.retiring={pilot:grant.used-1,start:performance.now()}
  }else delete grant.retiring
 }
 if(e.kind==='declare'&&!e.redirect&&s.stars[key])s.stars[key].used++
}
const V=(...xyz)=>new T.Vector3(...xyz)
const up=V(0,1,0),forward=V(0,0,1)
const lanes=[[-.24,.35],[.22,.31],[-.22,-.11],[.22,-.13],[0,.10]]
const flights=new WeakMap()

// The opening 49 frames are horizontal flight. Undo the baked approach
// heading and remove travel per frame, retaining the native wing motion.
export function flightFrames(actor){
 if(flights.has(actor))return flights.get(actor)
 const heading=-Math.atan2(38.02,202.29)
 const frames=actor.clips.enter.slice(0,49).map(frame=>{
  const q=frame[6],data=new Float32Array(q.length),v=V(),box=new T.Box3()
  for(let i=0;i<q.length;i+=3){
   v.set(q[i]*frame[3],q[i+1]*frame[4],q[i+2]*frame[5]).applyAxisAngle(up,heading)
   box.expandByPoint(v);v.toArray(data,i)
  }
  const mid=box.getCenter(V())
  for(let i=0;i<data.length;i+=3)v.fromArray(data,i).sub(mid).toArray(data,i)
  return data
 })
 flights.set(actor,frames)
 return frames
}

export function flightPath(origin,destination,i,u,returning,unit=1,smooth=true,center=origin,active=true){
   const goal=destination.clone().divideScalar(unit),home=center.clone().divideScalar(unit),start=origin.clone().divideScalar(unit)
   const main=i===4,x=lanes[i][0],run=active?S(main?.135:.24,main?.315:.56,u):0
   const dir=goal.clone().sub(home).normalize()
   const wake=[]
   const contact=goal.clone().addScaledVector(dir,-.435).add(V(.022,.087,0))
   const position=start.clone().lerp(contact,run)
   position.y+=Math.sin(Math.PI*run)*(.10+.04*(i%2))
   position.x+=Math.sin(Math.PI*run)*x*.6
   if(smooth&&main){
    position.x-=.145*Math.sin(Math.PI*run)
    position.y+=.085*Math.sin(2*Math.PI*run)
   }
   const q=new T.Quaternion().setFromUnitVectors(forward,goal.clone().sub(start).normalize())
   q.multiply(new T.Quaternion().setFromEuler(new T.Euler(-.08,.09,(x*1.33+.19*Math.sin(u*19+i))*(1-run))))
   const trail=dir.clone()
   if(returning>0){
    // Closed pitch turn in the vertical plane, with the two lower tangents separated by the attack distance.
    const path=r=>{
     const theta=r*Math.PI*2,arc=.5-.5*Math.cos(theta),k=S(.195,.805,r)
     const p=contact.clone().lerp(start,k)
     p.z+=.355*Math.sin(theta)
     p.y+=arc*(1.01+.14*Math.max(-1,Math.min(1,contact.z)))
     p.x+=(smooth?.43:.31)*arc+.115*Math.sin(theta)
     return p
    }
    const r=returning+(1-returning)*S(smooth?.78:.84,1,returning)
    position.copy(path(r))
    trail.copy(path(r+.001)).sub(path(r-.001)).normalize()
    const pitch=Math.atan2(trail.y,trail.z)
    const turn=new T.Quaternion().setFromEuler(new T.Euler(-pitch-.055,Math.asin(trail.x)*.65,-.35*Math.sin(r*2*Math.PI),'YXZ'))
    q.slerp(turn,S(0,.082,r))
    if(r>.88)q.slerp(new T.Quaternion(),S(.88,1,r))
    for(let j=0;j<13;j++){
     const a0=r-.009*j,a1=Math.max(0,a0-.009)
     if(a0<=0)break
     wake.push([path(a0),path(a1),.011*(1-j/14),0x8cecff,.68*(1-j/13)*(1-S(.81,1,r))])
    }
   }
   return {pos:position.multiplyScalar(unit),q,run,trail,wake}
}

export function meteorFlight(parent){
 const mesh=parent.children[0].children[0],geo=mesh.geometry
 const flight=flightFrames(parent.actor),ids=[...new Set(geo.index.array)],temp=V(),next=V()
 const root=new T.Group()
 parent.add(root)
 const copies=tones.map((c,i)=>{
  const mat=new T.MeshBasicMaterial({map:mesh.material.map,side:T.DoubleSide,alphaTest:.18,transparent:true,depthWrite:true})
  const body=new T.Mesh(geo.clone(),mat)
  body.frustumCulled=false;body.renderOrder=2;body.name=i===4?'meteor-body':'meteor-echo';root.add(body)
  return {body,mat,fx:makeFX(root,c),color:new T.Color(c)}
 })
 const home=V(0,.32,.02)
 const lane=lanes
 function clear(){root.visible=false;mesh.visible=true}
 function draw(u,goal,pilot=4,count=1,smooth=true,formed=false,opening=1,fade=1){
  root.visible=true;mesh.visible=false
  const idle=geo.attributes.position.array
  const a={goal,pilot,count,formed,group:parent}
  const solo=(a.pilot??4)===4,form=a.formed?(solo?1-S(.875,1,u):1):smooth?S(0,.118,u)*(1-S(.875,1,u)):S(0,solo?.08:.14,u)*(1-S(solo?.895:.87,1,u))
  const floor=-a.group.position.y/a.group.scale.x

  for(let i=0;i<5;i++){
   const {body,mat,fx,color}=copies[i],main=i===4,c=tones[i],active=i===(a.pilot??4),delta=active?u-(main?.315:.56):-1
   const unfold=main?1:S(.08*i,.68+.08*i,opening)
   const alpha=main?1:i<(a.pilot??4)||i>=(a.count??1)-1?0:unfold*(active?fade:1)*(1-S(.002,.08,delta))
   body.visible=alpha>.001;fx.clear()
   if(!body.visible)continue
   const [x,y]=lane[i],run=S(main?-.18:-.32,0,delta),returning=main?T.MathUtils.clamp((delta-.015)/.58,0,1):0
   const drive=run*(1-returning)
   const start=home.clone().addScaledVector(V(x,y,(main?0:i%2?-.31:.26)+.036*Math.sin(18*u+i)),unfold)
   const {pos:position,q,trail,wake}=flightPath(start,goal,i,u,returning,1,smooth,home,active)
   for(const ray of wake)fx.ray(...ray)
   const phase=2+44*(.5+.5*Math.sin(9*u+i)),f=Math.floor(phase),blend=phase-f
   const attr=body.geometry.attributes.position,scale=main?1:unfold*(.60+.4*drive)
   let min=Infinity
   for(const j of ids){
    const h=3*j
    temp.fromArray(flight[f],h).lerp(next.fromArray(flight[f+1],h),blend).applyQuaternion(q).multiplyScalar(scale).add(position)
    if(main&&form<1)temp.lerp(next.fromArray(idle,h),1-form)
    attr.setXYZ(j,temp.x,temp.y,temp.z)
    min=Math.min(min,temp.y)
   }
   body.position.y=Math.max(0,floor-min)
   attr.needsUpdate=true
   mat.opacity=main?1:alpha*.9
   mat.color.set(0xffffff).lerp(color,main?.34*form:.95).multiplyScalar(main?1+form*.24:1.48)
   const power=alpha*form
   const nose=position.clone().add(V(-.02,-.09,.43).applyQuaternion(q).multiplyScalar(scale))
   nose.y+=body.position.y
   fx.glow(nose,.043,power*(.29+drive))
   for(const side of [-1,1]){
    const wing=position.clone().add(V(.35*side,.14,.08).applyQuaternion(q).multiplyScalar(scale))
    wing.y+=body.position.y
    const length=returning?.29:.16+.9*Math.sin(Math.PI*drive)+.15*drive
    for(let j=0;j<3;j++){
     const p=wing.clone().addScaledVector(trail,-length*j/3)
     fx.ray(p,wing.clone().addScaledVector(trail,-length*(j+1)/3),(.009-j*.0025)*(1+drive),c,power*(.7-.18*j))
    }
   }
   if(active&&!a.goal)fx.burst(goal,delta/.07)
  }
 }
 return {clear,draw,bodies:copies.map(x=>x.body),dispose(){
  for(const {body,mat,fx} of copies){body.geometry.dispose();mat.dispose();fx.dispose()}
  root.removeFromParent()
 }}
}

export function meteorEchoes(){
 return (cards,s,t,me,foe)=>{
  if(s.phase==='ready'||s.fall)return
  for(const o of cards.children){
   if(!o.flight||o.entering)continue
   const key=o.userData.p*10+o.userData.i
   if(s.strike?.partners&&s.action===key)continue
   const grant=s.stars?.[key],d=s.action===key&&s.strike?.flightGoal?s.strike:null
   if(grant?.revealing)continue
   const count=grant?.count??1,spent=grant?.spent??0
   if(!d&&(count<=1||spent>=count||s.target===key&&s.action>=0))continue
   const retire=!d&&grant?.retiring
   const fade=retire?1-S(0,460,performance.now()-retire.start):1
   const pilot=retire&&fade>0?retire.pilot:d?.echo??(d?4:spent<count-1?spent:4)
   const age=d?s.attackTime-d.impact:0,landing=pilot===4?.315:.56
   const u=d&&!grant&&!o.comet?T.MathUtils.clamp(landing+age/2.86,0,1):d?Math.min(1,landing*(1+Math.min(0,age)/d.impact)+Math.max(0,age)*(1-landing)/(pilot===4?2.74:.99)):0
   const target=d?.flightGoal??(key<10?foe:me).position.clone().add(V(0,1.16,0))
   const local=o.worldToLocal(target.clone())
   if(d&&(grant||o.comet)&&age>=0)d.returnGoal??=local
   const opening=!d?s.cues?.find(x=>x.key===key&&x.kind==='copies')?.age:undefined
   o.flight(u,d?.returnGoal??local,pilot,count,true,count>1,opening,fade)
   o.tag.visible=false
  }
 }
}
