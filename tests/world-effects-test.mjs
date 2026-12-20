import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'

// Inject only the starting position and observe the real core's messages.
registerHooks({load(url,ctx,next){
 const m=next(url,ctx)
 if(url.endsWith('/engine/engine.mjs'))m.source=m.source.toString()
  .replace('lib.startDuel(h);','globalThis.prepareWorld(lib,h,this);lib.startDuel(h);')
  .replace('const p=m.player^this.first','globalThis.worldLog(m,M);const p=m.player^this.first')
 return m
}})
const {Duel}=await import('../engine/engine.mjs')
const axe=84914462,blue=89631139,sp=100100102,quick=100100110,trap=44095762,sparks=76103675
const repeat=(v,n)=>Array(n).fill(v)
const results=[]
function test(world,title,opt,fn){
 let d,lib,log=[],states=[],first=opt.first??0,err
 globalThis.worldLog=(m,M)=>{
  const type=M[m.type]
  if(/^(ADD_COUNTER|REMOVE_COUNTER|NEW_TURN|NEW_PHASE|DAMAGE|PAY_LPCOST|DRAW|CHAINING|CHAIN_SOLVING|CHAIN_SOLVED|CHAIN_NEGATED|CHAIN_DISABLED|CONFIRM_CARDS|WIN)$/.test(type))
   log.push([type,m.controller??m.player,m.count??m.amount??m.phase??m.chain_size,m.code??m.cards?.map(c=>c.code)])
 }
 globalThis.prepareWorld=(l,h,obj)=>{
  lib=l
  const lua=[]
  for(const [p,loc,code,pos=1,sequence=0] of opt.field??[])l.duelNewCard(h,{team:p,duelist:0,controller:p,code,location:loc,position:pos,sequence})
  obj.sp=[opt.n??0,opt.opp??0]
  obj.sp.forEach((v,p)=>{if(v)lua.push('Debug.PreAddCounter(Duel.GetFieldCard('+p+',LOCATION_FZONE,0),0x91,'+v+')')})
  if(opt.script)lua.push(`local e=Effect.GlobalEffect()
   e:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
   e:SetCode(EVENT_PHASE_START+PHASE_MAIN1)
   e:SetCountLimit(1)
   e:SetOperation(function() if Duel.GetTurnCount()==1 then ${opt.script} end end)
   Duel.RegisterEffect(e,0)`)
  if(lua.length)assert.ok(l.loadScript(h,'worldFixture.lua',lua.join('\n')))
 }
 const deck={main:[...repeat(axe,opt.left??34),...(opt.hand??repeat(axe,6))],extra:[]}
 if(opt.top)deck.main[deck.main.length-7]=opt.top
 const decks=[deck,{main:repeat(axe,40),extra:[]}]
 if(opt.foeTop)decks[1].main[34]=opt.foeTop
 if(first)decks.reverse()
 function snap(){
  const s=[0,1].map(p=>{
   const seat=p^first,a=d.view(seat).sides[seat]
   const f=lib.duelQueryLocation(d.h,{controller:p,location:8,flags:131073})[5]
   assert.equal(f.code,511600372+world)
   // The pinned WASM adapter exposes this single counter as count -> type.
   assert.equal(a.sp,Number(Object.keys(f.counters??{}).find(k=>f.counters[k]===145)??0),'SPC display/core')
   assert.equal(a.sp,d.view(seat^1).sides[seat].sp)
   return {sp:a.sp,lp:a.lp,hand:a.hand,deck:a.deck_size,grave:a.grave,field:a.field.map(c=>c?.code??0)}
  })
  states.push({turn:d.turn,phase:d.phase,actor:d.actor,s})
  return s
 }
 const rows=()=>d.prompt?.rows??[]
 const find=label=>rows().findIndex(r=>typeof label==='function'?label(r):r.label.startsWith(label))
 const answer=j=>{assert.notEqual(j,-1,JSON.stringify(rows().map(r=>r.label)));assert.ok(d.answer(d.actor,j))}
 function settle(choose){
  for(let i=0;d.prompt&&i<100;i++){
   const {kind,multi}=d.prompt
   if(kind==='SELECT_IDLECMD'||kind==='SELECT_BATTLECMD')return
   let j=choose?.(kind,rows())
   if(j==null)j=kind==='SELECT_CHAIN'||kind==='SELECT_EFFECTYN'?Math.max(0,find('不发动')):multi?repeat(0,multi.min).map((_,i)=>i):0
   answer(j)
  }
  assert.ok(!d.prompt,'unresolved prompt')
 }
 const play=(label,choose)=>{answer(find(label));settle(choose);return snap()}
 try{
  d=new Duel(first,world,false,[],{setup:{seed:[1,2,3,4],decks}})
  settle()
  fn({d,snap,play,find,rows,log,answer,settle},snap())
 }catch(e){err=e.message;console.log('FAIL',world,title,err.slice(0,135))}
 finally{d?.destroy()}
 results.push({world,title,first,states,log,err})
}
for(const world of [1,2]){
 for(const first of [0,1])test(world,'逐回合累积 · 先手座位 '+first,{first},({play,d},s)=>{
  for(let i=1;i<=16;i++){
   assert.equal(d.turn,i)
   assert.equal(d.actor,first^((i-1)%2))
   assert.deepEqual(s.map(a=>a.sp),repeat(Math.min(i-1,12),2))
   if(i<16)s=play('结束回合')
  }
 })
 for(const n of [0,1,2,5,12])for(const hits of [[1],[999],[1000],[1001],[1999],[2000],[2999],[3000],[3999],[600,600],[1500,1500],[900,1000,999]]){
  test(world,'效果伤害 '+hits.join('+')+' · 初值 '+n,{n,opp:4,script:hits.map(v=>'Duel.Damage(0,'+v+',REASON_EFFECT)').join(';')},({},s)=>{
   assert.equal(s[0].lp,4000-hits.reduce((a,b)=>a+b))
   assert.equal(s[0].sp,world===1?Math.max(0,n-hits.reduce((v,h)=>v+Math.floor(h/1000),0)):n)
   assert.equal(s[1].sp,4)
  })
 }
 test(world,'支付生命值不视为伤害',{n:4,script:'Duel.PayLPCost(0,2000)'},({},s)=>{assert.equal(s[0].lp,2000);assert.equal(s[0].sp,4)})
 test(world,'普通魔法发动',{n:1,hand:[...repeat(axe,5),sparks]},({play})=>{
  const [a,b]=play('发动')
  assert.deepEqual([a.lp,b.lp,a.sp],[2000,3800,world===1?0:1])
 })
 for(const [code,name] of [[sparks,'普通魔法'],[sp,'高速魔法'],[trap,'陷阱']])test(world,'盖放'+name,{n:5,hand:[...repeat(axe,5),code]},({play})=>{
  const [a]=play('盖放')
  assert.equal(a.lp,4000)
  assert.equal(a.sp,5)
 })
 test(world,'战斗直击 3000 · 不足扣减',{field:[[0,4,blue]]},({play})=>{
  play('结束回合');play('结束回合');play('战斗阶段')
  const [a,b]=play('攻击')
  assert.deepEqual([a.sp,b.sp,b.lp],[2,world===1?0:2,1000])
 })
}
function done(){
 const failed=results.filter(x=>x.err)
 console.log(results.length,'cases,',failed.length,'failed')
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(results))
 if(failed.length)process.exitCode=1
}


