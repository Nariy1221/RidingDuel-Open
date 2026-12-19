import './map-fixture.mjs'
import assert from 'node:assert/strict'
import {library,writeLibrary,parseLibrary,storeKey} from '../editor/deck-format.mjs'
import {roomConnection} from '../client/room-connection.js'
import {trackPicker} from '../client/track-picker.js'

const old={id:'a',name:'旧牌组',main:[1],extra:[]}
let raw=JSON.stringify([old])
globalThis.localStorage={getItem:k=>k===storeKey?raw:null,setItem:(k,v)=>{raw=v}}
const prev=library()
assert.deepEqual(prev.list,[{...old,side:[]}])
assert.throws(()=>parseLibrary(JSON.stringify([old,old])))
for(const bad of ['','{','{}','[null]',JSON.stringify([old,{...old,id:'b',main:['1']}])]){
 raw=bad
 assert(library().error)
 assert.throws(()=>writeLibrary(library(),[]),/保护/)
 assert.equal(raw,bad)
}
raw='[]'
assert.throws(()=>writeLibrary(prev,[]),/其他页面/)
assert.equal(raw,'[]')
assert.deepEqual(writeLibrary(library(),prev.list).list,prev.list)
localStorage.setItem=()=>{throw Error('quota')}
assert.throws(()=>writeLibrary(library(),[]),/无法写入/)
assert.deepEqual(library().list,prev.list)
Object.defineProperty(globalThis,'localStorage',{get(){throw Error('denied')}})
assert(library().error)
globalThis.location={search:''}
globalThis.document={createElement:()=>({})}
const track={append(){}},notes=[],sent=[]
const picker=trackPicker({seat:0,solo:true,$:id=>id==='track'?track:null,getStage:()=> 'wait',
 setTrack:id=>id,send:(type,data)=>sent.push(data),say:t=>notes.push(t)})
assert.equal(picker.payload(),'classic')
track.value='test-a'
track.onchange()
assert.equal(sent.at(-1).track,track.value)
assert.match(notes.at(-1),/仅本次/)
let socket
const env={location:{},get sessionStorage(){throw Error('denied')},
 WebSocket:class{constructor(){socket=this}readyState=1;send(x){sent.push(JSON.parse(x))}}}
const room=roomConnection({seat:0,solo:false,track:picker.payload},env)
room.connect()
socket.onopen()
socket.onmessage({data:JSON.stringify({type:'welcome',token:'temporary'})})
room.connect()
socket.onopen()
assert.equal(sent.at(-1).token,'temporary')
console.log('PASS legacy, stale, corrupt and restricted storage, quota and in-memory reconnect')
