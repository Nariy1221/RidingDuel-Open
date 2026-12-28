import assert from 'node:assert/strict'
import {sprintTick} from '../racing/sprint.mjs'
import {resolveTrackSpec} from '../racing/track-physics.mjs'
import {moveBikes} from '../racing/pace.mjs'
import {raceStep} from '../racing/race.mjs'

const track=resolveTrackSpec('classic'),gate=track.sprint.gateMeters
const bike=(meters,speed,x)=>({meters,speed,x,enemySpeed:0,enemyMeters:0})
const gas={gas:true},brake={brake:true},noDraw=()=>assert.fail('unexpected tie')
// Captured in TASK-1312. Both finish during one server tick, but the
// accelerating rider passes the braking rider only AFTER the gate.
const incidents=[
 [.05,203.81718343303638,216,204.052375455487,196.96786608797163,.0360238650153167],
 [.15,200.32967350936605,192.49999999999932,200.25020254419974,208.5687178437281,.10200776899970448]
]
for(const [dt,a,v,b,w,time] of incidents){
 for(const swap of [false,true]){
  const race=[bike(a,v,-2.4),bike(b,w,2.4)],keys=[gas,brake]
  if(swap){race.reverse();keys.reverse()}
  const before=structuredClone(race)
  const result=sprintTick(race,keys,dt,track,-1,noDraw)
  const coarse=race.map((r,i)=>(gate-before[i].meters)/(r.meters-before[i].meters))
  assert.equal(result.first,swap?0:1)
  assert.ok(coarse[result.first]>coarse[1-result.first])
  assert.ok(Math.abs(result.fraction*dt-time)<1e-10)
  assert.equal(result.atGate[result.first].meters,gate)
  assert.ok(result.atGate[1-result.first].meters<gate)
  moveBikes(before,dt,h=>before.forEach((r,i)=>raceStep(r,h,keys[i].gas,keys[i].brake,0,track)))
  assert.deepEqual(race,before)
  console.log('PASS physical finish',dt,swap,result.first,result.fraction*dt)
 }
}
const flat={sprint:{gateMeters:gate}}
for(const dt of [1/120,1/60,.05,.15]){
 for(const seat of [0,1]){
  const r=[bike(gate-.2,180,-2),bike(gate-.2,180,2)]
  let draws=0
  const tie=sprintTick(r,[gas,gas],dt,flat,-1,n=>{assert.equal(n,2);draws++;return seat})
  assert.equal(draws,1)
  assert.equal(tie.first,seat)
  assert.equal(tie.atGate[0].meters,tie.atGate[1].meters)
 }
 const pair=[bike(gate-.2,180,-2),bike(gate-.2,180,2)]
 assert.equal(sprintTick(pair,[{},gas],dt,flat,-1,noDraw).first,1)
}
const side=[bike(gate-.5,100,-.93),bike(gate-.6,100,.93)]
assert.equal(sprintTick(side,[{steer:1},{steer:-1}],.05,flat,-1,noDraw).first,0)
assert.equal(side[0].impact,'侧撞')
const rear=[bike(gate-2,65,0),bike(gate-6.06,220,0)]
assert.equal(sprintTick(rear,[brake,gas],.05,flat,-1,noDraw),null)
assert.equal(rear[1].impact,'追尾')
assert.equal(sprintTick(rear,[brake,gas],.15,flat,-1,noDraw).first,0)
console.log('PASS ties, different step sizes, side and rear contact')
