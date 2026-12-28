import assert from 'node:assert/strict'
import {elapsed,frame20,pillarCut,fullPillar} from '../effects/time20.js'
import {makePillar} from '../effects/sync-pillar.js'
import {Group} from 'three'

for(const anime of [true,false]){
 const cut=pillarCut(.36,anime)
 assert(Math.abs(cut-.36-elapsed(fullPillar,anime)-.15)<1e-9)
 assert(cut+.33<elapsed(7.88,anime)+.36)
 const old=anime?4.33:6.94/2.7
 assert.equal(elapsed(6.94,anime),old)
 assert.ok(Math.abs(elapsed(8,anime)-(anime?4.68+.12/.59*.22:8/2.7)-.46)<1e-8)
 for(let i=6000;i<=9100;i++){
  const r=i/1000
  assert.ok(elapsed(r,anime)>elapsed(r-.001,anime))
  assert.ok(Math.abs(frame20(elapsed(r,anime),anime)-r)<1e-8)
 }
}
const root=new Group(),beam=makePillar(root),[shaft]=root.children
const pos=shaft.geometry.attributes.position
for(const cameraX of [-4.25,0,3.85])for(const cameraZ of [7,15,24])for(const radius of [2.4,5.1]){
 const params={time:7.46,blast:1,clear:0,radius,cameraZ,cameraX,cameraY:3.2,height:cameraX===0?5.86:4.53,curve:z=>.0004*z*z}
 beam.update(params)
 assert(shaft.visible&&pos.getZ(0)>cameraZ&&pos.getZ(pos.count-1)<-180)
 assert(pos.array.every(Number.isFinite))
 for(let i=0;i<pos.count;i+=49){
  const z=pos.getZ(i)
  if(Math.abs(z-cameraZ)<1)assert(pos.getY(i)-params.height<Math.hypot(cameraX-params.curve(cameraZ),params.cameraY-params.height))
 }
 beam.update({...params,clear:1})
 assert(!shaft.visible)
}
console.log('PASS pillar timing, 18 camera and clearance cases')

import {insertView} from '../effects/time20.js'
for(const mode of ['ride','close','blue']){
 const anime=mode==='blue',cut=pillarCut(.36,anime)
 for(const age of [cut-.15,cut-.001,cut,cut+.01]){
  assert.equal(insertView(mode,frame20(age-.36,anime),age,cut),age<cut?mode:'ride')
 }
}
