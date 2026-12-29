import assert from 'node:assert/strict'
import * as T from 'three'
import {cueStrike} from '../effects/shot-cue.js'
import {combat,breath} from '../effects/combat.js'
import {warrior} from '../effects/warrior923.js'
import {release,impact,stage} from '../effects/nova/strike900.mjs'

const dummy=new T.Group()
dummy.actor={}
const junk=warrior(dummy,[])
const run=combat(new T.Scene())
const v=(z=0)=>new T.Vector3(0,0,z)
const actor={muzzle:()=>v()}
for(const hz of [30,60,120])for(const gap of [-90,4,90]){
 const d={impact:1.85}
 cueStrike(d,actor,1)
 const cue=d.shotCue
 assert.equal(cue.kind,'beam')
 let end
 const fx={glow(){},ray(p,q){end=q.z}}
 for(const dt of [0,1/hz,.15]){
  breath(fx,v(),v(gap),dt+cue.release-d.impact,0,true,false)
  if(!dt)assert.ok(Math.abs(end)<1e-9)
  else if(dt===.15)assert.ok(Math.abs(end-gap)<1e-9)
  else assert.ok(end/gap>0&&end/gap<1)
 }
 run(null,{action:-1,strike:d})
 assert.equal(d.shotCue,undefined)
 const next={impact:1.1}
 const ratio=next.impact/(.69+1.86*.58)
 cueStrike(next,{junk},ratio)
 assert.equal(next.shotCue.kind,'melee')
 assert.equal(next.shotCue.release,next.impact-.145*ratio)
 assert.equal(next.impact,1.1)
 const unknown={impact:1}
 cueStrike(unknown,{...actor,perform983:{axis:true}},1)
 assert.equal(unknown.shotCue,undefined)
 const at=next.impact*release/impact
 assert.equal(stage(at*impact/next.impact+1e-9),stage(release))
 assert.notEqual(stage(release-1/hz),stage(release))
}
junk.dispose()
console.log('PASS breath travel, compressed punch, nova stage, interrupt and fallback')
