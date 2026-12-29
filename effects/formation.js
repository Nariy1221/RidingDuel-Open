import {escortHeight,escortLane} from './visual-rail.js'
import {roadSpace,groundAnchor} from './road-space.js'
import {projectBody} from './body-anchor.js'
import {groupView} from '../racing/rider-view.js'
import {relay921} from './quasar921.js'
import {vortex919} from './nova919.js'
import {clearBikes915} from './runner915.js'
import {constellation} from './constellation.js'
import {bodySize} from './procession.js'
import {battleWindow} from '../client/window70.js'
import {updateCrossing} from './crossing.js'
import {backlight} from './backlight70.js'
import {fitFlight} from './cruise-body.js'
import {flightEntry,flightEntryHeight,respectFlightFloor,ENTRY_MARGIN} from './entry-floor.js'
import {plan70,align70} from './escort70.js'
import {order58} from './procession.js'
import {measure,cruise} from './cruise.js'
import {lighting,basicFinish} from './environment.js'
import {effectLayer} from './event-layer.js'
import {departure,fragments} from './departure.js'
import {meteorEchoes} from './meteor.js'
import {combat} from './combat.js'
import {accompany,riderDynamics} from './escort.js'
import {castRelease} from '../racing/beats.mjs'
import {equipTrap,shift,shatter} from './card-motion.js'
import {poseTime} from './strike.js'
import {passage,gateLift} from './passage.js'
import {projection,ease} from './project.js'
import {printMap} from './print-map.js'
import * as T from 'three'
import {tiers,fullField,fitSlot,placeLabels} from './tiers.js'
import {placeField,watchField} from './field-actor.js'
import {entryCamera} from './entry-camera.js'
import {tempo,entrance,destructionMs} from '../racing/tempo.mjs'
import {bindMotion,flightInput} from './actor-motion.js'
import {animatedActor} from './actor.js'
import {profile,styles} from './profiles.js'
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
import {stock864} from '../racing/card-light.js'
import {active858} from '../racing/art-style.js'
const border858=new T.PlaneGeometry(1.044,1.474),shade858=new T.PlaneGeometry(1.08,1.52)
const top=new T.PlaneGeometry(1,1.43)
const rackScale70=.86
// Reserve the longer tail on both bikes, plus space for the hinged edge
// to swing past vertical. Stagger the centre behind the tyre in chase view.
const sideBack70=2.14+.60+top.parameters.height*rackScale70/2
const centerBack70=sideBack70+.82
function card(draw,texture){
 const b=new T.Group()
 for(const [id,r] of [[-1,0],[8,Math.PI]]){
  const face=new T.Mesh(top,new T.MeshBasicMaterial({map:texture(id,draw)}));stock864(face.material);face.rotation.x=r;b.add(face)
 }
 b.draw=draw;equipTrap(b)
 const frame=new T.Mesh(border858,new T.MeshBasicMaterial({color:0x91c3d9,transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide}))
 const base=new T.Mesh(shade858,new T.MeshBasicMaterial({color:0x071222,transparent:true,opacity:.48,depthWrite:false,side:T.DoubleSide}))
 frame.position.z=-.008;base.position.set(.018,-.034,-.022);b.add(base,frame)
 b.shadow858=base
 const turn=b.turn;b.turn=(...args)=>{turn(...args);frame.visible=base.visible=active858()&&args[0]<=0}
 frame.visible=base.visible=false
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
import {makeStage} from './sync20.js'
// Follow the moving escort heading across Euler wraps. Only this entry owns
// the unwrapped target; never integrate the blended result or the clip's spin.
function entryYaw(event,target,mix){
 if(mix<=0||mix>=1){
  delete event.entryHeading
  return mix<=0?Math.PI:target
 }
 const prev=event.entryHeading?.angle??Math.PI
 const delta=target-prev
 let step=Math.atan2(Math.sin(delta),Math.cos(delta))
 if(Math.abs(Math.abs(step)-Math.PI)<1e-10)step=(event.entryHeading?.sign??1)*Math.PI
 event.entryHeading={angle:prev+step,sign:Math.sign(step)||event.entryHeading?.sign||1}
 return T.MathUtils.lerp(Math.PI,event.entryHeading.angle,mix)
}

export function formation(scene,renderer){
 const primed=new WeakSet()
 let poseFrame=0
 const idlePoses=new WeakMap()
 const theatre=makeStage(scene)
 const lights=lighting(scene,renderer)
 const gray=new T.Color(.36,.39,.45)
 const layer=effectLayer(scene)
 const echoes=meteorEchoes(scene)
 const aperture=battleWindow()
 const clash=combat(scene)
 const followEntry=entryCamera(scene)
 const cards=new T.Group();scene.add(cards)
 if(typeof RD_LAB!=='undefined'&&RD_LAB&&location.pathname==='/dev')window.__labView={scene,cards}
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
 // Snapshot the rendered exits, not the engine's target list or a tempo
 // estimate. A later batch cannot extend an already acquired wait.
 function waitForDestruction(){
  const batch=events.filter(e=>e.type==='exit'&&e.reason==='destroy')
  return completion(batch)
 }
 function waitForEntries(matches){
  return completion(events.filter(e=>e.protectEntry&&matches(e.p,e.i)))
 }
 function completion(batch){
  if(!batch.length)return
  const waits=batch.map(e=>e.finished??=new Promise(done=>{e.finish=done}))
  return Promise.all(waits).then(()=>{})
 }
 function retireMotion(e){
  e.portal?.dispose();e.fx?.dispose();e.breakup?.dispose()
  e.finish?.()
 }
 function retireExit(e){
  e.fx?.dispose();e.breakup?.dispose()
  if(e.i<5)scene.remove(e.o)
  e.finish?.()
 }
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
   for(const e of events)if(e.fx?.cardMap)usedMaps.add(e.fx.cardMap)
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
  state.waitForEntries=waitForEntries
  state.waitForDestruction=waitForDestruction
  if(state.phase==='ready'){
   theatre.reset()
   state.scarCues?.clear();state.speedCues?.clear();state.tunerCues?.clear();state.riseCues?.clear();state.resCues?.clear();state.resLinks?.clear();state.formulaCues?.clear();state.formulaLinks?.clear();state.junkGains?.clear();state.qCues?.clear();state.qLinks?.clear();state.redSkills?.clear();state.redLinks?.clear();state.cometCues?.clear();state.dustStart?.clear();for(const o of cache.values())o.dust?.reset()
   state.novaSkills?.clear();state.novaLinks?.clear()
   echoes(cards,state,0)
   for(const e of events){if(e.type==='exit')retireExit(e);else retireMotion(e)}
   events=[]
  }
  const cast=state.cast,previous=new Set(cards.children)
  function add(o,p,i,id,type,delay,len,def=false,arrival=type==='in'?state.arrivals?.get(p*10+i):null){
   if(type==='in'&&o?.fixed){
    events.push({o,p,i,id,type:'descend',age:-delay,len:2})
    return
   }

   const sync=arrival?.sync??(!!cast?.sync&&cast.p===p&&cast.i===i)
   const rise=type==='in'&&sync&&o?.actor?.red
   if(type==='in'&&o?.actor?.token930){
    events.push({o,p,i,id,type,age:-delay,len:.43,start:0,shadow930:true,started:performance.now()+delay*1000})
    return
   }
   if(arrival?.quasarSpawn&&o?.comet&&type==='in'){
    events.push({o,p,i,id,type,age:-delay,len:state.tempo==='fast'?1.41:2.18,start:0,relay921:true,fx:relay921(scene),started:performance.now()+delay*1000})
    return
   }
   if(arrival?.novaBack919&&o?.actor?.code===97489701&&type==='in'){
    events.push({o,p,i,id,type,age:-delay,len:state.tempo==='fast'?1.24:2.18,start:0,back919:true,fx:vortex919(scene),started:performance.now()+delay*1000})
    return
   }
   if(type==='in'&&((arrival?.returned&&[3429238,40939228].includes(o?.actor?.code))||(arrival?.revived&&[23693634,61257789].includes(o?.actor?.code)))&&o.perform983?.spec.majestic){
    events.push({o,p,i,id,type,age:-delay,len:1.6,start:0,back1028:true,started:performance.now()+delay*1000})
    return
   }
   if(arrival?.meteorBack&&o?.comet){
    events.push({o,p,i,id,type,age:-delay,len:2.12,start:0,back913:true,started:performance.now()+delay*1000})
    return
   }
   if(arrival?.starBack&&o?.dust){
    const duration=state.tempo==='fast'?1.65:2.62
    events.push({o,p,i,id,type,age:-delay,len:duration,start:0,back910:true,started:performance.now()+delay*1000})
    return
   }
   const portal=!o?.nova&&type==='in'&&i<5?(rise?redGate(scene):passage(scene,id,sync,def,arrival?.counts??state.syncCounts,state.tempo)):null
   const plan=arrival?.plan??entrance(state.tempo,sync,rise)
   const rate=portal?plan.rate:1,start=plan.start
   if(portal)len=(sync?3.26:len)*rate
   if(type==='exit'&&i<5)len*=tempo(state.tempo).release
   const meta=o.actor?.entry
   const tailScale=state.tempo==='full'?1.24:state.tempo==='fast'?.73:1
   const tail=!meta?16/30:rise?meta.tail*tailScale:Math.max(.62,meta.tail*tailScale,Math.min(1.6,meta.floor*.19))
   const playback=o.actor?.junk930?(state.tempo==='fast'?2.15:state.tempo==='full'?1:1.62):1
   if(portal&&o.actor){
    len=start+((o.perform983?.spec.majestic?o.perform983.spec.intro:o.actor.clips.enter.length/30)+tail)/playback+(def?(state.tempo==='full'?.67:state.tempo==='fast'?.34:.53):0)
   }
   if(o?.nova&&type==='in'){
    len=arrival?.returned?2.48:4.27
    o.nova.start(arrival?.returned?'back':'summon',performance.now()/1000+delay)
   }
   const fx=o?.nova||type==='exit'||sync&&i<5?null:projection(scene,draw,id,i>=5&&id===8,false,def,false,i<5,texture)
   const source=sync&&portal?events.filter(e=>e.p===p&&e.type==='exit'&&e.o.userData.absorb).map(e=>e.o.position.clone()):null
   const item={o,p,i,id,type,age:-delay,len,portal,sync,fx,source,start,rate,rise,tail,playback,after:plan.after,started:portal?performance.now()+delay*1000:null}
   // Ticketed arrivals already have a separate release owner.
   if(type==='in'&&!arrival?.ticket&&(portal&&o.actor||o.nova))item.protectEntry=true
   events.push(item)
   if(sync&&portal&&plan.stage20){
    item.stage20=plan.stage20
    if(!o.actor)item.len=start+1.4
    if(theatre.begin(item,previous,state)){
     for(const exit of events)if(exit.type==='exit'&&exit.p===p&&exit.o.userData.absorb)exit.cover20=true
    }
   }
  }
  for(const o of previous){
   const {p,i,id}=o.userData
   if(state.fields[p][i]!==id||state.departures.has(10*p+i)){
    o.pendingEntry=null
    // A material, tribute or chain may remove the card while its pose is still playing.
    events=events.filter(e=>{
     if(e.o!==o||e.type==='exit')return true
     retireMotion(e)
     return false
    })
    o.visible=true
   }
   if(state.phase!=='ready'&&(state.fields[p][i]!==id||state.departures.has(10*p+i))){
    const reason=state.departures.get(10*p+i)
    for(const cue of state.cues??[])if(cue.key===10*p+i&&!cue.last){
     cue.last=o.position.clone();cue.last.y+=i<5?o.height*o.scale.y*.49:.7
    }
    if(state.models&&i<5&&id===5&&state.fields[p][i]!=null)continue
    if(reason==='resolved')continue
    if(reason==='control')continue
    const absorb=reason==='material'
    const redirect=state.redirect936?.get(10*p+i)
    if(redirect&&o.actor?.code===redirect){
     const cues=state.cues??=[]
     cues.push({kind:'redirect936',key:10*p+i,code:redirect,target:21+2*p,age:0,len:absorb?.68:1.1,last:o.position.clone().add(new T.Vector3(0,o.height*o.scale.y*.5,0))})
    }
    add(o,p,i,id,'exit',0,absorb?.68:destructionMs(i,reason==='destroy'&&o.actor,o.guard)/1000)
    const exit=events.at(-1)
    exit.reason=reason
    // A slow riding frame is clamped for physics. A destruction still runs
    // on the presentation clock, including during paused or sped-up replay.
    if(reason==='destroy')exit.started=performance.now()
    if(reason==='destroy')for(const cue of state.cues??[]){
     if(cue.kind!=='sweep'||!cue.slots.has(10*p+i)||cue.slots.get(10*p+i))continue
     cue.slots.set(10*p+i,o.position.clone().add(new T.Vector3(0,i<5?o.height*o.scale.y*.49:.7,0)))
    }
    const cue910=state.dustStart?.get(10*p+i)
    state.scarCues?.delete(10*p+i)
    for(const c of state.cues??[])if(c.kind==='scarStrike'&&c.target===10*p+i&&!c.destination)
     c.destination=o.position.clone().add(new T.Vector3(0,o.height*o.scale.y*.54,0))
    state.speedCues?.delete(10*p+i);state.tunerCues?.delete(10*p+i);state.riseCues?.delete(10*p+i);state.resCues?.delete(10*p+i);state.formulaCues?.delete(10*p+i);state.junkGains?.delete(10*p+i);state.qCues?.delete(10*p+i);state.redSkills?.delete(10*p+i);state.cometCues?.delete(10*p+i)
    state.dustStart?.delete(10*p+i)
    o.dust?.reset()
    if(reason==='dust'&&o.dust){
     exit.len=cue910?.len??2.19;exit.started=cue910?.start??performance.now()
    }
    if(reason==='evade919'){
     exit.len=state.tempo==='fast'?.82:1.2;exit.started=performance.now()
     exit.fx=vortex919(scene);exit.rotation=o.rotation.clone();exit.height=o.position.y
    }
    if(o.comet&&reason==='evade913'){exit.len=1.24;exit.started=performance.now()}
    if(o.nova){
     if(reason==='destroy'&&state.target===10*p+i){
      const attacker=[...previous].find(a=>10*a.userData.p+a.userData.i===state.action)
      if(attacker)o.nova.incoming(attacker)
     }
     exit.started=performance.now()
     if(reason==='destroy'){exit.len=3;o.nova.start('death')}
     if(reason==='banish'){exit.len=.94;o.nova.start('away')}
    }
    if(i<5&&['tribute','grave'].includes(reason))exit.breakup=departure(scene,o,reason==='grave',state.tempo==='fast')
    else if(i<5&&!o.actor&&reason==='destroy')exit.breakup=fragments(scene,o,state.tempo==='fast')
    else if(i>=5)exit.breakup=shatter(scene,texture(o.face??-1,draw),false)
    events.at(-1).onBreak=reason==='destroy'?state.onBreak:null
    o.userData.absorb=absorb
    if(i<5)scene.add(o)
   }
  }
  state.redirect936?.clear()
  state.departures.clear()
  cards.clear()
  state.fields.forEach((row,p)=>row.forEach((id,i)=>{
   if(id==null)return
   const data=i<5&&id!==5?state.actors?.[id]:null
   const key=p+'-'+i+'-'+id+(data?'-actor':''),def=state.def[p].has(i)
   if(!cache.has(key)){
    const obj=data?animatedActor(data,lights.env):i<5?monster(state.models?.[id]??id,lights.env):card(draw,texture)
    if(!data&&i<5&&id!==5)basicFinish(obj.children[0],lights.env)
    if(i<5){obj.tag=label();obj.add(obj.tag)}
    else if(!state.models)obj.children[0].material.color.setHex(p?0xffbb8a:0x8eefff)
    if(data)bindMotion(obj,data)
    if(data?.refined)obj.dust=constellation(obj)
    cache.set(key,obj)
   }else{
    const hit=cache.get(key);cache.delete(key);cache.set(key,hit)
   }
   const o=cache.get(key)
   // A new instance of the same card can take its old slot during a chain.
   // Retire any previous departure before reusing its cached geometry.
   events=events.filter(e=>{
    if(e.type!=='exit'||e.o!==o)return true
    retireExit(e);previous.delete(o)
    return false
   })
   if(i<5&&previous.has(o)&&def!==o.userData.def){
    events.push({type:'shift',o,p,i,id,age:0,len:1,fx:shift(scene,o,texture(id,draw),def)})
   }
   const source=state.transfers?.get(10*p+i)
   if(source!=null){
    const old=[...previous].find(x=>10*x.userData.p+x.userData.i===source)
    if(old)o.transfer={origin:old.position.clone(),age:0}
   }
   if(!previous.has(o)){o.motion?.reset(p*5+i);o.perform983?.reset();o.lane915=null;o.dust?.reset()}
   o.userData={p,i,id,def}
   if(i<5){
    o.status(p,def)
    if(o.actor)for(const m of o.children[0].children)if(m.material.uniforms?.cut)m.material.uniforms.cut.value=0
    if(!previous.has(o)){if(source==null)o.transfer=null;o.fieldStart=null;o.anchor=null;o.currentSpan=null;o.children[2].scale.setScalar(1)}
    o.tag.update(id,p,def,state.values?.[p][i]??(def?deck[id][2]:attackAt(state,p,i)),state.levels?.[p][i])
   }
   cards.add(o)
   if(source==null&&!previous.has(o)&&cast&&!cast.spell&&!(i>=5&&state.revealed?.[p]?.[i]!=null)){
    const primary=state.arrivals?.has(p*10+i)||i===cast.i&&p===cast.p
    const arrival=state.arrivals?.get(p*10+i),ticket=arrival?.ticket
    const enter=()=>add(o,p,i,id,'in',primary||i>=5?0:.27,i<5?(cast.sync?3.26:primary?2.02:1.75):1.1,def,arrival)
    o.pendingEntry=ticket
    if(!ticket)enter()
    else{
     o.visible=false
     ticket.release=animate=>{
      if(o.pendingEntry!==ticket)return
      o.pendingEntry=null
      o.visible=true
      if(!animate||o.parent!==cards)return
      enter()
      const e=events.at(-1)
      e.sounded=true
      // Keep the opening flash but bring emergence close to the spoken name.
      if(e.portal&&!e.sync)e.started-=Math.max(0,e.start-.105)*1000
     }
    }
   }
  }))
  packed=tiers(cards,state)
  packed.slots=fullField(cards);packed.line=order58(cards,bodySize)
  state.escort70=state.seat!=null||packed.line.size>0
  state.tierHeight=packed.topY
  state.transfers?.clear()
  pruneCache(state.phase==='ready'?0:MAX_OFF_FIELD)
 }
 const isDragon=(id,s)=>!s.actors?.[id]?.fixed&&(id===3||id===4||s.actors?.[id]?.span>=6)
 function rack(me,foe,s,p,i){
  const sign=(p^(s.seat||0))?1:-1
  const b=p?foe:me,other=p?me:foe
  const j=i-5
  if(s.escort70){
   // Slot 5 stays behind the wheel. Fill the inner pair before the outer pair.
   return _rackOut.set(b.position.x+[0,-1,1,-2,2][j]*.97,b.position.y+.44,b.position.z+(j===0?centerBack70:sideBack70))
  }
  if(s.seat!=null){
   const gap=Math.abs(b.position.z-other.position.z)
   const center=T.MathUtils.lerp(s.mid+sign*3.51,b.position.x,T.MathUtils.smoothstep(gap,3,10))
   return _rackOut.set(center+sign*1.2*(j-2),.42,b.position.z+3.78-.28*Math.abs(j-2))
  }
  const rear=Math.max(b.position.z,other.position.z)
  return _rackOut.set(s.mid+sign*(1.11+1.2*j),.42,rear+4.09-.28*Math.abs(j-2)+.10*(b.position.z-rear))
 }
 const labelLayout=placeLabels(),_roadTurn=new T.Quaternion()
 let packed={goals:new Map()},watch=null
 // The cut-in has its own material copies. Keep unrelated followers out of
 // that lens only, restoring the formation before other render passes.
 const hiddenForShot=[]
 const afterField=scene.onAfterRender
 scene.onAfterRender=function(renderer,world,cam,...args){
  if(hiddenForShot.length&&cam===theatre.insertCamera){
   for(const o of hiddenForShot)o.visible=true
   hiddenForShot.length=0
  }
  afterField?.call(this,renderer,world,cam,...args)
 }
 const beforeField=scene.onBeforeRender
 let fieldCamera
 const declarationAnchor=slot=>projectBody(cards,fieldCamera,slot)
 scene.onBeforeRender=function(renderer,world,cam,...args){
  beforeField?.call(this,renderer,world,cam,...args)
  if(cam===theatre.insertCamera){
   for(const o of cards.children)if(o.visible&&o.userData.i<5){
    hiddenForShot.push(o);o.visible=false
   }
  }
  if(cam.isPerspectiveCamera&&cam!==theatre.insertCamera)fieldCamera=cam
  if(cam.isPerspectiveCamera)groupView(cam,cards,theatre.ownsCamera)
  if(cam.isPerspectiveCamera&&packed.slots?.size)labelLayout(cards,cam)
  if(watch&&cam.isPerspectiveCamera)watchField(cam,watch.o,watch.player)
 }
 function ride(me,foe,t,s,dt,road={xAt:()=>0,yawAt:()=>0,turn:0}){
  if(typeof RD_LAB!=='undefined'&&RD_LAB&&window.__labView)window.__labView.bikes=[me,foe]
  s.declarationAnchor=declarationAnchor
  watch=null

  s.dustFocus=null
  const dynamics=[riderDynamics(me,s.motion,0,dt),riderDynamics(foe,s.motion,1,dt)]
  const teams=s.fields.map(row=>row.slice(0,5).map((id,i)=>({id,i})).filter(c=>c.id!=null&&!s.actors?.[c.id]?.fixed)
   .sort((a,b)=>deck[b.id][1]-deck[a.id][1]||a.i-b.i))
  let high=false
  for(const team of teams){
   const flyers=team.filter(c=>isDragon(c.id,s)||s.actors?.[c.id]?.lift>.5).sort((a,b)=>a.i-b.i)
   high||=flyers.length>1
   const low=team.filter(c=>!flyers.includes(c))
   const roles=[2,3,4,0,1].filter(n=>n>=Math.min(2,flyers.length))
   for(const [i,c] of flyers.entries())c.role=i
   for(const [i,c] of low.entries())c.role=roles[i]
  }
  s.tierHeight=Math.max(packed.topY,high&&!s.wiiRoof?20:0)
  const dense=packed.slots?.size>0&&!s.tierView
  const modern=packed.line?.size>0,course=road.course
  let clearance=s.wiiHeight>0?s.wiiHeight:30
  let width=6.7
  if(dense||modern){
   if(course?.heightAt){
    // Sample the approach as well as the lagging rider and the lead wing.
    for(let z=16;z>=-54;z-=5){
     clearance=Math.min(clearance,course.heightAt(z)+Math.max(0,-z-25)*.28)
     width=Math.min(width,course.widthAt(s.trackMeters-z))
    }
   }
   clearance=Math.max(2.45,clearance)
   s.tierHeight=high?Math.min(11.4,clearance):0
  }
  s.staged58=!!modern
  if(modern)s.tierHeight=7
  const v70=modern&&s.escort70
  // Lock the route for this exchange even if the riders pass each other.
  if(s.strike&&s.action>=0)s.strike.remote??=Math.abs(s.motion?.gap??foe.position.z-me.position.z)>18
  updateCrossing(s,road.course,packed.line,dt,aperture)
  road.space=roadSpace(road,s)
  if(v70)plan70(packed.line,me,foe,road,s,clearance,width,dt)
  const spread=teams.some(team=>team.length>=2)
  const loaded=Math.max(...s.fields.map(row=>row.slice(5).filter(id=>id!=null).length))
  const aces=teams.map(team=>team.some(c=>isDragon(c.id,s)))
  const flight=aces.some(Boolean)
  const count=Math.max(...teams.map(team=>team.length))
  const crowd=teams[0].length+teams[1].length>=6
  poseFrame++
  const cues=crowd?[s.scarCues,s.riseCues,s.speedCues,s.tunerCues,s.resCues,s.formulaCues,
   s.junkGains,s.redSkills,s.cometCues,s.qCues,s.dustStart].filter(c=>c?.size):[]
  const chaining=crowd&&s.layers&&Object.keys(s.layers).length>0
  s.flight=T.MathUtils.damp(s.flight??0,flight?1:0,4,dt)
  s.rackMix=T.MathUtils.damp(s.rackMix??0,Math.min(1,loaded*.22),5,dt)
  const mid=s.seat==null?(me.position.x+foe.position.x)*.5:T.MathUtils.lerp((me.position.x+foe.position.x)*.5,me.position.x,T.MathUtils.smoothstep(Math.abs(foe.position.z),4,12))
  s.wide=T.MathUtils.damp(s.wide??0,flight||spread||loaded?1:0,4,dt)
  s.mid=mid


  for(const o of cards.children){
   const {p,i,def,id}=o.userData,b=p?foe:me
   const h=Math.sin(t*2.6+i)*.067
   o.visible=true
   const changing=i<5&&events.find(e=>e.o===o&&e.type==='shift')
   if(i<5){
    const moving=events.some(e=>e.p===p&&e.type!=='exit'&&e.age>.44&&e.age<1.12)
    const blend=changing?ease((changing.age+dt-.18)/.49):1
    const guard=def?blend:1-blend
    o.guard=guard
    if(changing)o.status(p,def,guard)
    o.tag.visible=!moving&&!changing&&s.flip?.p!==p;o.fade(1);o.children[1].visible=true;o.children[2].visible=false
   }
   if(o.fixed){
    const dist=s.trackMeters??s.motion?.meters??0
    o.fieldStart??=dist
    placeField(o,me.position,dist-o.fieldStart,p)
    o.pose(t,null);o.tag.visible=false
    o.followX=o.position.x-b.position.x;o.followZ=o.position.z-b.position.z
    if(s.watchField){
     const player=me.position.clone()
     player.y+=1.55
     watch={o,player}
    }
    continue
   }
   const active=!o.nova&&s.action===10*p+i
   const k=active?poseTime(s.strike,s.attackTime):0
   if(i<5){
    const density=spread?1:1.42
    const rank=teams[p].findIndex(c=>c.i===i)
    const ace=isDragon(id,s)&&rank===0
    const forward=o.anchor?.z??-1.5
    const power=spanFor(attackAt(s,p,i))
    // Give the lead dragon a taller flight path and keep attack buffs visible.
    const heroScale=(count<=1?2.07:1.91)*(id===4?.90:1)
    const staged=o.actor
    const factor=staged&&o.actor.span>=5.5?Math.min(1.42,1+.68*Math.max(0,1-o.height)):1
    const previous=o.actor?.span*factor
    o.roadAnchor=null
    const line=modern&&packed.line.get(o)
    if(!v70||!line)o.slot70=null
    const target=line?line.size:o.actor?(measure(o.actor,previous)):(ace?power*heroScale:power*density)
    o.currentSpan=T.MathUtils.damp(o.currentSpan??target,target,7,dt)
    const roof=s.wiiRoof||0
    let scale=o.currentSpan/o.span*(1-roof*.35)
    if(roof>0&&o.height>0)scale=Math.min(scale,(s.wiiHeight-1.28)/o.height)
    const dragon=active&&s.strike.dragon
    const jump=o.actor?.code===24696097?0:Math.sin(k*Math.PI)
    const opponent=p?me:foe
    const sign=(p^(s.seat||0))?1:-1
    const air=isDragon(id,s)||!!o.actor?.lift&&o.actor.lift>.5
    const role=teams[p][rank]?.role??0
    o.escortRole=role
    const slot=line||dense&&packed.slots.get(o)
    o.foldMix58=o.duck58=0;o.nominal58=null
    if(line){
     scale=align70(o,line)
    }else if(slot){
     const fit=fitSlot(slot,sign,o,scale,clearance,width,road.turn,!!staged)
     // Give the passing rider space as the trailing row nears the camera.
     slot.goal.z-=2.25*T.MathUtils.smoothstep(b.position.z,2,8)
     slot.goal.x+=.12*Math.sin(t*.88+i)+.07*dynamics[p].drift
     scale=o.gridScale=Math.min(fit,T.MathUtils.damp(o.gridScale??fit,fit,5,dt))
    }else {o.gridScale=null;o.tag.center.y=.5}
    const oldGoal=staged&&!slot&&!packed.goals.has(o)&&teams[p].length===1
      ? new T.Vector3(sign*(target>=5.5?5.45:target<=2.2?4.65:4.35),target>=5.5?Math.min(3.85,Math.max(1.35,clearance-scale*o.height-.55)):o.actor.lift,target>=5.5?(o.height<.35?-4.85:-7.6):target<=2.2?-2.25:-5.25)
      :null
    const hero=target>=11.5,small=target<=1.25
    // Leave the upper, forward escort lane to the second large flier.
    const lead=hero&&role===0
    const customGoal=staged&&!slot&&!packed.goals.has(o)&&(lead||small&&teams[p].length<=3)
     ? new T.Vector3(sign*(hero?6.65:5.2),hero?Math.max(1,Math.min(o.height>.7?1.68:2.85,clearance-scale*o.height-.8)):Math.max(.8,o.actor.lift),hero?(o.height>.67?-8.6:-3.85):(-2.15-3.6*teams[p].filter(a=>a.i<i&&s.actors?.[a.id]?.span<=2.2).length))
     :oldGoal
    const anchor=accompany(o,b,dynamics[p],role,sign,target,o.actor?.lift??0,air,t,dt,slot?.goal??packed.goals.get(o)??customGoal,road)
    o.position.set(anchor.x,Math.max(.025,anchor.y+h+jump*.26),b.position.z+anchor.z+Math.tanh((opponent.position.z-b.position.z)*.55)*jump*(dragon?.45:1.2))
    if(o.transfer){
     const u=Math.min(1,(o.transfer.age+=dt)/.82)
     o.position.lerp(o.transfer.origin,1-ease(u))
     const arc=Math.sin(Math.PI*u)
     o.position.y+=arc*(p?2.7:1.15)
     o.position.z+=arc*(p?1.65:-1.65)
     if(u===1)o.transfer=null
    }
    o.followX=o.position.x-b.position.x;o.followZ=o.position.z-b.position.z
    const near=Math.min(Math.hypot(opponent.position.x-o.position.x,opponent.position.z-o.position.z),Math.hypot(o.followX,o.followZ))
    if(o.runner||o.formula){o.position.y=.012;o.rotation.x=o.rotation.z=0}
    else o.position.y+=1.7*(1-T.MathUtils.smoothstep(near,1.3,2.3))
    if(roof>0&&!slot){
     o.position.x=T.MathUtils.lerp(o.position.x,T.MathUtils.clamp(o.position.x,-5.35,5.35),roof)
     o.position.y=Math.min(o.position.y,Math.max(.85,s.wiiHeight-.43-o.height*scale))
    }

    if(slot){
     if(o.slot70){
      o.rotation.z*=1-o.slot70.tight
      o.rotation.x*=1-o.slot70.tight
      if(o.slot70.tight>.01&&!o.slot70.column)o.position.y=Math.min(o.position.y,Math.max(.5,clearance-.32-(o.slot70.height??o.height*scale)))
     }else o.position.y=Math.min(o.position.y,Math.max(.12,clearance-.32-o.height*scale))
     if(course?.surface&&(!active||s.strike?.remote)){
      const z=o.position.z
      const frame=line?.big&&course.flightSurface?course.flightSurface(z):course.surface(z)
      const x=anchor.x-road.xAt(z)
      const rig=line&&!line.big&&course.escortFrame?.(z,frame)
      const lateral=rig?escortLane(frame,rig,x,road.space.width(z),line.w*.46+.28):x
      const y=rig&&!line.hover?escortHeight(frame,rig,lateral,o.position.y,clearance-.32-(o.slot70?.height??o.height*scale)):o.position.y
      o.position.set(lateral,y,0).applyMatrix4(frame)
      o.rotation.y+=road.yawAt(z)
      o.quaternion.premultiply(_roadTurn.setFromRotationMatrix(frame))
      groundAnchor(o,road.space,z)
     }
     o.followX=o.position.x-b.position.x;o.followZ=o.position.z-b.position.z
    }
    if(line&&(!active||s.strike?.remote)&&!course?.surface){
     if(road.pavement)o.position.y+=road.pavement(o.position.x,o.position.z)
     groundAnchor(o,road.space,o.position.z)
    }
    if(s.duelWindow70&&line&&active&&!s.strike.remote&&(!s.strike?.cross70||line.big)){
     const blend=s.duelWindow70
     const cross=s.strike?.cross70
     o.position.lerp(_rackOut.set(sign*(cross?7.4:10),o.position.y,cross?-16:-21),blend)
    }
    if(dragon&&!line){
     const tuck=ease(k/.19)*(1-ease((k-s.strike.key+.09)/.1))
     o.position.y-=tuck*Math.max(0,o.height*scale*.6-1)
    }
    o.scale.setScalar(scale)
    o.tag.position.set(0,(o.actor?-.52:-.24)/scale,0);o.tag.scale.set(2.34,.55,1).multiplyScalar((spread?.83+(-forward)*.047:(p?1.32:1))/scale)
    if(target<1)o.tag.scale.multiplyScalar(.72)
    if(slot){
     o.tag.position.y=-Math.min(.44,Math.max(.06,anchor.y-.05))/scale
     o.tag.scale.multiplyScalar(line&&line.air?.88:.87)
    }
    if(o.actor){
     const key=p*10+i
     const signalled=crowd&&cues.some(c=>c.has(key))
     const entering=events.find(e=>e.o===o&&e.type==='in')
     if(entering&&active)entering.cancelled=true
     o.entering=!!entering&&!active
     const speed=(p?s.motion?.otherV:s.motion?.v)??(p?s.race?.enemySpeed:s.race?.speed)??145
     if(o.motion){
      o.input=flightInput(s,p,road,dynamics[p],o)
      if(o.comet&&s.cometCues?.has(10*p+i)){
       o.comet.cue(s.cometCues.get(10*p+i));s.cometCues.delete(10*p+i)
      }
      o.star?.step(dt,o.input);o.comet?.step(dt,o.input);o.runner?.step(dt,o.input)
      if(o.rise){
       const key=p*10+i,cmd=s.riseCues?.get(key)
       o.rise.step(dt,o.input,cmd)
       if(cmd?.end!=null&&performance.now()/1000-cmd.end>1.1)s.riseCues.delete(key)
      }
      if(o.scar){
       const key=10*p+i,cmd=s.scarCues?.get(key)
       o.scar.step(dt,o.input,cmd)
       if(cmd?.end!=null&&performance.now()/1000-cmd.end>1)s.scarCues.delete(key)
      }
      if(o.speeder){
       const key=10*p+i,cmd=s.speedCues?.get(key)
       o.speeder.step(dt,o.input,cmd,s.buffs?.[p]?.[i])
       if(cmd?.end!=null&&performance.now()/1000-cmd.end>1)s.speedCues.delete(key)
      }
      if(o.tuner936){
       const key=10*p+i,cmd=s.tunerCues?.get(key)
       o.tuner936.step(dt,o.input,cmd)
       if(cmd?.end!=null&&performance.now()/1000-cmd.end>.9)s.tunerCues.delete(key)
      }
      o.dual?.step(dt,o.input)
      if(o.resonator){
       const key=p*10+i,cue=s.resCues?.get(key)
       o.resonator.step(dt,o.input,cue?.code===o.actor.code?cue:null)
       if(cue?.end!=null&&performance.now()/1000-cue.end>1.35)s.resCues.delete(key)
      }
      if(o.formula){
       const slot=10*p+i,cue=s.formulaCues?.get(slot)
       o.formula.step(dt,o.input,cue)
       if(cue?.end!=null&&performance.now()/1000-cue.end>1.2)s.formulaCues.delete(slot)
      }
      if(o.junk){
       o.junk.step(dt,o.input,entering?0:s.junkGains?.get(10*p+i))
       if(!entering)s.junkGains?.delete(10*p+i)
      }
      if(o.quasar){
       o.quasar.step(dt,o.input,s.qCues?.get(10*p+i),active?s.strike:null)
       s.qCues?.delete(10*p+i)
      }
      if(o.redFlight){o.redFlight.step(dt,o.input,s.redSkills?.get(10*p+i));s.redSkills?.delete(10*p+i)}
     }else cruise(o,speed,dt,!active&&!entering,air)
     if(o.perform983){
      const signal=Object.values(s.layers??{}).find(l=>l?.key===10*p+i&&l.code===o.actor.code&&!l.denied)
      // A forced effect can open and resolve in one update. Retain only
      // the same activation identity while its presentation cue is alive.
      const short=o.perform983.spec.fighter&&!signal?s.cues?.findLast(q=>q.stance67&&!q.stance67.denied&&q.key===10*p+i&&q.code===o.actor.code)?.stance67:null
      const clockGuard=[77087109,97021916,36472900].includes(o.actor.code)?s.cues?.findLast(q=>q.kind==='safe'&&q.key===10*p+i):null
      o.perform983.step(dt,flightInput(s,p,road,dynamics[p],o),signal??short??clockGuard)
     }


     const power=s.dustStart?.get(p*10+i)
     if(o.dust&&power!=null&&!entering){
      const u=T.MathUtils.smoothstep(performance.now()-power.charge,0,s.tempo==='fast'?480:760)
      s.dustFocus=o
      if(power.start!=null){
       o.tag.visible=false
       o.dust.release((performance.now()-power.start)/(power.len*1000),t)
      }else{o.star.gesture(u,0);o.dust.draw(-.12,u,t)}
     }
     // Stagger only passive skinning. Flight, lane tracking, contacts and
     // gameplay timers above keep the render clock. Never reuse two frames.
     const passive=crowd&&!entering&&!active&&!changing&&!power&&!o.pendingEntry&&
      !o.nova&&!s.cast&&!s.flip&&!(s.action>=0&&s.target===key)&&!chaining&&
      !signalled&&!o.perform983&&!s.hits?.some(Boolean)&&!o.slot70?.tight
     const lastPose=idlePoses.get(o)
     const reuse=passive&&lastPose?.frame===poseFrame-1&&lastPose.guard===o.guard&&
      t-lastPose.time<.024&&((i+p+poseFrame)&1)===0
     if(!reuse&&!entering&&(!active||s.strike?.echo!=null)){
      o.pose(t+i*.63,null)
      o.materialPhase=t+i*.63
      if(passive){
       const stamp=lastPose??{}
       stamp.time=t;stamp.frame=poseFrame;stamp.guard=o.guard
       if(!lastPose)idlePoses.set(o,stamp)
      }
     }
     if(v70&&line?.big&&!active&&!entering&&!changing&&!power&&!o.pendingEntry&&
        !o.transfer&&!o.guard&&!s.cast&&!s.flip&&!s.duelWindow70&&!signalled&&!s.hits?.some(Boolean)){
      fitFlight(o,line,road.space,speed,dt)
     }else{
      o.cruiseDatum=null
      o.flightDrop=0
     }
     if(!air&&!active&&!entering&&!(slot&&course?.surface))o.clearRoad()
     if(o.slot70?.rise>.3&&s.wiiHeight<11.85){
      o.tag.visible=false
      if(s.duelWindow70&&s.action!==10*p+i&&s.target!==10*p+i)o.visible=false
     }
     o.children[2].material.opacity=.24
    }else if(!events.some(e=>e.o===o&&e.type==='in')){
     o.pose(t+i*.63,active?k:null)
     o.materialPhase=t+i*.63
    }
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
    if(s.escort70)o.turn(age,home.x,home.y,home.z,0,rackScale70,-Math.PI/2)
    else o.turn(age,home.x,home.y+h*.42,home.z,b.rotation.z*.18,.91)
    const covered=!turning&&face==null&&!(s.cast?.spell&&s.cast.p===p&&s.cast.i===i)
    const playable=covered&&p===0&&!!(s.readyBack70&(1<<(i-5)))
    const hovered=s.hoverSlot===10*p+i
    const faded=covered&&!playable&&!hovered
    if(faded)o.shadow858.visible=false
    for(let j=0;j<2;j++){
     const mat=o.children[j].material
     mat.opacity=faded?.8:1
     mat.depthWrite=!faded
    }
    const casting=s.cast?.spell&&s.cast.p===p&&s.cast.i===i
    const cue=!covered&&s.cues?.findLast(c=>c.edgeStart!=null&&c.key===p*10+i)
    backlight(o,playable,hovered,cue)
    if(casting){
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
  for(const o of cards.children){
   const key=o.userData.p*10+o.userData.i
   if(o.userData.i>=5)continue
   const cue=s.cues?.findLast(c=>c.key===key&&['no','brake','rayStop','lock','unlock'].includes(c.kind))
   const u=cue?cue.age/cue.len:0
   const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
   if(cue?.kind==='brake'&&!s.stars?.[key]?.retiring){
    const dst=cards.children.find(x=>x.userData.p*10+x.userData.i===cue.target)
    const goal=dst?.position??(key<10?foe:me).position
    const age=u*2.89,f=S(.22,1.29,age)*(1-S(1.4,2.89,age)),back=Math.sin(Math.PI*S(1.32,2.89,age))
    const dir=goal.clone().sub(o.position);dir.y=0
    const reach=Math.min(5.34,dir.length()*.636)
    dir.normalize()
    const turn=Math.atan2(dir.x,dir.z)-o.rotation.y
    o.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*f-1.5*back
    o.position.addScaledVector(dir,reach*f)
    o.position.z-=.13*f+1.13*back
    o.position.y+=.62*f+.26*back
    o.rotation.z+=.29*f-.68*back
    if(o.actor&&f>0)o.pose(t,.74*(profile(o.actor.code)?.contact??(styles[o.actor.code]===1?.58:.56))*f,'Attack')
   }
   const dim=cue?.kind==='unlock'?.86*(1-S(0,.49,u)):cue?.kind==='lock'?.86*S(0,.4,u):
    s.disabled?.has(key)?.86:cue?.kind==='no'?.86*S(0,.19,u)*(1-S(.4,.73,u)):0
   if(o.nova)o.nova.dim=dim
   for(const mesh of o.children[0].children){
    const m=mesh.material
    if(m?.uniforms?.silence)m.uniforms.silence.value=dim
    else if(dim&&m?.color)m.color.lerp(gray,dim)
   }
  }
  clash(cards,s,me,foe,t)
  const findCard=k=>cards.children.find(x=>10*x.userData.p+x.userData.i===k)
  for(const o of cards.children)if(o.nova){
   o.children[0].visible=o.children[1].visible=false
   o.nova.update(s,dt,o.input,findCard(s.action),s.action>=0?findCard(s.target):null,o.userData.p?me:foe,false)
  }
  echoes(cards,s,t,me,foe)
  let uploaded=false
  for(const e of events){
   const {p,i,id,o,type,len}=e,b=p?foe:me
   // Match the wall clock used by presentation even if the riding timestep is clamped.
   e.age=e.started!=null?Math.max(e.age,(performance.now()-e.started)/1000):e.age+dt
   const a=e.age
   // Stage a revealed actor during its portal. Even a group summon gets only
   // one upload per frame. The normal render path handles late arrivals.
   if(!uploaded&&renderer?.initTexture&&e.portal&&!e.cancelled&&a>.08&&a<e.start-.05&&o.actor?.images){
    for(const map of o.actor.images){
     if(!map?.isTexture||primed.has(map)||!map.image?.width)continue
     primed.add(map)
     uploaded=true
     try{renderer.initTexture(map)}catch{/* Optional. Never delay or cancel an entrance. */}
     break
    }
   }
   if(e.onBreak&&e.age>=len*.4){e.onBreak();e.onBreak=null}
   if(e.cover20){o.visible=false}else if(e.cancelled){
    e.age=len
   }else if(e.shadow930){
    const u=T.MathUtils.clamp(a/len,0,1),f=1-T.MathUtils.smoothstep(u,.01,.94)
    const dir=o.actor.code===53855410?1:-1
    o.visible=a>=0;o.tag.visible=u>.72
    o.position.x+=dir*.38*f;o.position.z+=1.4*f
    o.rotation.y+=dir*.53*f
    o.pose(t+i*.63,null);o.fade(1-f,f*.84)
    if(!e.sounded&&a>=.07){e.sounded=true;s.onRing?.(p,i)}
   }else if(e.relay921){
    const u=T.MathUtils.clamp(a/len,0,1),f=1-T.MathUtils.smoothstep(u,.08,.93)
    o.visible=true;o.tag.visible=u>.7
    o.guard=o.userData.def?T.MathUtils.smoothstep(u,.59,1):0
    o.pose(t,u,'Back')
    o.position.y+=f*6;o.position.z+=f*6;o.rotation.z-=f*.91
    o.fade(T.MathUtils.smoothstep(u,.08,.36),f*.56)
    e.fx.run(o,u)
    if(!e.sounded&&u>.34){e.sounded=true;s.onRing?.(p,i)}
   }else if(e.back919){
    const u=T.MathUtils.clamp(a/len,0,1),r=T.MathUtils.smoothstep(u,.08,.84)
    o.visible=true;o.tag.visible=u>.76
    o.guard=o.userData.def?T.MathUtils.smoothstep(u,.52,1):0
    o.pose(t+i*.63,o.actor.nova919?u:null,'Return')
    o.position.y+=3.5*(1-r);o.rotation.y+=(1-r)*1.62
    o.rotation.x+=.39*Math.sin(Math.PI*r)
    o.fade(T.MathUtils.smoothstep(u,.17,.54),1-r)
    e.fx.run(o,u,true)
    if(!e.sounded&&u>.38){e.sounded=true;s.onRing?.(p,i)}
   }else if(e.back1028){
    const u=T.MathUtils.clamp(a/len,0,1)
    o.visible=true;o.tag.visible=u>.68;o.pose(t,u,'Back')
    o.fade(T.MathUtils.smoothstep(u,0,.3),.46*(1-u));o.clearRoad(.055)
   }else if(e.back913){
    const u=T.MathUtils.clamp(a/len,0,1),f=1-T.MathUtils.smoothstep(u,.04,.86)
    o.visible=true;o.tag.visible=u>.74
    o.pose(t,u,'Back')
    o.position.y+=f*4.8;o.position.z+=f*9.3;o.rotation.z+=f*.83
    o.fade(T.MathUtils.smoothstep(u,0,.28),f*.53)
   }else if(e.back910){
    const u=T.MathUtils.clamp(a/len,0,1),r=(lo,hi)=>T.MathUtils.smoothstep(u,lo,hi)
    o.visible=true;o.tag.visible=u>.77;s.dustFocus=o
    if(o.userData.def)o.guard=r(.69,1)
    o.star.gesture(1-r(.37,.64),r(.4,.69)*(1-r(.69,1)))
    o.pose(t+i*.63,null);o.fade(1)
    o.dust.draw(1.51-1.65*r(0,.78),r(.26,.58)*(1-r(.63,.97)),t)
    if(!e.sounded&&u>.46){s.onRing?.(p,i);e.sounded=true}
   }else if(o?.nova&&type==='in'){
    if(!e.sounded&&a>=.64){e.sounded=true;s.onRing?.(p,i)}
   }else if(type==='descend'){
    o.position.y+=120*(1-ease(Math.max(0,a)/2))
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
    if(o.fixed)placeField(o,me.position,(s.trackMeters??s.motion?.meters??0)-o.fieldStart,p)
    else{
     o.position.x=b.position.x+o.followX
     o.position.z=b.position.z+o.followZ
    }
    if(e.reason==='evade919'){
     const f=T.MathUtils.smoothstep(k,.04,.93)
     o.rotation.copy(e.rotation);o.rotation.y-=f*1.62;o.rotation.x-=Math.sin(Math.PI*f)*.41
     o.position.y=e.height+f*3.5
     o.redFlight?.step(dt,flightInput(s,p,road,dynamics[p],o))
     o.pose(t+i*.63,o.actor.nova919?k:null,'Away');o.fade(1-T.MathUtils.smoothstep(k,.29,.77),f)
     o.children[2].material.opacity=0
     e.fx.run(o,k,false)
    }else if(o.comet&&e.reason==='evade913'){
     const f=T.MathUtils.smoothstep(k,.1,.99)
     o.comet.step(dt,flightInput(s,p,road,dynamics[p],o))
     o.pose(t,k,'Away');o.position.y+=8*dt*f
     o.position.z-=10*f;o.rotation.z+=dt*f*4
     o.fade(1-T.MathUtils.smoothstep(k,.37,.93),f)
    }else if(e.reason==='dust'){
     o.star.step(dt,flightInput(s,p,road,dynamics[p],o))
     o.dust.release(k,t)
     o.pose(t+i*.63,null);o.fade(1)
     o.children[2].material.opacity=0
     if(k<.93)s.dustFocus=o
    }else if(o.nova){
     if(!['banish','destroy'].includes(e.reason)){
      o.scale.multiplyScalar(Math.exp(-dt*5))
      if(e.reason==='return')o.position.lerp(b.position,ease(k))
     }
     o.nova.update(s,dt,flightInput(s,p,road,dynamics[p],o),null,null,null,true)
    }else{
    const dissolve=e.reason==='destroy'&&o.actor&&!o.fixed
    if(dissolve){
     // One hit clock through dissolution, including when the engine removes
     // the target on the contact frame.
     o.pose(t,k,'Death')
    }else if(e.reason==='destroy')o.pose(t,k,'Death')
    if(e.reason==='return'){
     o.position.lerp(b.position,ease(k))
     o.position.y+=Math.sin(Math.PI*k)*1.5
     o.scale.multiplyScalar(Math.exp(-dt*3))
    }
    if(e.reason==='banish'&&!o.perform983?.spec.majestic){
     o.rotation.y+=dt*8
     o.scale.x*=Math.exp(-dt*4);o.scale.z*=Math.exp(-dt*4)
    }
    if(e.reason==='stopSync'||e.reason==='stopSummon'){
     o.position.y+=dt*.36
     for(const mesh of o.children[0].children)if(mesh.material.uniforms?.cut)mesh.material.uniforms.cut.value=ease((k-.12)/.72)
    }
    if(dissolve)o.fade(1)
    else o.fade(1-ease((k-.44)/.56),k*.88)
    if(o.perform983&&!dissolve){
     o.perform983.step(dt,flightInput(s,p,road,dynamics[p],o),null)
     o.perform983.reason=e.reason;o.pose(t,k,absorb?'Material':'Away')
    }
    if(absorb&&o.rise){
     o.rise.step(dt,flightInput(s,p,road,dynamics[p],o))
     o.pose(t,k,'Material')
    }
    if(absorb&&o.scar){o.scar.step(dt,flightInput(s,p,road,dynamics[p],o));o.pose(t,k,'Material')}
    if(absorb&&o.speeder){o.speeder.step(dt,flightInput(s,p,road,dynamics[p],o));o.pose(t,k,'Material')}
    if(absorb&&o.tuner936){o.tuner936.step(dt,flightInput(s,p,road,dynamics[p],o));o.pose(t,k,'Material')}
    if(absorb&&o.dual){o.dual.step(dt,flightInput(s,p,road,dynamics[p],o));o.pose(t,k,"Material")}
    if(absorb&&o.resonator){
     o.resonator.step(dt,flightInput(s,p,road,dynamics[p],o))
     o.pose(t,k,'Material')
    }
    if(absorb&&o.formula){
     o.formula.step(dt,flightInput(s,p,road,dynamics[p],o))
     o.pose(t,k,'Material')
     o.position.z-=1.8*ease(k)
    }
    if(absorb){o.position.y+=dt*1.5;o.scale.multiplyScalar(Math.exp(-dt*4))}
    }
    e.breakup?.run(o.position,k,p?1.24:1,t)
   }else{
    const gateAge=o.actor&&a>=e.start?e.start/e.rate+(a-e.start)/(e.after??e.rate):a/e.rate
    const origin=releasePoint(b,p,s)
    const air=Math.max(0,Math.min(1,(gateAge-castRelease)/.37))
    const u=Math.max(0,Math.min(1,(gateAge-.88)/Math.max(.2,(o?.actor?2.02:len/e.rate)-.88)))
    e.fx?.run(o.position,u,origin,air)
    if(o&&i>=5){o.visible=air>=1;e.fx.finish(air,p)}
    if(o?.actor){
     const elapsed=(a-e.start)*e.playback,slotHeight=o.position.y
     const meta=o.actor.entry,body=o.actor.clips.enter.length/30
     const raw=meta&&!e.rise,heading=!o.comet&&o.actor.code===24696097?Math.atan2(38.02,202.29):0
     const baseY=raw?Math.max(slotHeight,meta.floor*(o.scale.y/(meta.span||o.scale.y)),.09-o.actor.low*o.scale.y):slotHeight
     const lift=e.rise?0:gateLift(o,e.sync,clearance,baseY)
     const entryY=baseY+lift
     if(e.stage20&&!s.followEntry&&elapsed>=0&&elapsed<body+e.tail){
      // Compress vertical entry travel while leaving the escort pose intact.
      e.entry20=true
     }
     if(raw&&(s.followEntry||o.comet&&e.sync))e.base={x:o.position.x,y:entryY,z:o.position.z,home:slotHeight,heading}
     const anchor=raw?new T.Vector3(...meta.aim).multiplyScalar(o.scale.x/(meta.span||o.scale.x)).applyAxisAngle(new T.Vector3(0,1,0),heading).add(new T.Vector3(o.position.x,entryY,o.position.z)):null
     o.visible=elapsed>=0
     o.tag.visible=elapsed>.54
     if(elapsed>=0){
      if(o.dust&&e.sync)s.dustFocus=o
      if(o.userData.def)o.guard=T.MathUtils.smoothstep(elapsed,body+e.tail,(len-e.start)*e.playback)
      const mix=o.pose(t+i*.63,elapsed,'Summon',1,e.tail)
      if(raw){
       const phase=Math.min(1,elapsed*30/(o.actor.clips.enter.length-1))
       // Undo the old baked turn at the end of the flight. Turn only during the idle blend.
       const yaw=Math.PI+heading*(T.MathUtils.smoothstep(phase,.8,1)-mix)
       o.rotation.set(o.rotation.x*mix,entryYaw(e,o.rotation.y,mix)+yaw-Math.PI,o.rotation.z*mix,'YXZ')
       o.position.y=T.MathUtils.lerp(entryY,slotHeight,mix)
      }
      if(!meta)o.position.y+=lift*(1-mix)
      if(e.entry20&&!s.followEntry){
       const strength=1-T.MathUtils.smoothstep(elapsed,body*.68,body+e.tail)
       o.position.y-=strength*Math.min(2.3,Math.max(0,o.position.y-.9))
      }
      if(raw&&(isDragon(id,s)||o.actor.lift>.5)){
       if(e.flightPlan===undefined)e.flightPlan=flightEntry(o,slotHeight,e.tail,o.position.y)
       if(e.flightPlan){
        e.flightFloor=flightEntryHeight(e.flightPlan,elapsed,o.scale.y,slotHeight)
        respectFlightFloor(e)
       }
      }
      o.clearRoad(ENTRY_MARGIN)
      if(!meta)o.fade(ease(elapsed/.17),.68*(1-ease(elapsed/.48)))
     }
     if(!e.closed){
      const end=e.sync?3.26:2.02
      e.portal.run(o,Math.min(gateAge,end),e.source,slotHeight+lift,anchor)
      if(gateAge>=end){e.portal.dispose();e.portal=null;e.closed=true}
     }
     if(!e.sync&&!e.sounded&&gateAge>=.64){e.sounded=true;s.onRing?.(p,i)}
    }else if(o&&i<5){
     const start=e.start
     const v=T.MathUtils.clamp((a-start)/(len-start),0,1)
     o.visible=v>0;o.tag.visible=v>.88
     if(v>0){
      o.pose(t+i*.63,v,'Summon')
      o.fade(ease(v*6),.98*(1-ease(v*2.4)))

     }
     e.portal?.run(o,gateAge,e.source,o.position.y+gateLift(o,e.sync,clearance))
     if(!e.sync&&!e.sounded&&gateAge>=.64){e.sounded=true;s.onRing?.(p,i)}
    }
   }
   if(e.age>=len){
    if(e.back910||e.reason==='dust'){o.dust.reset()}
    if(type==='exit')retireExit(e)
    else retireMotion(e)
   }
  }
  clearBikes915(cards,s,me,foe)
  lights.update(cards,s,t,me,foe,road)
  layer(s,cards,me,foe,dt)
  for(const o of cards.children)if(o.pendingEntry)o.visible=false
  s.novaView=cards.children.some(x=>x.nova&&x.visible)||events.some(e=>e.o?.nova&&e.type==='exit')
  const block20=events.some(e=>e.stage20&&(e.stage20.choice==='ride'||s.driving20||s.skip20||s.interrupt20))
  followEntry(events,block20?{...s,followEntry:false}:s,dt)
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
 cards.fallFrame=(s,me,foe,t,dt)=>{
  // The finish crash replaces ride(), so those exits no longer get ticks.
  if(events.some(e=>e.type==='exit'&&e.reason==='destroy'))events=events.filter(e=>{
   if(e.type!=='exit'||e.reason!=='destroy')return true
   retireExit(e);return false
  })
  clash(cards,{action:-1},me,foe,t)
  lights.update(cards,s,t,me,foe)
  layer(s,cards,me,foe,dt)
  followEntry([],s,dt)
 }
 return {cards,showCards,ride,stats,theatre}
}
