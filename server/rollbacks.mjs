import {read} from '../engine/card-data.mjs'
import {Duel,stateHash} from '../engine/engine.mjs'

// Never advance a live yes/no window to learn whether the next command can be cancelled.
const menus=new WeakMap(),again=new WeakSet()
function preview(d,run,budget=350,timeout){
 const probe=new Duel(d.first,d.world,false,[],{setup:d.trace})
 try{
  const until=performance.now()+budget
  for(const [p,i] of d.trace.steps){
   if(performance.now()>until)return timeout
   if(!probe.answer(p,i))return
  }
  if(stateHash(probe)===stateHash(d))return run(probe)
 }finally{probe.destroy()}
}

function combined(t,p,prefix){
 if(t.actor!==p||!t.prompt?.directQuestion||!t.answer(p,1)||t.actor!==p||t.events.length)return
 const pick=t.view(p).prompt
 if(!pick?.battle||pick.multi||!pick.rows.some(r=>r.zone===4)||!pick.rows.every(r=>r.enemy&&r.zone===4||['取消','放弃本次攻击'].includes(r.label)))return
 const paths=pick.rows.map((r,i)=>prefix.length&&!r.zone?[1]:[...prefix,1,i])
 paths.unshift([...prefix,0])
 pick.rows.unshift({label:'直接攻击'})
 pick.battle.direct=true
 return {pick,paths}
}

// Keep the projection separate from the duel, its replay hashes and the opponent's view.
export function attackMenu(d,g){
 const q=g.prompt
 if(!q||!d.trace)return
 const p=d.actor,field=g.sides[1-p].field.slice(0,5)
 const captains=field.map((c,i)=>c?.code===2460565&&!c.disabled?i:-1).filter(i=>i>=0)
 if(q.kind==='SELECT_BATTLECMD'){
  for(const [i,r] of q.rows.entries())if(r.canDirect&&!r.direct){
   let cache=menus.get(d.prompt)
   if(!cache){cache=new Map();menus.set(d.prompt,cache)}
   if(!cache.has(i))cache.set(i,!!preview(d,t=>t.answer(p,i)&&t.events.some(e=>e.kind==='declare'&&e.j===-1)))
   if(cache.get(i))r.direct=true
  }
  for(const r of q.rows)if(r.label.startsWith('攻击 '))r.progress=d.battles.info(g,p,r.slot)
  if(!d.attackedThisPhase&&!q.rows.some(r=>r.label.startsWith('攻击 '))&&captains.length>=2&&
    field.every(c=>!c||warrior(c))&&g.sides[p].field.slice(0,5).some(c=>c?.position&1))
   q.blocked='两只队长互相保护，场上没有可攻击的怪兽'
  if(!q.rows.some(r=>r.label.startsWith('攻击 '))&&g.sides[p].field.slice(0,5).some((c,i)=>c?.code===24696097&&d.battles.info(g,p,i)?.total===0)){
   q.blocked='流星龙未翻出调整，本回合无法攻击';q.title='战斗阶段'
  }else if(q.blocked)q.title='当前没有可攻击的目标'
  return
 }
 function warrior(c){return !!(c.code&&((read(c.code)?.race??0n)&1n))}
 if(q.directQuestion||q.replay&&!q.battle){
  if(!menus.has(d.prompt)&&q.directQuestion)menus.set(d.prompt,preview(d,t=>combined(t,p,[]))||null)
  const menu=menus.get(d.prompt)
  if(menu)g.prompt=structuredClone(menu.pick)
 }
 if(!g.prompt.battle)return
 const b=g.prompt.battle={...g.prompt.battle}
 b.progress=d.battles.info(g,p,b.slot)
 if(b.replay&&b.progress?.total>b.progress?.used){
  if(again.has(d.prompt))
   b.afterStop=b.progress.total-b.progress.used
 }
 if(b.replay&&d.oldTargetLeft)b.departed=d.targetCode
 if(captains.length)b.guarded=field.flatMap((c,i)=>c&&warrior(c)&&captains.some(j=>j!==i)&&
   !g.prompt.rows.some(r=>r.enemy&&r.zone===4&&r.slot===i)?[i]:[])
}

