import assert from 'node:assert/strict'
import {exchange} from '../effects/combat.js'
import {focusMix} from '../effects/escort.js'
import {entrance} from '../racing/tempo.mjs'
const a={attack:1800,position:1}
for(const points of [1200,1800,2200]){
 const vs=exchange(a,{attack:points,position:1})
 assert(vs.pair&&!vs.shield)
 assert.equal(vs.toHit,points<=1800)
 assert.equal(vs.fromHit,points>=1800)
 const guard=exchange(a,{position:4,defense:points})
 assert.equal(guard.shield,points>1800)
 assert.equal(guard.toHit,points<1800)
 assert(!guard.pair)
}
assert(!exchange(a,{position:8,defense:3000}).shield)
assert(!exchange(a,null).pair)
const zero=exchange({attack:0},{position:1,attack:0})
assert(zero.pair&&!zero.fromHit&&!zero.toHit)
for(const hz of [20,60,120]){
 const s={focusDuel:true}
 for(let i=0;i<hz*2;i++){
  const x=focusMix(s,1/hz)
  assert(x>=(s.duelMix??0)&&x<=1)
  s.duelMix=x
 }
 assert(s.duelMix>.999)
 s.focusDuel=false
 for(let i=0;i<hz*2;i++)s.duelMix=focusMix(s,1/hz)
 assert(s.duelMix<.002)
}
for(const sync of [false,true]){
 const [a,b,c]=['full','standard','fast'].map(mode=>entrance(mode,sync))
 assert(a.start>b.start&&b.start>c.start)
 assert(a.duration>b.duration&&b.duration>c.duration)
}
console.log('PASS exchange, focus and entrance modes')

for(const seat of [0,1]){
 const {meteorEvent}=await import('../effects/meteor.js')
 for(let count=0;count<=5;count++){
  const s={}
  const send=e=>meteorEvent(s,{p:0,i:0,...e},seat,{sides:[{field:[{code:24696097}]}]})
  send({kind:'chain',zone:4,code:24696097})
  send({kind:'reveal',adjust:[],count})
  const grant=s.stars[seat*10]
  assert.equal(grant.count,count)
  for(let j=1;j<=count;j++){
   send({kind:'declare'});send({kind:'declare',redirect:true})
   assert.equal(grant.used,j)
  }
  send({kind:'leave'})
  assert(!s.stars[seat*10])
 }
}
console.log('PASS both seats, 0-5 tuners and redirection')

{
 const {departureKind,visibleEvents}=await import('../engine/visual-moves.mjs')
 for(const [reason,zone,kind] of [[1,16,'destroy'],[2,16,'tribute'],[8,16,'material'],[64,16,'grave'],[64,32,'banish'],[64,2,'return'],[64,4,'control']]){
  assert.equal(departureKind(reason,zone),kind)
 }
 const events=[{kind:'leave',why:'resolved'}]
 const duel={events,visualMoves:new Map([[0,{kind:'tribute'}]])}
 assert.equal(visibleEvents(duel)[0].visual.kind,'tribute')
 assert(!('visual' in events[0]))
 const {cueEvent}=await import('../effects/event-layer.js')
 const s={},send=e=>cueEvent(s,e,0)
 send({kind:'chain',p:1,zone:4,i:0,link:1,code:73580471,monster:true})
 send({kind:'chain',p:0,zone:4,i:2,link:2,code:44508094,monster:true})
 send({kind:'solving',stack:[{link:2,code:44508094}],denials:[{link:1}]})
 send({kind:'negate',link:1})
 send({kind:'leave',p:1,i:0,why:'destroy'})
 send({kind:'resolve',link:2,code:44508094})
 send({kind:'resolve',link:1,code:73580471})
 assert(s.cues.some(c=>c.kind==='protect'))
 assert(!s.cues.some(c=>c.kind==='rose'))
 send({kind:'chain',p:1,zone:4,i:0,link:1,code:73580471,monster:true})
 send({kind:'solving',stack:[{link:1,code:73580471}]})
 // A different monster leaves while the source survives.
 send({kind:'leave',p:1,i:3,why:'destroy'})
 send({kind:'resolve',link:1,code:73580471})
 assert(s.cues.some(c=>c.kind==='rose'))
}
console.log('PASS presentation metadata, cancellation and protection')

