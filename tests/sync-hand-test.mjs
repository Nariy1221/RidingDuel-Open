import assert from 'node:assert/strict'
import {syncHandLayout} from '../client/sync-hand.js'

let mask=false,reads=0,board=null
const app={
 clientHeight:900,
 toggleAttribute(key,value){assert.equal(key,'data-sync-hand');mask=value},
 getBoundingClientRect(){reads++;return {top:40,height:450}},
 querySelector(){return board}
}
const controls={hidden:false}
const hand={getBoundingClientRect:()=>({top:380})}
const {update,invalidate}=syncHandLayout(app,controls,hand)
const close={id:1,mode:'close',view:'close',formulaVisible:false}
const tail={...close,view:'ride',formulaVisible:true}
const ride={...tail,mode:'ride'}
update({...close,view:'ride'})
assert.equal(mask,false)
update(close)
assert.equal(mask,true)
update(tail)
assert.equal(mask,true)
assert.deepEqual(update(ride),{top:0,bottom:673})
assert.equal(mask,false)
for(let i=0;i<90;i++)update({...ride})
assert.equal(reads,1)
board={getBoundingClientRect:()=>({bottom:350})}
invalidate()
assert.deepEqual(update(ride),{top:627,bottom:673})
assert.deepEqual(update({...ride,view:'blue',mode:'blue'}),{top:627,bottom:900})
assert.equal(mask,true)
assert.equal(update(tail,false),false)
assert.equal(mask,false)
controls.hidden=true
assert.deepEqual(update(ride),{top:627,bottom:900})
update(close)
update(null)
assert.equal(mask,false)
assert.equal(controls.hidden,true)
controls.hidden=false
board={getBoundingClientRect:()=>({bottom:387})}
assert.equal(update({...ride,id:2}),false)
update({...close,id:2})
assert.equal(mask,true)
update({...tail,id:2,formulaVisible:false})
assert.equal(mask,false)
console.log('Synchro hand visibility, scaled bounds, caching and interrupts passed')
