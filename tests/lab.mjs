import {original} from './legacy-decks.mjs'
import {presets} from '../engine/decks.mjs'
import {prepareReplay} from '../server/rollbacks.mjs'
import {Duel} from '../engine/engine.mjs'
const mirror=44095762,draw=100100023,bury=100100032,call=97077563,t=53582587,v=97268402,w=84749824
const cyclone=100100516
const junkTop=[56410040,20932152,57421866,9365703,63977008,97268402]
const redTop=[26202165,t,mirror,cyclone,49881766,97021916]
const destroy=['召唤 三眼','盖放 激流','盖放 神圣','结束','特召 废品前锋','特召 速攻','发动 等级偷','同调 废品破坏王']
const revive=['特召 诡术师','召唤 暗黑共鸣者','同调 红莲魔龙','盖放 真红莲','盖放 活死','结束']
const abyss=[[2,5],[84749824,t,v,mirror,draw,bury],[40975574,52589809,77360173,mirror,draw,41197012],['盖放 激流','结束','召唤 红莲共鸣者','同调 红莲升龙','同调 红莲魔龙','特召 同调克隆','同调 琰魔龙 红莲魔·渊'],[]]
const split=[[2,5],[v,t,v,mirror,draw,bury],abyss[2],['盖放 激流','结束','召唤 红莲共鸣者'],[]]
const rescue=[[2,5],[14778250,9365703,call,27551,mirror,bury],abyss[2],['特召 诡术师','盖放 活死','盖放 限制','结束','召唤 红莲共鸣者'],[]]
const crossing=[[2,5],[14778250,9365703,call,v,v,t],[40975574,52589809,cyclone,mirror,draw,41197012],['特召 诡术师','盖放 活死','盖放 激流','结束','结束','结束','召唤 红莲共鸣者'],[]]
const extended={six:[t,v],sevenA:[27551,t,v],sevenB:[27551,v,t],eight:[cyclone,27551,t,v]}
const practice=[[2,5],[draw,20932152,14778250,9365703,call,57421866,100100084,56410040,v,t,63977008,23571046],[97021916,mirror,52589809,40975574,77360173,41197012],[],[]]
const attacks={
 raid:[],duelOne:['特召 诡术师'],duelMany:['特召 诡术师','召唤 废品前锋'],
 shield:['特召 诡术师','盖放 神圣'],rewind:['特召 诡术师','盖放 活死']
}
const battles=Object.fromEntries(Object.entries(attacks).map(([id,opening])=>[id,[[5,2],[97021916,52589809,77360173,40975574,41197012,44095762,54343893],[14778250,9365703,97077563,56410040,57421866,44095762,63977008],
 [...opening,'结束',...id==='duelMany'?['结束','转表示 废品前锋','守备召唤 等级偷窃虫','结束']:[],'召唤 暗黑','战斗阶段'],[]]]))
