import {printedRules} from './printed-rules.mjs'
import {levels,validSum,sumChoice} from './material-sum.mjs'
import {read} from './card-data.mjs'
import {openScripts} from '../tools/scripts.mjs'
import {readFileSync} from 'node:fs'
import {createHash,randomBytes} from 'node:crypto'
import createCore,{OcgDuelMode as D,OcgMessageType as M,OcgProcessResult as P,OcgResponseType as R,SelectIdleCMDAction as A,SelectBattleCMDAction as B} from 'ocgcore-wasm'
import {deck,catalog,shuffled} from './decks.mjs'
const hash=value=>createHash('sha256').update(value).digest('hex')
export const rulesVersion=hash(['engine.mjs','material-sum.mjs','printed-rules.mjs','card-data.mjs','../package-lock.json'].map(f=>hash(readFileSync(new URL(f,import.meta.url)))).join())
export const stateHash=d=>hash(JSON.stringify([d.view(0),d.view(1)]))
const source=openScripts()
const cache=new Map()
function lua(name){
 if(!/^[a-zA-Z0-9_]+\.lua$/.test(name))return null
 if(cache.has(name))return cache.get(name)
 for(const path of ['','official/','unofficial/']){
  let text=source(path+name)
  if(text==null)continue
  if(/^c51160037[34]\.lua$/.test(name)){
   const init='function s.initial_effect(c)'
   if(!text.includes(init))throw Error('Speed World initialization changed')
   text=text.replace(init,init+`
    -- Each field observes only its own player's newly set non-Speed Spells.
    local penalty=Effect.CreateEffect(c)
    penalty:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
    penalty:SetCode(EVENT_SSET)
    penalty:SetRange(LOCATION_FZONE)
    penalty:SetOperation(function(e,tp,eg)
     local n=eg:FilterCount(function(tc)
      return tc:IsControler(tp) and tc:IsType(TYPE_SPELL) and not tc:IsSetCard(0x500)
     end,nil)
     for i=1,n do Duel.Damage(tp,2000,REASON_EFFECT) end
    end)
    c:RegisterEffect(penalty)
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
const name=id=>catalog[id]?.name||'盖卡'
const index=c=>c.sequence+(c.location===8?5:0)
// aux.Stringid packs a card number above a 20-bit string index.
export function effectText(v){
 if(v==null)return
 const n=BigInt(v),id=Number(n>>20n),slot=Number(n&0xfffffn)
 return ({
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
function menu(m){
 const rows=[],type=R[M[m.type]]
 let title='选择操作',multi
 const add=(label,data,c)=>rows.push({label,effect:effectText(c?.description),place:data.places?.[0]?.sequence,zone:c?.location,enemy:c?c.controller!==m.player:undefined,slot:c?.sequence,data:{type,...data},code:c?.code,hand:c?.location===2&&c.controller===m.player?c.sequence:undefined})
 const where=c=>(c.controller===m.player?'己':'敌')+({1:'卡组',2:'手',4:'怪',8:'后',16:'墓',64:'额外'}[c.location]||'')+(c.sequence+1)
 const show=c=>name(c.code)+' · '+where(c)
 const act=c=>c.code===511600374?['4 点 · 展示烧血','7 点 · 抽牌','10 点 · 破坏'][Number(c.description)%1048576]:'发动 '+show(c)+(effectText(c.description)?' · '+effectText(c.description):'')
 const both=(yes,no)=>{add(yes,{yes:true});add(no,{yes:false})}
 switch(m.type){
 case M.SELECT_IDLECMD:
  title='选择手牌或场上操作'
  for(const [key,action,label] of [['summons',A.SELECT_SUMMON,'召唤'],['special_summons',A.SELECT_SPECIAL_SUMMON,'特召'],['pos_changes',A.SELECT_POS_CHANGE,'转表示'],['monster_sets',A.SELECT_MONSTER_SET,'盖怪'],['spell_sets',A.SELECT_SPELL_SET,'盖放'],['activates',A.SELECT_ACTIVATE,'发动']]){
   m[key].forEach((c,index)=>add(key==='activates'?act(c):(c.location===64?'同调':label)+' '+show(c),{action,index},c))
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
  multi={sum:m.amount,values,required,min:m.min,max:Math.min(m.max,values.length),count:values.length}
  multi.pick=sumChoice(multi)
  title='选择等级合计 '+m.amount+' 的素材'+(required.length?'（已含 '+required.map(v=>levels(v).join('/')).join(' + ')+'）':'')
  m.selects.forEach((c,i)=>add('★'+levels(c.amount).join('/')+' '+show(c),{indicies:[i]},c))
  break
 }
 case M.SELECT_PLACE:
  title='选择放置位置'
  for(const side of [0,1])for(const location of [4,8])for(let sequence=0;sequence<5;sequence++){
   if(!(m.field_mask&(1<<(sequence+16*side+(location===4?0:8)))))add((side?'对方':'')+(location===4?'怪兽区 ':'魔陷区 ')+(sequence+1),{places:[{player:m.player^side,location,sequence}]})
  }
  break
 case M.SELECT_EFFECTYN:title='发动 '+name(m.code)+' 的效果？';add('发动效果',{yes:true},m);add('不发动',{yes:false});break
 case M.SELECT_YESNO:title=Number(m.description)===30?'重新选择攻击目标？':effectText(m.description)||'是否继续发动效果？';both('是','否');break
 case M.SELECT_OPTION:title=m.options.some(v=>Number(BigInt(v)>>20n)===25784595)?'白骨恶魔 · 选择等级变化':'选择效果'
  m.options.forEach((v,index)=>add(effectText(v)||'效果 '+(index+1),{index}));break
 case M.SELECT_UNSELECT_CARD:
  title='选择卡片或同调素材'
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
export class Duel{
 constructor(first,world,fixed,choices=[],options={}){
  this.first=first;this.world=world;this.turn=0;this.sp=[0,0];this.errors=[]
  // Reject field cards before allocating a duel, including direct engine callers.
  for(const d of choices)if(d&&[...d.main,...d.extra,...(d.side??[])].some(id=>read(id)?.type&0x80000))
   throw Error('高速世界占用场地区，不能携带场地卡')
  const seed=options.setup?options.setup.seed.map(BigInt):Array.from({length:4},()=>randomBytes(8).readBigUInt64LE())
  if(options.record)this.recording={schema:1,rulesVersion,first,world,cpu:options.cpu??-1,seed:seed.map(String),decks:[],steps:[],winner:null}
  const h=this.h=lib.createDuel({flags:D.MODE_MR1&~D.ONE_FACEUP_FIELD,seed,team1:team,team2:team,cardReader:read,scriptReader:lua,errorHandler:(t,s)=>this.errors.push(s)})
  for(const f of ['constant.lua','utility.lua'])if(!lib.loadScript(h,f,lua(f)))throw Error(f)
  for(const p of [0,1]){
   function add(code,location=1,sequence=0,position=8){lib.duelNewCard(h,{team:p,duelist:0,controller:p,code,location,sequence,position})}
   add(511600372+world,8,5,1)
   const choice=choices[p^first]
   const d=options.setup?.decks[p^first]??(choice?shuffled(choice):deck(p^first,fixed))
   if(this.recording)this.recording.decks[p^first]={main:[...d.main],extra:[...d.extra]}
   d.main.forEach(id=>add(id));d.extra.forEach(id=>add(id,64))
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
   a={...rows[0].data,indicies:multi.sum?[...multi.required.map(()=>0),...i]:i}
  }else if(Number.isInteger(i)&&(!multi||i>=multi.count))a=rows[i]?.data
  if(!a)return false
  if(this.prompt.kind==='SELECT_IDLECMD'){
   this.syncTarget=rows[i]?.zone===64?rows[i].code:0
   this.summoning=!!this.syncTarget
  }
  lib.duelSetResponse(this.h,a);this.step()
  if(!['SELECT_UNSELECT_CARD','SELECT_CARD','SELECT_PLACE','SELECT_POSITION'].includes(this.prompt?.kind))this.summoning=false
  if(this.recording){
   this.recording.steps.push({seat,index:structuredClone(i),state:stateHash(this)})
   this.recording.winner=this.winner??null
  }
  return true
 }
 step(){
  this.events=[];this.prompt=null;this.actor=null
  const h=this.h
  let last
  for(let n=0;n<5000;n++){
   const status=lib.duelProcess(h)
   for(const m of lib.duelGetMessage(h)){
    last=m
    if(process.env.TRACE)console.log(M[m.type],m)
    const p=m.player^this.first
    const push=(kind,data={})=>this.events.push({kind,...data})
    switch(m.type){
     case M.NEW_TURN:this.active=p;this.turn++;break
     case M.NEW_PHASE:
      this.phase=m.phase
      if(m.phase===8||m.phase===512)push('phase',{p:this.active,phase:m.phase})
      break
     case M.ADD_COUNTER:case M.REMOVE_COUNTER:if(m.counter_type===145)this.sp[m.controller]+=(m.type===M.ADD_COUNTER?1:-1)*m.count;break
     case M.DRAW:if(this.turn)push('draw',{p});break
     case M.CONFIRM_CARDS:push('reveal',{codes:m.cards.map(c=>c.code)});break
     case M.CHAINING:push('chain',{p:m.controller^this.first,i:index(m),code:m.code,zone:m.location,link:m.chain_size,
       // Costs can move a card. Use the activation location and only its own aux.Stringid.
       origin:m.triggering_location,slot:Number(m.description>>20n)===m.code?Number(m.description&0xfffffn):null,
       // Junk Warrior's mandatory trigger arrives in the same step as its summon.
       onSummon:m.code===60800381&&m.location===4&&this.events.some(e=>e.kind==='arrival'&&e.extra&&e.p===(m.controller^this.first)&&e.i===index(m)),
       monster:!!(catalog[m.code]?.type&1),trap:!!(catalog[m.code]?.type&4),burnGuard:m.code===70902743&&this.phase!==512&&Number(m.description)%1048576===0,effect:m.code===511600374?['支付 4 SPC，展示高速魔法并造成伤害','支付 7 SPC，抽 1 张卡','支付 10 SPC，破坏场上 1 张卡'][Number(m.description)%1048576]:effectText(m.description)});break
     case M.CHAIN_NEGATED:case M.CHAIN_DISABLED:push('negate',{link:m.chain_size});break
     case M.CHAIN_SOLVED:push('resolve',{link:m.chain_size});break
     case M.ATTACK:this.attack={p:m.card.controller^this.first,i:m.card.sequence,j:m.target?.sequence??-1};push('declare',this.attack);break
     case M.BATTLE:if(this.attack)push('strike',this.attack);break
     case M.ATTACK_DISABLED:if(this.attack)push('block',this.attack);break
     case M.DAMAGE:push('damage',{p,n:m.amount,hit:this.attack&&this.phase>=8&&this.phase<=128&&(this.events.some(e=>e.kind==='strike')||m.amount===0)?(this.attack.j<0?'direct':'battle'):'effect'});break
     case M.MOVE:
      if([4,8].includes(m.to.location)&&m.to.sequence<5&&m.to.location!==m.from.location)
       push('arrival',{p:m.to.controller^this.first,i:index(m.to),extra:m.from.location===64,special:!!(m.reason&2048)||m.from.location===16})
      if([4,8].includes(m.from.location))push('leave',{p:m.from.controller^this.first,i:index(m.from),why:m.reason&1?'destroy':m.reason&8?'material':'resolved'});break
     case M.WIN:this.winner=m.player===2?2:p;break
     case M.RETRY:throw Error('内核拒绝应答')
    }
   }
   if(this.errors.length)throw Error(this.errors.join('\n'))
   if(this.winner!=null||status===P.END){this.winner??=2;return}
   if(status!==P.WAITING)continue
   if(last.type===M.SELECT_CHAIN&&!last.selects.length){lib.duelSetResponse(h,{type:R.SELECT_CHAIN,index:null});continue}
   if([M.SORT_CARD,M.SORT_CHAIN].includes(last.type)){lib.duelSetResponse(h,{type:R.SORT_CARD,order:null});continue}
   this.actor=last.player^this.first;this.prompt=menu(last);return
  }
  throw Error('内核等待超时')
 }
 view(seat){
  const {first,active,turn,phase,winner,events,actor,world}=this
  const {players}=lib.duelQueryField(this.h)
  const sides=[0,1].map(s=>{
   const controller=s^first,own=s===seat
   const q=(location,flags=3)=>lib.duelQueryLocation(this.h,{controller,location,flags})
   const {lp,hand_size,deck_size,extra_size}=players[controller]
   const field=[...q(4,771|16).slice(0,5),...q(8).slice(0,5)].map(c=>!c?null:!own&&!(c.position&5)?{position:c.position,code:0}:c)
   return {lp:Math.max(0,lp|0),hand_size,deck_size,extra_size,field,sp:this.sp[controller],hand:own?q(2).map(c=>c.code):[],extra:own?q(64).map(c=>c.code):[],grave:q(16).map(c=>c.code)}
  })
  let prompt
  if(actor===seat){const {rows,...other}=this.prompt;prompt={...other,rows:rows.map(({data,...r})=>r)}}
  return {first,active,turn,phase,winner,events,actor,world,sides,prompt,summoning:!!this.summoning}
 }
}