{
 const {flightFrames,flightPath}=await import('../effects/meteor.js')
 const {Vector3}=await import('three')
 const enter=Array.from({length:180},(_,i)=>[i*4,0,-200+i,.1,.1,.1,new Uint16Array([0,0,0,10,5,8])])
 const frames=flightFrames({clips:{enter}})
 assert.equal(frames.length,49)
 assert.deepEqual(frames[0],frames[48])
 const start=new Vector3(0,.32,0),goal=new Vector3(.71,.1,.82)
 for(const i of [0,1,2,3,4]){
  const at=i===4?.315:.56
  const standby=flightPath(start,goal,i,0,0,.72)
  const hit=flightPath(start,goal,i,at,0,.72)
  assert(standby.pos.distanceTo(start)<.0001)
  const nose=new Vector3(-.02,-.09,.43).applyQuaternion(hit.q).multiplyScalar(.72).add(hit.pos)
  assert(nose.distanceTo(goal)<.12)
 }
 const loop=r=>flightPath(start,goal,4,.33+r*.58,r,.72)
 assert(loop(.5).pos.y>start.y+.5)
 assert(loop(.26).trail.y>0&&loop(.72).trail.y<0)
 assert(loop(1).pos.distanceTo(start)<.0001)
 console.log('PASS centered wing poses, nose contact, climbing turn and recovery')
}

for(const [mode,ratio] of [['full',1],['standard',.77],['fast',.52]]){
 for(const [sync,red,start] of [[false,false,.88],[true,false,1.74],[true,true,1.39]]){
  assert.equal(entrance(mode,sync,red).start,start*ratio)
 }
}

import {firingLine,styles} from '../effects/attack-paths.js'
import {clashMs,soloMs} from '../racing/beats.mjs'
{
 const emitters=[0,5,8,14,111,124,139,159,162,171]
 for(const [code,id] of Object.entries(styles)){
  assert(soloMs(+code)>=1260)
  if(!emitters.includes(id))continue
  for(const side of [-1,1])for(const pair of [true,false]){
   const stage={},goal={x:pair?0:-side*3,y:3,z:pair?-7:-2}
   const yaw=firingLine(stage,id,side,goal,4,pair)
   assert((stage.x-goal.x)*side>=6)
   assert(Math.sin(yaw)*side<0)
   if(id===139)assert(Math.abs(goal.x-stage.x)>10)
  }
 }
 for(const code of [60800381,25862681,74860293]){
  const t=clashMs(74860293,code,false)
  assert(t>3100)
  assert.equal(clashMs(code,74860293,false),t)
 }
 assert.equal(clashMs(25862681,74860293,true),2100)
 console.log('PASS firing lanes, direct attacks and four-wave counter timing')
}

import {reaction} from '../effects/recoil.js'
for(const kind of ['battle','effect','direct']){
 for(const side of [-1,1]){
  const rolls=Array.from({length:141},(_,i)=>reaction({age:i*.01,side,force:1,kind}).roll*-side)
  assert(rolls.every(x=>x>=0))
  assert(rolls.every((v,i)=>!i||(i<=15?v>=rolls[i-1]:v<=rolls[i-1])))
  assert.equal(Math.abs(rolls.at(-1)),0)
 }
}
console.log('PASS single recoil without secondary sway')