const hit=n=>n+' 点'
for(const world of [1,2])for(const first of [0,1])for(let n=0;n<=12;n++){
 test(world,'主要阶段门槛 · '+n+' · 先手座位 '+first,{n,first,opp:12,hand:[sp,...repeat(axe,5)],field:[[1,4,blue]]},({find})=>{
  for(const cost of [4,7,10])assert.equal(find(hit(cost))>=0,world===2&&n>=cost)
 })
}
for(const first of [0,1]){
 for(let count=0;count<=6;count++)test(2,'4 点 · 高速魔法 '+count+' 张 · 座位 '+first,{first,n:4,opp:8,hand:[...repeat(sp,count),...repeat(axe,6-count)]},({play,find,log})=>{
  if(!count)return assert.equal(find(hit(4)),-1)
  const [a,b]=play(hit(4))
  assert.deepEqual([a.sp,b.sp,b.lp,a.hand.length],[0,8,Math.max(0,4000-800*count),6])
  assert.deepEqual(log.find(e=>e[0]==='CONFIRM_CARDS')[3],repeat(sp,count))
 })
 for(const n of [7,8,12])test(2,'7 点 · 初值 '+n+' · 座位 '+first,{first,n,opp:8,hand:repeat(blue,6)},({play})=>{
  const [a,b]=play(hit(7))
  assert.deepEqual([a.sp,a.deck,a.hand.length,b.sp],[n-7,33,7,8])
  assert.ok(a.hand.includes(axe))
 })
 for(const p of [0,1])for(const loc of [4,8])test(2,'10 点 · 座位 '+first+(p?' 对方':' 己方')+(loc===4?'怪兽':'盖卡'),{first,n:10,opp:11,field:[[p,loc,loc===4?blue:trap,loc===4?1:10]]},({play})=>{
  let seen=false
  const s=play(hit(10),(kind,rows)=>{
   if(kind==='SELECT_CARD'){seen=true;assert.equal(rows.length,1);assert.equal(rows[0].enemy,!!p);assert.equal(rows[0].zone,loc)}
  })
  assert.ok(seen)
  assert.deepEqual(s.map(a=>a.sp),[0,11])
  assert.ok(s[p].grave.includes(loc===4?blue:trap))
 })
}
test(2,'只有常驻场地',{n:12},({find})=>assert.equal(find(hit(10)),-1))
test(2,'卡组空时不允许抽卡',{n:7,left:0},({find})=>assert.equal(find(hit(7)),-1))
test(2,'连续三次支付 4',{n:12,hand:[sp,...repeat(axe,5)]},({play,find})=>{
 for(let i=1;i<=3;i++){
  const [a,b]=play(hit(4));assert.deepEqual([a.sp,b.lp],[12-4*i,4000-i*800])
 }
 assert.equal(find(hit(4)),-1)
})
test(2,'7 点抽到高速魔法接 4 点',{n:11,hand:repeat(axe,6),top:sp},({find,play})=>{
 assert.equal(find(hit(4)),-1)
 assert.equal(play(hit(7))[0].sp,4)
 const [a,b]=play(hit(4));assert.deepEqual([a.sp,b.lp],[0,3200])
})
test(2,'4 点发动后连锁用掉一张高速魔法',{n:5,hand:[sp,quick,...repeat(axe,4)],field:[[0,4,axe]]},({play,log})=>{
 const [a,b]=play(hit(4),(kind,rows)=>kind==='SELECT_CHAIN'&&rows.some(r=>r.code===quick)?rows.findIndex(r=>r.code===quick):undefined)
 assert.deepEqual([a.sp,b.lp,a.hand.length],[0,3200,5])
 assert.deepEqual(log.find(e=>e[0]==='CONFIRM_CARDS')[3],[sp])
})
test(2,'4 点结算前手中高速魔法归零',{n:5,hand:[quick,...repeat(axe,5)],field:[[0,4,axe]]},({play,log})=>{
 const [a,b]=play(hit(4),(kind,rows)=>kind==='SELECT_CHAIN'&&rows.some(r=>r.code===quick)?rows.findIndex(r=>r.code===quick):undefined)
 assert.deepEqual([a.sp,b.lp],[0,4000]);assert.ok(!log.some(e=>e[0]==='CONFIRM_CARDS'))
})
test(2,'10 点结算前怪兽回手',{n:12,field:[[0,4,blue],[1,8,94192409,10]]},({play})=>{
 const [a]=play(hit(10),(kind,rows)=>kind==='SELECT_CHAIN'&&rows.some(r=>r.code===94192409)?rows.findIndex(r=>r.code===94192409):undefined)
 assert.ok(a.hand.includes(blue));assert.equal(a.sp,2)
})
for(const world of [1,2]){
 test(world,'双方分别受到伤害',{n:4,opp:1,script:'Duel.Damage(0,1200,REASON_EFFECT,true);Duel.Damage(1,2500,REASON_EFFECT,true);Duel.RDComplete()'},({},s)=>{
  assert.deepEqual(s.map(a=>a.sp),world===1?[3,0]:[4,1])
  assert.deepEqual(s.map(a=>a.lp),[2800,1500])
 })
 test(world,'后手主要阶段 · 双方权限',{n:11,opp:9,field:[[0,4,blue]]},({play,d,find})=>{
  play('结束回合');assert.equal(d.actor,1)
  if(world===1)return assert.equal(find(hit(10)),-1)
  const [a,b]=play(hit(10));assert.deepEqual([a.sp,b.sp],[12,0]);assert.ok(a.grave.includes(blue))
 })
 test(world,'高速魔法不受罚',{n:4,hand:[sp,...repeat(axe,5)]},({play})=>{
  const [a]=play(r=>r.code===sp&&r.label.startsWith('发动'))
  assert.deepEqual([a.sp,a.lp],[0,4000])
 })
}

