import assert from 'node:assert/strict'
import {advance,frame,recordPlay,moveBikes} from '../racing/pace.mjs'
const initial=()=>[0,1].map(p=>({x:p?1.85:-1.85,meters:p?230:235,speed:170,tow:0,loss:0,sp:0,impulses:[]}))
const gap=r=>r[0].meters-r[1].meters
function simulate(r,seconds,keys=[{},{}]){
 const history=[]
 for(let n=0;n<20*seconds;n++){
  const before=r.map(c=>c.meters)
  advance(r,keys,.05)
  const bikes=frame(r)
  bikes.forEach((b,i)=>assert(b.meters>before[i]&&b.speed>=65&&b.speed<=240))
  if(Math.abs(gap(r))<4)assert(Math.abs(bikes[1].x-bikes[0].x)>=1.849)
  history.push(gap(r))
 }
 return history
}
// Steering held across the start gate must survive the first duel tick.
for(const hz of [30,60,144]){
 const bikes=initial(),dt=1/hz
 bikes[0].x=-6.7;bikes[1].x=6.7
 advance(bikes,[{manual:true,steer:-1},{manual:true,steer:1}],.15)
 assert.deepEqual(bikes.map(b=>b.x),[-6.7,6.7])
 for(let i=0;i<5*hz;i++){
  const x=bikes[0].x
  advance(bikes,[{},{}],dt)
  assert(bikes[0].x>=x&&bikes[0].x-x<=4*dt+1e-6)
  if(!i)assert(bikes[0].x-x<.005)
  assert(Math.abs(bikes[0].x+bikes[1].x)<1e-6)
 }
 assert(Math.abs(bikes[0].x+1.85)<.04)
}
const r=initial()
const margins=simulate(r,23)
assert(margins[119]>1&&margins[180]<-2&&margins[400]>2)
const fast=initial();fast[1].sp=4
simulate(fast,4);assert(gap(fast)<-6)
const throttle=initial()
simulate(throttle,3,[{}, {manual:true,gas:true,steer:-1}])
assert(gap(throttle)<0)
simulate(throttle,5,[{}, {manual:true,brake:true,steer:-1}])
assert(gap(throttle)>0)
const hit=initial()
recordPlay(hit,{sides:[{sp:0,field:[]},{sp:0,field:[{code:70902743}]}],events:[{kind:'strike',p:1,i:0},{kind:'damage',p:0,n:3000,hit:'direct'}]})
simulate(hit,1.4);assert.equal(hit[0].loss,0)
const old=hit[0].speed
simulate(hit,.1);assert(old-hit[0].speed>40)
const bottom=hit[0].speed
simulate(hit,1.7);assert(gap(hit)<0&&hit[0].speed>bottom)
console.log('PASS catch-up, pass, retake, SPC, throttle/brakes, separated lanes, timed damage and recovery')

const drive=initial()
simulate(drive,6,[{manual:true,gas:true,steer:1},{}])
assert(gap(drive)>50 && drive[0].x>5)
const lead=gap(drive)
simulate(drive,3)
assert(gap(drive)>lead-12)
simulate(drive,7,[{manual:true,brake:true,steer:-1},{}])
assert(gap(drive)<-25 && drive[0].x<-5)
console.log('PASS manual lead, sustained distance, braking and opposite pass')
const together=initial()
together[0].meters=together[1].meters
moveBikes(together,.5,h=>{together[0].x+=h*6;together[1].x-=h*6})
assert(together[1].x-together[0].x>=1.849&&together[0].contact===1)
const bumper=initial()
bumper[0].x=bumper[1].x=0
bumper[0].speed=75;bumper[1].speed=228
moveBikes(bumper,.15,h=>bumper.forEach(r=>r.meters+=r.speed*h/3.6))
assert(gap(bumper)>=4.049&&bumper[1].speed<100&&bumper[1].impact==='追尾')
const swapped=initial()
swapped[0].x=3;swapped[1].x=-3
simulate(swapped,1,[{manual:true},{manual:true,gas:true}])
assert(frame(swapped)[0].x>frame(swapped)[1].x&&gap(swapped)<0)
console.log('PASS side impact, rear impact, swapped lanes pass')
import {timeline,closingLabel} from '../racing/motion.mjs'
const pair=[timeline(0),timeline(1)]
const sample=ms=>({stamp:ms,race:[{x:-2,speed:149,meters:20+ms*149/3600},{x:2,speed:183,meters:ms*183/3600}]})
let prev=Infinity
for(let t=0;t<=3100;t+=10){
 if(t%50===0)for(const feed of pair)feed.add(sample(t),t+5)
 if(t%50===30)for(const feed of pair)feed.add(sample(t-30),t+5) // state change with no movement
 const [us,them]=pair.map(feed=>feed.read(t+5))
 const expected=20-34*Math.max(t-70,0)/3600
 assert(Math.abs(us.gap-expected)<1e-7)
 assert.equal(us.gap,-them.gap)
 assert(us.gap<=prev);prev=us.gap
 if(t===1070)assert.equal(closingLabel(us),'对方追近 9.4 m/s')
 if(t%1000===70)console.log('149 vs 183',t-70,us.gap.toFixed(2),closingLabel(us))
}
const rebound=initial()
rebound[0].meters=rebound[1].meters
rebound[0].x=-.93;rebound[1].x=.93
advance(rebound,[{manual:true,steer:1},{manual:true,steer:-1}],.05)
assert(rebound.every(b=>b.speed<143&&b.contact===1))
const speedAfter=rebound[0].speed
advance(rebound,[{manual:true},{manual:true}],.4)
assert(rebound[1].x-rebound[0].x>5)
assert(rebound[0].speed>speedAfter)
console.log('PASS rebound',rebound.map(b=>[b.x.toFixed(2),b.change]))

// A lethal state reuses the last tick. The CPU path may still emit one pace
// after it. Both screens must ride up to the skid cue without another hit.
const packet={stamp:0,race:[{x:-2,meters:100,speed:144},{x:2,meters:90,speed:108}]}
for(const winner of [0,1]){
 const game={winner,sides:[0,1].map(p=>({lp:p===winner?4000:0})),
  events:[{kind:'damage',p:1-winner,n:2500,hit:'direct'}]}
 const feeds=[timeline(0),timeline(1)]
 for(const stream of feeds){
  stream.add(packet,0)
  stream.add({...packet,stage:'end',game},0)
  stream.add({...packet,stamp:50},50)
 }
 for(const ms of [320,1000,3200,6480]){
  const [a,b]=feeds.map(stream=>stream.read(ms))
  assert(Math.abs(a.meters-(100+(ms-70)*40/1000))<1e-7)
  assert(Math.abs(b.meters-(90+(ms-70)*30/1000))<1e-7)
  assert.deepEqual(a.own,b.other)
  assert.deepEqual(a.other,b.own)
 }
 const next=timeline(winner)
 next.add(packet,0)
 assert.equal(next.read(320).meters,next.read(6480).meters)
 next.add({...packet,stage:'end',game},6480)
 assert.equal(next.read(6480).meters,winner?97.5:110)
 assert.equal(next.read(7480).meters,winner?127.5:150)
}
console.log('PASS knockout coast, duplicate stamp, CPU trailing tick, both seats and disconnect cap')
