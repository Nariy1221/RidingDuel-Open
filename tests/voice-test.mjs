import assert from 'node:assert/strict'
import {director} from '../server/direction.mjs'
const d=director(()=>0,['JAK25','JAK26','YOU27','YOU62','JAK51','YOU20','JAK20'])
for(const [p,code,key] of [[0,63977008,'YOU27'],[1,25247218,'JAK25'],[1,94664694,'JAK26']]){
 for(const position of [1,4])for(const special of [true,false])
  assert.equal(d.summon(p,{position,code},special,false),key)
 assert.notEqual(d.summon(p,{position:8,code},true,false),key)
}
function sync(p,code,dir){
 const sides=[{field:[]},{field:[]}]
 sides[p].field[0]={code,position:1}
 return dir.plan({sides,events:[{kind:'leave',why:'material',p,i:1},{kind:'arrival',p,i:0,extra:true}]})
}
for(const [p,code,tune,base] of [[0,24696097,'YOU62','YOU20'],[1,97489701,'JAK51','JAK20']]){
 const r=sync(p,code,d)
 assert.equal(r.tuning,tune)
 assert.equal(r.field[p][0],base)
 const name=base.slice(0,3)+'Summon'+code
 const custom=sync(p,code,director(Math.random,[name,tune]))
 assert.equal(custom.field[p][0],name)
 assert.equal(sync(p,code,director(Math.random,[base])).field[p][0],base)
}
assert.equal(director(Math.random,['JAK19']).summon(1,{code:25247218,position:4},true,false),'JAK19')
console.log('PASS character voice priority, hidden cards, both ace fallbacks')

{
 const keys=['YOUSpell100100084','JAKTrap50056656','JAKTrapEffect50056656','JAKGraveEffect5376159',
  'YOUEffectHand11069680','YOUEffectMaterial11069680','YOUEffectSlot0For63184227','YOUEffectMaterial63184227',
  'YOUEffectField0For77075360','YOUEffectField1For77075360','YOUEffectOnSummon60800381']
 const dir=director(()=>0,keys)
 const plan=(field,...events)=>dir.plan({sides:[{field:[]},{field}],events}).events
 const spell={kind:'chain',zone:8,i:5,p:0,code:100100084}
 const trap={...spell,p:1,code:50056656,trap:true}
 const field=position=>[null,null,null,null,null,{position,code:trap.code}]
 assert.deepEqual(plan(field(8)),[])
 assert.deepEqual(plan(field(1),spell,trap,{kind:'negate',link:1},{kind:'resolve',link:2}),keys.slice(0,2))
 assert.equal(plan(field(1),trap)[0],keys[2])
 assert.equal(plan([],{...trap,zone:32,origin:16,code:5376159})[0],keys[3])
 assert.equal(plan([],{...spell,p:1})[0],'JAK34')
 const effect=(code,origin,slot,onSummon=false)=>plan([],{kind:'chain',monster:true,p:0,i:0,zone:16,origin,slot,code,onSummon})[0]
 assert.equal(effect(11069680,2,0),keys[4])
 assert.equal(effect(11069680,16,1),keys[5])
 assert.equal(effect(11069680,16,0),'YOUfx1')
 for(const zone of [2,16])assert.equal(effect(63184227,zone,0),keys[6])
 assert.equal(effect(63184227,16,null),keys[7])
 for(const slot of [0,1])assert.equal(effect(77075360,4,slot),keys[8+slot])
 assert.equal(effect(60800381,4,0,true),keys[10])
 const short='YOUEffectMaterialShort11069680'
 const compact=director(()=>0,[...keys,short])
 const material={kind:'chain',monster:true,p:0,i:2,zone:16,origin:16,slot:1,code:11069680}
 assert.equal(compact.plan({sides:[{field:[]},{field:[]}],events:[material]}).events[0],short)
}
console.log('PASS activation, face-up, grave, material, slot and actor isolation')

