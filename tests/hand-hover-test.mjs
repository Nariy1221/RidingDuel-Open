import assert from 'node:assert/strict'
import {bindHandHover} from '../client/hand-hover.js'
const events=[]
function card(){
 const b={}
 bindHandHover(b,()=>events.push('show'),()=>events.push('leave'))
 return b
}
const a=card()
for(const type of ['mouseover','mouseenter','pointerover','pointerenter','pointerleave'])a['on'+type]?.({})
a.onpointermove({pointerType:'touch'})
a.onpointermove({pointerType:'mouse',buttons:1})
assert.deepEqual(events,[])
a.onpointermove({pointerType:'mouse'})
a.onpointermove({pointerType:'mouse'})
a.onpointerleave()
a.onpointermove({pointerType:'pen'})
assert.deepEqual(events,['show','leave','show'])
const same=card()
same.onfocus()
same.onpointermove({pointerType:'mouse'})
assert.equal(events.length,4)
same.onpointerleave()
same.onfocus()
assert.deepEqual(events.slice(-2),['leave','show'])
