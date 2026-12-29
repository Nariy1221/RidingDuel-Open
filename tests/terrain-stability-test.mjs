import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {escortHeight} from '../effects/visual-rail.js'

const flat=new Matrix4()
const above=new Matrix4().makeTranslation(0,1,0)
const below=new Matrix4().makeTranslation(0,-1,0)
assert.equal(escortHeight(flat,null,0,.2,3),.2)
assert.equal(escortHeight(flat,above,0,.012,3),.012)
assert.equal(escortHeight(flat,below,0,.012,3),.012)
assert.equal(escortHeight(flat,above,0,.2,.18),.2)
assert.ok(escortHeight(flat,above,0,.2,.21)<=.21)
assert.ok(escortHeight(flat,above,0,.2,3)<=.26)
assert.ok(escortHeight(flat,below,0,.04,3)>=.025)
assert.ok(escortHeight(flat,below,0,.2,3)>=.09)

// A shared change of basis from rider pitch, bank or cornering must not
// affect the correction. The local x, station and animation remain intact.
const bank=new Matrix4().makeRotationZ(.01).setPosition(0,-.02,-8)
const rail=new Matrix4().makeTranslation(0,0,-8)
const transform=new Matrix4().makeRotationX(.37).multiply(new Matrix4().makeRotationZ(.12)).setPosition(-12,4,83)
const moved=m=>m.clone().premultiply(transform)
for(const x of [-4,0,4]){
 const lift=h=>escortHeight(bank,rail,x,h,2)
 assert.ok(Math.abs(lift(.2)-escortHeight(moved(bank),moved(rail),x,.2,2))<1e-12)
 assert.ok(Math.abs(lift(.4)-lift(.2)-.2)<1e-12)
 const point=new Vector3(x,lift(.2),0).applyMatrix4(bank)
 // The outer lane reaches the 6 cm soft limit, which deliberately leaves a residual.
 if(x===-4)assert.ok(point.y>.194&&point.y<.2)
 else assert.ok(Math.abs(point.y-.2)<.001)
 const local=point.applyMatrix4(bank.clone().invert())
 assert.ok(Math.abs(local.x-x)<1e-12&&Math.abs(local.z)<1e-12)
}
// No time-dependent lag when crossing a short ridge from either direction.
for(let i=-40;i<=40;i++){
 const y=.045*Math.cos(i*.44)
 const road=new Matrix4().makeTranslation(0,y,0)
 assert.ok(Math.abs(y+escortHeight(road,flat,0,.18,2)-.18)<.001)
}
console.log('PASS ground escort stability, plane projection, bank, contact, ceiling and animation')