for(const world of [1,2]){
 test(world,'后手盖放非高速魔法 · 双方保密',{opp:3,foeTop:sparks},({play,d})=>{
  play('结束回合')
  const [a,b]=play('盖放')
  assert.deepEqual([a.lp,b.lp,b.sp],[4000,4000,4])
  assert.equal(d.view(0).sides[1].field[5].code,0)
 })
 test(world,'同卡先盖放后发动 · 只在发动时受伤',{n:4,hand:[sparks,...repeat(axe,5)]},({play,d,log})=>{
  assert.equal(play('盖放')[0].lp,4000)
  play('结束回合');play('结束回合')
  const [a,b]=play(r=>r.code===sparks&&r.label.startsWith('发动'))
  assert.deepEqual([a.lp,b.lp,a.sp],[2000,3800,world===1?4:6])
  assert.deepEqual(log.filter(e=>e[0]==='DAMAGE'&&e[1]===0).map(e=>e[2]),[2000])
 })
 test(world,'世界规则不受王宫的敕命影响',{n:7,opp:6,field:[[1,8,61740673,10]],hand:[sp,...repeat(axe,5)]},({play,log})=>{
  const s=play(r=>r.code===sp&&r.label.startsWith('发动'),(kind,rows)=>kind==='SELECT_CHAIN'&&rows.some(r=>r.code===61740673)?rows.findIndex(r=>r.code===61740673):undefined)
  assert.ok(log.some(e=>e[0]==='CHAIN_DISABLED'))
  assert.deepEqual(s.map(a=>a.sp),[3,6])
  assert.deepEqual(play('结束回合').map(a=>a.sp),[4,7])
 })
 test(world,'伤害后下一准备阶段恢复增长',{n:12,opp:11,script:'Duel.Damage(0,2000,REASON_EFFECT)'},({play},s)=>{
  assert.deepEqual(s.map(a=>a.sp),[world===1?10:12,11])
  assert.deepEqual(play('结束回合').map(a=>a.sp),[world===1?11:12,12])
 })
 test(world,'战斗阶段无场地操作，主要阶段Ⅱ恢复',{n:10,hand:[sp,...repeat(axe,5)],field:[[0,4,blue]]},({play,find})=>{
  play('结束回合');play('结束回合');play('战斗阶段')
  for(const cost of [4,7,10])assert.equal(find(hit(cost)),-1)
  play('主要阶段')
  for(const cost of [4,7,10])assert.equal(find(hit(cost))>=0,world===2)
 })
 test(world,'高速魔法受伤与支付分开',{n:2,hand:[100100046,...repeat(axe,5)],field:[[0,4,59575539]]},({play})=>{
  const [a]=play(r=>r.code===100100046&&r.label.startsWith('发动'))
  assert.deepEqual([a.lp,a.sp],[3000,world===1?1:2])
 })
 test(world,'大风暴破坏后场但保留场地',{n:6,hand:[100100036,...repeat(axe,5)],field:[[1,8,trap,10]]},({play})=>{
  const [a,b]=play(r=>r.code===100100036&&r.label.startsWith('发动'))
  assert.ok(b.grave.includes(trap));assert.equal(a.sp,0)
 })
}
for(const cost of [4,7,10])test(2,cost+' 点 · 支付后才能响应',{n:cost,hand:[sp,...repeat(axe,5)],field:[[1,8,24068492,10],[0,4,blue]]},({play,log,snap})=>{
 let chained=false
 const [a]=play(hit(cost),(kind,rows)=>{
  if(kind==='SELECT_CHAIN'&&rows.some(r=>r.code===24068492)){
   assert.equal(snap()[0].sp,0);chained=true
   return rows.findIndex(r=>r.code===24068492)
  }
 })
 assert.ok(chained)
 assert.equal(a.lp,3500)
 assert.deepEqual(log.filter(e=>e[0]==='CHAIN_SOLVING').map(e=>e[2]),[2,1])
 assert.equal(log.filter(e=>e[0]==='REMOVE_COUNTER').length,1)
})
test(2,'10 点 · 多个目标均不包含场地',{n:12,field:[[1,4,blue],[0,4,axe],[1,8,trap,10]]},({play})=>{
 const [a,b]=play(hit(10),(kind,rows)=>{
  if(kind==='SELECT_CARD'){
   assert.equal(rows.length,3);assert.ok(rows.every(r=>r.slot<5))
   return rows.findIndex(r=>r.code===blue)
  }
 })
 assert.ok(b.grave.includes(blue)&&a.field.includes(axe)&&b.field.includes(trap))
})
test(2,'4 点 · 混合手牌只展示高速魔法',{n:4,hand:[sp,sp,quick,trap,sparks,blue]},({play,log})=>{
 const [a,b]=play(hit(4))
 assert.deepEqual(log.find(e=>e[0]==='CONFIRM_CARDS')[3].sort(),[sp,sp,quick].sort())
 assert.deepEqual([a.lp,b.lp,a.hand.length],[4000,1600,6])
})
done()
