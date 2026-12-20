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
function chooseMaterials(kind,rows){
 if(kind!=='SELECT_UNSELECT_CARD')return
 const done=rows.findIndex(r=>r.label.startsWith('确认'))
 return done>=0?done:rows.findIndex(r=>r.label.startsWith('选择'))
}
function test(world,title,opt,fn){
 let d,lib,log=[],states=[],first=opt.first??0,err
 globalThis.worldLog=(m,M)=>{
  const type=M[m.type]
  if(type==='MOVE'&&m.to.location===32)log.push(['banished',m.card])
  if(type==='TOSS_COIN')log.push(['coin',m.results[0]])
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
 const deck={main:[...repeat(axe,opt.left??34),...(opt.hand??repeat(axe,6))],extra:opt.extra??[]}
 if(opt.stock)deck.main.splice(0,opt.stock.length,...opt.stock)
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
 const answer=j=>{assert.notEqual(j,-1,JSON.stringify(rows().map(r=>r.label)));assert.ok(d.answer(d.actor,j));for(const e of d.events)if(e.kind==='arrival')log.push(['arrival',e.special,e.extra])}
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
 const driver=34906152,activate=r=>r.code===driver&&r.label.startsWith('发动')
 const cast=code=>r=>r.code===code&&r.label.startsWith('发动')
 const respond=code=>(kind,rows)=>{
  if(kind==='SELECT_CHAIN'&&rows.some(cast(code)))return rows.findIndex(cast(code))
 }
 const burns=log=>log.filter(e=>e[0]==='DAMAGE'&&e[1]===0).map(e=>e[2])
 test(world,'效果伤害防护 · 发动被无效也不额外扣除 LP 或指示物',{n:6,hand:[sparks,...repeat(axe,5)],field:[[0,4,9637706],[1,8,41420027,8]]},({play,log})=>{
  const [a,b]=play(cast(sparks),respond(41420027))
  assert.ok(log.some(e=>e[0]==='CHAIN_NEGATED'&&e[2]===1))
  assert.deepEqual([a.lp,a.sp,b.lp],[4000,6,2000])
  assert.deepEqual(burns(log),[])
 })
 // Two copies isolate the activation limit from graveyard recovery and activation costs.
 for(const counter of [0,41420027,61740673]){
  const draw=34559295
  test(world,'钢铁抽卡 · '+(counter===0?'成功':counter===41420027?'发动无效后可再发':'仅效果无效仍限次'),{
   n:8,script:'Duel.SetLP(0,10000)',hand:[draw,draw,...repeat(axe,4)],
   field:[[0,4,46700124],[0,4,46700124,1,1],...(counter?[[1,8,counter,8]]:[])]
  },({play,find,log})=>{
   const [a]=play(cast(draw),respond(counter))
   assert.equal(a.lp,8000)
   assert.equal(a.hand.length,counter?5:7)
   assert.equal(log.some(e=>e[0]==='CHAIN_NEGATED'),counter===41420027)
   assert.equal(log.some(e=>e[0]==='CHAIN_DISABLED'),counter===61740673)
   assert.equal(find(cast(draw))>=0,counter===41420027)
   assert.deepEqual(burns(log),[2000])
   if(counter!==41420027){play('结束回合');play('结束回合')}
   const [b]=play(cast(draw))
   assert.equal(b.lp,6000)
   assert.deepEqual(burns(log),[2000,2000])
  })
 }
 test(world,'喧闹的邪恶灵 · 可响应，神之宣告支付后不能无效',{hand:[15866454,...repeat(axe,5)],field:[[1,8,trap,8],[1,8,41420027,8,1]]},({play,log})=>{
  const [a,b]=play(cast(15866454),(kind,rows)=>{
   if(kind==='SELECT_CARD')return rows.findIndex(r=>r.code===trap)
   return respond(41420027)(kind,rows)
  })
  assert.ok(b.hand.includes(trap))
  assert.deepEqual([a.lp,b.lp],[2000,2000])
  assert.ok(log.some(e=>e[0]==='CHAINING'&&e[3]===41420027))
  assert.ok(!log.some(e=>e[0]==='CHAIN_NEGATED'||e[0]==='CHAIN_DISABLED'))
  assert.deepEqual(burns(log),[2000])
 })
 test(world,'封魔之矢 · 战斗开始时不提供神之宣告窗口',{hand:[97120394,...repeat(axe,5)],field:[[1,8,41420027,8],[0,4,axe]]},({play,log})=>{
  play('结束回合');play('结束回合')
  let offered=false
  const [a,b]=play('战斗阶段',(kind,rows)=>{
   if(kind!=='SELECT_CHAIN')return
   if(rows.some(cast(41420027)))offered=true
   return respond(97120394)(kind,rows)
  })
  assert.ok(log.some(e=>e[0]==='CHAINING'&&e[3]===97120394))
  assert.equal(offered,false)
  assert.deepEqual([a.lp,b.lp],[2000,4000])
  assert.deepEqual(burns(log),[2000])
 })
 // Keep enough cards on both sides to distinguish the count limit from the cost.
 for(const counter of [0,41420027,51452091]){
  const exchange=17484499
  test(world,'现世与冥界的逆转 · '+(counter===0?'决斗限一':counter===41420027?'发动无效后重试':'仅效果无效'),{
   n:6,field:[[0,8,exchange,8],[0,8,exchange,8,1],...(counter?[[1,8,counter,8]]:[]),
    ...[0,1].flatMap(p=>Array.from({length:15},()=>[p,16,axe]))]
  },({play,find,log})=>{
   const [a]=play(cast(exchange),respond(counter))
   assert.deepEqual([a.lp,a.sp],[3000,6])
   assert.equal(a.deck,counter?34:15)
   assert.equal(log.some(e=>e[0]==='CHAIN_NEGATED'),counter===41420027)
   assert.equal(log.some(e=>e[0]==='CHAIN_DISABLED'),counter===51452091)
   assert.equal(find(cast(exchange))>=0,counter===41420027)
   if(counter===41420027){
    const [b]=play(cast(exchange))
    assert.deepEqual([b.lp,b.deck],[2000,16])
   }else{
    play('结束回合');play('结束回合')
    assert.equal(find(cast(exchange)),-1)
   }
   assert.deepEqual(burns(log),[])
  })
 }
 test(world,'过度猛拧 · 发动无效后重试，成功后本回合限一',{
  field:[[0,4,12076263],[0,8,24920410,8],[0,8,24920410,8,1],[0,8,24920410,8,2],[1,8,41420027,8]]
 },({play,find,d,log})=>{
  const use=cast(24920410)
  play(use,respond(41420027))
  assert.ok(log.some(e=>e[0]==='CHAIN_NEGATED'))
  assert.equal(play(use)[0].lp,4000)
  assert.equal(d.view(0).sides[0].field[0].attack,2400)
  assert.equal(find(use),-1)
  assert.deepEqual(burns(log),[])
 })
 test(world,'金属反射史莱姆 · 成为怪兽后回手，重新盖放当回合不能发动',{
  field:[[0,8,26905245,8],[0,8,94192409,8,1]]
 },({play,find,d,log})=>{
  const use=cast(26905245)
  play(use)
  const monster=d.view(0).sides[0].field[0]
  assert.deepEqual([monster.code,monster.attack,monster.defense,monster.level],[26905245,0,3000,10])
  const [a]=play(cast(94192409))
  assert.ok(a.hand.includes(26905245)&&!a.field.includes(26905245))
  play(r=>r.code===26905245&&r.label.startsWith('盖放'))
  assert.equal(find(use),-1)
  play('结束回合');play('结束回合')
  assert.ok(play(use)[0].field.slice(0,5).includes(26905245))
  assert.deepEqual(burns(log),[])
 })
 test(world,'破坏轮 · 目标离场后仍然限次，下一对方回合恢复',{
  field:[[1,4,axe],[1,4,blue,1,1],[0,8,83555666,8],[0,8,83555666,8,1],[1,8,94192409,8]]
 },({play,log,d})=>{
  const ring=83555666
  let selected=false,blocked=true
  const [a,b]=play('结束回合',(kind,rows)=>{
   if(kind==='SELECT_CARD')return rows.findIndex(r=>r.code===axe)
   if(kind!=='SELECT_CHAIN')return
   if(rows.some(cast(ring))){
    if(selected){blocked=false;return}
    selected=true
    return rows.findIndex(cast(ring))
   }
   if(selected)return respond(94192409)(kind,rows)
  })
  assert.ok(selected&&blocked&&b.hand.includes(axe)&&b.field.includes(blue))
  assert.deepEqual([a.lp,b.lp],[4000,4000])
  assert.deepEqual(burns(log),[])
  play('结束回合',(kind,rows)=>{
   if(kind==='SELECT_CHAIN')assert.ok(!rows.some(cast(ring)))
  })
  const sides=play('结束回合',respond(ring))
  assert.equal(d.turn,4)
  assert.deepEqual(sides.map(x=>x.lp),[1000,1000])
  assert.deepEqual(burns(log),[3000])
 })
 for(const depth of [1,2,3])test(world,'强欲之瓶 · 连续反制 '+depth+' 次后核对无效顺序与抽卡',{
  field:[[0,8,83968380,8],[1,8,41420027,8],[0,8,42309337,8,1],[1,8,77538567,8,1]]
 },({play,log})=>{
  const seq=[41420027,42309337,77538567].slice(0,depth)
  let n=0
  const [a,b]=play(cast(83968380),(k,rows)=>{
   if(k==='SELECT_CHAIN'&&seq[n]&&rows.some(cast(seq[n])))return rows.findIndex(cast(seq[n++]))
  })
  assert.equal(n,depth)
  assert.deepEqual(log.filter(e=>e[0]==='CHAIN_NEGATED').map(e=>e[2]),[[],[1],[2],[3,1]][depth])
  // 第四环由魔宫的贿赂让对方抽卡，此时瓶本身已无法结算。
  assert.equal(a.hand.length,depth===1?6:7)
  assert.equal(b.lp,2000)
  assert.deepEqual(burns(log),[])
 })
 for(const depth of [0,1,2])test(world,'活死人的呼声 · 旋风与神之宣告响应层数 '+depth,{
  field:[[0,16,axe],[0,8,97077563,8],[0,8,41420027,8,1],[1,8,5318639,8]]
 },({play,log,d})=>{
  const seq=[5318639,41420027].slice(0,depth)
  const [a,b]=play(cast(97077563),(k,rows)=>{
   if(k==='SELECT_CHAIN'&&seq.length&&rows.some(cast(seq[0])))return rows.findIndex(cast(seq.shift()))
   if(k==='SELECT_CARD'&&d.actor===1)return rows.findIndex(r=>r.code===97077563)
  })
  assert.equal(seq.length,0)
  assert.equal(a.field.includes(axe),depth!==1)
  assert.equal(a.grave.includes(axe),depth===1)
  assert.equal(a.field.includes(97077563),depth!==1)
  assert.deepEqual([a.lp,b.lp],[depth===2?2000:4000,depth?2000:4000])
  assert.deepEqual(burns(log),[])
 })
 test(world,'死灵佐玛 · 被战斗破坏后按攻击怪兽攻击力反伤',{field:[[0,8,79852326,8],[1,4,blue]]},({play})=>{
  play(cast(79852326));play('结束回合');play('战斗阶段')
  const [a,b]=play('攻击')
  assert.ok(a.grave.includes(79852326))
  assert.equal(b.lp,1000)
 })
 for(const option of [0,1])test(world,'暴风雨 · 降低攻击力并破坏 '+(option+1)+' 张',{
  field:[[0,4,57610714],[0,8,45653036,8],[1,4,blue],[1,8,trap,8],[1,8,83968380,8,1]]
 },({play,d})=>{
  const [,b]=play(cast(45653036),k=>k==='SELECT_OPTION'?option:undefined)
  assert.equal(d.view(0).sides[0].field[0].attack,3000-(option+1)*1000)
  assert.equal(b.grave.length,option+1)
 })
 test(world,'XY-神龙炮 · 除外两只素材特召，不走同调演出',{
  extra:[2111707],field:[[0,4,62651957],[0,4,65622692,1,1]]
 },({play,find,d,log})=>{
  assert.equal(find('同调'),-1)
  const [a]=play('特召 XY',chooseMaterials)
  assert.ok(a.field.includes(2111707))
  assert.equal(a.grave.length,0)
  assert.equal(d.syncTarget,0)
  assert.ok(log.some(e=>e[0]==='arrival'&&e[1]===true&&e[2]===false))
 })
 test(world,'废品战士 · 正确素材同调，诱发增加剩余低星怪兽攻击力',{
  extra:[60800381],field:[[0,4,63977008],[0,4,9365703,1,1],[0,4,32274490,1,2]]
 },({play,d,log})=>{
  const [a]=play('同调 废品战士',chooseMaterials)
  assert.ok(a.grave.includes(63977008)&&a.grave.includes(9365703))
  assert.equal(d.view(0).sides[0].field.find(c=>c?.code===60800381).attack,2600)
  assert.ok(log.some(e=>e[0]==='arrival'&&e[1]===true&&e[2]===true))
 })
 test(world,'废品战士 · 同星级的非指定调整不能替代废品同调士',{
  extra:[60800381],field:[[0,4,2009101],[0,4,9365703,1,1]]
 },({find})=>assert.equal(find('同调'),-1))
 test(world,'僵尸带菌者 · 墓地发动后同调离场改为除外',{
  extra:[44508094],field:[[0,16,33420078],[0,4,70781052]]
 },({play,d,log})=>{
  const [a]=play(cast(33420078))
  assert.equal(a.hand.length,5)
  assert.ok(a.field.includes(33420078))
  const [b]=play('同调 星尘龙',chooseMaterials)
  assert.ok(log.some(e=>e[0]==='banished'&&e[1]===33420078))
  assert.ok(b.field.includes(44508094)&&!b.grave.includes(33420078))
  assert.ok(d.view(0).sides[0].grave.includes(70781052))
 })
 test(world,'卡片炮击士 · 同一只一回合一次，另一只及下回合可发动',{
  field:[[0,4,85087012],[0,4,85087012,1,1]]
 },({play,rows,d,find})=>{
  const use=cast(85087012)
  assert.equal(rows().filter(use).length,2)
  const [a]=play(use)
  assert.equal(rows().filter(use).length,1)
  assert.equal(d.view(0).sides[0].field[0].attack,400+500*a.grave.length)
  play(use)
  assert.equal(find(use),-1)
  play('结束回合');play('结束回合')
  assert.equal(rows().filter(use).length,2)
  assert.equal(d.view(0).sides[0].field[0].attack,400)
 })
 test(world,'废品转换者 · 同名手牌检索受限，下一回合恢复',{
  hand:[11069680,11069680,63977008,63977008,axe,axe],top:63977008,left:34,stock:[63977008,63977008,63977008]
 },({play,find})=>{
  const use=cast(11069680)
  const [a]=play(use)
  assert.equal(a.hand.filter(x=>x===11069680).length,1)
  assert.ok(a.grave.includes(63977008))
  assert.equal(find(use),-1)
  play('结束回合');play('结束回合')
  assert.ok(find(use)>=0)
 })
 test(world,'卡片炮击士 · 被黑洞破坏送墓只抽一张',{
  hand:[53129443,...repeat(axe,5)],field:[[0,4,85087012]]
 },({play,log})=>{
  const [a]=play(cast(53129443))
  assert.deepEqual([a.hand.length,a.deck,a.lp],[6,33,2000])
  assert.equal(log.filter(e=>e[0]==='CHAINING'&&e[3]===85087012).length,1)
 })
 for(const side of [0,1])test(world,'时间魔术师 · 宣言'+(side?'反面':'正面')+'后核对黑衣大贤者出场',{
  hand:[92377303,...repeat(axe,5)],field:[[0,4,71625222],[0,4,46986414,1,1],[1,4,blue]]
 },({play,log})=>{
  const [a,b]=play(cast(71625222),(kind,rows)=>{
   if(kind==='SELECT_OPTION'){
    assert.deepEqual(rows.map(r=>r.label),['正面','反面'])
    return side
   }
   if(kind==='SELECT_EFFECTYN')return 0
   if(kind==='SELECT_CHAIN'&&rows.some(cast(92377303)))return rows.findIndex(cast(92377303))
  })
  const hit=log.find(e=>e[0]==='coin')[1]===(side===0)
  assert.equal(a.field.includes(92377303),hit)
  assert.equal(b.grave.includes(blue),hit)
  assert.equal(a.lp,hit?4000:2500)
 })
 test(world,'钻头战士 · 两个起动效果分别限次，除外后下次准备阶段回场',{
  field:[[0,4,3429238],[0,16,axe]]
 },({play,rows,d})=>{
  const use=cast(3429238)
  const choices=rows().filter(use)
  assert.equal(choices.length,2)
  assert.match(choices[0].label,/减半/)
  assert.match(choices[1].label,/除外/)
  play(choices[0].label)
  assert.equal(d.view(0).sides[0].field[0].attack,1200)
  assert.deepEqual(rows().filter(use).map(r=>r.label),[choices[1].label])
  assert.ok(!play(use)[0].field.includes(3429238))
  play('结束回合')
  const [a]=play('结束回合')
  assert.ok(a.field.includes(3429238))
  assert.equal(rows().filter(use).length,2)
 })
 test(world,'裁决之龙 · 支付基本分的破坏效果可以再发动，高速世界保留',{
  field:[[0,4,57774843],[1,4,blue],[0,8,44095762,8]]
 },({play,log})=>{
  const use=cast(57774843)
  const [a,b]=play(use)
  assert.ok(a.grave.includes(44095762)&&b.grave.includes(blue))
  assert.equal(play(use)[0].lp,2000)
  assert.deepEqual(burns(log),[])
 })
 for(const id of [42009836,59509952,41855169])test(world,'禁止特召 · '+id+'离场前后检查死者苏生菜单',{
  field:[[0,4,id],[0,16,blue],[0,8,94192409,8]],hand:[83764718,...repeat(axe,5)]
 },({play,find})=>{
  assert.equal(find(cast(83764718)),-1)
  play(cast(94192409))
  const [a]=play(cast(83764718))
  assert.ok(a.field.includes(blue))
  assert.equal(a.lp,2000)
 })
 test(world,'人造人 · 禁止陷阱，离场后恢复',{
  field:[[0,4,77585513],[0,8,83968380,8]],hand:[53129443,...repeat(axe,5)]
 },({play,find})=>{
  assert.equal(find(cast(83968380)),-1)
  play(cast(53129443))
  assert.equal(play(cast(83968380))[0].hand.length,6)
 })
 for(const id of [94853057,61528025,30241314,81674782])test(world,'除外替代生效与离场 · 送墓代价 '+id,{
  field:[[1,id===94853057||id===61528025?4:8,id],[0,4,85087012,1,1],[0,8,94192409,8]],hand:[5318639,...repeat(axe,5)]
 },({play,find})=>{
  assert.equal(find(cast(85087012)),-1)
  play(cast(id===94853057||id===61528025?94192409:5318639),(k,r)=>k==='SELECT_CARD'?r.findIndex(x=>x.code===id):undefined)
  assert.ok(find(cast(85087012))>=0)
 })
 test(world,'次元裂缝 · 卡组顶即使是魔法也不能泄露卡种',{
  field:[[1,8,81674782],[0,4,85087012]],top:5318639
 },({find})=>assert.equal(find(cast(85087012)),-1))
 test(world,'大宇宙 · 王宫的通告无效后可付送墓代价',{
  field:[[1,8,30241314],[0,8,51452091],[0,4,85087012]]
 },({play})=>assert.equal(play(cast(85087012))[0].grave.length,3))
 test(world,'次元裂缝 · 王宫的铁壁禁止除外后可以送墓',{
  field:[[1,8,81674782],[0,8,30459350],[0,4,85087012]]
 },({play})=>assert.equal(play(cast(85087012))[0].grave.length,3))
 test(world,'大宇宙 · 仍可用效果从卡组送墓，改为除外且不产生衍生物',{
  field:[[1,8,30241314]],stock:[15341821],hand:[81439173,...repeat(axe,5)]
 },({play,log})=>{
  const [a]=play(cast(81439173),(k,r)=>k==='SELECT_CARD'?r.findIndex(x=>x.code===15341821):undefined)
  assert.ok(log.some(e=>e[0]==='banished'&&e[1]===15341821))
  assert.equal(a.field.slice(0,5).filter(Boolean).length,0)
 })
 test(world,'蒲公英狮 · 卡组送墓产生两只衍生物',{
  stock:[15341821],hand:[81439173,...repeat(axe,5)]
 },({play})=>{
  const [a]=play(cast(81439173),(k,r)=>k==='SELECT_CARD'?r.findIndex(x=>x.code===15341821):undefined)
  assert.equal(a.field.slice(0,5).filter(Boolean).length,2)
  assert.ok(a.grave.includes(15341821))
  assert.equal(a.lp,2000)
 })
 test(world,'终焉之王 · 足够 LP 时效果结算，保留自己与高速世界',{
  field:[[0,4,72426662],[1,4,blue],[0,8,44095762,8]]
 },({play,log})=>{
  const [a,b]=play(cast(72426662))
  assert.equal(a.lp,2000)
  assert.ok(a.field.includes(72426662)&&a.grave.includes(44095762)&&b.grave.includes(blue))
  assert.deepEqual(burns(log),[])
 })
 test(world,'暴风魔术师 · 放置与移除魔力指示物分别执行',{
  field:[[0,4,63101919]]
 },({play,rows})=>{
  let [a]=play(cast(63101919))
  const left=rows().filter(cast(63101919))
  assert.equal(left.length,1)
  assert.match(left[0].label,/移除/)
  const [,b]=play(cast(63101919))
  assert.equal(b.lp,4000-500*(6-a.hand.length))
 })
 test(world,'特拉戈迪亚 · 获得控制权后仍可变化等级，两个效果各限一次',{
  field:[[0,4,98777036],[1,4,blue],[1,4,axe,1,1],[0,16,32274490]],hand:[blue,...repeat(axe,5)]
 },({play,rows,d})=>{
  const use=cast(98777036)
  const [a]=play(r=>use(r)&&r.label.includes('控制权'),(k,r)=>k==='SELECT_CARD'?r.findIndex(x=>x.code===blue):undefined)
  assert.ok(a.field.includes(blue))
  assert.equal(rows().filter(use).length,1)
  assert.match(rows().find(use).label,/变为/)
  play(use,(k,r)=>k==='SELECT_CARD'?r.findIndex(x=>x.code===32274490):undefined)
  assert.equal(d.view(0).sides[0].field[0].level,1)
  assert.equal(rows().filter(use).length,0)
 })
 for(const mode of ['直击','攻击怪兽','技能抽取'])test(world,'电气长颈鹿 · '+mode,{
  field:[[0,4,402568],[1,4,32274490],...(mode==='技能抽取'?[[1,8,82732705]]:[])]
 },({play,d,log})=>{
  play('结束回合');play('结束回合');play('战斗阶段')
  let asked=0
  const [,b]=play('攻击',(k,r)=>{
   if(k==='SELECT_YESNO'){
    asked++
    assert.equal(d.prompt.title,'选择攻击方式')
    assert.deepEqual(r.map(x=>x.label),['直接攻击','选择怪兽'])
    return mode==='直击'?0:1
   }
   if(k==='SELECT_EFFECTYN')return 0
   if(k==='SELECT_CHAIN'&&r.some(cast(402568)))return r.findIndex(cast(402568))
  })
  assert.equal(asked,mode==='技能抽取'?0:1)
  assert.equal(b.lp,mode==='直击'?2800:3100)
  assert.equal(b.field.includes(32274490),mode==='直击')
  assert.equal(log.some(e=>e[0]==='CHAINING'&&e[3]===402568),mode==='直击')
 })
 test(world,'银河眼光子龙 · 技能抽取无效战斗效果后放弃再发动，继续伤害计算',{
  field:[[0,4,93717133],[1,4,32274490],[1,8,82732705]]
 },({play,log})=>{
  play('结束回合');play('结束回合');play('战斗阶段')
  let used=false
  const [,b]=play('攻击',(k,r)=>{
   if(!used&&k==='SELECT_CHAIN'&&r.some(cast(93717133))){used=true;return r.findIndex(cast(93717133))}
  })
  assert.ok(used&&log.some(e=>e[0]==='CHAIN_DISABLED'))
  assert.equal(b.lp,1300)
 })
 for(const id of [20228463,66690411,81434470])for(const first of [0,1])
 test(world,'持续公开手牌 · '+id+' 座位 '+first,{
  first,field:[[0,4,id],[0,8,94192409,8],[0,8,82732705,8,1]],hand:[5318639,...repeat(axe,5)]
 },({play,d})=>{
  const check=active=>{
   for(const p of [first,first^1]){
    const own=d.view(p).sides[p],other=d.view(p^1).sides[p]
    assert.deepEqual(other.hand,[])
    assert.deepEqual(other.publicHand??[],active&&(p!==first||id===20228463)?own.hand:[])
   }
  }
  check(true)
  play(cast(82732705))
  check(false)
  play(cast(5318639),(k,r)=>k==='SELECT_CARD'?r.findIndex(x=>x.code===82732705):undefined)
  check(true)
  play(cast(94192409))
  check(false)
 })
 test(world,'三连锁 · 第二张神之宣告无效第一张，火星仍结算',{n:6,hand:[sparks,...repeat(axe,5)],field:[[0,8,41420027,8],[1,8,41420027,8]]},({play,log,d})=>{
  let next=1
  const [a,b]=play(cast(sparks),(k,r)=>{
   if(k==='SELECT_CHAIN'&&d.actor===next&&r.some(cast(41420027))){next--;return r.findIndex(cast(41420027))}
  })
  assert.deepEqual(log.filter(e=>e[0]==='CHAIN_NEGATED').map(e=>e[2]),[2])
  assert.deepEqual([a.lp,b.lp,a.sp],[1000,1800,world===1?4:6])
  assert.deepEqual(burns(log),[2000])
 })
 for(const branch of [0,1])for(const removal of [false,true]){
  test(world,'敌人控制器 · 分支 '+branch+(removal?' · 目标被强制脱出':' · 正常结算'),{hand:[98045062,...repeat(axe,5)],field:[[0,4,axe],[1,4,blue],[1,8,94192409,8]]},({play,log,d})=>{
   let selected=false
   const [a,b]=play(cast(98045062),(k,r)=>{
    if(k==='SELECT_OPTION'){selected=true;return branch}
    if(removal&&k==='SELECT_CARD'&&d.actor===1)return r.findIndex(x=>x.code===blue)
    if(removal)return respond(94192409)(k,r)
   })
   assert.ok(selected)
   if(!branch&&!removal)assert.equal(d.view(1).sides[1].field[0].position,4)
   assert.equal(a.grave.includes(axe),!!branch)
   assert.equal(a.field.includes(blue),!removal&&!!branch)
   assert.equal(b.field.includes(blue),!removal&&!branch)
   assert.equal(b.hand.includes(blue),removal)
   assert.deepEqual(burns(log),[2000])
  })
 }
 test(world,'死者苏生 · 目标被除外',{field:[[0,16,axe],[1,8,24623598,8]],hand:[83764718,...repeat(axe,5)]},({play,log})=>{
  const [a]=play(cast(83764718),respond(24623598))
  assert.ok(!a.field.includes(axe)&&!a.grave.includes(axe)&&a.grave.includes(83764718))
  assert.deepEqual(burns(log),[2000])
 })
 for(const code of [driver,40619825]){
  test(world,(code===driver?'永续':'装备')+'魔法 · 结算留场，飓风回手后再发动',{n:8,script:'Duel.SetLP(0,10000)',hand:[code,42703248,...repeat(axe,4)],field:[[0,4,axe]]},({play,log})=>{
   assert.ok(play(cast(code))[0].field.includes(code))
   const [returned]=play(cast(42703248))
   assert.ok(returned.hand.includes(code)&&!returned.field.includes(code))
   const [a]=play(cast(code))
   assert.ok(a.field.includes(code))
   assert.deepEqual([a.lp,a.sp],[4000,world===1?2:8])
   assert.deepEqual(burns(log),[2000,2000,2000])
  })
 }
 test(world,'质量加速器 · 效果被旋风连锁破坏，解放成本保留',{field:[[0,4,axe],[1,8,5318639,8]],hand:[driver,...repeat(axe,5)]},({play,log})=>{
  play(activate)
  const [a,b]=play(activate,respond(5318639))
  assert.ok(a.grave.includes(axe)&&a.grave.includes(driver))
  assert.deepEqual([a.lp,b.lp],[2000,2000])
  assert.deepEqual(burns(log),[2000])
 })
 test(world,'永续魔法发动后连续使用两次效果',{n:5,hand:[driver,...repeat(axe,5)],field:[[0,4,axe,1,0],[0,4,axe,1,1]]},({play,log})=>{
  for(const lp of [4000,3600,3200]){
   const [a,b]=play(activate)
   assert.deepEqual([a.lp,b.lp,a.sp],[2000,lp,world===1?3:5])
  }
  assert.equal(log.filter(e=>e[0]==='DAMAGE'&&e[1]===0).length,1)
 })
 test(world,'永续魔法回手后重新发动',{hand:[driver,...repeat(axe,5)],script:`local bounce=Effect.GlobalEffect()
 bounce:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
 bounce:SetCode(EVENT_CHAIN_END)
 bounce:SetOperation(function(e)
  e:Reset()
  Duel.SendtoHand(Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_SZONE,0,nil,${driver}),nil,REASON_EFFECT)
 end)
 Duel.RegisterEffect(bounce,0)`},({play,d,log})=>{
  assert.equal(play(activate)[0].lp,2000)
  play(activate)
  assert.equal(d.winner,1)
  assert.deepEqual(log.filter(e=>e[0]==='DAMAGE'&&e[1]===0).map(e=>e[2]),[2000,2000])
 })
 test(world,'普通魔法发动被无效',{field:[[1,8,41420027,8]],hand:[sparks,...repeat(axe,5)]},({play,log})=>{
  const [a,b]=play(r=>r.code===sparks&&r.label.startsWith('发动'),kind=>kind==='SELECT_CHAIN'?0:undefined)
  assert.ok(log.some(e=>e[0]==='CHAIN_NEGATED'))
  assert.deepEqual([a.lp,b.lp],[2000,2000])
 })
 test(world,'永续魔法 · 分配魔力指示物后检索不再受伤',{top:54965929,hand:[94599451,...repeat(axe,5)],field:[[0,4,27354732],[0,4,28570310,1,1],[0,4,53842431,1,2]]},({play,log})=>{
  let allocated=false
  const use=r=>r.code===94599451&&r.label.startsWith('发动')
  play(use)
  const [a]=play(use,kind=>{if(kind==='SELECT_COUNTER'){allocated=true;return [0,1,2,3]}})
  assert.ok(allocated)
  assert.ok(a.hand.includes(54965929))
  assert.equal(a.lp,2000)
  assert.equal(log.filter(e=>e[0]==='DAMAGE').length,1)
 })
 for(const [spell,field] of [[19504025,17621695],[30453613,3055018],[74011784,74733322]]){
  // Deliberately inject a field card that normal deck validation rejects.
  test(world,'禁止经由其他魔法替换高速世界 '+spell,{n:3,top:field,hand:[spell,...repeat(axe,5)],script:`
   local tc=Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_DECK,0,nil,${field})
   assert(tc and tc:IsForbidden())
   assert(not Duel.PlaceFieldSpell(tc,0,1))
   assert(tc:IsLocation(LOCATION_DECK))`},({find,log},[a])=>{
   assert.equal(find(r=>r.code===spell&&r.label.startsWith('发动')),-1)
   assert.equal(log.filter(e=>e[0]==='DAMAGE').length,0)
   assert.deepEqual([a.lp,a.sp],[4000,3])
  })
 }
 test(world,'连接箭头 · 星遗物的继承者在相邻区域复活',{hand:[99674361,...repeat(axe,5)],field:[[0,4,34472920],[0,16,axe]]},({play})=>{
  const [a]=play(r=>r.code===99674361&&r.label.startsWith('发动'))
  assert.deepEqual(a.field.slice(0,2),[34472920,axe])
  assert.equal(a.lp,2000)
 })
 test(world,'战斗阶段 · 对方攻击时翻开蜃气楼之筒仅受一次场地伤害',{field:[[0,4,axe],[1,4,axe]],hand:[48017809,...repeat(axe,5)]},({play,log})=>{
  assert.equal(play('盖放')[0].lp,4000)
  play('结束回合');play('战斗阶段')
  const [a,b]=play('攻击',(k,r)=>k==='SELECT_CHAIN'&&r.some(c=>c.code===48017809)?r.findIndex(c=>c.code===48017809):undefined)
  assert.deepEqual([a.lp,b.lp],[2000,3000])
  assert.deepEqual(log.filter(e=>e[0]==='DAMAGE').map(e=>[e[1],e[2]]),[[0,2000],[1,1000]])
 })
 test(world,'武器手套 · 装备、战破烧血与解除均不发动魔法卡',{field:[[0,4,axe],[0,4,29071332,1,1],[1,4,axe]],script:`
  Duel.GetFieldCard(0,LOCATION_MZONE,1):CompleteProcedure()
  local check=Effect.GlobalEffect()
  check:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
  check:SetCode(EVENT_CHAIN_END)
  check:SetOperation(function(e)
   local c=Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_SZONE,0,nil,29071332)
   if c then
    assert(c:IsSpell() and c:IsType(TYPE_EQUIP) and c:GetEquipTarget():GetAttack()==3000)
   end
  end)
  Duel.RegisterEffect(check,0)`},({play,log})=>{
  const arm=r=>r.code===29071332&&r.label.startsWith('发动')
  const [equipped]=play(arm,(k,r)=>k==='SELECT_CARD'?r.findIndex(c=>!c.enemy&&c.code===axe):undefined)
  assert.ok(equipped.field.slice(5).includes(29071332))
  assert.equal(equipped.lp,4000)
  play('结束回合');play('结束回合');play('战斗阶段')
  const [a,b]=play('攻击')
  assert.deepEqual([a.lp,b.lp],[4000,1000])
  assert.deepEqual(log.filter(e=>e[0]==='DAMAGE').map(e=>e[2]),[1000,2000])
  play('主要阶段')
  const [back]=play(arm)
  assert.ok(back.field.slice(0,5).includes(29071332))
  assert.equal(back.lp,4000)
 })
 test(world,'装备魔法 · 宣言属性后装备留场',{n:5,field:[[0,4,axe]],hand:[10352095,...repeat(axe,5)]},({play,log})=>{
  const [a]=play(r=>r.code===10352095&&r.label.startsWith('发动'),kind=>kind==='ANNOUNCE_ATTRIB'?1:undefined)
  assert.ok(a.field.includes(10352095))
  assert.deepEqual([a.lp,a.sp],[2000,world===1?3:5])
  assert.ok(log.some(e=>e[0]==='CHAIN_SOLVED'))
 })
 test(world,'装备魔法 · 凤凰剑墓地除外两战士回手再发动',{n:5,field:[[0,16,31423101],[0,16,63977008],[0,16,63977008],[0,4,63977008]]},({play,log})=>{
  const use=r=>r.code===31423101&&r.label.startsWith('发动')
  const [g]=play(use)
  assert.ok(g.hand.includes(31423101))
  assert.deepEqual([g.lp,g.sp],[4000,5])
  const [a]=play(use)
  assert.ok(a.field.includes(31423101))
  assert.equal(a.lp,2000)
  assert.equal(log.filter(e=>e[0]==='DAMAGE').length,1)
 })
 test(world,'仪式魔法 · 等级合计超过8仍可解放',{hand:[8955148,72566043,...repeat(46986414,4)]},({play,log})=>{
  const [a]=play(r=>r.code===8955148&&r.label.startsWith('发动'),kind=>kind==='SELECT_SUM'?[0,1]:undefined)
  assert.ok(a.field.includes(72566043))
  assert.equal(a.lp,2000)
  assert.ok(log.some(e=>e[0]==='CHAIN_SOLVED'))
 })
 test(world,'仪式魔法 · 墓地回收并抽牌',{field:[[0,16,8955148],[0,16,72566043]]},({play,log})=>{
  const [a]=play(r=>r.code===8955148&&r.label.startsWith('发动'))
  assert.deepEqual([a.lp,a.hand.length],[4000,7])
  assert.equal(log.filter(e=>e[0]==='DAMAGE').length,0)
 })
 for(const [code,kind,field] of [[35167375,'ANNOUNCE_RACE',[[0,4,axe]]],[17092736,'ANNOUNCE_NUMBER',[]],[38723936,'ANNOUNCE_CARD',[[0,16,axe]]],[37480144,'SELECT_DISFIELD',[[0,4,axe]]]]){
  test(world,'魔法选择 · '+kind,{field,hand:[code,...repeat(axe,5)]},({play,log})=>{
   let seen=false
   const [a]=play(r=>r.code===code&&r.label.startsWith('发动'),k=>{if(k===kind){seen=true;return 1}})
   assert.ok(seen)
   assert.equal(a.lp,2000)
   assert.ok(log.some(e=>e[0]==='CHAIN_SOLVED'))
  })
 }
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
