import {reviewList} from '../client/review-list.mjs'
import assert from 'node:assert/strict'
import {normalize,presets,reviewTask} from '../client/agent-task.mjs'
import {spawnSync} from 'node:child_process'
const db={44508094:{type:1},99585850:{type:1},44:{type:2}}
for(const preset of Object.values(presets))if(preset.result){
 db[preset.result]={type:8193}
 for(const code of preset.slots)if(code)db[code]={type:[9742784,63977008,50091196].includes(code)?4097:8193}
}
assert.throws(()=>normalize({...presets.tinyClose,result:44},[{id:'classic',route:{length:4800}}],db))
db[50091196]={type:12289}
const tracks=['classic','earthbound-hummingbird'].map(id=>({id,route:{length:4800}}))
// Optional tracks and cards used by escort and side-shot previews. Bare Dev still rejects absent tracks.
for(const id of ['wii-tops','earthbound-condor','wii-satellite','wii-pipeline','wii-pipeline-rev','wii-satellite-rev','wii-mountain','wii-city','wii-detention','wrgp-circuit','wrgp-anime']){
 tracks.push({id,route:{length:9600}})
}
for(const code of [70902743,24696097,97489701,35952884])db[code]={type:8193}
const task=x=>normalize(x,tracks,db)
for(const preset of Object.values(presets)){
 const result=task(preset)
 assert.deepEqual(task(JSON.parse(JSON.stringify(result))),result)
 assert.equal(result.tools.syncAudio,false)
}
for(const input of [
 {action:'__proto__'},{action:'attack'},{meters:-1},{track:'absent'},
 {frames:601},{maxP95:1},{captureMs:[0,0]},{captureMs:[2400],action:'draw'},
 {monsters:[{code:44,slot:0}]},{monsters:[{code:44508094,slot:0,defense:true}],action:'attack'},
 {target:4},{...presets.attack,target:0},{tools:{dist:300}},{checks:['bad']},{command:'no'}
])assert.throws(()=>task(input))
const invoke=(...args)=>{
 const p=spawnSync(process.execPath,['tools/dev.mjs',...args],{cwd:new URL('../',import.meta.url),encoding:'utf8',windowsHide:true})
 const r=JSON.parse(p.stdout)
 assert.equal(p.status,r.ok?0:1)
 return r
}
assert.equal(invoke('validate','road','--bare').ok,true)
assert.equal(invoke('validate','attack','--bare').ok,false)
assert.equal(invoke('validate','escortSizeTwinGrand','--bare').ok,false)
assert.deepEqual(task(presets.escortSizeTwinGrand).slots,[24696097,0,0,0,0,97489701,0,0,0,0])
assert.match(invoke('run','road','--bare').error,/--browser/)
assert.equal(invoke('duel','sample','--bare').errors,0)
console.log('PASS Agent task round trips, invalid inputs, bare mode, opt-in and practice')

for(const name of ['cityClose','topsClose','satelliteClose','bayClose','tunnelClose','prisonClose','pipeClose','parkClose','condorClose']){
 const shot=reviewTask(presets[name],2100,tracks,db)
 assert.equal(shot.action,'syncClose')
 assert.equal(shot.captureMs.at(-1),2100)
}
for(const name of ['beamDust','beamTiny','beamWings','beamClose','beamBlue']){
 const shot=task(presets[name])
 assert.ok(shot.captureMs.length>1)
 assert.equal(shot.action,name==='beamBlue'?'syncBlue':name==='beamClose'?'syncClose':'syncRide')
}
const linked=reviewTask({...presets.rig,name:'private',tools:{hand0:'private'},frames:60},2490,tracks,db)
assert.deepEqual(linked.captureMs,[0,1250,2490])
assert.equal(linked.frames,0)
assert.equal(JSON.stringify(linked).includes('private'),false)
assert.deepEqual(reviewTask(linked,null,tracks,db),linked)
assert.throws(()=>reviewTask(presets.draw,2300,tracks,db))
assert.throws(()=>reviewTask(presets.road,5001,tracks,db))
console.log('PASS review seek, redaction, bounds and diagnostic round trip')

const item={name:'样例',mode:'特写',scene:'road',ms:2210,hint:'检查穿环'}
const batch=items=>reviewList({version:1,title:'演出',items},tracks,db)
const pair=batch([item,{...item,mode:'专场',scene:'rig'}])
assert.equal(pair.items[0].scene.action,'idle')
assert.equal(pair.items[1].scene.action,'attack')
assert.deepEqual(batch(JSON.parse(JSON.stringify(pair.items))),pair)
for(const items of [[],[item,item],[{...item,ms:7001}],[{...item,scene:'__proto__'}],[{...item,scene:{url:'file:///secret'}}],Array(33).fill(item)])assert.throws(()=>batch(items))
assert.equal(JSON.stringify(batch([{...item,scene:{...presets.rig,tools:{hand0:'private'}}}])).includes('private'),false)
console.log('PASS batch grouping, seek, public task round trip and rejection')

assert.deepEqual(batch([{...item,scene:'tinyClose'},{...item,mode:'专场',scene:'tinyBlue'}]).items.map(x=>x.scene.action),['syncClose','syncBlue'])
