import './map-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {BUILTIN_TRACKS,getTrack,clearCustomTrack} from '../racing/tracks.mjs'
import {verifyRoomTrack,resolveTrackSpec,wireTrackSpec} from '../racing/track-physics.mjs'
import {trackPicker} from '../client/track-picker.js'

const custom={name:'测试弯道',theme:'sample',targetLength:2400,points:[[0,0],[0,90],[140,180],[300,140],[300,-90],[120,-130]]}
const wire=id=>wireTrackSpec(resolveTrackSpec(id))
const classic=wire('classic')
for(const [seat,solo] of [[0,false],[1,false],[1,true]]){
 clearCustomTrack()
 let stage='wait',fileInput
 const sent=[],notes=[],nodes={track:{append(){}},importTrack:{},go:{}}
 globalThis.document={createElement:tag=>tag==='input'?(fileInput={click(){}}):{}}
 globalThis.localStorage={ridingTrack:'classic',ridingCustomTrack:solo&&seat===0?'bad':undefined}
 globalThis.location={search:'?track=test-a'}
 const picker=trackPicker({seat,solo,$:id=>nodes[id],getStage:()=>stage,
  setTrack:id=>getTrack(id).id,send:(type,data)=>sent.push({type,...data}),say:t=>notes.push(t)})
 assert.equal(picker.payload(),'test-a')
 picker.update(stage)
 assert.equal(nodes.track.disabled,!solo&&seat!==0)
 assert.equal(nodes.importTrack.disabled,nodes.track.disabled)
 assert(picker.apply(classic,false))
 assert.equal(picker.room.id,'classic')
 assert.equal(nodes.track.value,'classic')
 assert.deepEqual(sent,[{type:'trackAck',hash:classic.hash}])
 assert(picker.apply(classic,false))
 assert.equal(sent.length,1)
 assert(!picker.apply({...classic,hash:'bad'},false))
 assert.equal(nodes.go.disabled,true)
 assert.equal(picker.hash,null)
 assert.equal(sent.at(-1).hash,null)
 assert(picker.apply(classic,true))
 assert.equal(nodes.go.disabled,false)
 if(nodes.track.disabled){
  nodes.track.value='test-a'
  nodes.track.onchange()
  nodes.importTrack.onclick()
  assert.equal(fileInput,undefined)
  assert.equal(nodes.track.value,'classic')
  assert.equal(sent.at(-1).type,'trackAck')
  continue
 }
 nodes.track.value='test-a'
 nodes.track.onchange()
 assert.deepEqual(sent.at(-1),{type:'configure',track:'test-a'})
 nodes.importTrack.onclick()
 fileInput.files=[{text:async()=>JSON.stringify(custom)}]
 await fileInput.onchange()
 assert.equal(picker.payload().id,'custom')
 assert.equal(picker.hash,wire({id:'custom',custom}).hash)
 assert.equal(sent.at(-1).track.id,'custom')
 if(solo&&seat===0){
  assert.equal(localStorage.ridingCustomTrack,'bad')
  assert.match(notes.at(-1),/未覆盖/)
 }else assert.equal(localStorage.ridingTrack,'custom')
 const count=sent.length
 fileInput.files=[{text:async()=>'{'}]
 await fileInput.onchange()
 assert.match(notes.at(-1),/解析失败/)
 fileInput.files=[{text:async()=>{stage='duel';return JSON.stringify(custom)}}]
 await fileInput.onchange()
 picker.update(stage)
 assert(nodes.track.disabled&&nodes.importTrack.disabled)
 assert.equal(sent.length,count)
}
console.log('PASS track picker: seat permissions, URL, sync, mismatch recovery, import and start race')

// Drive the HUD with the verified room route, switching maps in the same client.
const source=readFileSync(new URL('../client/client.js',import.meta.url),'utf8')
const sample=source.slice(source.indexOf('function sampleMotion('),source.indexOf('function track(a)'))
const routes=[...BUILTIN_TRACKS.map(t=>t.id),{id:'custom',custom},'classic']
const failures=new Set()
for(const seat of [0,1]){
 const label={},tracks={},motion={gap:0}
 const ctx={seat,tracks,s:{phase:'race'},stream:{read:()=>motion},showContact(){},$:()=>label}
 vm.runInNewContext(sample,ctx)
 for(const route of routes){
  tracks.room=verifyRoomTrack(wire(route))
  const gate=tracks.room.sprint.gateMeters
  for(const meters of [0,gate-1,gate-.25,gate,gate+3]){
   motion.meters=meters
   ctx.sampleMotion(0)
   assert(label.textContent.startsWith('距先攻线'))
   const displayed=Number(label.textContent.match(/(\d+) m/)[1])
   if(displayed!==Math.max(0,Math.ceil(gate-meters)))failures.add(tracks.room.id)
  }
 }
}
assert.deepEqual([...failures],[])
console.log('PASS sprint HUD: both seats, all built-ins, custom, switching back and gate crossing')
