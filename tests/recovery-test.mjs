import './live-delivery-test.mjs'
import assert from 'node:assert/strict'
import {roomConnection} from '../client/room-connection.js'
import {createPresentation} from '../client/presentation.js'
const sent=[],timers=[],noop=()=>{}
const env={location:{},WebSocket:class{readyState=1;send(raw){sent.push(JSON.parse(raw))}},
 setTimeout(fn){timers.push(fn);return timers.length},clearTimeout:noop}
const con=roomConnection({seat:0,say:noop},env)
con.connect()
con.submit(4,0)
assert.equal(timers.length,1)
timers.shift()()
assert.equal(sent.at(-1).type,'answerCheck')
assert.equal(sent.filter(x=>x.type==='answer').length,1)
const state={online:[true,true],stage:'duel',seq:4}
con.sync({...state,reply:{id:999,status:'rejected'}},false)
assert(con.pending)
con.sync({...state,reply:{id:sent[0].id,status:'unconfirmed'}},false)
assert(!con.pending&&con.rejected)
con.submit(4,1)
con.sync({...state,reply:{id:sent[0].id,status:'rejected'}},false)
assert(con.pending)
con.sync({...state,seq:5},true)
assert(!con.pending&&!con.rejected)
for(const stale of [true,false]){
 const locks=[],failures=[]
 let active=true
 const player=createPresentation({seat:0,assets:{ensureModel:noop},sound:{},current:()=>active,
  view:{lock:b=>locks.push(b),commit(){active=!stale;throw Error('board')},failed:()=>failures.push(1)}})
 await player.present({},null,{events:[],sides:[{field:[],hand:[]},{field:[]}]},1)
 assert.deepEqual(locks,stale?[true]:[true,false])
 assert.equal(failures.length,stale?0:1)
}
console.log('PASS rejected answer, status check without replay and failed presentation ownership')
import {guardedFrames,eventLog} from '../client/diagnostics.js'
const {record,snapshot}=eventLog(3,()=>100)
for(let n=0;n<10;n++)record('state',n,'private',{token:'never'})
assert.deepEqual(snapshot().map(x=>x.data),[[7,null,null],[8,null,null],[9,null,null]])
const calls=[],frames=[]
guardedFrames(()=>{throw Error('test')},(_,n)=>calls.push(n),fn=>frames.push(fn))
while(frames.length)frames.shift()(0)
assert.deepEqual(calls,[1,2,3])
console.log('PASS bounded diagnostics, numeric payload only and bounded render retry')
