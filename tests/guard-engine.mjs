import assert from 'node:assert/strict'
import {scenario} from './lab.mjs'
import {Duel,stateHash} from '../engine/engine.mjs'
import {presets} from '../engine/decks.mjs'
const red=40975574
const top=[red,52589809,97077563,44095762,100100023]
const main=presets[5].main.slice()
for(const id of top)main.splice(main.indexOf(id),1)
const deck={main:main.concat([...top].reverse()),extra:presets[5].extra}
for(const world of [1,2])for(const first of [0,1])for(const pos of [1,4]){
 const d=new Duel(first,world,false,[],{preview:true,setup:{seed:[1,2,3,4],decks:[deck,deck]}})
 try{
  const pick=d.prompt.rows.findIndex(r=>r.code===red&&r.normalPosition===pos)
  assert(pick>=0)
  assert(d.answer(first,pick))
  assert.equal(d.prompt.kind,'SELECT_PLACE')
  assert(d.answer(first,0))
  for(const seat of [0,1]){
   const c=d.view(seat).sides[first].field[0]
   assert.equal(c.code,red)
   assert.equal(c.position,pos)
  }
  assert.equal(d.prompt.kind,'SELECT_EFFECTYN')
  assert.equal(d.prompt.rows[0].code,red)
  assert(d.answer(first,1))
  assert.equal(d.prompt.kind,'SELECT_IDLECMD')
  assert(!d.prompt.rows.some(r=>r.normalPosition))
  const replay=new Duel(first,world,false,[],{setup:d.trace})
  try{
   for(const [p,i] of d.trace.steps)assert(replay.answer(p,i))
   assert.equal(stateHash(d),stateHash(replay))
  }finally{replay.destroy()}
  console.log('PASS',world,first,pos,'both seats, normal trigger, allowance and replay')
 }finally{d.destroy()}
}
for(const key of ['dragNormal','dragSpecial','dragGuard','syncStar','syncFormula','syncShooting','syncBreaker','duelMany','roseTorrent','torrentTune','triggerOrder','triggerRed','rugTwins','gravePick']){
 const {duel:d}=scenario(key)
 try{
  assert(!d.prompt.rows.some(r=>/[己敌](手|墓|怪|后|额外|卡组)\d|盖怪/.test(r.label)))
  const unique=new Set(d.prompt.rows.filter(r=>r.zone===64).map(r=>r.code))
  if(key==='syncFormula')assert.equal(unique.size,1)
  if(key==='syncStar')assert.equal(unique.size,7)
  if(key==='dragGuard'){
   assert.equal(unique.size,0)
   assert(d.answer(0,d.prompt.rows.findIndex(r=>r.label==='守备召唤 效果遮蒙者')))
   assert(d.answer(0,0))
   assert.equal(d.view(1).sides[0].field[1].position,4)
   assert.equal(d.prompt.rows.filter(r=>r.zone===64).length,1)
  }
  console.log('PASS',key)
 }finally{d.destroy()}
}
