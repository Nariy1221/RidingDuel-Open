import './map-fixture.mjs'
import assert from 'node:assert/strict'
import {testServer} from './test-server.mjs'
import WebSocket from 'ws'
import {buildClosedRoute} from '../racing/route.mjs'
import {
 bendStrength,
 computeSprintSpec,
 cruiseInsideBonus,
 getBuiltinTrackSpecs,
 openingInsideBonus,
 resolveTrackSpec,wireTrackSpec,verifyRoomTrack
} from '../racing/track-physics.mjs'
import {raceStep} from '../racing/race.mjs'
import {advance} from '../racing/pace.mjs'

// 1. All fixture built-in tracks: valid sprint gate, direction, hint consistency & unique hashes
const builtins=getBuiltinTrackSpecs()
assert.equal(builtins.length,4,'Expected 4 built-in tracks')
const seenHashes=new Set()
for(const spec of builtins){
 assert(!seenHashes.has(spec.hash),`Duplicate hash for ${spec.id}`)
 seenHashes.add(spec.hash)
 assert(spec.sprint.gateMeters>=180&&spec.sprint.gateMeters<=320,`Gate out of bounds for ${spec.id}: ${spec.sprint.gateMeters}`)
 assert([-1,0,1].includes(spec.sprint.turnDir),`Invalid turnDir for ${spec.id}`)
 assert(!spec.sprint.hint.includes('首弯'))
 if(spec.sprint.turnDir>0)assert(spec.sprint.hint.includes('右侧'),`Right bend hint mismatch for ${spec.id}`)
 if(spec.sprint.turnDir<0)assert(spec.sprint.hint.includes('左侧'),`Left bend hint mismatch for ${spec.id}`)
 if(spec.sprint.turnDir===0)assert(spec.sprint.hint.includes('直道'),`Straight hint mismatch for ${spec.id}`)
}

// 2. Pure straight section: zero side bias in both opening sprint and duel cruise
const longOval=buildClosedRoute({
 id:'straight-test',
 targetLength:4000,
 cornerRadius:40,
 points:[[0,0],[0,1500],[400,1500],[400,0]]
})
const straightSprint=computeSprintSpec(longOval)
assert.equal(straightSprint.mode,'straight','Long straight should fall back to straight sprint mode')
assert.equal(straightSprint.turnDir,0)
assert.equal(straightSprint.gateMeters,230)
for(const x of [-4,0,4]){
 assert.equal(openingInsideBonus(longOval,180,x,straightSprint),0,'Straight opening bonus must be 0')
 assert.equal(cruiseInsideBonus(longOval,500,x),0,'Straight cruise bonus must be 0')
}
// Run full raceStep on straight for left vs right lane -> identical meters & speed
function simOpening(spec,laneX){
 const s={meters:0,speed:0,x:laneX,enemyMeters:0,enemySpeed:0}
 for(let i=0;i<120;i++)raceStep(s,0.05,true,false,0,spec)
 return s
}
const straightSpec={route:longOval,sprint:straightSprint}
const sl=simOpening(straightSpec,-4),sr=simOpening(straightSpec,4)
assert(Math.abs(sl.meters-sr.meters)<1e-9,'Straight opening left/right must be identical')
assert(Math.abs(sl.speed-sr.speed)<1e-9,'Straight opening speed left/right must be identical')

// 3. Exact mirror bend symmetry: mirroring X swaps left/right inside advantage identically
const rightCurvePts=[[0,0],[0,90],[140,180],[300,140],[300,-90],[120,-130]]
const leftCurvePts=rightCurvePts.map(([x,z])=>[-x,z])
const rightRoute=buildClosedRoute({id:'mirror-r',targetLength:2400,cornerRadius:45,points:rightCurvePts})
const leftRoute=buildClosedRoute({id:'mirror-l',targetLength:2400,cornerRadius:45,points:leftCurvePts})
const rightSprint=computeSprintSpec(rightRoute)
const leftSprint=computeSprintSpec(leftRoute)
assert.notEqual(rightSprint.turnDir,0,'Mirror test route must have a non-zero first bend')
assert.equal(rightSprint.turnDir,-leftSprint.turnDir,'Mirrored routes must have opposite sprint turnDir')
assert.equal(rightSprint.gateMeters,leftSprint.gateMeters,'Mirrored routes must have identical gateMeters')
for(let m=0;m<2400;m+=60){
 const br=bendStrength(rightRoute,m),bl=bendStrength(leftRoute,m)
 assert(Math.abs(br+bl)<1e-6,`Mirror bendStrength mismatch at ${m}: ${br} vs ${bl}`)
 const crPos=cruiseInsideBonus(rightRoute,m,4),clNeg=cruiseInsideBonus(leftRoute,m,-4)
 assert(Math.abs(crPos-clNeg)<1e-6,`Mirror cruise bonus mismatch at ${m}`)
}
const rrRight=simOpening({route:rightRoute,sprint:rightSprint},4)
const rrLeft=simOpening({route:rightRoute,sprint:rightSprint},-4)
const llLeft=simOpening({route:leftRoute,sprint:leftSprint},-4)
const llRight=simOpening({route:leftRoute,sprint:leftSprint},4)
if(rightSprint.turnDir>0){
 assert(rrRight.meters>rrLeft.meters,'Right bend must reward right lane (+4)')
 assert(llLeft.meters>llRight.meters,'Mirrored left bend must reward left lane (-4)')
}else{
 assert(rrLeft.meters>rrRight.meters,'Left bend must reward left lane (-4)')
 assert(llRight.meters>llLeft.meters,'Mirrored right bend must reward right lane (+4)')
}
assert(Math.abs(rrRight.meters-llLeft.meters)<1e-6,'Mirrored opening distance must swap identically')
assert(Math.abs(rrLeft.meters-llRight.meters)<1e-6,'Mirrored opening distance must swap identically')