// Ordinary opening, with no seeded field or synthetic event.
{
 const {presets}=await import('../engine/decks.mjs')
 const {Duel,stateHash}=await import('../engine/engine.mjs')
 const {visibleEvents,battleRisk}=await import('../engine/visual-moves.mjs')
 const {cueEvent}=await import('../effects/event-layer.js')
 const decks=[97021916,14898066].map(code=>{
  const {main,extra}=structuredClone(presets.find(x=>x.id==='jack'))
  const i=main.indexOf(code)
  assert(i>=0)
  main.push(...main.splice(i,1))
  return {main,extra}
 })
 const duel=new Duel(0,2,false,[],{setup:{seed:[1,2,3,4],decks}})
 try{
  for(const choice of ['召唤 暗黑共鸣者','怪兽区','结束回合','召唤 血腥魔兽人','怪兽区','战斗阶段','攻击 血腥魔兽人','暗黑共鸣者']){
   const {rows,multi}=duel.prompt
   const i=rows.findIndex(r=>r.label.includes(choice))
   assert(i>=0,choice)
   assert(duel.answer(duel.actor,multi?[i]:i))
  }
  const hash=stateHash(duel),events=visibleEvents(duel)
  assert.equal(hash,stateHash(duel))
  assert(events.some(e=>e.kind==='damage'&&e.n>0))
  assert.equal(duel.view(0).sides[0].field[0].code,97021916)
  const strike=events.find(e=>e.kind==='strike')
  assert.deepEqual(strike.visual.protected,[{p:0,i:0}])
  for(const seat of [0,1]){
   const s={cues:[]}
   cueEvent(s,strike,seat)
   assert(!s.cues.length)
   cueEvent(s,{kind:'impact',visual:strike.visual},seat)
   assert.equal(s.cues[0].key,seat*10)
   for(const zone of [4,8,16,32]){
    cueEvent(s,{kind:'target',dest:{p:1,slot:1,zone},link:1},seat)
    const dest=s.cues.at(-1)
    assert.equal(dest.key,zone<16?(1-seat)*10+(zone===4?1:6):20+(1-seat)*2+(zone===16?0:1))
    assert.equal(dest.code,0)
   }
   cueEvent(s,{kind:'resolve',visual:{swaps:[{p:0,i:0,to:1},{p:1,i:1,to:0}]}},seat)
   assert.deepEqual(s.cues.slice(-2).map(x=>[x.key,x.target]),[[10*seat,10*(1-seat)+1],[10*(1-seat)+1,10*seat]])
  }
 }finally{duel.destroy()}
 const card={controller:0,sequence:0,location:4,attack:1000}
 assert.deepEqual(battleRisk({card,target:{...card,controller:1,position:4,defense:1200,destroyed:false}},0),[])
 assert.deepEqual(battleRisk({card,target:null},0),[])
 console.log('PASS engine protection, both seats, zone anchors and swap metadata')
}

{
 const {cueEvent}=await import('../effects/event-layer.js')
 for(const seat of [0,1]){
  for(const [code,kind] of [[44508094,'rayStop'],[60800381,'brake']]){
   const s={}
   cueEvent(s,{kind:'block',p:0,i:0,j:1},seat,{sides:[{field:[{code}]}]})
   assert.equal(s.cues[0].kind,kind)
   assert.equal(s.cues[0].target,(1-seat)*10+1)
  }
  for(let count=0;count<=5;count++){
   const s={},source={p:0,i:0,zone:4,monster:true,link:1,code:24696097}
   const send=kind=>cueEvent(s,{...source,kind},seat)
   send('chain')
   cueEvent(s,{kind:'reveal',count,adjust:Array.from({length:5},(_,i)=>i<count)},seat)
   send('resolve')
   send('chain')
   send('resolve')
   assert.deepEqual(s.cues.filter(c=>c.kind==='copies').map(c=>c.count),count>1?[count]:[])
  }
 }
}
console.log('PASS both seats, attack cancellation and reveal-scoped copies')

{
 const {meteorEvent}=await import('../effects/meteor.js')
 for(const seat of [0,1])for(const kind of ['standDown','block']){
  const key=seat*10+2,grant={count:3,used:0},s={stars:{[key]:grant}}
  const send=e=>meteorEvent(s,{p:0,i:2,...e},seat)
  send({kind:'declare'})
  send({kind:'declare',redirect:true})
  send({kind})
  assert.equal(grant.spent,1)
  assert.equal(grant.retiring.pilot,0)
  send({kind:'declare'})
  send({kind:'strike'})
  assert.equal(grant.spent,2)
  assert(!grant.retiring)
  send({kind:'leave'})
  assert(!s.stars[key])
 }
}
console.log('PASS interrupted, redirected and resumed meteor attacks from both seats')

