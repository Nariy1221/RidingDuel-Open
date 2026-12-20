import {castRelease} from '../racing/beats.mjs'
import {equipTrap,shift,shatter} from './card-motion.js'
import {poseTime} from './strike.js'
import {passage} from './passage.js'
import {projection,ease} from './project.js'
import {printMap} from './print-map.js'
import * as T from 'three'
import {animatedActor} from './actor.js'
import {redGate} from './red-gate.js'
import {monster} from './monster.js'
import {deck,attackAt} from '../engine/field.mjs'
// One continuous size curve for all five stations, including temporary buffs.
function spanFor(atk){
 const a=Math.max(0,atk)
 return a<=3000 ? .52+2.55*(a/3000)**1.58:3.07+1.2*(1-Math.exp(-(a-3000)/1200))
}
function label(){
 const c=document.createElement('canvas');c.width=384;c.height=90
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const b=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthTest:false,depthWrite:false}))
 b.scale.set(2.2,.516,1);b.renderOrder=4
 let previous
 b.update=(id,p,def,value,level=deck[id][3])=>{
  const key=[deck[id][0],p,def,value,level].join('|')
  if(key===previous)return
  previous=key
  const g=c.getContext('2d'),col=def?'#62c6ff':p?'#ffaa71':'#66ffea'
  g.clearRect(0,0,384,90);g.fillStyle='#041128ed';g.fillRect(0,0,384,90);g.fillStyle=col;g.fillRect(0,0,8,90)
  g.font='bold 37px Microsoft YaHei';g.fillStyle='white';g.fillText(deck[id][0],17,level?39:57,187)
  if(level){
   g.font='bold 32px Arial';g.fillStyle='#ffce48';g.fillText('★ '+level,17,77)
   g.fillStyle='#ffd451';for(let j=0;j<Math.min(12,level);j++)g.fillRect(92+j*9,57,6,16)
  }
  g.fillStyle=col;g.font='bold 40px Arial';g.fillText((def?'守 ':'攻 ')+value,221,59,151)
  map.needsUpdate=true
 }
 b.dispose=()=>{map.dispose();b.material.dispose();b.removeFromParent()}
 return b
}
const top=new T.PlaneGeometry(1,1.43)
function card(draw,texture){
 const b=new T.Group()
 for(const [id,r] of [[-1,0],[8,Math.PI]]){
  const face=new T.Mesh(top,new T.MeshBasicMaterial({map:texture(id,draw)}));face.rotation.x=r;b.add(face)
 }
 b.draw=draw;equipTrap(b)
 let disposed=false
 b.dispose=()=>{
  if(disposed)return
  disposed=true
  b.traverse(m=>{if(m.material)m.material.dispose()})
  b.removeFromParent()
 }
 return b
}
const MAX_OFF_FIELD=16
const MAX_FACES=64
export function formation(scene){
 const cards=new T.Group();scene.add(cards)
 const cache=new Map()
 const faces=new Map()
 let disposedObjects=0
 const _rackOut=new T.Vector3()
 const _fxOrigin=new T.Vector3()
 const releasePoint=(b,p,s)=>b.localToWorld(_fxOrigin.set(...((p^(s.seat||0))?[.92,2.33,.43]:[1.04,1.57,.11])))
 function texture(id,draw){
  if(!faces.has(id)){
   const map=printMap(draw(id));map.colorSpace=T.SRGBColorSpace;faces.set(id,map)
  }else{
   const map=faces.get(id);faces.delete(id);faces.set(id,map)
  }
  return faces.get(id)
 }
 let events=[]
 function pruneCache(maxOffField){
  const live=new Set(cards.children)
  for(const e of events)if(e.o)live.add(e.o)
  let offField=0
  for(const o of cache.values())if(!live.has(o))offField++
  if(offField>maxOffField){
   for(const [k,o] of cache){
    if(offField<=maxOffField)break
    if(live.has(o))continue
    o.dispose?.()
    cache.delete(k)
    offField--
    disposedObjects++
   }
  }
  if(faces.size>MAX_FACES){
   const usedMaps=new Set()
   for(const o of cache.values()){
    o.traverse(m=>{if(m.material?.map)usedMaps.add(m.material.map)})
   }
   for(const [id,map] of faces){
    if(faces.size<=MAX_FACES)break
    if(usedMaps.has(map))continue
    map.dispose()
    faces.delete(id)
   }
  }
 }
 function showCards(state,draw){
  if(state.phase==='ready'){
   for(const e of events){e.portal?.dispose();e.fx?.dispose();e.breakup?.dispose();if(e.type==='exit')scene.remove(e.o)}
   events=[]
  }
  const cast=state.cast,previous=new Set(cards.children)
  function add(o,p,i,id,type,delay,len,def=false){
   const sync=!!cast?.sync&&cast.p===p&&cast.i===i
   const rise=type==='in'&&sync&&o?.actor?.red
   const portal=type==='in'&&i<5?(rise?redGate(scene):passage(scene,id,sync,def,state.syncCounts)):null
   const start=rise?1.39:sync?1.74:.88
   if(portal&&o.actor)len=start+(o.actor.clips.enter.length+16)/30
   const fx=type==='exit'||sync&&i<5?null:projection(scene,draw,id,i>=5&&id===8,false,def,type==='exit')
   const source=sync&&portal?events.find(e=>e.p===p&&e.type==='exit'&&e.id!==0)?.o.position.clone():null
   events.push({o,p,i,id,type,age:-delay,len,portal,sync,fx,source,start,rise,started:sync?performance.now()+delay*1000:null})
  }
  for(const o of previous){
   const {p,i,id}=o.userData
   if(o.actor&&state.fields[p][i]!==id){
    // A material, tribute or chain may remove the card while its pose is still playing.
    events=events.filter(e=>{
     if(e.o!==o||e.type==='exit')return true
     e.portal?.dispose();e.fx?.dispose()
     return false
    })
    o.visible=true
   }
   if(state.phase!=='ready'&&state.fields[p][i]!==id){
    const reason=state.departures.get(10*p+i)
    if(state.models&&i<5&&id===5&&state.fields[p][i]!=null)continue
    if(reason==='resolved')continue
    const absorb=reason==='material'
    add(o,p,i,id,'exit',0,absorb?.68:i<5?.91:1.18)
    if(!absorb)events.at(-1).breakup=shatter(scene,texture(i<5?id:(o.face??-1),draw),i<5)
    events.at(-1).onBreak=reason==='destroy'?state.onBreak:null
    o.userData.absorb=absorb
    if(i<5)scene.add(o)
   }
  }
  state.departures.clear()
  cards.clear()
  state.fields.forEach((row,p)=>row.forEach((id,i)=>{
   if(id==null)return
   const data=i<5&&id!==5?state.actors?.[id]:null
   const key=p+'-'+i+'-'+id+(data?'-actor':''),def=state.def[p].has(i)
   if(!cache.has(key)){
    const obj=data?animatedActor(data):i<5?monster(state.models?.[id]??id):card(draw,texture)
    if(i<5){obj.tag=label();obj.add(obj.tag)}
    else if(!state.models)obj.children[0].material.color.setHex(p?0xffbb8a:0x8eefff)
    cache.set(key,obj)
   }else{
    const hit=cache.get(key);cache.delete(key);cache.set(key,hit)
   }
   const o=cache.get(key)
   if(i<5&&previous.has(o)&&def!==o.userData.def){
    events.push({type:'shift',o,p,i,id,age:0,len:1,fx:shift(scene,o,texture(id,draw),def)})
   }
   o.userData={p,i,id,def}
   if(i<5){
    o.status(p,def)
    if(!previous.has(o)){o.anchor=null;o.currentSpan=null;o.children[2].scale.setScalar(1)}
    o.tag.update(id,p,def,state.values?.[p][i]??(def?deck[id][2]:attackAt(state,p,i)),state.levels?.[p][i])
   }
   cards.add(o)
   if(!previous.has(o)&&cast&&!cast.spell&&!(i>=5&&state.revealed?.[p]?.[i]!=null)){
    const primary=i===cast.i&&p===cast.p
    add(o,p,i,id,'in',primary||i>=5?0:.27,i<5?(cast.sync?3.26:primary?2.02:1.75):1.1,def)
   }
  }))
  pruneCache(state.phase==='ready'?0:MAX_OFF_FIELD)
 }
 // Keep bulky monsters out of the narrow gap between bikes.
 const stations=[[3.65,1.78,-1.5],[.96,4.85,-.36],[-1.24,3.15,-7.9],[-1.49,2.08,-1.1],[1.14,1.96,2.97]]
 const escorts=[[3.15,4.16,-.5],[3.23,.97,-4.55],[-1.12,2.36,-8.85],[-1.6,1.88,-1.23],[1.14,1.96,2.97]]
 const isDragon=(id,s)=>id===3||id===4||s.actors?.[id]?.span>=6
 function rack(me,foe,s,p,i){
  const sign=(p^(s.seat||0))?1:-1
  const b=p?foe:me,other=p?me:foe
  const j=i-5
  if(s.seat!=null){
   const gap=Math.abs(b.position.z-other.position.z)
   const center=T.MathUtils.lerp(s.mid+sign*3.51,b.position.x,T.MathUtils.smoothstep(gap,3,10))
   return _rackOut.set(center+sign*1.2*(j-2),.42,b.position.z+3.78-.28*Math.abs(j-2))
  }
  const rear=Math.max(b.position.z,other.position.z)
  return _rackOut.set(s.mid+sign*(1.11+1.2*j),.42,rear+4.09-.28*Math.abs(j-2)+.10*(b.position.z-rear))
 }
 function ride(me,foe,t,s,dt){
  const teams=s.fields.map(row=>row.slice(0,5).map((id,i)=>({id,i})).filter(c=>c.id!=null)
   .sort((a,b)=>deck[b.id][1]-deck[a.id][1]||a.i-b.i))
  const spread=teams.some(team=>team.length>=2)
  const loaded=Math.max(...s.fields.map(row=>row.slice(5).filter(id=>id!=null).length))
  const aces=teams.map(team=>team.some(c=>isDragon(c.id,s)))
  const flight=aces.some(Boolean)
  const count=Math.max(...teams.map(team=>team.length))
  s.flight=T.MathUtils.damp(s.flight??0,flight?1:0,4,dt)
  s.rackMix=T.MathUtils.damp(s.rackMix??0,Math.min(1,loaded*.22),5,dt)
  const mid=s.seat==null?(me.position.x+foe.position.x)*.5:T.MathUtils.lerp((me.position.x+foe.position.x)*.5,me.position.x,T.MathUtils.smoothstep(Math.abs(foe.position.z),4,12))
  s.wide=T.MathUtils.damp(s.wide??0,flight||spread||loaded?1:0,4,dt)
  s.mid=mid


  for(const o of cards.children){
   const {p,i,def,id}=o.userData,b=p?foe:me
   const h=Math.sin(t*2.6+i)*.067
   o.visible=true
   if(i<5){
    const moving=events.some(e=>e.p===p&&e.type!=='exit'&&e.age>.44&&e.age<1.12)
    const changing=events.find(e=>e.o===o&&e.type==='shift')
    const blend=changing?ease((changing.age+dt-.18)/.49):1
    const guard=def?blend:1-blend
    o.guard=guard
    if(changing)o.status(p,def,guard)
    o.tag.visible=!moving&&!changing&&s.flip?.p!==p;o.fade(1);o.children[1].visible=true;o.children[2].visible=guard>0
   }
   const active=s.action===10*p+i
   const k=active?poseTime(s.strike,s.attackTime):0
   if(i<5){
    const density=spread?1:1.42
    const rank=teams[p].findIndex(c=>c.i===i)
    const ace=isDragon(id,s)&&rank===0
    const [lateral,base,forward]=(aces[p]?escorts:stations)[rank]
    const power=spanFor(attackAt(s,p,i))
    // Give the lead dragon a taller flight path and keep attack buffs visible.
    const heroScale=(count<=1?2.07:1.91)*(id===4?.90:1)
    const target=o.actor?.span??(ace?power*heroScale:power*density)
    o.currentSpan=T.MathUtils.damp(o.currentSpan??target,target,7,dt)
    const roof=s.wiiRoof||0
    let scale=o.currentSpan/o.span*(1-roof*.35)
    if(roof>0&&o.height>0)scale=Math.min(scale,(s.wiiHeight-1.28)/o.height)
    const dragon=active&&s.strike.dragon
    const jump=Math.sin(k*Math.PI)
    const opponent=p?me:foe
    const sign=(p^(s.seat||0))?1:-1
    const lane=b.position.x+sign*(spread||ace?lateral:2.35)
    const wantedX=ace?T.MathUtils.lerp(mid+sign*(spread?6.26:6.14),b.position.x+sign*2.9,s.seat==null?0:T.MathUtils.smoothstep(Math.abs(foe.position.z),4,12)):T.MathUtils.clamp(lane,-7.5,7.5)
    const wantedY=o.actor?Math.max(.52+o.actor.lift,spread?base*.72:0):ace?(spread?base:2.84)-.2*o.guard:spread?base-.17*o.guard:1.45-.38*o.guard
    const wantedZ=o.actor?Math.min(forward,-1.6)-Math.min(3.6,target*.4):spread?forward:-.48
    const anchor=o.anchor??=new T.Vector3(wantedX,wantedY,wantedZ)
    anchor.x=T.MathUtils.damp(anchor.x,wantedX,6,dt)
    anchor.y=T.MathUtils.damp(anchor.y,wantedY,6,dt)
    anchor.z=T.MathUtils.damp(anchor.z,wantedZ,6,dt)
    o.position.set(anchor.x,anchor.y+h+jump*.26,b.position.z+anchor.z+Math.tanh((opponent.position.z-b.position.z)*.55)*jump*(dragon?.45:1.2))
    o.followX=o.position.x-b.position.x;o.followZ=o.position.z-b.position.z
    const near=Math.min(Math.hypot(opponent.position.x-o.position.x,opponent.position.z-o.position.z),Math.hypot(o.followX,o.followZ))
    if(!spread||rank===0)o.position.y+=2*(1-T.MathUtils.smoothstep(near,1.3,2.3))
    if(roof>0){
     o.position.x=T.MathUtils.lerp(o.position.x,T.MathUtils.clamp(o.position.x,-5.35,5.35),roof)
     o.position.y=Math.min(o.position.y,Math.max(.85,s.wiiHeight-.43-o.height*scale))
    }
    o.rotation.set(0,Math.PI,b.rotation.z*.28)
    if(dragon){
     const tuck=ease(k/.19)*(1-ease((k-s.strike.key+.09)/.1))
     o.position.y-=tuck*Math.max(0,o.height*scale*.6-1)
    }
    o.scale.setScalar(scale)
    o.tag.position.set(0,(o.actor?-.52:-.24)/scale,0);o.tag.scale.set(2.34,.55,1).multiplyScalar((spread?.83+(-forward)*.047:(p?1.32:1))/scale)
    if(o.actor){
     const entering=events.find(e=>e.o===o&&e.type==='in')
     if(entering&&active)entering.cancelled=true
     if(!entering||active)o.pose(t+i*.63,active?k:null)
     o.children[2].visible=o.guard>0&&s.strike?.blocked&&s.target===10*p+i&&Math.abs(s.attackTime-s.strike.impact)<.36
     o.children[2].material.opacity=.24
    }else if(!events.some(e=>e.o===o&&e.type==='in'))o.pose(t+i*.63,active?k:null)
   }else{
    const turning=s.flip?.p===p&&s.flip.i===i
    if(turning){
     if(s.flip.age>=.04&&s.flip.onTurn){s.flip.onTurn();s.flip.onTurn=null}
     if(s.flip.age>=.59&&s.flip.onLight){s.flip.onLight();s.flip.onLight=null}
    }
    const face=turning?s.flip.face:s.revealed?.[p]?.[i]
    if(s.models&&face==null&&o.face!==-1){
     o.face=-1
     o.children[1].material.map=texture(-1,o.draw)
    }
    if(face!=null&&face>=0&&o.face!==face){
     o.face=face
     o.children[1].material.map=texture(face,o.draw)
    }
    const age=turning?s.flip.age:face!=null?1.6:0
    const home=rack(me,foe,s,p,i)
    o.turn(age,home.x,home.y+h*.42,home.z,b.rotation.z*.18,.91)
    if(s.cast?.spell&&s.cast.p===p&&s.cast.i===i){
     const air=T.MathUtils.clamp((s.cast.age-castRelease)/.37,0,1)
     o.visible=air>0
     if(air===1&&s.cast.onLight){s.cast.onLight();s.cast.onLight=null}
     if(air<1){
      // Interpolate from the rider to this frame's final upright pose.
      const rest=(1-air)**2
      o.position.lerp(releasePoint(b,p,s),rest)
      o.position.y+=Math.sin(Math.PI*air)*.54
      o.scale.multiplyScalar(1-.83*rest)
      o.rotation.z+=.55*rest
     }
    }
   }
  }
  // Aim after both formations have moved. Unwrap through +/- pi during passes.
  if(s.action>=0&&s.strike){
   const find=slot=>cards.children.find(o=>10*o.userData.p+o.userData.i===slot)
   const from=find(s.action),d=s.strike
   if(from){
    const target=find(s.target)??(s.action<10?foe:me)
    const dx=target.position.x-from.position.x,dz=target.position.z-from.position.z
    if(!d.hit&&(dx*dx+dz*dz)>.001){
     const a=Math.atan2(-dx,-dz)
     const prev=d.turn??a
     d.turn=prev+Math.atan2(Math.sin(a-prev),Math.cos(a-prev))
    }
    const weight=ease(s.attackTime/(d.launch*.78))*(1-ease((s.attackTime-d.impact)/.64))
    from.rotation.y+=(d.turn??0)*weight
   }
  }
  for(const e of events){
   const {p,i,id,o,type,len}=e,b=p?foe:me
   // Match the wall clock used by presentation even if the riding timestep is clamped.
   e.age=e.started!=null?Math.max(e.age,(performance.now()-e.started)/1000):e.age+dt
   const a=e.age
   if(e.breakup&&e.onBreak&&e.age>=len*.4){e.onBreak();e.onBreak=null}
   if(e.cancelled){
    e.age=len
   }else if(type==='shift'){
    const k=Math.min(1,a/len)
    const guard=e.fx.run(k)
    o.children[2].material.opacity=guard*.24+Math.sin(k*Math.PI)*.35
    o.children[2].scale.setScalar(.7+.3*guard+.24*Math.sin(k*Math.PI))
    if(k===1){o.status(p,o.userData.def);o.children[2].scale.setScalar(1)}
   }else if(type==='exit'&&i>=5){
    const origin=rack(me,foe,s,p,i)
    e.breakup.run(origin,Math.min(1,a/len),p?1.23:1)
   }else if(type==='exit'){
    const k=Math.min(1,a/len),absorb=o.userData.absorb
    o.tag.visible=false
    o.position.x=b.position.x+o.followX
    o.position.z=b.position.z+o.followZ
    o.pose(t,absorb?null:k,absorb?null:'Death')
    o.fade(1-ease((k-.44)/.56),k*.88)
    if(absorb){o.position.y+=dt*1.5;o.scale.multiplyScalar(Math.exp(-dt*4))}
    e.breakup?.run(o.position,k,p?1.24:1)
   }else{
    const origin=releasePoint(b,p,s)
    const air=Math.max(0,Math.min(1,(a-castRelease)/.37))
    const u=Math.max(0,Math.min(1,(a-.88)/Math.max(.2,(o?.actor?2.02:len)-.88)))
    e.fx?.run(o.position,u,origin,air)
    if(o&&i>=5){o.visible=air>=1;e.fx.finish(air,p)}
    if(o?.actor){
     const elapsed=a-e.start
     o.visible=elapsed>=0
     o.tag.visible=elapsed>.54
     if(elapsed>=0){
      const blend=o.pose(t+i*.63,elapsed,'Summon')
      o.position.y+=(1-blend)*Math.max(0,.07-o.actor.low*o.scale.x-o.position.y)
      o.fade(ease(elapsed/.17),.68*(1-ease(elapsed/.48)))
     }
     if(a<=(e.sync?3.26:2.02))e.portal.run(o,a,e.source)
     if(!e.sync&&!e.sounded&&a>=.64){e.sounded=true;s.onRing?.(p,i)}
    }else if(o&&i<5){
     const start=e.sync?1.74:.88
     const v=T.MathUtils.clamp((a-start)/(len-start),0,1)
     o.visible=v>0;o.tag.visible=v>.88
     if(v>0){
      o.pose(t+i*.63,v,'Summon')
      o.fade(ease(v*6),.98*(1-ease(v*2.4)))
      
     }
     e.portal.run(o,a,e.source)
     if(!e.sync&&!e.sounded&&a>=.64){e.sounded=true;s.onRing?.(p,i)}
    }
   }
   if(a>=len){
    e.portal?.dispose();e.fx?.dispose();e.breakup?.dispose()
    if(type==='exit'&&i<5)scene.remove(o)
   }
  }
  const hadFinished=events.some(e=>e.age>=e.len)
  if(hadFinished){
   events=events.filter(e=>e.age<e.len)
   pruneCache(MAX_OFF_FIELD)
  }

 }
 function stats(){
  return {
   activeCards:cards.children.length,
   animatedCards:cards.children.filter(o=>o.actor).length,
   cachedObjects:cache.size,
   cachedFaces:faces.size,
   activeEvents:events.length,
   disposedObjects
  }
 }
 return {cards,showCards,ride,stats}
}
