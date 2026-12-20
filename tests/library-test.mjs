import assert from 'node:assert/strict'
import {catalog,presets,resolveChoice} from '../engine/decks.mjs'
import {parseYdk,serialize,category,problems} from '../editor/deck-format.mjs'
import {Duel,effectText} from '../engine/engine.mjs'
const effect=(code,slot)=>effectText((BigInt(code)<<20n)+BigInt(slot))
assert.match(effect(37675907,1),/同调召唤/)
assert.match(effect(37675907,2),/上升/)
assert.match(effect(52687916,3),/手牌/)
assert.match(effect(44508094,1),/复活/)
for(const code of new Set(presets.flatMap(d=>[...d.main,...d.extra,...d.side]))){
 const d=catalog[code]
 if(!(d.type&16))assert.match(d.desc||'',/\p{Script=Han}/u,d.name)
}
for(const d of presets){
 const {main,extra,side}=d
 assert.deepEqual(parseYdk('\ufeff#created by test\n'+serialize(d)),{main,extra,side})
 assert.equal(resolveChoice(d.id),d)
}
for(const [a,b] of [presets.slice(2,4),presets.slice(4,6)]){
for(const d of [a,b])assert.deepEqual(problems(d,catalog),[])
assert.throws(()=>parseYdk('#main\nabc'))
assert.throws(()=>resolveChoice({...a,side:[...a.main]}))
for(const [id,label] of [[76103675,'普通魔法'],[34906152,'永续魔法'],[5318639,'速攻魔法'],[40619825,'装备魔法'],[55761792,'仪式魔法']]){
 assert.equal(category(catalog[id]),label)
 assert.deepEqual(resolveChoice({...a,side:[id]}).side,[id])
 assert.throws(()=>resolveChoice({...a,extra:[id]}))
}
assert.throws(()=>resolveChoice({...a,side:[511600373]}),/场地/)
assert.throws(()=>resolveChoice({...a,side:Array(4).fill(34906152)}),/超过/)
assert.throws(()=>resolveChoice({...a,side:[a.main[0]]}))
assert.throws(()=>resolveChoice({...b,main:[...b.main,b.extra[0]]}))
assert.throws(()=>resolveChoice({...b,main:[...b.main,999999999]}))
for(const first of [0,1])for(const world of [1,2]){
 const choices=[resolveChoice(parseYdk(serialize(a))),resolveChoice(b.id)]
 const duel=new Duel(first,world,false,choices)
 for(const p of [0,1]){
  const g=duel.view(p),s=g.sides[p]
  assert.deepEqual(s.extra.slice().sort(),choices[p].extra.slice().sort())
  assert.equal(s.hand.length+s.deck_size,40)
  assert(s.hand.every(c=>choices[p].main.includes(c)))
  assert(!g.sides[1-p].hand.length)
 }
 assert.deepEqual(duel.errors,[])
 duel.destroy()
}
}
console.log('PASS YDK / validation / worlds / seat mapping',Object.values(catalog).filter(category).length)