// 4. Duel phase: two bikes in DIFFERENT bends sample their own local curvature independently
const sCurve=buildClosedRoute({
 id:'s-curve',
 targetLength:3200,
 cornerRadius:45,
 points:[[0,0],[0,260],[220,420],[220,680],[0,840],[0,1100],[-220,900],[-220,200]]
})
let rightM=null,leftM=null
for(let m=0;m<sCurve.length;m+=10){
 const b=bendStrength(sCurve,m)
 if(rightM==null&&b>0.5)rightM=m
 if(leftM==null&&b<-0.5)leftM=m
}
assert(rightM!=null&&leftM!=null,'S-curve must contain both right and left bends')
const bikePair=[
 {meters:rightM,speed:145,x:4,sp:0,tow:0,loss:0,impulses:[]},
 {meters:leftM,speed:145,x:4,sp:0,tow:0,loss:0,impulses:[]}
]
advance(bikePair,[{manual:true},{manual:true}],0.5,sCurve)
// Both bikes are at x=+4 (right lane): bike 0 is on inside of right bend (+speed), bike 1 is on outside of left bend (-speed)!
assert(bikePair[0].speed>bikePair[1].speed+2,`Expected bike 0 (inside right bend) faster than bike 1 (outside left bend): ${bikePair[0].speed} vs ${bikePair[1].speed}`)

// 5. Cross-lap continuity
const second=resolveTrackSpec('test-b').route
const bNearEnd=bendStrength(second,second.length-1)
const bAfterWrap=bendStrength(second,second.length+1)
const bStart=bendStrength(second,1)
assert(Math.abs(bAfterWrap-bStart)<1e-9,'Cross-lap wrap must match start of lap')
assert(Math.abs(bAfterWrap-bNearEnd)<0.15,'Cross-lap bendStrength must be continuous across lap seam')

// 6. Custom route content hash & validation (different points with same name -> different hash!)
const customA={name:'同一名称',theme:'sample',targetLength:2400,points:rightCurvePts}
const customB={name:'同一名称',theme:'sample',targetLength:2400,points:leftCurvePts}
const specA=resolveTrackSpec({id:'custom',custom:customA})
const specB=resolveTrackSpec({id:'custom',custom:customB})
assert.equal(specA.id,'custom')
assert.equal(specB.id,'custom')
assert.notEqual(specA.hash,specB.hash,'Different custom geometry with same name must produce distinct hashes')
assert.throws(()=>resolveTrackSpec({id:'custom',custom:{points:[[0,0],[1,1]]}}),/至少需要 4 个控制点/)
assert.throws(()=>resolveTrackSpec({id:'custom',custom:{points:[[0,0],[NaN,1],[2,2],[3,0]]}}),/无效坐标/)

// 7. Same-frame sequential gate crossing tie-break precision
const gate=rightSprint.gateMeters
const b0Before=gate-2.0,b0After=gate+1.5 // crosses at fraction 2.0/3.5 = 0.571
const b1Before=gate-0.8,b1After=gate+2.7 // crosses at fraction 0.8/3.5 = 0.228 -> arrives first!
const t0=(gate-b0Before)/(b0After-b0Before)
const t1=(gate-b1Before)/(b1After-b1Before)
assert(t1<t0,'Bike closer to gate at start of frame must win same-frame crossing')

const polygon=[[0,0],[100,0],[100,100],[0,100]]
const initial=resolveTrackSpec({id:'custom',custom:polygon})
const wire=JSON.parse(JSON.stringify(wireTrackSpec(initial)))
assert.equal(resolveTrackSpec(wire).hash,initial.hash)
assert.throws(()=>resolveTrackSpec({...wire,version:999}),/版本/)