// Requesting aim never advances the live duel. Only cache engine-validated paths.
const sights=new WeakMap()
export function aimOptions(d,p,i){
 const q=d.prompt
 if(!d.trace||p!==d.actor||q?.kind!=='SELECT_BATTLECMD'||!Number.isInteger(i)||!q.rows[i]?.label.startsWith('攻击 '))return []
 if(!sights.has(q))sights.set(q,new Map())
 const plans=sights.get(q)
 if(!plans.has(i)){
  const paths=new Map()
  // Only a replay that reached the original prompt can prove an empty list.
  let inspected=false
  preview(d,t=>{
   if(!t.answer(p,i))return
   inspected=true
   const a=t.events.find(e=>e.kind==='declare')
   if(a){if(a.p===p&&a.i===q.rows[i].slot)paths.set(a.j,[i]);return}
   if(t.actor!==p||t.events.length)return
   const fork=t.prompt?.directQuestion&&combined(t,p,[])
   const pick=fork?fork.pick:t.view(p).prompt
   if(!pick?.battle||pick.battle.replay||pick.multi||pick.battle.slot!==q.rows[i].slot)return
   pick.rows.forEach((r,j)=>{
    if(r.zone===4&&r.enemy)paths.set(r.slot,[i,...(fork?fork.paths[j]:[j])])
    else if(fork&&j===0)paths.set(-1,[i,0])
   })
  })
  if(!inspected)return null
  plans.set(i,paths)
 }
 return [...plans.get(i).keys()]
}
export function answerAttack(d,p,i){
 if(i&&typeof i==='object'&&!Array.isArray(i)){
  const steps=sights.get(d.prompt)?.get(i.attack)?.get(i.target)
  if(!steps||p!==d.actor)return false
  for(const step of steps)if(!d.answer(p,step))throw Error('场上攻击对象已改变')
  return true
 }
 const menu=menus.get(d.prompt)
 if(!menu?.paths)return d.answer(p,i)
 if(p!==d.actor||!Number.isInteger(i)||!menu.paths[i])return false
 for(const step of menu.paths[i])if(!d.answer(p,step))throw Error('攻击选择已变化')
 return true
}

export function prepareReplay(d){
 if(!d.prompt?.replay||!d.trace||!d.attack||d.actor!==d.attack.p||d.prompt.battle)return
 const seat=d.actor
 preview(d,probe=>{
  if(!probe.answer(seat,0))return
  const q=probe.prompt
  if(q?.directQuestion&&!probe.events.length){
   menus.set(d.prompt,combined(probe,seat,[0])||null)
  }else if(probe.events.some(e=>e.kind==='declare'&&e.redirect&&e.j===-1)){
   d.prompt.battle={slot:d.attack.i,replay:true,direct:true,original:d.oldTargetLeft?null:d.attack.j,arrivals:[...d.arrivals]}
   d.prompt.rows[0].label='直接攻击'
  }else if(probe.actor===seat&&q?.battle?.replay&&!q.multi&&!probe.events.length&&
    q.rows.some(r=>r.data.indicies===null)&&q.rows.every(r=>r.data.indicies===null||r.enemy&&r.zone===4)){
   const {events,frames,handMoves}=d
   if(!d.answer(seat,0))return
   d.frames=frames;d.events=events;d.handMoves=handMoves
   const slot=q.battle.slot
   if(probe.answer(seat,q.rows.findIndex(r=>r.data.indicies===null))&&probe.actor===seat&&
     probe.prompt?.kind==='SELECT_BATTLECMD'&&probe.prompt.rows.some(r=>r.slot===slot&&r.label.startsWith('攻击 ')))again.add(d.prompt)
  }
 })
}

