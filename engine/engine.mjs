import {HandMoves} from './hand-moves.mjs'
import {AttackHistory} from './attack-history.mjs'
import {printedRules} from './printed-rules.mjs'
import {departureKind,battleRisk,signal} from './visual-moves.mjs'
import {levels,validSum,sumChoice} from './material-sum.mjs'
import {read,declarationPool} from './card-data.mjs'
import {openScripts} from '../tools/scripts.mjs'
import {builtinName} from './chinese.mjs'
import {rulesVersion} from './rules-version.mjs'
import {createHash,randomBytes} from 'node:crypto'
import createCore,{OcgQueryFlags as Q,OcgDuelMode as D,OcgMessageType as M,OcgProcessResult as P,OcgResponseType as R,SelectIdleCMDAction as A,SelectBattleCMDAction as B} from 'ocgcore-wasm'
import {deck,catalog,shuffled} from './decks.mjs'
const hash=value=>createHash('sha256').update(value).digest('hex')
export {rulesVersion}
// UI rows hide core commands and may contain localized names. Include the
// ordered unredacted question and all response payloads in the private digest.
// Never expose these (including hidden card identities) in view() or the file.
const questions=new WeakMap()
export function stateHash(d,choice=null){
 const views=[d.view(0),d.view(1)]
 for(const view of views){
  if(!view.prompt)continue
  const {title,rows,...prompt}=view.prompt
  view.prompt={...prompt,rows:rows.map(({label,effect,...row})=>row)}
 }
 const commands=d.prompt?.rows.map(r=>r.data)
 return hash(JSON.stringify([views,questions.get(d.prompt),commands,choice],(key,v)=>{
  if(typeof v==='bigint')return {bigint:String(v)}
  // The cause and target codes remain in the chain; this suffix is translated.
  if(key==='stopTune'&&typeof v==='string')return true
  return v
 }))
}
const source=openScripts()
const cache=new Map()
function lua(name){
 if(!/^[a-zA-Z0-9_]+\.lua$/.test(name))return null
 if(cache.has(name))return cache.get(name)
 for(const path of ['','official/','unofficial/',...(name==='c88264978.lua'?['pre-errata/']:[])]){
  let text=source(path+name)
  if(text==null)continue
  if(name==='utility.lua'){
   // The pinned core checks deck size but can accept a payment that would be banished.
   // Dimensional Fissure marks non-public cards even when the actual top card is a spell.
   text+=`
    do
     local canPay=Duel.IsPlayerCanDiscardDeckAsCost
     function Duel.IsPlayerCanDiscardDeckAsCost(tp,count)
      if not canPay(tp,count) then return false end
      if count==0 then return true end
      local top=Duel.GetDecktopGroup(tp,count)
      return not top:IsExists(function(c)
       return (c:IsHasEffect(81674782) and Duel.IsPlayerCanRemove(tp,c)) or not c:IsAbleToGraveAsCost()
      end,1,nil)
     end
    end`
   // A field replacement uses REASON_RULE, bypassing normal card protections.
   const place='function Duel.PlaceFieldSpell(c,tp,target_p)'
   if(!text.includes(place))throw Error('Field replacement helper changed')
   text=text.replace(place,place+`
    local current=Duel.GetFieldCard(target_p or tp,LOCATION_FZONE,0)
    if current and current:IsCode(511600373,511600374) then return false end`)
  }
  if(/^c51160037[34]\.lua$/.test(name)){
   const init='function s.initial_effect(c)'
   if(!text.includes(init))throw Error('Speed World initialization changed')
   text=text.replace(init,init+`
    -- Placement effects check IsForbidden before activating or selecting a field.
    local reserve=Effect.CreateEffect(c)
    reserve:SetType(EFFECT_TYPE_FIELD)
    reserve:SetCode(EFFECT_FORBIDDEN)
    reserve:SetProperty(EFFECT_FLAG_CANNOT_DISABLE|EFFECT_FLAG_SET_AVAILABLE)
    reserve:SetRange(LOCATION_FZONE)
    reserve:SetTargetRange(LOCATION_HAND|LOCATION_DECK|LOCATION_GRAVE|LOCATION_REMOVED,0)
    reserve:SetTarget(function(e,tc) return tc:IsOriginalType(TYPE_FIELD) end)
    c:RegisterEffect(reserve)
    -- Riding rules: both riders summon in face-up attack or defense. Spells can still be set.
    for _,code in ipairs({EFFECT_CANNOT_MSET,EFFECT_LIGHT_OF_INTERVENTION,EFFECT_CANNOT_TURN_SET}) do
     local rule=Effect.CreateEffect(c)
     rule:SetType(EFFECT_TYPE_FIELD)
     rule:SetRange(LOCATION_FZONE)
     rule:SetCode(code)
     if code==EFFECT_CANNOT_TURN_SET then
      rule:SetTargetRange(LOCATION_MZONE,0)
     else
      rule:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
      rule:SetTargetRange(1,0)
     end
     c:RegisterEffect(rule)
    end
    -- Global spell negation must not disable the race field or erase its counters.
    local immunity=Effect.CreateEffect(c)
    immunity:SetType(EFFECT_TYPE_SINGLE)
    immunity:SetCode(EFFECT_IMMUNE_EFFECT)
    immunity:SetProperty(EFFECT_FLAG_CANNOT_DISABLE|EFFECT_FLAG_UNCOPYABLE|EFFECT_FLAG_SINGLE_RANGE)
    immunity:SetRange(LOCATION_FZONE)
    immunity:SetValue(function(e,re)
     local code=re:GetCode()
     return code==EFFECT_DISABLE or code==EFFECT_DISABLE_EFFECT
    end)
    c:RegisterEffect(immunity)
    for _,code in ipairs({EFFECT_INDESTRUCTABLE,EFFECT_CANNOT_BE_EFFECT_TARGET,EFFECT_CANNOT_TO_GRAVE_AS_COST,
      EFFECT_CANNOT_REMOVE,EFFECT_CANNOT_TO_HAND,EFFECT_CANNOT_TO_DECK,EFFECT_CANNOT_TO_GRAVE,
      EFFECT_CANNOT_TURN_SET,EFFECT_CANNOT_CHANGE_CONTROL,EFFECT_CANNOT_USE_AS_COST}) do
     local guard=Effect.CreateEffect(c)
     guard:SetType(EFFECT_TYPE_SINGLE)
     guard:SetCode(code)
     guard:SetProperty(EFFECT_FLAG_CANNOT_DISABLE|EFFECT_FLAG_UNCOPYABLE|EFFECT_FLAG_SINGLE_RANGE)
     guard:SetRange(LOCATION_FZONE)
     guard:SetValue(1)
     c:RegisterEffect(guard)
    end`)
  }
  if(name==='c511600373.lua'){
   // RemoveCounter is all-or-nothing. Saturate each damage event at the available balance.
   const loss='local ct=math.floor(ev/1000)'
   if(text.split(loss).length!==2)throw Error('Speed World I script changed')
   text=text.replace(loss,'local ct=math.min(c:GetCounter(0x91),math.floor(ev/1000)) if ct==0 then return end')
  }
  if(name==='c511600374.lua'){
   // Both the availability check and selection exclude the permanent field zones.
   const key='aux.TRUE,tp,LOCATION_ONFIELD,LOCATION_ONFIELD'
   if(text.split(key).length!==3)throw Error('Speed World II script changed')
   text=text.replaceAll(key,'function(c) return not c:IsLocation(LOCATION_FZONE) end,tp,LOCATION_ONFIELD,LOCATION_ONFIELD')
  }
  text=printedRules(name,text)
  cache.set(name,text);return text
 }
 return null
}
const lib=await createCore({sync:true})
const team={drawCountPerTurn:1,startingDrawCount:5,startingLP:4000}
const cardName=(id,bare)=>bare?builtinName(catalog[id]):catalog[id]?.name
const index=c=>c.sequence+(c.location===8?5:0)
// aux.Stringid packs a card number above a 20-bit string index.
export function effectText(v){
 if(v==null)return
 const n=BigInt(v),id=Number(n>>20n),slot=Number(n&0xfffffn)
 return ({
  98777036:['受到战斗伤害后从手牌特召','送墓手牌怪兽，取得同等级怪兽控制权','变为墓地怪兽的等级'],
  3429238:['攻击力减半，本回合可直接攻击','丢弃一张手牌并暂时除外自身','准备阶段回场并回收墓地怪兽'],
  63101919:['放置一个魔力指示物','送手牌去墓地，放置魔力指示物','移除全部魔力指示物造成伤害'],
  40975574:['从手牌特殊召唤','选择表侧怪兽，按攻击力回复 LP'],
  53855409:['从手牌特殊召唤自身','特殊召唤 2 只衍生物'],
  74860293:['选择场上的卡破坏'],
  60800381:['提升自身攻击力'],
  25784595:['① 特殊召唤自身','② 调整怪兽等级',null,'等级上升 1 星','等级下降 1 星'],
  37675907:['调整自身等级','对方主要阶段进行同调召唤','上升送墓调整的等级数','下降送墓调整的等级数'],
  87451661:['从额外卡组特殊召唤红莲魔龙','破坏对方全部攻击表示怪兽？'],
  52687916:['除外卡片','除外场上一张卡？','除外墓地一张卡？','随机除外对方一张手牌？'],
  25862681:['特殊召唤一只四星以下怪兽','破坏场地魔法并回复 1000 LP',null,'检索不同名的场地魔法？'],
  44508094:['解放自身，无效并破坏','结束阶段从墓地复活'],
  70902743:['破坏对方守备怪兽','破坏己方未攻击的其他怪兽'],
  11069680:['检索同调士','从墓地复活调整'],
  30983281:['复活 2 星以下调整','特召星尘龙并立即同调'],
  50056656:['破坏场上一张卡','特召被除外的暗属性龙族同调怪兽'],
  98396890:['从手牌特召自身','检索记载红莲魔龙的魔陷'],
  62991792:['检索四星以下恶魔族怪兽']
 })[id]?.[slot]
}
function menu(m,bare){
 const name=id=>cardName(id,bare)||'盖卡'
 const rows=[],type=R[M[m.type]]
 let title='选择操作',multi
 const add=(label,data,c)=>rows.push({label,effect:effectText(c?.description),place:data.places?.[0]?.sequence,zone:c?.location,enemy:c?c.controller!==m.player:undefined,slot:c?.sequence,data:{type,...data},code:c?.code,hand:c?.location===2&&c.controller===m.player?c.sequence:undefined})
 const show=c=>name(c.code)
 const act=c=>c.code===511600374?['4 点 · 展示烧血','7 点 · 抽牌','10 点 · 破坏'][Number(c.description)%1048576]:'发动 '+show(c)+(effectText(c.description)?' · '+effectText(c.description):'')
 const both=(yes,no)=>{add(yes,{yes:true});add(no,{yes:false})}
 switch(m.type){
 case M.SELECT_IDLECMD:
  title='选择手牌或场上操作'
  for(const [key,action,label] of [['summons',A.SELECT_SUMMON,'召唤'],['special_summons',A.SELECT_SPECIAL_SUMMON,'特召'],['pos_changes',A.SELECT_POS_CHANGE,'转表示'],['summons',A.SELECT_SUMMON,'守备召唤'],['spell_sets',A.SELECT_SPELL_SET,'盖放'],['activates',A.SELECT_ACTIVATE,'发动']]){
   m[key].forEach((c,index)=>{
    add(key==='activates'?act(c):(c.location===64&&catalog[c.code]?.type&8192?'同调':label)+' '+show(c),{action,index},c)
    if(key==='summons')rows.at(-1).normalPosition=label==='守备召唤'?4:1
   })
  }
  if(m.to_bp)add('战斗阶段',{action:A.TO_BP,index:null})
  if(m.to_ep)add('结束回合',{action:A.TO_EP,index:null})
  break
 case M.SELECT_BATTLECMD:
  title='宣言攻击或进入下一阶段'
  m.attacks.forEach((c,index)=>add('攻击 '+show(c),{action:B.SELECT_BATTLE,index},c))
  m.chains.forEach((c,index)=>add(act(c),{action:B.SELECT_CHAIN,index},c))
  if(m.to_m2)add('主要阶段 Ⅱ',{action:B.TO_M2,index:null})
  if(m.to_ep)add('结束回合',{action:B.TO_EP,index:null})
  break
 case M.SELECT_CHAIN:
  title='连锁响应'
  m.selects.forEach((c,index)=>add(act(c),{index},c))
  if(!m.forced)add('不发动',{index:null})
  break
 case M.SELECT_POSITION:
  title='选择表示形式 · '+name(m.code)
  for(const [i,t] of ['表侧攻击','里侧攻击','表侧守备','里侧守备'].entries())if(m.positions&(1<<i))add(t,{position:1<<i})
  break
 case M.SELECT_SUM:{
  const values=m.selects.map(c=>c.amount),required=m.selects_must.map(c=>c.amount)
  const atLeast=!!m.select_max
  multi={sum:m.amount,values,required,min:m.min,max:atLeast?values.length:Math.min(m.max,values.length),count:values.length,...(atLeast?{atLeast}:{} )}
  multi.pick=sumChoice(multi)
  title='选择等级合计'+(atLeast?'至少 ':' ')+m.amount+' 的素材'+(required.length?'（已含 '+required.map(v=>levels(v).join('/')).join(' + ')+'）':'')
  m.selects.forEach((c,i)=>add('★'+levels(c.amount).join('/')+' '+show(c),{indicies:[i]},c))
  break
 }
 case M.SELECT_COUNTER:
  title='移除 '+m.count+' 个指示物'
  m.cards.forEach((c,slot)=>{
   for(let n=0;n<Math.min(c.count,m.count);n++)add(show(c)+' · '+(n+1)+' / '+c.count,{slot})
  })
  multi={min:m.count,max:m.count,count:rows.length,combine:'counters',slots:m.cards.length}
  break
 case M.ANNOUNCE_NUMBER:
  title='宣言数字'
  m.options.forEach((n,value)=>add(String(n),{value}))
  break
 case M.ANNOUNCE_CARD:
  title='宣言卡名'
  for(const {id,name} of declarationPool(m.opcodes))add((cardName(id,bare)||name)+' · '+id,{card:id})
  break
 case M.ANNOUNCE_RACE:case M.ANNOUNCE_ATTRIB:{
  const race=m.type===M.ANNOUNCE_RACE
  const names=race?'战士 魔法师 天使 恶魔 不死 机械 水 炎 岩石 鸟兽 植物 昆虫 雷 龙 兽 兽战士 恐龙 鱼 海龙 爬虫 念动力 幻神兽 创造神 幻龙 电子界 幻想魔':'地 水 炎 风 光 暗 神'
  title='宣言'+m.count+'种'+(race?'种族':'属性')
  names.split(' ').forEach((label,i)=>{
   const bit=1n<<BigInt(i)
   if(BigInt(m.available)&bit)add(label+(race?'族':'属性'),race?{races:[bit]}:{attributes:[Number(bit)]})
  })
  if(m.count>1)multi={min:m.count,max:m.count,count:rows.length,combine:race?'races':'attributes'}
  break
 }
 case M.SELECT_DISFIELD:
 case M.SELECT_PLACE:
  title=m.type===M.SELECT_DISFIELD?'选择 '+m.count+' 个区域':'选择放置位置'
  for(const side of [0,1])for(const location of [4,8])for(let sequence=0;sequence<5;sequence++){
   if(!(m.field_mask&(1<<(sequence+16*side+(location===4?0:8)))))add((side?'对方':'')+(location===4?'怪兽区 ':'魔陷区 ')+(sequence+1),{places:[{player:m.player^side,location,sequence}]})
  }
  if(m.count>1)multi={min:m.count,max:m.count,count:rows.length,combine:'places'}
  break
 case M.SELECT_EFFECTYN:title='发动 '+name(m.code)+' 的效果？';add('发动效果',{yes:true},m);add('不发动',{yes:false});break
 case M.SELECT_YESNO:
  title=({30:'重新选择攻击目标？',31:'是否直接攻击对方玩家？'})[Number(m.description)]||effectText(m.description)||'是否继续发动效果？'
  both('是','否');break
 case M.SELECT_OPTION:
  if(m.options.length===2&&Number(m.options[0])===60&&Number(m.options[1])===61){
   title='猜硬币正反面'
   add('正面',{index:0});add('反面',{index:1});break
  }
  title=m.options.some(v=>Number(BigInt(v)>>20n)===25784595)?'白骨恶魔 · 选择等级变化':'选择效果'
  m.options.forEach((v,index)=>add(effectText(v)||'效果 '+(index+1),{index}));break
 case M.SELECT_UNSELECT_CARD:
  title='选择卡片或素材'
  ;[...m.select_cards,...m.unselect_cards].forEach((c,index)=>add((index<m.select_cards.length?'选择 ':'撤回 ')+show(c),{index},c))
  if(m.can_finish||m.can_cancel)add(m.can_finish?'确认素材':'取消',{index:null})
  break
 case M.SELECT_CARD:case M.SELECT_TRIBUTE:
  title=(m.type===M.SELECT_TRIBUTE?'选择解放':'选择卡片')+' · '+m.min+(m.max!==m.min?'–'+m.max:'')+' 张'
  m.selects.forEach((c,index)=>add(show(c),{indicies:[index]},c))
  if(m.max>1)multi={min:m.min,max:m.max,count:m.selects.length}
  if(m.can_cancel)add('取消',{indicies:null})
  break
 default:throw Error('未处理提示 '+M[m.type])
 }
 if(!rows.length)throw Error('空提示 '+M[m.type])
 return {title,kind:M[m.type],multi,rows}
}
// A reconstructed main phase already includes the draw. Only an isolated
// planning duel can request this setup. Live and replay inputs have no symbol.
const projection=Symbol('projection')
export function projectedDuel(world,setup){
 return new Duel(0,world,false,[],{setup,[projection]:true})
}