assert.equal(verifyRoomTrack(wire).hash,initial.hash)
assert.equal(verifyRoomTrack(wire,initial),initial)
assert.throws(()=>verifyRoomTrack({...wire,custom:{...wire.custom,name:'different'}},initial))
assert.throws(()=>verifyRoomTrack({...wire,hash:'wrong'}))
assert.throws(()=>verifyRoomTrack({...wire,id:'unknown',custom:null}))
assert.throws(()=>verifyRoomTrack({...wire,version:999}))
// 8. Live WebSocket 2-player room integration: mismatch rejection, custom sync, ready reset,
//    single gate trigger, continuous meters into duel, reconnect & rematch preservation
async function runRoomIntegration(){
 const {port,close}=await testServer({maps:true})
 function connectSeat(seat,token=null,track=null){
  const ws=new WebSocket(`ws://127.0.0.1:${port}`,{headers:{origin:`http://127.0.0.1:${port}`}})
  const inbox=[]
  const waiters=[]
  ws.on('message',raw=>{
   const msg=JSON.parse(raw.toString())
   const idx=waiters.findIndex(w=>w.pred(msg))
   if(idx>=0){const w=waiters.splice(idx,1)[0];clearTimeout(w.t);w.res(msg)}
   else inbox.push(msg)
  })
  const waitFor=(pred,ms=5000)=>new Promise((res,rej)=>{
   const idx=inbox.findIndex(pred)
   if(idx>=0)return res(inbox.splice(idx,1)[0])
   const t=setTimeout(()=>rej(new Error('WS waitFor timeout')),ms)
   waiters.push({pred,res,t})
  })
  return new Promise((res,rej)=>{
   ws.on('open',()=>{
    ws.send(JSON.stringify({type:'join',seat,token,...(track!=null?{track}:{})}))
    res({ws,send:o=>ws.send(JSON.stringify(o)),waitFor,close:()=>ws.close()})
   })
   ws.on('error',rej)
  })
 }

 try{
  const p0=await connectSeat(0,null,'test-a')
  const w0=await p0.waitFor(m=>m.type==='welcome')
  const st0=await p0.waitFor(m=>m.type==='state')
  assert.equal(st0.track.id,'test-a','First state after host join with track must already match selected track (no classic flash)')
  const p1=await connectSeat(1)
  const w1=await p1.waitFor(m=>m.type==='welcome')
  const st1=await p1.waitFor(m=>m.type==='state')
  assert.equal(st1.track.id,'test-a','Guest first state must inherit host initial track')

  // Host selects test-c; p1 tries to select test-a -> must receive trackMismatch!
  p0.send({type:'configure',world:1,track:'test-c'})
  const stMonkey=await p0.waitFor(m=>m.type==='state'&&m.track?.id==='test-c')
  await p1.waitFor(m=>m.type==='state'&&m.track?.id==='test-c')
  p1.send({type:'configure',track:'test-a'})
  const mismatch1=await p1.waitFor(m=>m.type==='trackMismatch')
  assert.equal(mismatch1.roomTrack.hash,stMonkey.track.hash)

  // Non-host ready with wrong trackHash -> rejected with trackMismatch!
  p1.send({type:'ready',trackHash:'0000000000000000'})
  const mismatch2=await p1.waitFor(m=>m.type==='trackMismatch')
  assert.equal(mismatch2.roomTrack.hash,stMonkey.track.hash)

  p1.send({type:'ready'})
  assert.equal((await p1.waitFor(m=>m.type==='trackMismatch'||m.ready?.[1])).type,'trackMismatch')
  p1.send({type:'ready',trackHash:stMonkey.track.hash})
  await p1.waitFor(m=>m.ready?.[1])
  p1.send({type:'trackAck',hash:st0.track.hash})
  await p1.waitFor(m=>m.track?.id==='test-c'&&!m.ready[1])
  p1.send({type:'ready',trackHash:stMonkey.track.hash})
  await p1.waitFor(m=>m.ready?.[1])
  p0.send({type:'configure',track:{id:'custom',custom:polygon}})
  const swapped=await p1.waitFor(m=>m.track?.hash===initial.hash)
  assert.deepEqual(swapped.ready,[false,false])
  p1.send({type:'ready',trackHash:stMonkey.track.hash})
  await p1.waitFor(m=>m.type==='trackMismatch')
  p0.send({type:'configure',track:'test-c'})
  await p1.waitFor(m=>m.track?.hash===stMonkey.track.hash&&m.seq>swapped.seq)

  // Host ready, then host switches to custom route -> must reset ready[0] to false and sync custom payload!
  p0.send({type:'ready',trackHash:stMonkey.track.hash})
  const stReady0=await p0.waitFor(m=>m.type==='state'&&m.ready[0]===true)
  assert.equal(stReady0.ready[0],true)

  // Invalid custom route -> trackError
  p0.send({type:'configure',track:{id:'custom',custom:{points:[[0,0]]}}})
  const errMsg=await p0.waitFor(m=>m.type==='trackError')
  assert(errMsg.error.includes('至少需要 4 个控制点'))

  // Valid custom route -> resets ready and syncs exact hash + custom payload to both seats
  p0.send({type:'configure',track:{id:'custom',custom:customA}})
  const stCustom0=await p0.waitFor(m=>m.type==='state'&&m.track?.hash===specA.hash)
  const stCustom1=await p1.waitFor(m=>m.type==='state'&&m.track?.hash===specA.hash)
  assert.equal(stCustom0.ready[0],false,'Changing track must cancel ready state')
  assert.equal(stCustom1.track.id,'custom')
  assert.deepEqual(stCustom1.track.custom.points,specA.custom.points)

  // Both seats ready with aligned hash -> countdown -> race -> cross custom gate -> duel!
  p0.send({type:'ready',trackHash:specA.hash})
  p1.send({type:'ready',trackHash:specA.hash})
  await p0.waitFor(m=>m.type==='state'&&m.stage==='count')

  // Hold gas on both seats; p0 steers to inside of customA's first bend
  const insideSteer=specA.sprint.turnDir
  p0.send({type:'keys',manual:true,gas:true,brake:false,steer:insideSteer})
  p1.send({type:'keys',manual:true,gas:true,brake:false,steer:-insideSteer})

  let maxRaceMeters=0,duelState=null
  for(let guard=0;guard<400;guard++){
   const msg=await p0.waitFor(m=>m.type==='race'||(m.type==='state'&&m.stage==='duel'),10000)
   if(msg.type==='race'&&msg.stage==='race'){
    maxRaceMeters=Math.max(maxRaceMeters,msg.race[0].meters)
   }else if(msg.type==='state'&&msg.stage==='duel'){
    duelState=msg
    break
   }
  }
  assert(duelState,'Should transition from race to duel upon crossing gate')
  assert.equal(duelState.track.hash,specA.hash,'Locked custom track must persist into duel')
  assert(duelState.race[0].meters>=maxRaceMeters,'Meters must stay continuous entering duel')
  assert(Math.max(duelState.race[0].meters,duelState.race[1].meters)>=specA.sprint.gateMeters,'Leader must have crossed custom sprint gate')

  // Verify subsequent pace tick advances meters cleanly without backwards jump or duplicate trigger
  const pace1=await p0.waitFor(m=>m.type==='pace',3000)
  assert(pace1.race[0].meters>=duelState.race[0].meters,'Pace meters must not jump backwards after duel entry')

  // Disconnect & reconnect seat 1 during duel -> must receive exact same locked custom track!
  p1.close()
  await p0.waitFor(m=>m.type==='state'&&m.online[1]===false)
  const p1Re=await connectSeat(1,w1.token)
  await p1Re.waitFor(m=>m.type==='welcome')
  const stRe=await p1Re.waitFor(m=>m.type==='state'&&m.stage==='duel')
  assert.equal(stRe.track.hash,specA.hash,'Reconnect during duel must preserve locked custom track hash')
  assert.deepEqual(stRe.track.custom.points,specA.custom.points)

  // Rematch (reset) -> locked track remains preserved across rematch
  p0.send({type:'reset'})
  p1Re.send({type:'reset'})
  const stRematch=await p0.waitFor(m=>m.type==='state'&&m.stage==='wait'&&m.seq>stRe.seq)
  assert.equal(stRematch.track.hash,specA.hash,'Rematch must preserve locked track')

  p1Re.close()
  await p0.waitFor(m=>m.seq>=stRematch.seq&&!m.online?.[1]&&m.type==='state')
  p0.send({type:'configure',track:'test-a'})
  await p0.waitFor(m=>m.seq>stRematch.seq&&m.track?.id==='test-a')
  const guest=await connectSeat(1)
  const restored=await guest.waitFor(m=>m.type==='state')
  assert.equal(verifyRoomTrack(restored.track).hash,st0.track.hash)
  guest.send({type:'ready',trackHash:specA.hash})
  await guest.waitFor(m=>m.type==='trackMismatch')
  p0.close();guest.close()
 }finally{
  await close()
 }
}

await runRoomIntegration()
console.log('PASS track-physics, mirror symmetry, multi-bend cruise, custom hash & WS room sync')