{
 const {fullField,fitSlot}=await import('../effects/tiers.js')
 const {Vector3}=await import('three')
 const make=(p,i)=>({userData:{p,i},actor:{span:11},dimensions:new Vector3(1,.7,1),height:.7,span:1})
 const team=Array.from({length:5},(_,i)=>make(0,i))
 assert.equal(fullField({children:team.slice(0,3)}).size,0)
 const children=[...team,...team.map((o,i)=>make(1,i)),make(1,6),{...make(0,0),fixed:true}]
 const slots=fullField({children})
 assert.equal(slots.size,10)
 for(const sign of [-1,1])for(const h of [3.97,9.55,30]){
  const positions=new Set()
  for(const o of team){
   const slot=slots.get(o),scale=fitSlot(slot,sign,o,11,h,6.7,.8)
   assert(scale>0&&slot.goal.y+scale*o.height<h)
   assert(slot.goal.x*sign>0)
   positions.add(slot.goal.toArray().join())
  }
  assert.equal(positions.size,5)
 }
 const {mapPass}=await import('../racing/visibility.js')
 // Road and actor passes must share the post-attack camera, once per view.
 const views=[]
 const world={updateMatrixWorld(){},onBeforeRender(r,s,c){c.fov-=1}}
 const camera={userData:{},fov:50,updateMatrixWorld(){}}
 const pass=mapPass({render(s,c){s.onBeforeRender(this,s,c);views.push(c.fov)}},world,()=>[])
 pass.stats.enabled=false
 world.userData.prepareRoadView(camera)
 views.push(camera.fov)
 pass.draw(world,camera)
 pass.draw(world,camera)
 assert.deepEqual(views,[49,49,48])
 const calls=[]
 const {sky}=mapPass({setClearColor:c=>calls.push(c),clear:()=>calls.push('clear')},{},()=>[])
 sky.setClearColor(0x111e30,1);sky.clear();sky.setClearColor(0,0)
 assert.deepEqual(calls,[0x111e30,'clear',0])
}
console.log('PASS dense escort slots, headroom and district sky clearing')

// Shared vertices, a collapsed face and an unused vertex across pose changes.
{
 const {updateActorNormals}=await import('../effects/actor.js')
 const {BufferGeometry,Float32BufferAttribute}=await import('three')
 const mesh=new BufferGeometry()
 mesh.setAttribute('position',new Float32BufferAttribute([0,0,0, 2,0,0, 1,.5,0, 0,0,1, 0,2,4],3))
 mesh.setIndex([0,1,2, 2,1,3, 1,1,2])
 for(const z of [0,.37,-2]){
  mesh.attributes.position.setZ(2,z)
  const expected=mesh.clone(),prior=mesh.attributes.normal,version=prior?.version??0
  expected.computeVertexNormals()
  updateActorNormals(mesh)
  assert.deepEqual(mesh.attributes.normal.array,expected.attributes.normal.array)
  if(prior)assert.equal(mesh.attributes.normal,prior)
  assert.equal(mesh.attributes.normal.version,version+1)
  expected.dispose()
 }
 mesh.dispose()
}