export class Duel{
 constructor(first,world,fixed,choices=[],options={}){
  this.battles=new AttackHistory()
  this.veiled=new Map();this.revivals=[];this.links=[];this.closedChain=[];this.first=first;this.world=world;this.turn=0;this.sp=[0,0];this.errors=[]
  // Reject field cards before allocating a duel, including direct engine callers.
  for(const d of choices)if(d&&[...d.main,...d.extra,...(d.side??[])].some(id=>read(id)?.type&0x80000))
   throw Error('高速世界占用场地区，不能携带场地卡')
  const seed=options.setup?options.setup.seed.map(BigInt):Array.from({length:4},()=>randomBytes(8).readBigUInt64LE())
  const training=options[projection]||process.env.RD_DEV==='1'?options.setup?.training:null
  const config=p=>training?{...team,startingLP:training[p^first].lp,startingDrawCount:0}:team
  if(options.preview)this.trace={seed:seed.map(String),decks:[],steps:[],...(training?{training}:{})}
  this.bareNames=options.bareNames===true
  if(options.record)this.recording={schema:2,rulesVersion,first,world,cpu:options.cpu??-1,seed:seed.map(String),decks:[],steps:[],winner:null}
  const h=this.h=lib.createDuel({flags:D.MODE_MR1&~D.ONE_FACEUP_FIELD&~(options[projection]&&training?D.FIRST_TURN_DRAW:0n),seed,team1:config(0),team2:config(1),cardReader:read,scriptReader:lua,errorHandler:(t,s)=>this.errors.push(s)})
  for(const f of ['constant.lua','utility.lua'])if(!lib.loadScript(h,f,lua(f)))throw Error(f)
  for(const p of [0,1]){
   function add(code,location=1,sequence=0,position=8){lib.duelNewCard(h,{team:p,duelist:0,controller:p,code,location,sequence,position})}
   add(511600372+world,8,5,1)
   const choice=choices[p^first]
   const d=options.setup?.decks[p^first]??(choice?shuffled(choice):deck(p^first,fixed))
   if(this.trace)this.trace.decks[p^first]={main:[...d.main],extra:[...d.extra]}
   if(this.recording)this.recording.decks[p^first]={main:[...d.main],extra:[...d.extra]}
   d.main.forEach(id=>add(id));d.extra.forEach(id=>add(id,64))
   if(training){
    const side=training[p^first]
    side.field.forEach((id,i)=>{if(id)add(Math.abs(id),4,i,id<0?4:1)})
    side.back.forEach((id,i)=>add(id,8,i,8))
    side.hand.forEach(id=>add(id,2))
    side.grave.forEach(id=>add(id,16,0,1))
    side.removed.forEach(id=>add(id,32,0,1))
   }
  }
  lib.startDuel(h);this.step()
  if(this.recording)this.recording.initial=stateHash(this)
 }
 destroy(){if(this.h)lib.destroyDuel(this.h);this.h=null}
 answer(seat,i){
  if(seat!==this.actor||this.winner!=null)return false
  const {rows,multi}=this.prompt
  let a
  if(Array.isArray(i)&&multi){
   if(i.length<multi.min||i.length>multi.max||new Set(i).size!==i.length||!i.every(x=>Number.isInteger(x)&&x>=0&&x<multi.count))return false
   if(!validSum(multi,i))return false
   if(multi.combine==='counters'){
    const counters=Array(multi.slots).fill(0)
    for(const j of i)counters[rows[j].data.slot]++
    a={type:rows[0].data.type,counters}
   }else if(multi.combine)a={type:rows[0].data.type,[multi.combine]:i.flatMap(j=>rows[j].data[multi.combine])}
   else a={...rows[0].data,indicies:multi.sum?[...multi.required.map(()=>0),...i]:i}
  }else if(Number.isInteger(i)&&(!multi||i>=multi.count))a=rows[i]?.data
  if(!a)return false
  const trick=this.prompt.kind==='SELECT_IDLECMD'&&rows[i]?.code===14778250&&rows[i]?.label.startsWith('特召')
  if(this.prompt.kind==='SELECT_IDLECMD'||this.prompt.accel){
   this.syncTarget=rows[i]?.zone===64&&(this.prompt.accel||rows[i].data.action===A.SELECT_SPECIAL_SUMMON)&&catalog[rows[i].code]?.type&8192?rows[i].code:0
   this.battles.materials=[]
   this.summoning=!!this.syncTarget
  }
  const row=rows[i]
  if(this.prompt.kind==='SELECT_IDLECMD')this.normalChoice=row?.normalPosition?{seat,code:row.code,position:row.normalPosition}:null
  const dropped=(this.prompt.replay&&!row?.data.yes||this.prompt.battle?.replay&&row?.data.indicies===null)&&this.attack
  const viaDirect=this.prompt.directQuestion&&!row?.data.yes
  this.repick=this.prompt.replay&&row?.data.yes||viaDirect&&this.retargeting
  if(this.repick)this.retargeting=true
  this.aim=this.prompt.kind==='SELECT_BATTLECMD'&&row?.data.action===B.SELECT_BATTLE
  if(this.aim)this.attackSlot=row.slot
  if(viaDirect&&!this.retargeting)this.aim=true
  this.paying=this.prompt.kind==='SELECT_IDLECMD'&&row?.code===11069680&&row.hand!=null&&row.data.action===A.SELECT_ACTIVATE
  const hands=[0,1].map(p=>lib.duelQueryLocation(this.h,{controller:p^this.first,location:2,flags:3}).map(c=>c.code))
  this.handMoves=new HandMoves(hands)
  lib.duelSetResponse(this.h,a);this.step()
  if(dropped)this.events.push({kind:'standDown',...dropped})
  if(trick&&this.prompt?.kind==='SELECT_UNSELECT_CARD')this.prompt.title='诡术师 · 选择要丢弃的手牌'
  if(!['SELECT_UNSELECT_CARD','SELECT_CARD','SELECT_PLACE','SELECT_POSITION'].includes(this.prompt?.kind))this.summoning=false
  if(this.trace)this.trace.steps.push([seat,structuredClone(i)])
  if(this.recording){
   this.recording.steps.push({seat,index:structuredClone(i),state:stateHash(this,[seat,i])})
   this.recording.winner=this.winner??null
  }
  return true
 }
 step(){
  this.visualMoves=new Map()
  let combatRisk=null
  const onLink=()=>this.links[this.resolvingLink-1]
  this.frames=[[],[]];this.closedChain=[];this.damageLoss=null;this.events=[];this.prompt=null;this.actor=null
  const h=this.h
  let last
  for(let n=0;n<5000;n++){
   const status=lib.duelProcess(h)
   const batch=lib.duelGetMessage(h)

   for(const m of batch){
    last=m
    this.battles.observe(this,m)
    if(process.env.TRACE)console.log(M[m.type],m)
    const p=m.player^this.first
    const push=(kind,data={})=>this.events.push({kind,...data})
    switch(m.type){
     case M.SUMMONING:case M.SPSUMMONING:case M.FLIPSUMMONING:
      // SPSUMMONING can span several place prompts. Only the completion
      // message closes the group. Never expose the card or its source.
      if(m.type===M.SPSUMMONING&&m.position&5){
       const owner=m.controller^this.first
       const at=this.events.findLastIndex(e=>e.kind==='arrival'&&e.p===owner&&e.i===m.sequence)
       if(at>=0){
        const group=this.entryGroup??={id:this.entrySerial=(this.entrySerial??0)+1,count:0}
        group.last={p:owner,i:m.sequence,group:group.id,order:group.count++}
        group.at=at
        signal(this,at,'summonGroup',group.last)
       }
      }
      this.summonSlot=m.sequence
      this.summon={p:m.controller^this.first,code:m.position&5?m.code:0,done:false};break
     case M.SUMMONED:case M.SPSUMMONED:case M.FLIPSUMMONED:
      if(m.type===M.SPSUMMONED&&this.entryGroup){
       const {last,count,at}=this.entryGroup
       const visual=this.visualMoves.get(at)
       if(count===1&&visual?.summonGroup?.includes(last)){
        delete visual.summonGroup
        if(!Object.keys(visual).length)this.visualMoves.delete(at)
       }else last.last=true
       this.entryGroup=null
      }
      if(this.summon)this.summon.done=true;break
     case M.SWAP:{
      const {card1:a,card2:b}=m
      if(a.location!==4||b.location!==4||a.controller===b.controller)break
      const link=onLink()
      if(link)this.swapVisuals??=new WeakMap()
      const moves=[{p:a.controller^this.first,i:a.sequence,to:b.sequence},{p:b.controller^this.first,i:b.sequence,to:a.sequence}]
      if(link)this.swapVisuals.set(link,[...(this.swapVisuals.get(link)??[]),...moves])
      else if(this.events.length)for(const move of moves)signal(this,this.events.length-1,'swaps',move)
      break
     }
     case M.HINT:{
      // HINT_CARD by itself does not imply protection. Require a matching
      // public threatened battler or a public target of the resolving link.
      if(m.hint_type!==10)break
      const code=Number(m.hint),link=onLink()
      if(link){
       const targets=link.targets.filter(t=>t.zone===4&&!t.gone&&t.publicCode===code)
       // A field wipe has no selected targets. Only attribute a public hint
       // when exactly one exposed card in its destruction range matches.
       if(!link.targets.length&&[44095762,73580471,53582587].includes(link.code)){
        const candidates=[]
        const sides=this.view(0).sides
        for(const [owner,row] of sides.entries())row.field.slice(0,5).forEach((c,slot)=>{
         if(!(c?.position&5)||c.code!==code)return
         if(link.code===44095762&&(owner===link.p||!(c.position&1)))return
         candidates.push({p:owner,slot,publicCode:code})
        })
        if(candidates.length===1)targets.push(candidates[0])
       }
       if(targets.length){
        this.resisted??=new WeakMap()
        const seen=this.resisted.get(link)??new Set()
        for(const t of targets)seen.add(t)
        this.resisted.set(link,seen)
       }
      }else if(combatRisk){
       for(const {p,i} of combatRisk.risks){
        const c=this.view(0).sides[p].field[i]
        if(c?.position&5&&c.code===code)signal(this,combatRisk.index,'protected',{p,i})
       }
      }
      break
     }
     case M.DAMAGE_STEP_END:combatRisk=null;break
     case M.NEW_TURN:this.active=p;this.turn++;break
     case M.NEW_PHASE:
      this.summon=null;this.attack=null;this.phase=m.phase;this.attackedThisPhase=false
      if(m.phase===8||m.phase===512)push('phase',{p:this.active,phase:m.phase})
      break
     case M.ADD_COUNTER:case M.REMOVE_COUNTER:{
      if(m.counter_type!==145)break
      const before=this.sp[m.controller],owner=m.controller^this.first
      this.sp[m.controller]+=(m.type===M.ADD_COUNTER?1:-1)*m.count
      // Record an observed removal for presentation only. Never infer a loss from LP.
      if(this.world===1&&m.type===M.REMOVE_COUNTER&&m.count>0&&
         this.events.some(e=>e.kind==='damage'&&e.p===owner&&e.n>0))
       this.damageLoss={owner,before,after:this.sp[m.controller]}
      break
     }
     case M.SHUFFLE_HAND:
      if(this.handMoves)this.handMoves.hands[p]=m.cards.slice()
      break
     case M.DRAW:
      if(this.turn)this.handMoves?.gain(p,this.events.length,this.resolvingLink,{zone:1,p,draw:true},m.drawn)
      // A single response can span multiple phases. Classify the draw here,
      // before the final view advances to Main Phase or the next turn.
      if(this.turn&&onLink()?.code===50091196&&!onLink().negated&&onLink().sourceP===p&&!onLink().left)
       signal(this,this.events.length,'formulaDraw',{p,i:onLink().slot})
      if(this.turn)push('draw',{p,turnDraw:this.phase===1&&p===this.active&&!this.links.length})
      break
     case M.CONFIRM_CARDS:
      this.handMoves?.confirm(m.cards,this.first,this.events.length,this.resolvingLink)
      push('reveal',{codes:m.cards.map(c=>c.code)});break
     case M.CHAINING:
      this.links.push({p:(m.triggering_controller??m.controller)^this.first,sourceP:m.controller^this.first,code:m.code,link:m.chain_size,zone:m.location,slot:m.sequence,targets:[]})
      if(m.code===77075360&&m.location===4&&Number(m.description&0xfffffn)===1)
       (this.speedBattle??=new WeakSet()).add(this.links.at(-1))
      push('chain',{p:this.links.at(-1).p,sourceP:m.controller^this.first,i:index(m),code:m.code,zone:m.location,link:m.chain_size,
       origin:m.triggering_location,slot:Number(m.description>>20n)===m.code?Number(m.description&0xfffffn):null,
       // Junk Warrior's mandatory trigger arrives in the same step as its summon.
       onSummon:m.code===60800381&&m.location===4&&this.events.some(e=>e.kind==='arrival'&&e.extra&&e.p===(m.controller^this.first)&&e.i===index(m)),
       monster:!!(catalog[m.code]?.type&1),trap:!!(catalog[m.code]?.type&4),activationPhase:this.phase,descriptionSlot:Number(m.description)%1048576,effect:m.code===511600374?['支付 4 SPC，展示高速魔法并造成伤害','支付 7 SPC，抽 1 张卡','支付 10 SPC，破坏场上 1 张卡'][Number(m.description)%1048576]:effectText(m.description)});break
     case M.BECOME_TARGET:{
      const top=this.links.at(-1)
      if(top)for(const c of m.cards)if([4,8,16,32].includes(c.location))
       {
        const dest={p:c.controller^this.first,zone:c.location,slot:c.sequence}
        const earlier=this.links.flatMap(l=>l.targets).find(t=>!t.gone&&t.p===dest.p&&t.zone===dest.zone&&t.slot===dest.slot)
        dest.ref=earlier?.ref??(this.targetRef=(this.targetRef||0)+1)
        dest.originalSlot=c.sequence;top.targets.push(dest)
        const side=this.view(0).sides[dest.p],field=side.field[index(c)]
        const publicCode=c.location===16?side.grave[c.sequence]:[4,8].includes(c.location)&&field?.position&5?field.code:0
        dest.publicCode=publicCode
        if(publicCode&&[4,8].includes(dest.zone)){
         const earlierLinks=this.links.filter(l=>l!==top&&!l.left&&l.sourceP===dest.p&&l.zone===dest.zone&&l.slot===dest.slot&&l.code===publicCode)
         if(earlierLinks.length===1)dest.originLink=earlierLinks[0].link
        }
        push('target',{dest:{...dest},link:top.link,publicCode})
       }
      break
     }
     case M.CARD_TARGET:{
      const src=m.card,t=m.target
      if(src?.location===8&&t?.location===4&&this.links.some(l=>l.code===97077563&&l.sourceP===(src.controller^this.first)&&l.slot===src.sequence&&!l.left)){
       this.revivals.push({p:src.controller^this.first,i:index(src),owner:t.controller^this.first,monster:index(t)})
      }
      break
     }
     case M.CANCEL_TARGET:
      if(m.card&&m.target)this.revivals=this.revivals.filter(b=>b.p!==(m.card.controller^this.first)||b.i!==index(m.card)||b.owner!==(m.target.controller^this.first)||b.monster!==index(m.target))
      break
     case M.CHAIN_END:this.entryGroup=null;this.closedChain=this.links;this.links=[];break
     case M.CHAIN_NEGATED:case M.CHAIN_DISABLED:
      if(this.links[m.chain_size-1])this.links[m.chain_size-1].negated=m.type===M.CHAIN_NEGATED?'发动无效':'效果无效'
      {
       const reason=m.type===M.CHAIN_NEGATED?'发动无效':'效果无效'
       const layer=this.events.findLast(e=>e.kind==='solving')
       if(layer)(layer.denials??=[]).push({link:m.chain_size,reason})
       push('negate',{link:m.chain_size,reason})
      }
      break
     case M.MISSED_EFFECT:{
      const step=this.events.findLast(e=>e.kind==='solving'&&e.link===this.resolvingLink)
      // Never publish the identity of a hidden card.
      if(m.location!==16&&(![4,8,32].includes(m.location)||!(m.position&5)))break
      const event=step??this.events.findLast(e=>e.kind==='missed')??{kind:'missed'}
      if(!step&&!event.missedEffects)this.events.push(event)
      const lost={p:m.controller^this.first,i:m.sequence,zone:m.location,code:m.code}
      if(!event.missedEffects?.some(x=>x.p===lost.p&&x.i===lost.i&&x.zone===lost.zone&&x.code===lost.code))
       (event.missedEffects??=[]).push(lost)
      break
     }
     case M.CHAIN_SOLVING:
      this.resolvingLink=m.chain_size
      {
       const l=this.links[m.chain_size-1]
       if(l?.code===60800381&&l.zone===4&&!l.left)
        this.junkBefore={link:l,attack:this.view(0).sides[l.sourceP].field[l.slot]?.attack}
      }
      push('solving',{link:m.chain_size,depth:this.links.length,stack:structuredClone(this.links.slice(0,m.chain_size))})
      if(this.links.length>1||this.links[m.chain_size-1]?.targets.length>1)this.capture()
      break
     case M.CHAIN_SOLVED:
      this.entryGroup=null;
      this.resolvingLink=0
      {
       const l=this.links[m.chain_size-1]
       if(l){
        l.done=true
        if(l.code===50091196&&this.active!==l.p&&!l.tuning&&!l.negated){
         const cause=this.links.slice(l.link).flatMap(x=>x.targets).find(t=>t.zone===4&&t.gone&&t.p===l.p&&t.publicCode)
         if(l.left||cause){
          l.stopTune=l.left?'方程式同调士已离场，无法同调':(cardName(cause.publicCode,this.bareNames)||'盖卡')+'已离场，没有合法同调组合'
          const event=this.events.findLast(e=>e.kind==='solving'&&e.link===l.link)
          if(event)event.stopTune=l.stopTune
         }
        }
        if(l.code===97268402&&!l.negated)for(const t of l.targets)
         if(!t.gone&&t.zone===4&&this.view(t.p).sides[t.p].field[t.slot]?.disabled)this.veiled.set(t.p*10+t.slot,this.turn)
       }
      }
      const ice=this.iceZones?.get(this.links[m.chain_size-1])
      if(ice)this.visualMoves.set(this.events.length,{zones:[...ice]})
      const resolved=this.links[m.chain_size-1]
      if(this.speedBattle?.has(resolved)&&!resolved.negated&&!resolved.left){
       const {sourceP:p,slot:i}=resolved,c=this.view(0).sides[p].field[i]
       if(c?.code===77075360&&c.position&5&&!c.disabled)
        signal(this,this.events.length,'speedBattle',{p,i,attack:c.attack})
      }
      if(resolved?.code===89127526&&resolved.zone===2&&!resolved.negated){
       for(const t of resolved.targets)if(!t.gone&&t.zone===4&&t.p===resolved.p){
        const c=this.view(0).sides[t.p].field[t.slot]
        if(c?.position&5&&c.code===t.publicCode)signal(this,this.events.length,'barrierOn',{p:t.p,i:t.slot})
       }
      }
      for(const p of this.soulGuards?.get(resolved)??[])signal(this,this.events.length,'soulGuard',{p,i:0})
      if(this.soulSearch?.has(resolved)&&!resolved.negated)
       signal(this,this.events.length,'soulSearch',{p:resolved.sourceP,i:resolved.slot})
      if(resolved&&this.junkBefore?.link===resolved){
       const {sourceP:p,slot:i}=resolved,c=this.view(0).sides[p].field[i]
       if(!resolved.negated&&!resolved.left&&c?.code===60800381&&c.attack>this.junkBefore.attack)
        signal(this,this.events.length,'junkGain',{p,i,amount:c.attack-this.junkBefore.attack})
       this.junkBefore=null
      }
      for(const swap of this.swapVisuals?.get(resolved)??[])signal(this,this.events.length,'swaps',swap)
      if(!resolved?.negated)for(const t of this.resisted?.get(resolved)??[]){
       if(!t.gone&&this.view(0).sides[t.p].field[t.slot]?.code===t.publicCode)
        signal(this,this.events.length,'protected',{p:t.p,i:t.slot})
      }
      push('resolve',{stopTune:this.links[m.chain_size-1]?.stopTune,link:m.chain_size,depth:this.links.length,lostSource:this.links[m.chain_size-1]?.lostSource,destroyedBy:this.links[m.chain_size-1]?.destroyedBy,missing:this.links[m.chain_size-1]?.targets.filter(t=>t.gone).map(t=>({code:t.publicCode,outcome:t.outcome,revivedBy:t.revivedBy,destroyedBy:t.destroyedBy})),remaining:this.links.slice(0,m.chain_size-1).map(l=>({link:l.link,targets:structuredClone(l.targets)})),code:this.links[m.chain_size-1]?.code});if(this.links.length>1||this.links[m.chain_size-1]?.targets.length>1)this.capture();break
     case M.ATTACK:{
      this.attackedThisPhase=true
      const prior=this.attack
      this.attack={p:m.card.controller^this.first,i:m.card.sequence,j:m.target?.sequence??-1}
      this.targetCode=this.view(this.attack.p).sides[1-this.attack.p].field[this.attack.j]?.code||0
      push('declare',this.retargeting&&prior?{...this.attack,redirect:true,same:!this.oldTargetLeft&&prior.j===this.attack.j}:this.attack)
      this.oldTargetLeft=false;this.retargeting=false;this.arrivals=new Set()
      break
     }
     case M.BATTLE:if(this.attack){
      const index=this.events.length,risks=battleRisk(m,this.first)
      combatRisk={index,risks}
      for(const {p,i,prevented} of risks)if(prevented)signal(this,index,'protected',{p,i})
      push('strike',this.attack)
     }break
     case M.ATTACK_DISABLED:if(this.attack)push('block',this.attack);break
     case M.DAMAGE:push('damage',{p,n:m.amount,hit:this.attack&&this.phase>=8&&this.phase<=128&&(this.events.some(e=>e.kind==='strike')||m.amount===0)?(this.attack.j<0?'direct':'battle'):'effect'});break
     case M.MOVE:{
      this.handMoves?.move(m,this.first,this.events.length,this.resolvingLink)
      const from=m.from.controller^this.first,i=index(m.from)
      const resolving=this.links[this.resolvingLink-1]
      if(resolving&&m.from.location===16&&m.to.location===32&&m.card===62991792&&(m.reason&0x1000000)){
       this.soulGuards??=new WeakMap()
       if(!this.soulGuards.has(resolving))this.soulGuards.set(resolving,new Set())
       this.soulGuards.get(resolving).add(from)
      }
      if(resolving?.code===62991792&&m.from.location===1&&m.to.location===2&&from===resolving.p){
       this.soulSearch??=new WeakSet()
       this.soulSearch.add(resolving)
      }
      if(m.to.location===32&&resolving?.code===52687916&&[2,4,8,16].includes(m.from.location)){
       this.iceZones??=new WeakMap()
       if(!this.iceZones.has(resolving))this.iceZones.set(resolving,new Set())
       this.iceZones.get(resolving).add(m.from.location===8?4:m.from.location)
      }
      if(this.attack&&m.from.location===4&&from!==this.attack.p){
       if(i===this.attack.j)this.oldTargetLeft=true
       this.arrivals?.delete(i)
      }
      if(this.attack&&m.to.location===4&&(m.to.controller^this.first)!==this.attack.p)this.arrivals?.add(m.to.sequence)
      if(m.from.location===4)this.veiled.delete(from*10+i)
      let revivedTarget
      for(const l of this.links)for(const t of l.targets){
       if(t.gone||t.zone!==m.from.location||t.p!==from)continue
       if(t.slot===m.from.sequence){
        t.gone=true
        const layer=this.links[this.resolvingLink-1]
        if(m.reason&1&&layer?.code===53582587&&t.zone===4)t.destroyedBy=layer.link
        if(t.zone===16&&m.to.location===4&&layer===l)revivedTarget={ref:t.ref,originalSlot:t.originalSlot,link:l.link}
        if(t.zone===16&&m.to.location===4&&[97077563,27551,41197012].includes(layer?.code)&&layer.targets.some(x=>x.ref===t.ref))t.revivedBy=layer.link
        t.outcome=m.to.location===64?'已返回额外卡组':m.to.location===32?'已除外':m.to.location===2?'已回手':m.reason&1?'已破坏':t.zone===16&&m.to.location===4?'已复活':'对象已变化'
       }
       else if([16,32].includes(t.zone)&&t.slot>m.from.sequence)t.slot--
      }
      for(const l of this.links)if(!l.left&&l.zone===m.from.location&&l.slot===m.from.sequence&&l.sourceP===from){
       l.left=true
       const cause=this.links[this.resolvingLink-1]
       if(m.reason&1&&cause?.code===100100516&&cause.targets.some(t=>t.originLink===l.link))l.destroyedBy=cause.link
       if(m.reason&1&&cause?.code===53582587&&l.zone===4)l.destroyedBy=cause.link
       if(!l.done&&l.zone===8&&[97077563,27551].includes(l.code))l.lostSource=true
      }

      if([4,8].includes(m.to.location)&&m.to.sequence<5&&m.to.location!==m.from.location)
       {
       if(m.from.location===32&&m.to.location===4)this.visualMoves.set(this.events.length,{returned:true})
       const link=this.links[this.resolvingLink-1]
       if(m.to.location===4&&[9742784,37799519].includes(m.card)&&link?.code===m.card&&link.zone===m.from.location&&[2,16].includes(link.zone)&&!link.negated&&link.p===(m.to.controller^this.first))
        this.visualMoves.set(this.events.length,{self936:true})
       if(m.from.location===1&&m.to.location===4&&link?.code===77075360&&link.zone===4&&!link.negated&&link.p===(m.to.controller^this.first))
        signal(this,this.events.length,'speedWave',{p:link.sourceP,i:link.slot,link:link.link})
       if(m.from.location===1&&m.to.location===4&&link?.code===13764881&&link.zone===4&&!link.left&&!link.negated&&link.p===(m.to.controller^this.first))
        signal(this,this.events.length,'chainCall',{p:link.sourceP,i:link.slot,link:link.link})
       if(m.to.location===4&&link?.code===34761841&&!link.negated&&link.p===(m.to.controller^this.first))
        signal(this,this.events.length,'resonate',{p:link.sourceP,i:link.slot,field:link.zone===4})
       if(m.from.location===64&&m.to.location===4&&m.card===24696097&&link?.code===35952884&&link.p===(m.to.controller^this.first))
        this.visualMoves.set(this.events.length,{quasarSpawn:true})
       if(m.from.location===32&&m.to.location===4&&m.card===97489701&&link?.code===97489701&&link.zone===32&&link.p===(m.to.controller^this.first)&&this.phase===512)
        this.visualMoves.set(this.events.length,{returned:true,novaBack919:true})
       if(m.from.location===32&&m.to.location===4&&m.card===24696097&&link?.code===24696097&&link.zone===32&&this.phase===512)
        this.visualMoves.set(this.events.length,{returned:true,meteorBack:true})
       if(m.from.location===16&&m.to.location===4&&m.card===44508094&&link?.code===44508094&&link.zone===16&&link.p===(m.to.controller^this.first)&&this.phase===512)
        this.visualMoves.set(this.events.length,{starBack:true})
       push('arrival',{revivedTarget,p:m.to.controller^this.first,i:index(m.to),extra:m.from.location===64&&!!(catalog[m.card]?.type&8192),revived:m.from.location===16&&m.to.location===4,special:m.from.location===64||!!(m.reason&2048)||m.from.location===16})
       }
      if([4,8].includes(m.from.location)){
       const why=m.reason&1?'destroy':m.reason&8?'material':'resolved'
       const binding=this.revivals.find(b=>b.p===from&&b.i===i)
       this.revivals=this.revivals.filter(b=>!(b.p===from&&b.i===i||b.owner===from&&b.monster===i))
       const prior=this.events.at(-1)
       const follows=why==='destroy'&&prior?.binding?.owner===from&&prior.binding.monster===i&&prior.why==='destroy'
       if(m.from.location===4&&i<5){
        const kind=departureKind(m.reason,m.to.location)
        const interrupted=this.summon&&!this.summon.done&&this.summon.p===from&&this.summonSlot===i&&this.summon.code===m.card&&m.card
        if(kind||interrupted)this.visualMoves.set(this.events.length,{
         kind:interrupted?(this.syncTarget===m.card?'stopSync':'stopSummon'):kind,
         ...(kind==='destroy'&&(m.reason&64)&&this.links[this.resolvingLink-1]?.code===80666118&&!this.links[this.resolvingLink-1].negated?{scarStrike:this.resolvingLink}:{}),
         ...(['material','destroy','tribute'].includes(kind)&&m.to.location===32&&[9742784,37799519].includes(m.card)?{removed936:m.card}:{}),
         ...(kind==='banish'&&m.card===97489701&&this.links[this.resolvingLink-1]?.code===97489701&&this.links[this.resolvingLink-1]?.zone===4&&this.links[this.resolvingLink-1]?.p===from&&this.links[this.resolvingLink-1]?.slot===i?{novaAway919:true}:{}),
         ...(kind==='banish'&&m.card===24696097&&this.links[this.resolvingLink-1]?.code===24696097&&this.links[this.resolvingLink-1]?.zone===4?{meteorAway:true}:{}),
         ...(kind==='tribute'&&m.card===44508094&&prior?.kind==='chain'&&prior.code===44508094&&prior.slot===0&&prior.zone===4&&prior.i===i&&prior.sourceP===from?{starCost:true}:{}),
         ...(kind==='control'?{p:m.to.controller^this.first,i:m.to.sequence}:{})
        })
       }
       push('leave',{p:from,i,why,binding,viaCall:follows||undefined})
       if(binding&&this.links.length>1)this.capture()
      }
      break
     }
     case M.WIN:this.winner=m.player===2?2:p;break
     case M.RETRY:throw Error('内核拒绝应答')
    }
   }
   if(this.errors.length)throw Error(this.errors.join('\n'))
   if(this.winner!=null||status===P.END){this.winner??=2;return}
   if(status!==P.WAITING)continue
   // Keep the chosen orientation through tribute and placement prompts.
   const normal=this.normalChoice
   if(normal&&last.type===M.SELECT_POSITION&&normal.seat===(last.player^this.first)&&normal.code===last.code&&(last.positions&normal.position)){
    this.normalChoice=null
    lib.duelSetResponse(h,{type:R.SELECT_POSITION,position:normal.position})
    continue
   }
   if(![M.SELECT_CARD,M.SELECT_TRIBUTE,M.SELECT_PLACE,M.SELECT_YESNO,M.SELECT_UNSELECT_CARD,M.SELECT_OPTION].includes(last.type))this.normalChoice=null
   if(last.type===M.SELECT_CHAIN&&!last.selects.length){lib.duelSetResponse(h,{type:R.SELECT_CHAIN,index:null});continue}
   if([M.SORT_CARD,M.SORT_CHAIN].includes(last.type)){lib.duelSetResponse(h,{type:R.SORT_CARD,order:null});continue}
   this.actor=last.player^this.first;this.prompt=menu(last,this.bareNames)
   questions.set(this.prompt,last)
   const q=this.prompt
   if(last.type===M.SELECT_IDLECMD||last.type===M.SELECT_BATTLECMD){this.summon=null;this.attack=null;this.retargeting=false}
   if(last.type===M.SELECT_YESNO&&Number(last.description)===31&&(this.aim||this.repick)){
    q.directQuestion=true;q.title='选择攻击方式'
    q.rows[0].label='直接攻击';q.rows[1].label='选择怪兽'
   }
   if(last.type===M.SELECT_BATTLECMD)last.attacks.forEach((a,i)=>{if(a.can_direct)q.rows[i].canDirect=true})
   if(last.type===M.SELECT_BATTLECMD&&!this.view(this.actor).sides[1-this.actor].field.slice(0,5).some(Boolean)){
    for(const r of q.rows)if(r.data.action===B.SELECT_BATTLE)r.direct=true
   }
   if(last.type===M.SELECT_CHAIN){
    const hint=last.hint_timing|last.hint_timing_other
    q.spe=last.spe_count;q.forced=!!last.forced;q.trigger=q.spe===127
    // Only label confirmed limits on this exact effect, never infer from equal card names.
    if(q.trigger&&last.selects.length>1&&last.selects.every(c=>c.code===40975574&&c.location===4&&Number(c.description)===40975574*1048576+1))
     q.sharedOnce=true
    q.endMain=!!(hint&4)&&[4,256].includes(this.phase)
    q.pass=q.rows.findIndex(r=>r.data.index===null)
    q.self=this.links.at(-1)?.p===this.actor
    q.single=last.forced===false&&q.pass>=0&&Number.isInteger(q.spe)&&!q.trigger&&Number.isInteger(last.hint_timing)&&Number.isInteger(last.hint_timing_other)
    q.free=q.single&&!q.self
    if(this.summon&&(!this.summon.done||hint&(64|128|256)))q.summon={...this.summon}
   }
   if(last.type===M.SELECT_YESNO&&Number(last.description)===30){
    q.replay=true;q.title='对方场上有变化，继续这次攻击吗？'
    q.rows[0].label='继续攻击';q.rows[1].label='放弃本次攻击'
   }
   if(last.type===M.SELECT_CARD){
    const formula=this.links[this.resolvingLink-1]
    if(formula?.code===50091196&&q.rows.every(r=>r.zone===64)){
     const removed=this.links.slice(formula.link).flatMap(x=>x.targets).find(t=>t.zone===4&&t.gone&&t.p===formula.p&&t.publicCode)
     q.accel={slot:formula.slot,removed:removed?.publicCode};formula.tuning=true
    }
    if(this.aim||this.repick){
     q.battle={slot:this.repick?this.attack?.i:this.attackSlot,replay:!!this.repick,original:this.oldTargetLeft?null:this.attack?.j,arrivals:this.repick?[...this.arrivals??[]]:[]}
     q.title=this.repick?'重新选择攻击目标':'选择攻击目标'
     for(const r of q.rows)if(r.zone===4&&r.enemy)r.label='攻击 '+r.label+(this.repick&&!this.oldTargetLeft&&r.slot===this.attack?.j?' · 原目标':'')
     else if(this.repick&&r.label==='取消')r.label='放弃本次攻击'
    }else if(this.paying)q.title='废品转换者 · 丢弃 1 只调整'
    else if(this.links.at(-1)?.code===511600374)q.title='高速世界 Ⅱ · 选择破坏对象'
    else if(this.links.at(-1)?.code===100100516)q.title='旋风 · 选择破坏对象'
    else if(q.rows.some(r=>r.zone===16)&&[97077563,11069680,63977008,66141736,27551].includes(this.links.at(-1)?.code))q.title='选择要复活的怪兽'
   }
   return
  }
  throw Error('内核等待超时')
 }
 capture(){
  // Keep each seat's visibility rules even between two engine messages.
  for(const seat of [0,1])this.frames[seat].push({at:this.events.length-1,sides:this.view(seat).sides})
 }
 view(seat){
  const {first,active,turn,phase,winner,events,actor,world}=this
  const {players}=lib.duelQueryField(this.h)
  const sides=[0,1].map(s=>{
   const controller=s^first,own=s===seat
   const q=(location,flags=3)=>lib.duelQueryLocation(this.h,{controller,location,flags})
   const {lp,hand_size,deck_size,extra_size}=players[controller]
   const field=[...q(4,771|16|Q.STATUS).slice(0,5),...q(8).slice(0,5)].map(c=>!c?null:!own&&!(c.position&5)?{position:c.position,code:0}:c)
   field.slice(0,5).forEach((c,i)=>{
    if(!c)return
    if(c.position&5&&c.status&1){
     c.disabled=true
     if(this.veiled.get(s*10+i)===turn)c.veiler=true
    }
    delete c.status
   })
   // Send only face-up cards, without revealing the slots of any hidden cards.
   const hand=q(2),publicHand=hand.filter(c=>c?.position&5).map(c=>c.code)
   return {lp:Math.max(0,lp|0),...(publicHand.length?{publicHand}:{}),hand_size,deck_size,extra_size,field,sp:this.sp[controller],hand:own?hand.map(c=>c.code):[],extra:own?q(64).map(c=>c.code):[],grave:q(16).map(c=>c.code),banished:q(32).map(c=>own||(c.position&5)?c.code:0)}
  })
  let prompt
  if(actor===seat){const {rows,...other}=this.prompt;prompt={...other,rows:rows.map(({data,...r})=>{if(r.enemy&&r.zone===32&&!sides[1-seat].banished[r.slot])return {...r,code:0,effect:undefined,label:'对方除外卡片'};if(r.enemy&&[4,8].includes(r.zone)&&sides[1-seat].field[r.slot+(r.zone===8?5:0)]?.code===0)return {...r,code:0,effect:undefined,label:(r.label.startsWith('攻击 ')?'攻击 ':'')+'对方'+(r.zone===8?'后场 ':'怪兽区 ')+(r.slot+1)+' · 盖卡'+(r.label.endsWith('原目标')?' · 原目标':'')};return r})}}
  return {first,active,turn,phase,winner,events,actor,world,sides,prompt,frames:this.frames?.[seat]||[],links:structuredClone(this.links),closedChain:structuredClone(this.closedChain),attack:this.attack?{...this.attack}:null,summoning:!!this.summoning}
 }
}