{
 const dir=director(()=>.5)
 const plan=(now,lp,...events)=>dir.plan({events,sides:[{field:[],lp},{field:[],lp:4000}]},null,now)
 const damage=n=>({kind:'damage',p:0,n}),broken={kind:'leave',p:0,i:0,why:'destroy'}
 assert.deepEqual(plan(0,3500,damage(500)).events,[])
 const result=plan(100,2000,broken,damage(1500),broken)
 assert.equal(result.events.filter(Boolean).length,1)
 assert.ok(result.events[1])
 assert.ok(!plan(900,2000,broken).events.length)
 assert.ok(plan(6200,950,damage(100)).events[0])
 const set={sides:[{field:[null,null,null,null,null,{position:8}]},{field:[]}],events:[{kind:'arrival',p:0,i:5}]}
 assert.equal(dir.plan(set).field[0][5],'YOU33')
 assert.equal(dir.summon(0,{position:8,code:60800381},false,false),'YOU33')
 assert.equal(director(()=>.1).summon(0,{position:8,code:60800381},false,false),'YOU33')
 assert.equal(director(()=>.1).plan(set).field[0][5],'YOU33')
 assert.equal(dir.plan({sides:set.sides.slice().reverse(),events:[{kind:'arrival',p:1,i:5}]}).field[1][5],'JAK33')
 const pass=(gap,now)=>dir.pass([{meters:gap},{meters:0}],now,true)
 pass(10,0);pass(-10,100)
 assert.ok(pass(-10,1200))
 pass(10,20000);assert.equal(pass(10,22000),undefined)
 pass(-10,61000);assert.ok(pass(-10,62500))
}
console.log('PASS quiet minor hits, merged reactions, set frequency and pass cooldown')
{
 const dir=director(()=>.99,['YOUSummon63977008','YOU27','YOUEffect63977008','YOUfx3'])
 const summon={position:1,code:63977008}
 for(const special of [true,false])assert.equal(dir.summon(0,summon,special,false),'YOU27')
 const events=[{kind:'chain',p:0,i:0,zone:4,code:63977008,monster:true}]
 assert.equal(dir.plan({sides:[{field:[summon]},{field:[]}],events}).events[0],'YOUfx3')
 assert.equal(director(()=>0,['YOUSummon63977008']).summon(0,summon,false,false),'YOUSummon63977008')
}

// Explicit packs select arbitrary IDs. No numbered or filename fallback can
// leak into a configured seat, even when matching legacy WAVs are present.
{
 const {readVoices}=await import('../server/voices.mjs')
 const {collisionVoice}=await import('../racing/motion.mjs')
 const {mkdtempSync,writeFileSync,rmSync}=await import('node:fs')
 const {tmpdir}=await import('node:os')
 const {join}=await import('node:path')
 const root=mkdtempSync(join(tmpdir(),'voice-test-'))
 try{
  const data={version:1,events:{normal:['plain'],special:'join',monster:'talk',bump:['a','b','c','d']},
   cards:{123:{Summon:'name',Attack:'hit',EffectGrave1For:'grave',Spell:'cast',Tune:'chant'}},
   chainMs:{grave:990},tuningMs:{chant:1530}}
  const sounds=['plain','join','talk','a','b','c','d','name','hit','grave','cast','chant','YOU27','YOUSummon63977008']
  const path=join(root,'profile.json'),skipped=[]
  writeFileSync(path,JSON.stringify(data))
  const config=readVoices(['first','second'],()=>path,sounds,skipped)
  assert.deepEqual(skipped,[])
  const dir=director(()=>0,sounds,config)
  assert.equal(dir.summon(0,{position:1,code:63977008}),'plain')
  assert.equal(dir.summon(0,{position:1,code:123}),'name')
  const sides=[{field:[{position:1,code:123}]},{field:[]}]
  const lines=dir.plan({sides,events:[{kind:'chain',p:0,i:0,monster:true,code:123,origin:16,slot:1},
   {kind:'declare',p:0,i:0},{kind:'chain',p:0,i:5,zone:8,code:123}]})
  assert.deepEqual(lines.events,['grave','hit','cast'])
  assert.equal(lines.timing[0],990)
  assert.equal(config.tuningMs.chant,1530)
  assert(config.client.special.includes('join')&&config.client.routine.includes('talk'))
  assert.equal(collisionVoice({contact:2,change:35},config.client.bump),'d')
  const bad=readVoices(['../first','second'],()=>assert.fail(),sounds,skipped)
  assert.equal(director(()=>0,sounds,bad).summon(0,{position:1,code:63977008}),undefined)
  readVoices(['first','second'],()=>path,[],skipped)
  assert.deepEqual(skipped,['voices','voices'])
 }finally{rmSync(root,{recursive:true,force:true})}
}
console.log('PASS explicit voice profiles, timing, override isolation and invalid inputs')
