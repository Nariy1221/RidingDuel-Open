import assert from 'node:assert/strict'
import {diagnostics} from '../client/diagnostics.js'
import {testServer} from '../tests/test-server.mjs'
let stored
globalThis.document={addEventListener(){},documentElement:{dataset:{seat:1}},getElementById(){return {after(){}}},createElement(){return {}}}
globalThis.window={addEventListener(){}}
globalThis.localStorage={getItem(){return null},setItem(k,v){stored=JSON.parse(v)},removeItem(){stored=null}}
const original=globalThis.setInterval
globalThis.setInterval=()=>0
const d=diagnostics({})
globalThis.setInterval=original
const state={stage:'duel',seq:5,track:{id:'classic'},game:{sides:[{field:[{position:1,code:44508094}]},{field:[null,{position:4,code:99585850},{position:8,code:99887766}],hand:[{code:999777}]}]}}
d.state(state,1)
d.frame(100,{meters:102.2,v:185})
d.failure(new Error('secret'))
assert.deepEqual(stored.scene.slots, [0,-99585850,0,0,0,44508094,0,0,0,0])
assert.equal(stored.scene.target,5)
assert.equal(stored.scene.meters,102)
assert(!/99887766|999777|secret/.test(JSON.stringify(stored)))
d.clear()
assert(!stored)
console.log('PASS seat 1, hidden identities, private hand, sanitized error and clear')
for(const dev of ['0','1']){
 process.env.RD_DEV=dev
 process.env.RD_CN='0'
 const {origin,close}=await testServer({})
 try{
 const r=await fetch(origin+'/dev')
 assert.equal(r.status,dev==='1'?200:404)
 assert.equal((await fetch(origin+'/play?seat=0&solo')).status,200)
 console.log('PASS no pack dev='+dev,r.status)
 }finally{await close()}
}