// A pack may add a public monster without changing the engine or card tables.
{
 const {installProfiles,validateProfile,styles,profile,materialFor,accent,ranged}=await import('../effects/profiles.js')
 const {readProfiles,actorFiles}=await import('../server/actor-files.mjs')
 const {soloMs,clashMs}=await import('../racing/beats.mjs')
 const {mkdtempSync,mkdirSync,writeFileSync,rmSync}=await import('node:fs')
 const {tmpdir}=await import('node:os')
 const {join}=await import('node:path')
 const dir=mkdtempSync(join(tmpdir(),'actor-config-')),code=99990321
 const file=join(dir,'local','assets','actor-profiles.json')
 const pack={attack:'bolt',span:1.6,lift:.8,entry:'auto',contact:.42,origin:[0,.7,.2],range:7,color:'#00ccff',material:'petals'}
 const warnings=[]
 try{
  mkdirSync(join(dir,'local','assets'),{recursive:true})
  writeFileSync(join(dir,'local','assets','actor'+code+'.json.gz'),'fixture')
  const ids=new Set(actorFiles(dir).keys())
  const load=()=>readProfiles(dir,ids,m=>warnings.push(m))
  assert.deepEqual(load(),{})
  writeFileSync(file,JSON.stringify({version:1,cards:{[code]:pack,1:{attack:'glide'}}}))
  const valid=load()
  assert.deepEqual(valid,{[code]:pack})
  assert.equal(warnings.length,1)
  installProfiles(ids,valid)
  assert.equal(styles[code],8)
  assert(ranged.has(styles[code]))
  assert.equal(materialFor(code),14)
  assert.equal(accent(code),0x00ccff)
  assert.equal(soloMs(code),1850)
  assert.equal(clashMs(code,44508094,true),2100)
  for(const bad of [{attack:'constructor'},{attack:'meteor'},{attack:null},{lift:Infinity},{span:-1},{shader:'x'},{origin:[1,2]},{attack:'jab',range:10},{contact:0},{entry:'script'},{tint:'red'}]){
   assert.equal(validateProfile(bad,code),false)
  }
  writeFileSync(file,'{')
  assert.deepEqual(load(),{})
  installProfiles(ids,{[code]:{attack:'rush',reach:[0,.1,.4]}})
  assert(!ranged.has(styles[code]))
  assert.equal(soloMs(code),2100)
  installProfiles(ids)
  assert.equal(styles[code],3)
  assert.equal(profile(code),undefined)
 }finally{
  installProfiles([])
  rmSync(dir,{recursive:true,force:true})
 }
 assert.equal(styles[code],undefined)
 assert.equal(styles[25862681],139)
 console.log('PASS pack profile validation, fallback, attack timing and reload')
}

// A small fallback monster and an animated model both clear the road.
// The temporary displacement must not leak into the formation anchor.
import {gateLift} from '../effects/passage.js'
for(const actor of [null,{}])for(const sync of [false,true]){
 const o={actor,position:{y:.15},height:.62,scale:{y:1},currentSpan:1.1}
 const lift=gateLift(o,sync,30)
 assert(lift+.15+.62*.52>=(sync?3:1.58))
 assert.equal(gateLift(o,sync,1),0)
 assert.equal(o.position.y,.15)
}

// Back-row activation follows the mesh. A grave effect must not light slot 9.
{
 const {cueEvent}=await import('../effects/event-layer.js')
 const {backlight}=await import('../effects/backlight70.js')
 const {Group}=await import('three')
 const s={tempo:'fast'},old={sides:[{field:{5:{position:8},6:{position:8}}}]}
 const send=(i,link,trap,zone=8)=>cueEvent(s,{kind:'chain',zone,i,link,p:0,trap},0,old)
 send(5,1,false);send(6,2,true);send(7,3,false);send(0,4,true,16)
 const [spell,trap,hand,grave]=s.cues
 assert.equal(grave.edgeStart,undefined)
 for(const cue of [spell,trap,hand]){
  const o=new Group()
  assert(cue.len>=cue.edgeStart+.53)
  cue.age=cue.edgeStart+.15
  backlight(o,false,false,cue)
  assert.equal(o.edge70.material.uniforms.activation.value,cue===trap?-1:1)
  cue.age=cue.len
  backlight(o,false,false,cue)
  assert.equal(o.edge70.visible,false)
  backlight(o,true,true)
  assert.equal(o.edge70.material.uniforms.activation.value,0)
  assert.equal(o.edge70.material.uniforms.power.value,1.12)
 }
 cueEvent(s,{kind:'negate',link:2},0)
 assert.equal(s.cues.at(-1).kind,'trapOff')
}