// Choices are computed in disposable engine copies. No materials leave until commit.
const tuningPlans=new WeakMap()
const tuningTickets=new WeakMap()
const views=new WeakMap()
export function accelPreview(d,p,index){
 const q=d.prompt
 if(!d.trace||d.actor!==p||q?.kind!=='SELECT_CHAIN'||!Number.isInteger(index)||q.rows[index]?.code!==50091196||q.trigger)return []
 if(!views.has(q))views.set(q,new Map())
 const cache=views.get(q)
 if(!cache.has(index)){
  const ids=preview(d,t=>{
   if(!t.answer(p,index))return
   for(let k=0;k<10&&t.prompt?.kind==='SELECT_CHAIN'&&t.prompt.pass>=0;k++){
    if(!t.answer(t.actor,t.prompt.pass))return
   }
   if(t.actor===p&&t.prompt?.accel){
    const ids=[...new Set(t.prompt.rows.map(r=>r.code))]
    return ids
   }
  },1600)
  if(!ids)return []
  cache.set(index,ids)
 }
 return cache.get(index)
}
export function tuningOptions(d,p,index,request){
 const q=d.prompt
 if(!d.h||!d.trace||d.actor!==p||(q?.kind!=='SELECT_IDLECMD'&&!q?.accel)||!Number.isInteger(index)||q.rows[index]?.zone!==64)return []
 if(!tuningPlans.has(q))tuningPlans.set(q,new Map())
 const cache=tuningPlans.get(q)
 // Only a complete plan for the most recently requested monster can be submitted.
 tuningTickets.delete(q)
 if(!cache.has(index))cache.set(index,{pending:[{steps:[index],slots:[]}],plans:new Map(),runs:0})
 const search=cache.get(index)
 if(!search.complete){
  const {pending,plans}=search
  const end=performance.now()+4000
  while(pending.length){
   if(search.runs>=48){cache.delete(index);return []}
   if(performance.now()>end)return null
   // A timed-out replay never reaches the callback. Retain its branch, but
   // destroy the engine copy. Completed sibling paths remain private.
   const ok=preview(d,t=>{
    const {steps,slots}=pending.pop()
    for(const i of steps)if(!t.answer(p,i))return false
    while(t.actor===p&&t.prompt?.kind==='SELECT_UNSELECT_CARD'){
     const choices=[]
     for(const [i,r] of t.prompt.rows.entries()){
      if(r.label==='确认素材')choices.push({steps:[...steps,i],slots:[...slots]})
      if(!r.label.startsWith('选择 '))continue
      // Field slots stay 0..4. Negative keys address the acting player's
      // hand without colliding with field slots. Only accept engine choices.
      const key=r.zone===2&&Number.isInteger(r.hand)&&r.hand>=0?-1-r.hand:
       r.zone===4&&Number.isInteger(r.slot)&&r.slot>=0&&r.slot<5?r.slot:null
      if(r.enemy||key===null||slots.includes(key))return false
      choices.push({steps:[...steps,i],slots:[...slots,key]})
     }
     const first=choices.shift()
     if(!first)return false
     pending.push(...choices)
     if(!t.answer(p,first.steps.at(-1)))return false
     steps.push(first.steps.at(-1))
     if(first.slots.length>slots.length)slots.push(first.slots.at(-1))
    }
    if(!slots.length||!['SELECT_PLACE','SELECT_POSITION'].includes(t.prompt?.kind))return false
    plans.set([...slots].sort().join(','),{steps,slots})
    return true
   },1800,null)
   if(ok===null)return null
   if(!ok){cache.delete(index);return []}
   search.runs++
  }
  search.complete=[...plans.values()]
 }
 tuningTickets.set(q,{index,request})
 return search.complete.map(a=>a.slots.slice())
}
export function commitTuning(d,p,command){
 const {tune,plan}=command
 if(p!==d.actor||!Number.isInteger(tune)||!Number.isInteger(plan))return false
 const ticket=tuningTickets.get(d.prompt)
 if(!d.h||ticket?.index!==tune||ticket.request!==command.request)return false
 const path=tuningPlans.get(d.prompt)?.get(tune)?.complete?.[plan]
 if(!path)return false
 tuningTickets.delete(d.prompt)
 const accel=d.prompt.accel
 const resolved=[]
 for(const i of path.steps){
  if(!d.answer(p,i))throw Error('同调素材已变化')
  if(accel)resolved.push(...d.events.filter(e=>e.kind==='resolve'))
 }
 if(accel){
  // Resolve records precede the material batch. Keep each visual on its own move.
  const prior=resolved.filter(e=>!d.events.includes(e))
  if(prior.length){
   d.visualMoves=new Map([...d.visualMoves].map(([i,v])=>[i+prior.length,v]))
   for(const move of d.handMoves?.entries??[])move.at+=prior.length
   for(const move of d.handMoves?.zones??[])move.at+=prior.length
   d.events.unshift(...prior)
  }
  for(const list of d.frames)for(const f of list)f.at+=prior.length
 }
 return true
}
