import assert from 'node:assert/strict'
import {syncOverlay} from '../effects/sync20.js'
import {equation} from '../effects/equation20.js'

let resize,reads=0,band
const el={style:{},children:[],setAttribute(){},
 get offsetWidth(){reads++;return 350},
 get offsetHeight(){reads++;return 52}}
const host={style:{},append(){},clientWidth:1366,clientHeight:768}
globalThis.document={createElement:()=>el}
globalThis.window={addEventListener(){}}
globalThis.ResizeObserver=class{constructor(fn){resize=fn}observe(){}}
const toggle={checked:true}
const overlay=syncOverlay(equation(host,toggle))
const calls=[]
const s={onSyncView(v){assert.equal(v,this.syncView);calls.push(v);return band}}
const frame=(time,mode='close',view=mode,id=1)=>overlay.update(s,id,mode,view,time,[3,5])

frame(3.61)
assert.equal(s.syncView.formulaVisible,false)
band={top:40,bottom:580}
frame(3.62)
const first=s.syncView
assert.deepEqual(first,{id:1,mode:'close',view:'close',formulaVisible:true})
assert.ok(Object.isFrozen(first))
assert.equal(el.style.bottom,'188px')
const initialReads=reads
for(let i=0;i<50;i++){
 band={top:40,bottom:580-i}
 frame(4+i/50)
 assert.equal(s.syncView,first)
}
assert.equal(el.style.bottom,'237px')
for(band of [false,{top:530,bottom:580}]){
 frame(5)
 assert.ok(el.hidden)
 assert.equal(s.syncView,first)
}
assert.equal(reads,initialReads)
band=undefined
frame(6.37,'close','ride')
assert.equal(el.hidden,false)
assert.equal(s.syncView.formulaVisible,true)
assert.equal(parseFloat(el.style.bottom),768*.068)
frame(6.4,'ride')
assert.equal(s.syncView.mode,'ride')
band={top:0,bottom:400}
host.clientHeight=500
frame(6.5,'ride')
resize()
assert.equal(el.style.bottom,'100px')
frame(6.89,'ride')
assert.ok(el.hidden)
overlay.clear()
overlay.clear()
assert.equal(s.syncView,null)
assert.equal(calls.filter(v=>v===null).length,1)
frame(4.96,'blue','blue',2)
assert.ok(el.hidden)
frame(4.97,'blue','blue',2)
assert.equal(el.hidden,false)
assert.equal(s.syncView.id,2)
frame(6.82,'blue','blue',2)
assert.ok(el.hidden)
toggle.checked=false
frame(5,'ride','ride',3)
assert.equal(s.syncView.formulaVisible,false)
toggle.checked=true
frame(5,'ride','ride',3)
assert.equal(el.hidden,false)
overlay.clear()
resize()
assert.ok(el.hidden)
assert.equal(s.syncView,null)
console.log('sync view and equation layout OK')
