import assert from 'node:assert/strict'
import {movieMotion,decodeRide,encodeRide} from '../client/movie-motion.mjs'
import {timeline} from '../racing/motion.mjs'

const race=[{meters:100,speed:144,x:-2},{meters:97,speed:144,x:2}]
const start={race,still:true,stamp:0}
const feed=movieMotion(0)
feed.add(start,0)
assert.equal(feed.read(5000).meters,300)
assert.deepEqual(feed.read(5000),feed.read(5000))
assert.equal(feed.read(10000).meters,500)
const live=timeline(0)
live.add(start,0)
assert.equal(live.read(5000).meters,110)

const opposite=movieMotion(1)
opposite.add(start,0)
for(const [time,distance] of [[10000,100],[11000,6000],[12500,6050],[18000,6100]]){
 const packet={race:[{meters:distance,speed:160,x:2},{meters:distance-6,speed:145,x:-2}]}
 const old=feed.read(time)
 for(const f of [feed,opposite])f.add(packet,time)
 const at=feed.read(time)
 assert.equal(at.meters,old.meters)
 assert.equal(at.x,old.x)
 assert.equal(at.v,old.v)
 assert.ok(feed.read(time+500).meters>old.meters+10)
 assert.equal(feed.read(time+500).other.meters,opposite.read(time+500).meters)
 assert.equal(feed.read(time+500).gap,-opposite.read(time+500).gap)
 const resumed=movieMotion(0)
 resumed.add({...packet,still:true,origin:decodeRide(encodeRide(feed.origin()))},0)
 assert.ok(Math.abs(resumed.read(500).meters-feed.read(time+500).meters)<.001)
}
assert.equal(decodeRide('1,2,3,4,5'),undefined)
assert.equal(decodeRide('1,-10,0,0,0,0'),undefined)
console.log('PASS continuous playback, time freeze, sparse snapshots, perspective, seek and live disconnect guard')