const reroutes=['lost','openRoad','intercept','doubleReplay']
for(const id of reroutes){
 const reviveFirst=id==='lost'||id==='openRoad'
 attacks[id]=[]
 battles[id]=[[5,2],[97021916,52589809,77360173,40975574,41197012,mirror,id==='intercept'?54343893:cyclone],
  [bury,call,56410040,57421866,mirror,14778250,63977008],
  ['盖放 活死','结束','结束','发动 高速魔法·愚蠢',...reviveFirst?['发动 活死']:[],...id==='lost'?['召唤 废品前锋']:[],'结束','召唤 暗黑','战斗阶段'],[]]
}
const captain=2460565,giraffe=402568
const choices={fork:[giraffe,57421866],guard:[97021916,9365703],mixed:[giraffe,9365703],locked:[97021916,captain],bypass:[giraffe,captain]}
for(const [id,[a,b]] of Object.entries(choices)){
 attacks[id]=[]
 battles[id]=[[5,2],[a,52589809,77360173,40975574,41197012,mirror],
  [captain,b,56410040,63977008,mirror,14778250],
  ['召唤 冲锋','结束',a===giraffe?'召唤 电气':'召唤 暗黑','战斗阶段'],[]]
}
attacks.keepDirect=[]
battles.keepDirect=structuredClone(battles.intercept)
battles.keepDirect[1][0]=giraffe
battles.keepDirect[3]=battles.keepDirect[3].map(s=>s==='召唤 暗黑'?'召唤 电气':s)
const mataza=22609617,asura=2134346,reaper=23205979
const multiLab={repeatHit:mataza,sweepHit:asura,repeatReplay:mataza}
for(const [key,a] of Object.entries(multiLab)){
 attacks[key]=[]
 if(key==='repeatReplay'){
  battles[key]=structuredClone(battles.intercept)
  battles[key][1][0]=a
  battles[key][3]=battles[key][3].map(x=>x==='召唤 暗黑'?'召唤 奇袭':x)
 }else battles[key]=[[5,2],[a,52589809,77360173,40975574,41197012,mirror,54343893],
  [9365703,reaper,56410040,57421866,mirror,14778250,63977008],
  ['召唤 削魂','结束','结束','召唤 高速战士','结束',a===mataza?'召唤 奇袭':'召唤 阿修罗','战斗阶段'],[]]
}
const chargeKeys=['chargeNormal','chargeBoth']
for(const key of chargeKeys){
 attacks[key]=[]
 battles[key]=[[4,3],[56410040,63977008,9365703,57421866,bury,mirror,53582587,84749824],
  [14778250,97021916,41197012,call,49881766,mirror],
  ['特召 诡术师',...key==='chargeBoth'?['盖放 活死','结束','结束','发动 活死']:['召唤 暗黑'],'结束','特召 废品前锋','召唤 废品同调士','同调 星尘充能战士','战斗阶段'],[]]
}
const stars={star3:[63977008,14943837,67441435],star1:[63977008,56410040,53855409],star0:[23571046,56410040,53855409]}
for(const [key,top] of Object.entries(stars)){
 attacks[key]=[]
 battles[key]=[[2,3],[14778250,15341821,63977008,97268402,9365703,mirror,53582587,...top,call,57421866],
  [97021916,49881766,41197012,call,mirror,14778250],
  ['守备召唤 暗黑','结束','特召 诡术师','召唤 废品','同调 星尘龙','结束','守备召唤 恶魔','结束','召唤 效果','同调 方程式','同调 流星龙'],[]]
}
const dragDeck=[practice[0],[cyclone,...practice[1].slice(1)],...practice.slice(2)]
const cases={
 dragGuard:[practice[0],[56410040,97268402,9365703,call,mirror,draw],...practice.slice(2)],
 dragNormal:practice,dragSpecial:[practice[0],[56410040,...practice[1].slice(1,7)],...practice.slice(2)],dragCall:practice,dragCost:practice,dragWind:dragDeck,dragLow:dragDeck,
 ...battles,
 fullMat:[[2,5],[9365703,draw,bury,100100084,100100001,100100102,56410040,23571046,53855409,63977008,57421866],[97021916,mirror,draw,bury,100100019,100100078,52589809,25784595,77360173,89127526],[],[]],
 duelCyclones:[crossing[0],[...crossing[1],27551,cyclone],crossing[2],['特召 诡术师','盖放 活死','结束','结束','结束','结束','盖放 高速魔法·旋风','结束','发动 高速魔法·旋风'],[]],
 world:[practice[0],[draw,100100084,...practice[1].slice(2,6),20932152,...practice[1].slice(7)],...practice.slice(2)],
 fieldCall:practice,fieldCyclone:[practice[0],[cyclone,...practice[1].slice(1)],...practice.slice(2)],
 discard:practice,gravePick:practice,
 ...Object.fromEntries(Object.keys(extended).map(key=>[key,[crossing[0],[...crossing[1],27551,cyclone],crossing[2],
  [...crossing[3].slice(0,5),'盖放 限制',...(key==='eight'?['结束','结束','盖放 高速魔法·旋风']:[]),...crossing[3].slice(5)],[]]])),
 crossing,
 cross:split,twice:split,rescue,
 abyss,abyssStart:abyss,
 breaker:[[2,3],junkTop,redTop,destroy,[]],
 defend:[[3,2],redTop,junkTop,destroy,[]],
 carpet:[[3,2],[5780210,14778250,97021916,41197012,call,49881766],junkTop,revive,[]],
 twins:[[3,2],[97021916,14778250,97021916,41197012,call,49881766],junkTop,revive,[]],
 alternate:[[3,2],[26202165,14778250,call,cyclone,49881766,97021916],[cyclone,63977008,w,mirror,t,27551],['特召 诡术师','盖放 活死','结束','盖放 高速魔法·旋风','结束'],[]],
 redCall:[[5,3],[40975574,52589809,call,mirror,draw],[100100078,mirror,97021916,41197012,49881766,t],[],[]],
 red:[[2,5],[w,t,v,mirror,draw,bury],[40975574,52589809,call,mirror,draw,bury,41197012],['盖放 神之','盖放 激流','结束'],['召唤 红莲共鸣者','同调 红莲升龙','同调 红莲魔龙','战斗阶段']],
 attack:[[3,4],[26202165,14778250,call,mirror,49881766,97021916],[56410040,63977008,w,mirror,t,27551],['特召 诡术师','盖放 活死','盖放 神圣','结束'],['特召 废品前锋','召唤 废品同调士','同调 星尘充能战士','战斗阶段']],
 chain:[[0,1],[14315573,62279055,mirror,56120475,draw,9365703],[49881766,97021916,mirror,draw,54343893,14778250],['盖放 攻击无力','盖放 魔法筒','盖放 神圣','盖放 炸裂','结束'],['特召 诡术师','召唤 暗黑共鸣者','同调 红莲魔龙','战斗阶段']],
 junk:[[4,5],[11069680,v,mirror,t,draw,bury],[40975574,52589809,call,mirror,draw,bury],[],[]]
}
const tuning={syncCharge:['chargeNormal','星尘充能战士'],syncBreaker:['breaker','废品破坏王'],syncStar:['star3','星尘龙'],syncFormula:['star3','方程式'],syncShooting:['star3','流星龙']}
export function scenario(key,record){
 const simultaneous=['triggerOrder','triggerOne','triggerPass','triggerForced'].includes(key)
 const group=['triggerRed','callWind','rugPair','rugWind','rugTwins','rugFirst'].includes(key)
 const redCall=['callFirst','callSecond'].includes(key),back=key==='breakerBack'
 const trial=key
 if(simultaneous)key='breaker'
 if(group)key='redCall'
 if(back)key='breaker'
 if(redCall)key='redCall'
 const floodChain=['torrentTune','torrentGuard','torrentReturn'].includes(key)
 const rose=['roseFirst','roseDouble','roseTorrent'].includes(key)
 const accel=floodChain||rose?key:['accel','accelChoice','accelLost','accelGone','accelChange'].includes(key)?key:null
 const wide=rose||accel==='accelChoice'||accel==='accelChange',bounce=['torrentReturn','accelLost','accelGone','accelChange'].includes(accel)
 if(accel)key='syncShooting'
 const stop=tuning[key]?.[1]
 if(stop)key=tuning[key][0]
 const compare=['warning','veiler','flood'].includes(key)
 if(compare)key='red'
 const jump=key==='mirror'||key==='triple'
 if(jump)key=key==='mirror'?'attack':'chain'
 if(!Object.hasOwn(cases,key))return
 const [ids,a,b,initial,ops]=cases[key]
 const decks=ids.map((id,i)=>{
  const d=id===5?{...presets[id],...original[1]}:presets[id],main=d.main.slice(),top=[...(i?b:a)]
  if(simultaneous)top.splice(0,top.length,...(i?[49881766,mirror,97021916,41197012,t]:[56410040,20932152,9365703,53855409,63977008,57421866]))
  if(group)top.splice(0,top.length,...(i?[97021916,100100078,cyclone,41197012,49881766,t]:[40975574,52589809,trial==='callWind'?call:41197012,['triggerRed','rugTwins'].includes(trial)?40975574:97021916,draw]))
  if(back&&!i)top[5]=call
  if(back&&i)top[4]=100100078
  if(wide&&!i)top[7]=9365703
  if((floodChain||rose)&&i)top[4]=53582587
  if(bounce&&i){main[main.indexOf(56120475)]=94192409;top[3]=94192409}
  // Substitute only in the lab copies; never alter the saved decks.
  if(Object.hasOwn(choices,key)||key==='keepDirect'||Object.hasOwn(multiLab,key)){
   for(const code of top)if([captain,giraffe,mataza,asura,reaper].includes(code)){
    const j=main.findIndex(c=>!top.includes(c)&&c!==captain&&c!==giraffe)
    main[j]=code
   }
  }
  for(const code of top){const j=main.indexOf(code);if(j<0)throw Error('预组缺牌 '+code);main.splice(j,1)}
  return {...d,main:main.concat([...top].reverse())}
 })
 const duel=new Duel(key==='dragLow'||key==='breaker'||Object.hasOwn(attacks,key)?1:0,2,false,[],{preview:true,setup:{seed:[1,2,3,4],decks}})
 let plan=[...initial,...ops],script=key!=='junk'
 if(simultaneous){
  const mandatory=trial==='triggerForced'
  const route=['召唤 恶魔','盖放 神圣','结束',...mandatory?[]:['特召 废品前锋'],'特召 速攻','召唤 废品同调士',mandatory?'同调 废品战士':'同调 废品破坏王']
  try{
   for(let n=0;n<60;n++){
    const q=duel.prompt
    if(!route.length&&q.trigger&&!duel.actor)return {duel,next:f=>duel.prompt.pass>=0?duel.prompt.pass:f()}
    let i=q.pass>=0?q.pass:0
    if(q.kind==='SELECT_IDLECMD'){const action=route.shift();i=q.rows.findIndex(r=>r.label.startsWith(action))}
    if(q.kind==='SELECT_CARD')i=q.rows.findIndex(r=>r.code===9365703)
    if(q.kind==='SELECT_CHAIN'&&q.rows.some(r=>r.code===53855409))i=q.rows.findIndex(r=>r.code===53855409)
    if(q.kind==='SELECT_UNSELECT_CARD')i=q.rows.findIndex(r=>r.label.startsWith('选择 ')&&[63977008,53855409,...mandatory?[]:[56410040]].includes(r.code))
    record?.(duel.view(0))
    if(i<0||!duel.answer(duel.actor,i))break
   }
   throw Error('同时诱发前置失败')
  }catch(e){duel.destroy();throw e}
 }
 if(group){
  const single=trial==='callWind',twins=['triggerRed','rugTwins'].includes(trial),first=['triggerRed','rugFirst'].includes(trial)
  const trap=single?call:41197012
  const route=['召唤 红莲共鸣者','同调 红莲升龙',single?'盖放 活死':'盖放 真红莲地毯','结束','结束',
   ...single?[]:[twins?'召唤 红莲共鸣者':'召唤 暗黑共鸣者',twins?'同调 红莲魔龙':'同调 琰魔龙 红莲魔·渊'],
   '结束','结束','结束',...first?[]:['发动 高速魔法·二重召唤']]
  let fired=false
  try{
   for(let n=0;n<130;n++){
    const q=duel.prompt
    if(!duel.actor&&q.kind==='SELECT_CHAIN'&&duel.turn===6&&(first?duel.phase===2:duel.links[0]?.code===100100078)&&q.rows.some(r=>r.code===trap)){
     // Enter the target choice after CL1 so Auto cannot skip this free standby window.
     if(first){
      record?.(duel.view(0))
      if(!duel.answer(0,q.rows.findIndex(r=>r.code===trap))||!duel.prompt.multi)break
      if(trial==='triggerRed'){
       for(let j=0;j<16&&!duel.prompt.trigger;j++){
        const w=duel.prompt
        record?.(duel.view(0))
        if(!duel.answer(duel.actor,w.multi?[0,1]:w.pass>=0?w.pass:0))throw Error('双红莲复活失败')
       }
       if(!duel.prompt.trigger)break
      }
     }
     return {duel,next(fallback){
      const w=duel.prompt
      if(w.kind==='SELECT_CHAIN'){
       if(trial.endsWith('Wind')&&!fired&&duel.links.at(-1)?.code===trap){
        const idx=w.rows.findIndex(r=>r.code===cyclone)
        if(idx>=0){fired=true;return idx}
       }
       if(w.pass>=0)return w.pass
      }
      if(fired&&w.kind==='SELECT_CARD'&&duel.links.at(-1)?.code===cyclone){
       const idx=w.rows.findIndex(r=>r.enemy&&r.zone===8&&r.slot===duel.links.at(-2)?.slot)
       if(idx>=0)return idx
      }
      return fallback()
     }}
    }
    let i=q.pass>=0?q.pass:0
    if(q.kind==='SELECT_IDLECMD'){const action=route.shift();i=q.rows.findIndex(r=>r.label.startsWith(action))}
    if(q.kind==='SELECT_EFFECTYN'&&duel.view(0).sides[0].grave.length)i=1
    record?.(duel.view(0))
    if(i<0||!duel.answer(duel.actor,i))break
   }
   throw Error(trial+' 复活前置失败')
  }catch(e){duel.destroy();throw e}
 }
 if(redCall||back){
  const route=redCall?['召唤 红莲共鸣者','同调 红莲升龙','盖放 活死','结束','结束','结束',...trial==='callSecond'?['发动 高速魔法·二重召唤']:[]]:
   [...destroy,'盖放 活死','结束','结束','结束','发动 高速魔法·二重召唤']
  try{
   for(let n=0;n<130;n++){
    const q=duel.prompt,idx=s=>q.rows.findIndex(r=>r.label.startsWith(s))
    let i=q.pass>=0?q.pass:0
    if(!route.length&&!duel.actor&&q.kind==='SELECT_CHAIN'&&idx('发动 活死')>=0&&(trial==='callFirst'?duel.phase===4:duel.links[0]?.code===100100078))
     return {duel,next:f=>duel.prompt.kind==='SELECT_CHAIN'&&duel.prompt.pass>=0?duel.prompt.pass:f()}
    if(q.kind==='SELECT_IDLECMD')i=idx(route.shift()||'结束')
    if(q.kind==='SELECT_EFFECTYN'&&(back||duel.view(0).sides[0].grave.length))i=1
    if(back&&duel.actor&&q.kind==='SELECT_CHAIN'&&idx('发动 激流')>=0&&duel.view(0).sides[0].field.some(c=>c?.code===74860293))i=idx('发动 激流')
    record?.(duel.view(0))
    if(i<0||!duel.answer(duel.actor,i))throw Error(trial+duel.turn+q.kind+q.rows.map(r=>r.label))
   }
   throw Error(trial+' 前置超时')
  }catch(e){duel.destroy();throw e}
 }
 if(floodChain)plan.splice(1,0,'盖放 激流')
 if(bounce)plan.splice(1,0,'盖放 强制')
 if(Object.hasOwn(attacks,key)){
  const trap=key==='shield'?mirror:['rewind','doubleReplay','intercept','keepDirect','repeatReplay'].includes(key)?call:null
  for(let n=0;n<90;n++){
   const {kind,rows,pass}=duel.prompt,find=s=>rows.findIndex(r=>r.label.startsWith(s))
   if(stop&&!duel.actor&&kind==='SELECT_IDLECMD'&&plan[0]==='同调 '+stop){
    if(!accel)return {duel,next:f=>f()}
    const turn=wide?9:5
    let setRose=false,played=false
    for(let j=0;j<100;j++){
     const q=duel.prompt,idx=s=>q.rows.findIndex(r=>r.label.startsWith(s))
     if(duel.turn===turn&&(accel!=='roseDouble'||duel.links[0]?.code===100100078)&&(accel!=='roseTorrent'||duel.links[0]?.code===53582587)&&(!floodChain||duel.links[0]?.code===53582587)&&!duel.actor&&q.kind==='SELECT_CHAIN'&&q.rows.some(r=>r.code===50091196)){
      let fired=false
      return {duel,next(fallback){
       const w=duel.prompt,link=duel.links.at(-1)
       if(duel.turn===turn&&w.kind==='SELECT_IDLECMD'){
        const end=w.rows.findIndex(r=>r.label==='结束回合')
        if(end>=0)return end
       }
       if(duel.turn===turn&&bounce&&!fired&&w.kind==='SELECT_CHAIN'&&link?.code===50091196){
        const trap=w.rows.findIndex(r=>r.code===94192409)
        if(trap>=0){fired=true;return trap}
       }
       if(fired&&w.kind==='SELECT_CARD'&&w.rows.some(r=>r.enemy)){
        const target=w.rows.findIndex(r=>r.enemy&&r.code===(accel==='accelGone'?50091196:44508094))
        if(target>=0)return target
       }
       if(duel.turn===turn&&w.kind==='SELECT_CHAIN'&&w.pass>=0)return w.pass
       return fallback()
      }}
     }
     let z=q.pass>=0?q.pass:0
     if(q.kind==='SELECT_IDLECMD')z=(!duel.actor&&duel.turn>=6&&idx('召唤 高速战士')>=0)?idx('召唤 高速战士'):idx('结束')
     if(floodChain&&duel.turn===turn&&duel.actor){
      if(q.kind==='SELECT_IDLECMD')z=idx('特召 诡术师')
      if(q.kind==='SELECT_CHAIN'&&idx('发动 激流葬')>=0)z=idx('发动 激流葬')
     }
     if(rose&&duel.actor&&duel.turn===7&&q.kind==='SELECT_IDLECMD'&&!setRose){setRose=true;z=idx('盖放 激流')}
     if(rose&&duel.actor&&duel.turn===turn&&q.kind==='SELECT_IDLECMD'&&!played){
      played=true
      if(accel==='roseDouble')z=idx('发动 高速魔法·二重召唤')
      if(accel==='roseTorrent')z=idx('特召 诡术师')
     }
     if(accel==='roseTorrent'&&duel.actor&&duel.turn===turn&&q.kind==='SELECT_CHAIN'&&!duel.links.length&&idx('发动 激流')>=0)z=idx('发动 激流')
     record?.(duel.view(0))
     if(duel.turn>turn||!duel.answer(duel.actor,z))throw Error('加速同调前置 '+duel.turn+q.kind)
    }
    throw Error('无加速时点')
   }
   if(duel.actor===0&&(kind==='SELECT_BATTLECMD'||Object.hasOwn(stars,key)&&!plan.length&&kind==='SELECT_IDLECMD')){
    const turn=duel.turn
    return {duel,prepareReplay:()=>prepareReplay(duel),next(fallback){
     if(duel.turn!==turn||!duel.attack&&!Object.hasOwn(stars,key))return fallback()
     const q=duel.prompt
     if(q.kind==='SELECT_CHAIN'){
      const pick=q.rows.findIndex(r=>r.code===trap)
      if(pick>=0)return pick
      if(q.pass>=0)return q.pass
     }
     if(q.kind==='SELECT_CARD'&&duel.links.at(-1)?.code===call)return q.rows.findIndex(r=>r.code===9365703)
     if(['SELECT_PLACE','SELECT_POSITION'].includes(q.kind))return 0
     return fallback()
    }}
   }
   let i=pass>=0?pass:0
   if(kind==='SELECT_IDLECMD')i=find(plan.shift())
   if(kind==='SELECT_UNSELECT_CARD')i=Object.hasOwn(stars,key)?Math.max(0,find('选择 蒲公英')):chargeKeys.includes(key)?Math.max(0,find(key==='chargeBoth'?'选择 暗黑':'选择 神圣')):find('选择 高速战士')
   if(kind==='SELECT_EFFECTYN'&&Object.hasOwn(stars,key))i=1
   if(kind==='SELECT_POSITION')i=Math.max(0,find('表侧攻击'))
   if(kind==='SELECT_CARD')i=key==='chargeBoth'&&find('暗黑')>=0?find('暗黑'):Object.hasOwn(choices,key)?rows.findIndex(r=>r.code===choices[key][1]):reroutes.includes(key)||key==='keepDirect'||key==='repeatReplay'?rows.findIndex(r=>r.code===9365703):rows.length-1
   record?.(duel.view(0))
   if(i<0||!duel.answer(duel.actor,i))break
  }
  duel.destroy();throw Error('攻击前置路线异常 '+key)
 }
 if(key==='fullMat'){
  // Ten ordinary turns of summons and sets from both decks, with no attacks.
  for(let n=0;n<240;n++){
   const {kind,rows,pass}=duel.prompt
   if(duel.turn===11&&kind==='SELECT_IDLECMD'&&!duel.actor){
    if(duel.view(0).sides.every(s=>s.field.every(Boolean)))return {duel,next:f=>f()}
    break
   }
   let i=pass>=0?pass:0
   if(kind==='SELECT_IDLECMD'){
    i=rows.findIndex(r=>r.label.startsWith('召唤 '))
    if(i<0)i=rows.findIndex(r=>r.label.startsWith('盖放 '))
    if(i<0)i=rows.findIndex(r=>r.label.startsWith('结束'))
   }
   record?.(duel.view(0))
   if(i<0||!duel.answer(duel.actor,i))break
  }
  duel.destroy();throw Error('满场起手异常')
 }
 if(key==='duelCyclones'){
  for(let n=0;n<85;n++){
   const {kind,rows,pass}=duel.prompt,find=s=>rows.findIndex(r=>r.label.startsWith(s))
   if(!duel.actor&&kind==='SELECT_CHAIN'&&duel.links[0]?.targets[0]?.slot===0&&rows.some(r=>r.code===cyclone))return {duel,next:f=>f()}
   let i=pass>=0?pass:0
   if(kind==='SELECT_IDLECMD')i=find(plan.shift())
   if(kind==='SELECT_UNSELECT_CARD')i=find('选择 高速战士')
   if(kind==='SELECT_CARD')i=duel.links.length?rows.findIndex(r=>r.code===call):rows.length-1
   record?.(duel.view(0))
   if(i<0||!duel.answer(duel.actor,i))break
  }
  duel.destroy();throw Error('双旋风起手异常')
 }
 if(key.startsWith('drag')||['world','discard','gravePick','fieldCall','fieldCyclone'].includes(key)){
  const world=key==='world',discard=key==='discard'
  const drag={dragGuard:['结束','召唤 暗黑','结束','特召 废品前锋'],dragNormal:[],dragSpecial:['结束','召唤 暗黑','结束'],dragWind:['结束','盖放 神圣','盖放 真红莲','结束'],dragLow:['盖放 神圣','盖放 真红莲','结束'],dragCall:['特召 诡术'],dragCost:[]}[key]
  const route=drag??(key==='fieldCyclone'?['盖放 高速魔法·旋风','结束','盖放 神圣','盖放 真红莲','结束','结束','结束']:world?['结束','召唤 暗黑','盖放 神圣']:['特召 诡术','特召 速攻','盖放 活死','结束','结束'])
  for(let n=0;n<110;n++){
   const {kind,rows,pass}=duel.prompt,find=s=>rows.findIndex(r=>r.label.startsWith(s))
   const ready=drag?kind==='SELECT_IDLECMD'&&!route.length:discard?kind==='SELECT_UNSELECT_CARD':kind==='SELECT_IDLECMD'&&duel.turn===(world?11:key==='fieldCyclone'?5:3)
   if(ready&&!duel.actor){
    if(key!=='gravePick'||duel.links.length)return {duel,next:f=>f()}
    route.push('发动 活死')
   }
   if(key==='gravePick'&&kind==='SELECT_CARD'&&duel.links.at(-1)?.code===call)return {duel,next:f=>f()}
   let i=pass>=0?pass:0
   if(kind==='SELECT_IDLECMD')i=find(route.shift()||'结束')
   if(kind==='SELECT_UNSELECT_CARD')i=find('选择 高速战士')>=0?find('选择 高速战士'):find('选择 等级偷窃虫')
   if(kind==='SELECT_CARD')i=rows.length-1
   record?.(duel.view(0))
   if(i<0||!duel.answer(duel.actor,i))break
  }
  duel.destroy();throw Error('选卡练习起手异常')
 }
 if(key==='crossing'||extended[key]){
  const sequence=[0,call,v,cyclone,...extended[key]||[]]
  const summon=40975574,wild=52589809
  for(let n=0;n<80;n++){
   const {kind,rows,pass}=duel.prompt,k=duel.links.length
   const pick=code=>rows.findIndex(x=>x.code===code)
   const find=s=>rows.findIndex(x=>x.label.startsWith(s))
   if(!duel.actor&&kind==='SELECT_CHAIN'&&k===(extended[key]?sequence.length-1:4)&&duel.links[3].targets[0]?.publicCode===call){
    const turn=duel.turn
    return {duel,next:fallback=>fallback(),finishPlacement(){
     // Batch only the existing automatic placement and CPU replies, preserving every frame.
     if(duel.turn!==turn||duel.links[0]?.code!==summon)return
     for(let j=0;j<4;j++){
      const {actor,prompt:q,resolvingLink:n}=duel
      let i=-1
      if(!actor&&extended[key]&&q?.kind==='SELECT_PLACE'&&duel.links[n-1]?.code===27551){
       i=[0,1,4,2,3].map(slot=>q.rows.findIndex(r=>r.place===slot)).find(x=>x>=0)??-1
      }else if(actor===1&&n===1&&['SELECT_CARD','SELECT_PLACE','SELECT_POSITION'].includes(q?.kind)){
       i=q.kind==='SELECT_CARD'?q.rows.findIndex(r=>r.code===wild):0
      }
      const {events,frames}=duel
      if(i<0||!duel.answer(actor,i))break
      for(const p of [0,1])duel.frames[p]=frames[p].concat(duel.frames[p].map(f=>({...f,at:f.at+events.length})))
      duel.events=events.concat(duel.events)
     }
    }}
   }
   let i=0
   if(kind==='SELECT_IDLECMD')i=find(plan.shift())
   if(kind==='SELECT_UNSELECT_CARD')i=find('选择 高速战士')
   if(kind==='SELECT_CHAIN'){
    const choice=k?pick(sequence[k]):-1
    i=choice>=0?choice:pass>=0?pass:0
   }
   if(kind==='SELECT_CARD')i=!k?rows.length-1:pick(k<=4?[0,wild,9365703,summon,call][k]:sequence[k-1]===cyclone?cyclone:sequence[k-1]===v?summon:9365703)
   record?.(duel.view(0))
   if(i<0||!duel.answer(duel.actor,i))break
  }
  duel.destroy();throw Error('交叉指定起手异常')
 }
 if([split,rescue].includes(cases[key])){
  const second={cross:t,twice:v,rescue:call}[key]
  for(let n=0;n<50;n++){
   const q=duel.prompt,r=q.rows,find=s=>r.findIndex(x=>x.label.startsWith(s))
   if(!duel.actor&&q.kind==='SELECT_CHAIN'&&duel.links[1]?.code===second)return {duel,next(fallback){
    if(duel.actor===1&&duel.links[0]?.code===40975574&&duel.links[0].done!==true&&duel.prompt.kind==='SELECT_CARD'){
     const wild=duel.prompt.rows.findIndex(x=>x.code===52589809)
     if(wild>=0)return wild
    }
    return fallback()
   }}
   let i=0
   if(q.kind==='SELECT_IDLECMD')i=find(plan.shift())
   if(q.kind==='SELECT_UNSELECT_CARD')i=find('选择 高速战士')
   if(q.kind==='SELECT_CHAIN')i=duel.links[0]?.code===40975574?r.findIndex(x=>x.code===second):q.pass>=0?q.pass:0
   if(q.kind==='SELECT_CARD'&&!duel.actor)i=r.findIndex(x=>x.code===(key==='rescue'?9365703:40975574))
   record?.(duel.view(0))
   if(i<0||!duel.answer(duel.actor,i))break
  }
  duel.destroy();throw Error('跨层响应起手异常')
 }
 if(cases[key]===abyss){
  const boss=9753964
  function opening(fallback){
   const q=duel.prompt,rows=q.rows
   const up=duel.view(0).sides[1].field.some(c=>c?.code===boss)
   if(q.kind==='SELECT_IDLECMD'){
    if(!plan.length)return fallback()
    const prefix=plan.shift()
    return rows.findIndex(r=>r.label.startsWith(prefix))
   }
   if(q.kind==='SELECT_CHAIN'){
    const code=duel.links.length?boss:t
    const i=rows.findIndex(r=>r.code===code)
    return up&&i>=0?i:q.pass>=0?q.pass:0
   }
   if(up&&q.kind==='SELECT_CARD')return rows.findIndex(r=>r.enemy&&r.zone===8&&r.code===t)
   if(up&&q.kind==='SELECT_EFFECTYN')return 1
   return q.multi?Array.from({length:q.multi.min},(_,i)=>i):0
  }
  for(let n=0;n<75;n++){
   if(!duel.actor&&duel.prompt.kind==='SELECT_CHAIN'&&duel.view(0).sides[1].field.some(c=>c?.code===boss)&&
     (key==='abyssStart'||duel.links[1]?.targets.some(c=>c.publicCode===t)))return {duel,next(fallback){
      if(duel.links[0]?.code===t&&duel.links.length<=2&&
       (duel.prompt.kind==='SELECT_CHAIN'&&duel.links.length===1||duel.prompt.kind==='SELECT_CARD'&&duel.links[1]?.code===boss))return opening(fallback)
      return fallback()
     }}
   record?.(duel.view(0))
   if(!duel.answer(duel.actor,opening(()=>-1)))break
  }
  duel.destroy();throw Error('渊的三链起手异常')
 }
 if(initial===destroy||initial===revive){
  for(let n=0;n<60;n++){
   const {kind,rows,pass,multi}=duel.prompt
   if(stop&&!duel.actor&&kind==='SELECT_IDLECMD'&&plan[0]==='同调 '+stop)break
   if(initial===revive&&kind==='SELECT_CARD'&&duel.links[0]?.code===41197012)break
   if(key==='breaker'&&kind==='SELECT_EFFECTYN'&&duel.turn===2)break
   if(key==='defend'&&kind==='SELECT_CHAIN'&&duel.links[0]?.code===74860293)break
   let answer=0
   if(kind==='SELECT_IDLECMD'){const s=plan.shift();answer=rows.findIndex(r=>r.label.startsWith(s))}
   if(kind==='SELECT_UNSELECT_CARD')answer=Math.max(0,rows.findIndex(r=>r.label.startsWith('选择 等级偷')))
   if(kind==='SELECT_CHAIN')answer=initial===revive&&rows.some(r=>r.code===41197012)?rows.findIndex(r=>r.code===41197012):pass>=0?pass:0
   if(multi)answer=Array.from({length:multi.min},(_,j)=>j)
   if(kind==='SELECT_CARD'&&duel.links[0]?.code===74860293)answer=rows.flatMap((r,i)=>r.enemy&&(r.zone===4||r.zone===8&&r.slot===1)?[i]:[])
   record?.(duel.view(0))
   if(!duel.answer(duel.actor,answer))throw Error('多对象前置路线异常 '+n)
  }
  return {duel,next(fallback){
   if(key==='breaker'&&duel.prompt.kind==='SELECT_CHAIN'&&duel.links[0]?.code===74860293){
    const i=duel.prompt.rows.findIndex(r=>r.code===t)
    if(i>=0)return i
   }
   return fallback()
  }}
 }
 function next(fallback){
  const {kind,rows}=duel.prompt
  if(compare&&duel.turn===2&&kind==='SELECT_IDLECMD'&&duel.view(1).sides[1].field.some(c=>c?.veiler)){
   const i=rows.findIndex(r=>r.label.startsWith('盖放 活死'))
   const end=rows.findIndex(r=>r.label.startsWith('结束'))
   if(i>=0||end>=0)return i>=0?i:end
  }
  if(!script)return fallback()
  const pick=s=>rows.findIndex(x=>x.label.startsWith(s))
  if(key==='alternate'&&!plan.length&&duel.turn>=3){
   const first=duel.links[0],second=duel.links[1]
   if(duel.actor===1&&duel.turn===3&&first?.p===0&&first.code===cyclone){
    if(kind==='SELECT_CHAIN'&&!second){
     const i=rows.findIndex(r=>r.code===cyclone)
     if(i>=0)return i
    }
    if(kind==='SELECT_CARD'&&second?.p===1&&second.code===cyclone){
     // The only pre-set card is in slot 0. The bot never reads its face.
     const i=rows.findIndex(r=>r.enemy&&r.zone===8&&r.slot===0)
     if(i>=0){script=false;return i}
    }
   }
   if(!duel.links.length&&kind==='SELECT_CHAIN'&&duel.phase!==4)return duel.prompt.pass
   return fallback()
  }
  if(kind==='SELECT_IDLECMD'){
   const i=plan.length?pick(plan.shift()):-1
   if(i<0){script=false;return fallback()}
   return i
  }
  if(kind==='SELECT_BATTLECMD'){
   script=false
   const i=pick('攻击 ')
   return i<0?fallback():i
  }
  if(kind==='SELECT_CHAIN'&&pick('不发动')>=0)return pick('不发动')
  if(kind==='SELECT_UNSELECT_CARD'&&['alternate','attack'].includes(key)&&pick('选择 三眼怪')>=0)return pick('选择 三眼怪')
  if(kind==='SELECT_UNSELECT_CARD'&&key==='chain'&&pick('选择 恶魔士兵')>=0)return pick('选择 恶魔士兵')
  if(duel.prompt.multi)return fallback()
  return 0
 }
 for(let i=0;i<80&&script&&duel.actor===0;i++){
  if(record)record(duel.view(0))
  if(!duel.answer(0,next(()=>{throw Error('起手路线已变化')})))throw Error('起手失败')
 }
 if(key==='alternate')for(let i=0;i<80;i++){
  if(duel.turn===3&&duel.actor===0&&duel.prompt.kind==='SELECT_IDLECMD')break
  if(record)record(duel.view(0))
  const index=duel.prompt.kind==='SELECT_CHAIN'?duel.prompt.pass:next(()=>0)
  if(!duel.answer(duel.actor,index))throw Error('双方旋风前置路线异常')
 }
 if(compare)for(let n=0;n<40;n++){
  const q=duel.prompt
  if(!duel.actor&&q.kind==='SELECT_CHAIN'&&duel.links[0]?.code===40975574)break
  record?.(duel.view(0))
  if(!duel.answer(duel.actor,duel.actor?next(()=>0):q.pass))throw Error('共鸣者起手失败')
 }
 if(jump)for(let i=0;i<80;i++){
  const q=duel.prompt
  if(!duel.actor&&q.rows.some(r=>r.code===mirror)&&q.kind==='SELECT_CHAIN')break
  if(record)record(duel.view(0))
  const index=duel.actor?next(()=>0):q.pass
  if(!duel.answer(duel.actor,index))throw Error('攻击前置路线异常')
 }
 return {duel,next}
}
