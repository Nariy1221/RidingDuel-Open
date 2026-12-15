import {loadout} from './loadout.js'
import {loadCards,fillLater,decodedPrint,printedCard,frameFallback} from './card-textures.js'
import {graveUI} from './grave.js'
import {timeline,closingLabel,collisionVoice} from '../racing/motion.mjs'
import {prepareReadout,preload,announce,display,callout,playBump,silence} from './hud.js'
import {loadModel} from '../effects/monster.js'
import {interaction} from './interaction.js'
import {prepared,meter,fieldAnchor,pickField,road,showCards} from '../racing/road.js'
import {strike} from '../effects/strike.js'
import {deck} from '../engine/field.mjs'
import images from './portraits.json'
import {art} from './cockpit-art.js'
const $=id=>document.getElementById(id),seat=+document.documentElement.dataset.seat,other=1-seat
const solo=new URLSearchParams(location.search).has('solo')
let quick=localStorage.ridingQuick!=='off',materials=null
const names=PACK_NAMES,split=parent!==window
const kits=loadout(seat,solo)
const pics=images.map(src=>{const im=new Image();im.src=src;return im})
import {baseCodes} from '../engine/model-cards.mjs'
const codes=[...baseCodes,0,54343893,100100023,14315573,76103675]
let db={},models={},ws,msg,game,selected=-1,multi=new Set(),busy=false,fold=false,manual=false,enabled=!split||seat===0,audio,seq=-1
const keys=new Set(),lobby='本地双人 · 先到首弯者获得先攻'
const name=id=>db[id]?.name||'盖卡'
const arr=f=>[0,1].map(f)
function initial(){return {seat,phase:'ready',hits:[null,null],departures:new Map(),active:0,sp:[0,0],fields:arr(()=>Array(10).fill(null)),def:arr(()=>new Set()),buffs:arr(()=>Array(5).fill(0)),levels:[[],[]],values:[[],[]],models,action:-1,drawTime:-1,attackTime:0,x:-1.65,startX:seat?2.4:-2.4,foeX:seat?-2.4:2.4,steer:0,throttle:0,stun:0,race:{meters:0,enemyMeters:0,speed:0,enemySpeed:0,x:0}}}
let s=initial()
window.onresize=()=>$('app').style.transform='scale('+Math.min(innerWidth/1600,innerHeight/900)+') translate(-50%,-50%)'
window.onresize()
function btn(parent,label,fn,cl=''){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;b.className=cl;$(parent).append(b);return b
}
function say(text){$('msg').textContent=text}
function voice(key,optional=false,onStart){
 if(!enabled||!key)return onStart?.(0)
 audio??=new AudioContext()
 if(audio.state==='suspended')audio.resume()
 callout(audio,key,optional,onStart)
}

function tone(f=550){
 if(!enabled)return
 audio??=new AudioContext()
 const o=audio.createOscillator(),g=audio.createGain()
 o.connect(g);g.connect(audio.destination);o.frequency.value=f;g.gain.value=.045;g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.18);o.start();o.stop(audio.currentTime+.2)
}
function card(code){
 const printed=printedCard(code)
 if(printed)return printed
 if(!code||!db[code])return art(-1)
 const d=db[code],id=codes.indexOf(code),monster=d.type&1
 const color=d.type&4?'#ffa6da':d.type&2?'#7affcd':d.type&8192?'#fff4d4':'#ffcf85'
 const el=art(monster?[1,0,5,0,1][id]??(models[id]===6?1:2):d.type&4?4:3),g=el.getContext('2d')
 if(id<5&&pics[id]?.naturalWidth){
  g.fillStyle='#183f60';g.fillRect(13,59,274,255);g.drawImage(pics[id],13,59,274,255)
 }
 g.fillStyle='#071428';g.fillRect(7,7,286,52);g.fillRect(7,314,286,99)
 g.fillStyle=color;g.font='bold 36px Microsoft YaHei';g.fillText(d.name,15,46,270)
 g.font='bold 29px Microsoft YaHei'
 g.fillText(monster?'★ '+d.level+(d.type&4096?'　调整':d.type&8192?'　同调':'　怪兽'):d.type&4?'陷阱':code===76103675?'普通魔法':'高速魔法',16,349)
 g.fillStyle='white';g.fillText(monster?'攻 '+d.attack+' 守 '+d.defense:d.desc?.split(/[。，]/)[0]||'',16,396,268)
 return fillLater(code,frameFallback(el,d))
}
const fieldPrint=code=>decodedPrint(code)??card(code)
const draw=id=>fieldPrint(codes[id])
function preview(code){
 const im=decodedPrint(code)
 if(!im)return card(code)
 const node=im.cloneNode()
 node.alt=name(code)
 return node
}
let available={}
const pendingModels=new Map()
function ensureModel(code){
 const n=available[code]
 if(n==null||baseCodes.includes(+code))return
 const slot=codes.indexOf(+code)
 if(models[slot]===n+10)return
 if(!pendingModels.has(n)){
  pendingModels.set(n,loadModel(n).catch(error=>{console.warn('模型不可用，使用通用外观',n,error);return null}))
 }
 return pendingModels.get(n).then(id=>{
  if(id!=null)models[slot]=id
 })
}
function setDB(data,index){
 available=index
 db=data
 const indices=new Map(codes.map((code,i)=>[code,i]))
 for(const [key,d] of Object.entries(data)){
  const code=+key
  const i=indices.get(code)??(codes.push(code)-1)
  models[i]=i<5?i:d.level>=5?6:5
  deck[i]=[d.name,d.attack,d.defense,d.level]
 }
 deck[5]=['里侧守备',0,0,0];models[5]=5
}
function send(type,args={}){if(ws.readyState===1)ws.send(JSON.stringify({type,...args}))}
function connect(){
 ws=new WebSocket('ws://'+location.host+(solo?'/?cpu='+other:''))
 const key=(solo?'solo-':'riding-')+seat
 ws.onopen=()=>send('join',{seat,token:sessionStorage.getItem(key)})
 let blocked=false
 ws.onmessage=e=>{
  const a=JSON.parse(e.data)
  if(a.type==='busy'){blocked=true;$('start').hidden=true;say('此座位已占用，请返回原窗口或从另一侧重开');return}
  if(a.type==='welcome'){sessionStorage.setItem(key,a.token);if(solo&&new URLSearchParams(location.search).get('world')==='1')send('configure',{world:1});return}
  if(a.type==='deckError'){say(a.error);return}
  if(a.type==='pace'){stream.add(a,performance.now());if(a.pass&&!busy)voice(a.pass,true);return}
  if(a.type==='race'){
   if(a.stage==='count'&&settings.open)settings.close()
   msg.stage=a.stage;track(a);if(a.stage==='race')stream.add(a,performance.now());s.phase=a.stage==='race'?'race':'ready'
   $('app').dataset.phase=s.phase
   s.countdown=a.stage==='count'?a.left/20:null
   s.rev=a.stage==='count'&&a.left<=37?Math.min(1,(38-a.left)/9):0
   say(a.stage==='race'?'首弯决胜 · 贴左侧弯心加速':a.left>68?'高速世界 Ⅱ 设置':a.left>14?'骑乘决斗！':'加速！')
   if(a.stage==='count')$('raceInfo').textContent='起跑倒计时　'+Math.ceil(a.left/20)
   return
  }
  if(a.stage==='count'&&msg?.stage!=='count')voice('start'+a.world)
  const change=a.seq!==seq||(!game&&a.game)
  if(!msg)$('go').disabled=false
  msg=a;seq=a.seq
  if(a.stage==='wait'){
   grave.close();ui.update(null);ui.show();inspected=null;lastContact=0;s.rev=0;s.countdown=null;$('contact').hidden=$('actionNote').hidden=true
   document.querySelectorAll('.summon-readout').forEach(el=>el.remove())
   silence()
   $('interval').hidden=true
   if(msg.ready[seat]===false)window.clearDrive()
   if(s.phase!=='ready'||game){s=initial();showCards(s,draw);game=null;manual=fold=false}
   stream=timeline(seat);delete s.motion;delete s.bounce;track(a);busy=false;materials=null
  }
  if(a.stage==='error'){busy=false;game=null}
  if(a.game&&change){
   if(!game){track(a);s.x=s.race.x;s.finishFrame=true}
   stream.add(a,performance.now())
   if(a.game.prompt&&a.game.prompt.kind!=='SELECT_IDLECMD'&&settings.open)settings.close()
   if(a.game.prompt||a.game.winner!=null){grave.close();$('modal').hidden=true}
   const old=game;game=a.game;ui.update(game);inspected=null;selected=-1;multi.clear()
   if(!game.events.some(e=>e.onSummon))updateAction(old,game)
   else $('actionNote').hidden=true
   if(game.prompt)fold=false
   transmit();if(!old&&game.turn===1)say(names[game.first]+'率先过弯，获得先攻')
   present(old,game,a.seq)
  }else render()
 }
 ws.onclose=()=>{if(!blocked){say('本机连接中断，正在重连…');setTimeout(connect,1200)}}
}
$('speedbox').insertAdjacentHTML('afterbegin','<div id="interval" hidden></div>')
$('app').insertAdjacentHTML('beforeend','<div id="contact" hidden></div><div id="actionNote" hidden></div>')
const interval=$('interval'),gapLabel=document.createTextNode(''),rateLabel=document.createElement('span')
interval.replaceChildren(gapLabel,rateLabel)
let lastContact=0,contactTimer,stream=timeline(seat)
function showContact(r,jack){
 if(!r.contact||lastContact===r.contact)return
 lastContact=r.contact
 const tag=$('contact')
 s.bounce={age:0,dir:Math.sign(r.kick),rear:r.impact!=='侧撞',push:r.impact==='被追尾'?1:-1}
 tag.hidden=false;tag.textContent=r.impact+(r.change?'　'+(r.change>0?'+':'')+r.change+' km/h':'')
 clearTimeout(contactTimer)
 contactTimer=setTimeout(()=>tag.hidden=true,720)
 if(enabled&&audio){
  playBump(audio,collisionVoice(jack))
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
  o.type='triangle'
  o.frequency.setValueAtTime(132,t)
  o.frequency.exponentialRampToValueAtTime(68,t+.07)
  o.frequency.exponentialRampToValueAtTime(184,t+.24)
  g.gain.setValueAtTime(.14,t)
  g.gain.exponentialRampToValueAtTime(.001,t+.35)
  o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.36)
 }
}
function updateAction(old,g){
 const note=$('actionNote')
 const fresh=g.history.slice(old?.history.length??0)
 const ask=g.prompt&&['SELECT_CHAIN','SELECT_EFFECTYN','SELECT_YESNO'].includes(g.prompt.kind)
 const event=g.events.findLast(e=>e.kind==='declare'||e.kind==='chain')
 const row=fresh.findLast(r=>r.p===other&&!/^(LP|SPC)|作为素材|离场/.test(r.text))
 if(!old||old.turn!==g.turn)s.lastAction=null
 if(row)s.lastAction={text:names[other]+' · '+row.text,detail:row.detail}
 if(event?.p===other&&event.kind==='declare'){
  const attacker=(old||g).sides[other].field[event.i]
  const target=event.j<0?'直接攻击':'攻击 '+name((old||g).sides[seat].field[event.j]?.code)
  s.lastAction={text:names[other]+' · '+name(attacker?.code)+' '+target}
 }
 if(event?.p===other&&event.kind==='chain')s.lastAction={text:names[other]+' · 发动 '+name(event.code),detail:event.effect||db[event.code]?.desc}
 const action=s.lastAction
 note.hidden=!action||g.winner!=null||(!ask&&g.actor!==other&&!row)
 if(note.hidden)return
 const title=document.createElement('b')
 title.textContent=action.text
 const desc=document.createElement('span')
 desc.textContent=action.detail||''
 note.replaceChildren(title,desc)
}
function sampleMotion(frameTime){
 const b=stream.read(frameTime)
 if(!b)return
 s.motion=b;s.x=b.x
 showContact(b.own,seat===1?b.own:b.other)
 const side=Math.abs(b.gap)<.45?'并行':b.gap>0?'领先':'追赶'
 const distance=side+'　'+Math.abs(b.gap).toFixed(1)+' m'
 if(s.phase==='race'){
  const info='距首弯 '+Math.max(0,Math.ceil(230-b.meters))+' m　·　'+distance
  if($('raceInfo').textContent!==info)$('raceInfo').textContent=info
  return
 }
 const el=interval
 if(el.hidden)el.hidden=false
 if(el.dataset.side!==side)el.dataset.side=side
 const text=distance+'　/　对方 '+Math.round(b.otherV)+' km/h'
 if(gapLabel.data!==text)gapLabel.data=text
 const rate=closingLabel(b)
 if(rateLabel.textContent!==rate)rateLabel.textContent=rate
}
function track(a){
 const r=a.race[seat],foe=a.race[other]
 s.race={...r,enemySpeed:foe.speed,enemyMeters:foe.meters};s.foeX=foe.x
}
function board(g){
 s.revealed=[[],[]]
 s.active=g.active^seat
 for(let p=0;p<2;p++){
  const row=g.sides[p^seat];s.sp[p]=row.sp;s.def[p].clear()
  row.field.forEach((c,i)=>{
   if(!c){s.fields[p][i]=null;return}
   if(i>=5){
    s.fields[p][i]=8
    if(c.position&5)s.revealed[p][i]=codes.indexOf(c.code)
    return
   }
   const hidden=!(c.position&5),id=hidden?5:codes.indexOf(c.code)
   s.fields[p][i]=id
   if(c.position&12)s.def[p].add(i)
   s.levels[p][i]=hidden?0:c.level??deck[id][3]
   s.values[p][i]=hidden&&p?'未公开':c.position&12?(c.defense??db[c.code]?.defense??0):c.attack
   s.buffs[p][i]=hidden?0:c.attack-deck[id][1]
  })
 }
 showCards(s,draw)
}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function present(old,g,version){
 busy=true;s.phase='plan';render()
 let duration=0
 const valid=()=>seq===version
 // Only a revealed monster can delay the entrance. Never fetch hidden opponents.
 const visible=g.sides.flatMap(row=>row.field.slice(0,5).filter(c=>c?.position&5).map(c=>c.code))
 const needed=visible.map(ensureModel).filter(Boolean)
 for(const code of g.sides[seat].hand)ensureModel(code)
 if(needed.length)await Promise.all(needed)
 if(!valid())return
 const lines=g.lines
 for(const [j,e] of g.events.entries()){
  if(!valid())return
  const p=e.p^seat,i=e.i
  if(e.onSummon)continue
  voice(lines?.events[j])
  if(e.kind==='phase'){
   const battle=e.phase===8
   say(names[e.p]+(battle?' · 战斗阶段':' · 回合结束'))
   await wait(battle?1000:1160)
   if(!valid())return
  }
  if(e.kind==='draw'){s.active=p;s.drawOwner=p;s.drawId=(s.drawId||0)+1;s.drawTime=0;tone();await wait(690)}
  if(e.kind==='reveal'){say('公开手牌 · '+e.codes.map(name).join(' / '));await wait(1350)}
  if(e.kind==='declare'){
   say(names[e.p]+' 宣言攻击')
  }
  if(e.kind==='chain'){
   await loadCards([e.code])
   if(!valid())return
   info(e.code)
   say(names[e.p]+' 发动 '+name(e.code));tone(800)
   if(e.zone===8&&i<10&&s.fields[p][i]===8){
    s.flip={p,i,age:0,face:codes.indexOf(e.code),draw}
    await wait(1200)
   }else if(e.zone===8&&i<10){
    s.cast={p,i,age:0,id:codes.indexOf(e.code),spell:true}
    showCards(s,draw);await wait(1280)
    }else{
    const cue=lines?.events[j]
    const ms={JAKfx1:1770,YOUfx1:875,YOUfx2:1290,YOUfx3:780}
    await wait(ms[cue]??650)
   }
  }
  if(e.kind==='strike'||e.kind==='block'){
   const id=s.fields[p][i]
   if(id!=null){

    s.strike=strike(models[id],e.kind==='block');s.action=p*10+i;s.attackTime=0;s.target=e.j<0?-1:(1-p)*10+e.j
    say(name(codes[id])+(e.kind==='block'?' · 攻击被无效':e.j<0?' · 直接攻击':' · 攻击'))
    tone(275);await wait(s.strike.impact*1000)
    if(!valid())return
    s.attackTime=Math.max(s.attackTime,s.strike.impact);s.strike.hit=true;duration=900
   }
  }
  if(e.kind==='damage'){
   const kind=e.hit,n=e.n,force=({direct:1,battle:.59,effect:.36})[kind]*(.52+.55*Math.min(1,n/3000))
   s.hits[p]={amount:n,age:0,kind,force,side:p?1:-1};if(!p)s.stun=1.35
   const b=$('impact');b.style.setProperty('--hit',p?'#77eeff99':'#ff5d5599');b.className='';void b.offsetWidth;b.className='hit'
   tone(125);duration=1450
  }
  if(e.kind==='leave'){
   s.departures.set(10*p+i,e.why)
   if(e.why==='material'&&g.summoning&&!materials)materials=old
  }
 }
 if(!valid())return
 if(lines?.tuning){
  const ms=await new Promise(resolve=>voice(lines.tuning,false,resolve))
  if(ms>1490)await wait(ms-1490)
  if(!valid())return
 }
 if(materials&&g.summoning){
  busy=false;render();return
 }
 if(materials){old=materials;materials=null}
 s.cast=null;s.flip=null
 if(old)for(let p=0;p<2;p++){
  const row=g.sides[p^seat]
  row.field.forEach((c,i)=>{
   const was=old.sides[p^seat].field[i]
   if(c&&(!was||was.code!==c.code&&s.departures.has(10*p+i))){
    const sync=i<5&&g.events.some(e=>e.kind==='arrival'&&e.extra&&e.p===(p^seat)&&e.i===i)
    const cue=lines?.field[p^seat][i]
    if(sync&&cue){
     if(enabled&&audio)preload(audio,cue).catch(()=>{})
     setTimeout(()=>{if(valid())voice(cue)},1490)
    }else voice(cue)
    if(i<5&&(c.position&5)){
     announce(c,name(c.code),c.level??db[c.code]?.level,sync?1490:510,sync?1780:1460)
    }
    s.cast={p,i,age:0,id:i>=5?8:codes.indexOf(c.code),sync}
    duration=Math.max(duration,sync?3300:i>=5?1150:2010)
    say(names[p^seat]+(i>=5?' 盖放卡片':sync?' 同调召唤 '+name(c.code):c.position&5?' 召唤 '+name(c.code):' 里侧守备'))
   }else if(was&&(!c||c.position!==was.position)){
    const reveal=i<5&&c&&(c.position&5)
    if(reveal)announce(c,name(c.code),c.level??db[c.code]?.level,0,1230,was)
    duration=Math.max(duration,reveal?1250:900)
   }
  })
 }
 board(g);header()
 for(const key of lines?.finale??[])voice(key)
 if(duration)await wait(duration)
 if(!valid())return
 const triggered=g.events.find(e=>e.onSummon)
 if(triggered){
  ui.show(triggered.code)
  updateAction(old,g)
 }
 s.cast=null;s.action=-1;s.drawTime=-1;busy=false;render()
}
function header(){
 for(let p=0;p<2;p++){
  const a=seat^p,d=game?.sides[a]
  display($('p'+p),names[a]+(p?(solo?' · 电脑':' · 对方'):' · 我方'),d)
 }
 $('round').textContent='高速世界 '+(msg.world===2?'Ⅱ':'Ⅰ')+'　/　'+(game?'TURN '+game.turn:solo?'CPU':'LOCAL 02')
 $('phase').textContent=game?names[game.active]+' · '+({1:'抽牌',2:'准备',4:'主要 Ⅰ',8:'战斗开始',16:'战斗',32:'伤害',64:'计算',128:'战斗结束',256:'主要 Ⅱ',512:'结束'}[game.phase]||'结算'):msg.stage==='wait'?'等待起跑':'首弯争夺'
}
let inspected=null
function focusCode(){
 return inspected??game.sides[seat].hand[selected]??game.events.findLast(e=>e.kind==='chain')?.code
}
function info(code){
 ui.show(code)
 const d=db[code]
 $('info').innerHTML=d?'<b>'+d.name+'</b><br>'+(d.desc||'通常怪兽')+'<br><small>'+(d.type&1?'★ '+d.level+'　ATK '+d.attack+'　DEF '+d.defense:'')+'</small>':'<b>驾驶辅助</b><br>W 加速 · S 刹车 · A / D 转向<br>松开自动驾驶 · 空格收起手牌'
}
const ui=interaction({seat,names,card:preview,lookup:code=>db[code],clear:()=>{inspected=null},pick:pickField,fieldAnchor,inspect({p,i},event){
 if(!game||busy)return
 const c=game.sides[p^seat].field[i]
 if(!c)return
 if(fold){fold=false;render()}
 const code=c.code
 inspected=code;selected=-1
 $('hand').querySelector('.on')?.classList.remove('on')
 info(code)
 const q=game.prompt
 const choices=[]
 if(q)q.rows.forEach((r,j)=>{
  if(r.zone!==(i<5?4:8)||r.enemy!==!!p||r.slot!==i%5)return
  choices.push([r.label,()=>choose(q,j)])
 })
 if(choices.length&&q?.multi&&multi.size>=q.multi.min)choices.push(['确定选择',()=>answer([...multi])])
 ui.menu({p,i},name(code),choices)
}})
function answer(index){
 if(busy||!game?.prompt)return
 grave.close();ui.hideMenu()
 window.clearDrive()
 busy=true;$('slots').hidden=$('controls').hidden=true
 send('answer',{seq,index})
}
function choose(q,i){
 if(q!==game?.prompt||busy)return
 if(!q.multi||i>=q.multi.count)return answer(i)
 if(multi.has(i))multi.delete(i);else if(multi.size<q.multi.max)multi.add(i)
 if(multi.size===q.multi.max)return answer([...multi])
 render()
}
const handFaces=[]
function render(){
 ui.hideMenu();grave.refresh()
 $('ops').classList.remove('decision','commands')
 if(!msg)return
 $('slots').hidden=true
 syncPreferences()
 const {stage,online,ready,world,reset}=msg
 const waitRoom=stage==='wait',q=game?.prompt
 $('app').dataset.phase=s.phase
 $('table').hidden=waitRoom||stage==='count'
 $('tools').hidden=stage==='count'
 $('tools').classList.toggle('lobby',waitRoom)
 $('start').hidden=!waitRoom;$('race').hidden=!['race','count'].includes(stage)
 $('reset').textContent=reset[seat]?'等待重开':reset[other]?'同意重开':'重开'
 $('auto').hidden=!game
 $('auto').textContent=manual?'手动驾驶 · 松开自动':fold?'展开手牌':'收起手牌 · 驾驶'
 $('controls').hidden=!game||fold||busy||stage!=='duel'||!online.every(Boolean)
 $('foe').replaceChildren()
 if(!busy)header()
 if(stage==='error'){say(msg.notice);return}
 if(waitRoom){
  header()
  say(solo?'电脑已就绪 · 按住 W 加速，抢先通过首弯':!online[other]?'等待另一位骑手加入':ready[seat]?'已准备，等待对手':ready[other]?'对手已准备 · 点击准备起跑':lobby)
  for(const w of [1,2]){
   $('w'+w).className=w===world?'on':''
   $('w'+w).disabled=!!seat&&!solo
   $('w'+w).onclick=()=>send('configure',{world:w})
  }
  if(enabled&&audio)preload(audio,'start'+world).catch(()=>{})
  kits.lock(ready[seat],world)
  $('go').textContent=ready[seat]?'取消准备':'准备起跑'
  return
 }
 if(!online.every(Boolean)){say('对手掉线 · 等待重连，可点重开释放座位');return}
 if(busy)return
 if(!game)return
 if(stage==='end'){say((game.winner===2?'平局':game.winner===seat?'决斗胜利':'决斗落败')+(solo?' · 点击重开再战':' · 双方点击重开再战'));return}
 const declare=game.events.find(e=>e.kind==='declare'&&e.p===seat)
 const auto=game.events.find(e=>e.onSummon)
 const tip=auto?name(auto.code)+' · 登场效果自动发动　':declare?names[declare.p]+' 攻击 '+(declare.j<0?'骑手':'怪兽区 '+(declare.j+1))+' · ':game.events.some(e=>e.kind==='chain'&&e.p===seat)?'连锁 · '+name(game.events.filter(e=>e.kind==='chain').at(-1).code)+'　':''
 say(tip+(q?q.kind==='SELECT_CHAIN'?'请选择响应卡片，或不发动':q.title:'等待'+names[game.actor]+'操作')+(fold?'　空格展开':''))
 const foe=game.sides[other]
 $('foe').innerHTML=foe.field.slice(0,5).map((c,i)=>c?'<div>'+(i+1)+'　'+name(c.code)+(c.code?' ★'+(c.level??db[c.code]?.level):'')+'　'+(!c.code?'里侧守备':c.position&12?'守 '+c.defense:'攻 '+c.attack)+'</div>':'').join('')
 const scroll=$('ops').prompt===q?$('ops').querySelector('.actionList')?.scrollTop:0
 $('ops').prompt=q
 $('hand').replaceChildren();$('ops').replaceChildren()
 const hand=game.sides[seat].hand
 handFaces.length=hand.length
 const idle=q?.kind==='SELECT_IDLECMD'
 if(q?.kind==='SELECT_PLACE'){
  for(const n of [0,1,4,2,3]){
   const i=q.rows.findIndex(r=>r.place===n)
   if(i>=0)return answer(i)
  }
 }
 if(q&&quick){
  const ids=q.rows.map((_,i)=>i)
  if(q.kind==='SELECT_POSITION'){
   const i=q.rows.findIndex(r=>r.label==='表侧攻击')
   if(i>=0||q.rows.length===1)return answer(Math.max(0,i))
  }
  if(game.summoning&&q.kind==='SELECT_UNSELECT_CARD'){
   const choices=ids.filter(i=>q.rows[i].label.startsWith('选择 '))
   if(choices.length===1&&!q.rows.some(r=>r.label==='确认素材'))return answer(choices[0])
   if(!choices.length&&q.rows[0]?.label!=='取消'){
    const done=q.rows.findIndex(r=>r.label==='确认素材')
    if(done>=0)return answer(done)
   }
  }
  if(q.kind==='SELECT_CHAIN'&&q.rows.length===1&&q.rows[0].zone!==16)return answer(0)
 }
 info(focusCode())
 hand.forEach((code,i)=>{
  const legal=q?.rows.some(r=>r.hand===i)
  const b=btn('hand','',event=>{
   const actions=(q?.rows??[]).flatMap((r,j)=>r.hand===i?[[r.label,()=>choose(q,j)]]:[])
   if((q?.multi||q?.kind==='SELECT_CARD'||q?.kind==='SELECT_UNSELECT_CARD')&&actions.length===1)return actions[0][1]()
   inspected=null;selected=selected===i?-1:i;render()
   if(selected===i&&actions.length)ui.menu($('hand').children[i],name(code),actions)
  },'card'+(selected===i?' on':'')+(legal?' legal':''))
  if(handFaces[i]?.code!==code)handFaces[i]={code,canvas:card(code)}
  b.append(handFaces[i].canvas);b.title=name(code);b.setAttribute('aria-label',name(code));
  const caption=document.createElement('small');caption.textContent=name(code);b.append(caption);b.onmouseenter=()=>info(code);b.onmouseleave=()=>{if(!busy&&game)info(focusCode())}
 })
 if(!q){$('ops').innerHTML='<b>对手操作中</b><br>出现响应机会时自动接管驾驶。';return}

 if(grave.prompt(q))return
 const decision=!idle&&q.kind!=='SELECT_BATTLECMD'
 const box=$('ops'),seen=new Set()
 box.classList.add(decision?'decision':'commands')
 const title=document.createElement('b'),list=document.createElement('div'),bar=document.createElement('div')
 title.textContent=(decision?'请选择　':'')+q.title
 title.setAttribute('role','status')
 list.className='actionList';bar.className='actionBar'
 box.append(title,list,bar)
 q.rows.forEach((r,i)=>{
  if(!decision&&r.hand!=null)return
  if(idle&&r.zone===64){
   if(seen.has(r.code))return
   seen.add(r.code)
  }
  const label=quick&&idle&&r.zone===64?'同调 '+name(r.code):r.label
  const fixed=/^(战斗阶段|主要阶段|结束回合|确认素材|取消$)/.test(label)
  const b=btn('ops',(multi.has(i)?'✓ ':'')+label,()=>choose(q,i),multi.has(i)?'on':/战斗阶段|^同调|确认素材/.test(label)?'main':'')
  if(r.code){b.onmouseenter=()=>info(r.code);b.onmouseleave=()=>info(focusCode())}
  if(q.multi&&i<q.multi.count)b.setAttribute('aria-pressed',String(multi.has(i)))
  if(fixed)bar.append(b)
  else list.append(b)
 })
 if(q.multi){
  const confirm=btn('ops','确认选择　'+multi.size+' / '+q.multi.max,()=>answer([...multi]),'main')
  confirm.disabled=multi.size<q.multi.min
  bar.append(confirm)
 }
 if(list.childElementCount>4)list.classList.add('columns')
 if(!list.childElementCount)list.remove()
 if(!bar.childElementCount)bar.remove()
 box.scrollTop=0;list.scrollTop=scroll||0

}
function panel(title,body){
 $('modal').hidden=false;$('panel').innerHTML='<h2>'+title+'</h2>'+body
 btn('panel','返回',()=>$('modal').hidden=true,'main')
}
$('help').onclick=()=>panel('本地双人 · 骑乘决斗','<p>单人可选场地，双人由左侧玩家选择场地，两人各点准备。倒计时后按住加速，首弯先到者先攻。双屏左侧用 WASD，右侧用方向键。随时按住 WASD 或方向键接管，松开自动驾驶。首弯后，SPC、过弯线路、油门和受击会改变车距。追近后可借尾流超车，顺位不改变回合。<br><br>快捷模式　点手牌，在牌旁选择召唤、盖放或发动。有多种操作时点选其一。点场上怪兽或盖卡即可操作。默认表侧攻击，自动选格，盖怪请点盖怪。切到逐步出牌可选表示形式。玩家可放弃复活。点同调，唯一素材自动确认，有多组时自行选。先攻可以再盖放攻击无力化。<br><br>从第二回合起，双方每个准备阶段各 +1 SPC，上限 12。普通魔法发动者受到 2000 伤害。Ⅰ每次受伤每满千扣 1 点。Ⅱ支付 4 展示全部高速魔法，每张造成 800 伤害，7 抽 1 张，10 破坏 1 张。<br>双方各有 40 张测试预组。每局双方重新洗牌。双方点重开重新比赛。</p>')
$('tools').insertAdjacentHTML('beforebegin','<div id="table"></div>')
const settings=$('settings')
function syncPreferences(){
 for(const [id,value,label] of [['quick',quick,'快捷出牌'],['sound',enabled,'语音与音效']]){
  const button=$(id)
  button.setAttribute('aria-label',label)
  button.setAttribute('aria-checked',String(value))
  button.textContent=value?'开':'关'
 }
}
$('quick').onclick=()=>{quick=!quick;localStorage.ridingQuick=quick?'on':'off';syncPreferences()}
$('settingsOpen').onclick=()=>{window.clearDrive();ui.hideMenu();settings.showModal()}
$('settingsClose').onclick=()=>settings.close()
settings.onclick=e=>{
 if(e.target!==settings)return
 const r=settings.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)settings.close()
}
settings.onclose=()=>$('settingsOpen').blur()
if(solo)btn('table','双人',()=>location.assign('/'))
btn('table','场况',()=>{
 if(!game)return $('help').click()
 panel('场况 · 第 '+game.turn+' 回合',[seat,other].map(p=>{
  const d=game.sides[p]
  return '<h3>'+names[p]+'</h3>'+['怪兽','魔陷'].map((t,k)=>'<div class="line">'+t+'　'+d.field.slice(k*5,k*5+5).map((c,i)=>(i+1)+' '+(c?(c.position&5?'':'盖·')+name(c.code)+(!k&&c.code&&(c.position&5)?' ★'+(c.level??db[c.code]?.level):''):'—')).join('　')+'</div>').join('')+'<div class="line">墓地　'+(d.grave.map(name).join(' / ')||'—')+'</div><small>额外 '+d.extra_size+'　'+d.extra.map(name).join(' / ')+'</small>'
 }).join(''))
})
const grave=graveUI({seat,card,choose,answer,get:()=>({game,db,busy,multi,online:msg?.online.every(Boolean)}),clear:()=>{ui.hideMenu();window.clearDrive()}})
import {musicControl} from './music.js'
const startMusic=musicControl($('music'))
$('go').onclick=async()=>{
 if(!msg.ready[seat])startMusic()
 const world=msg.world
 if(enabled&&!msg.ready[seat]){
  $('go').disabled=true
  try{
   audio??=new AudioContext()
   for(const n of [1,2,3,4])preload(audio,'JAKBump'+n).catch(()=>{})
   await Promise.all([audio.resume(),preload(audio,'start'+world)])
  }catch{say('开场音频不可用，继续起跑')}
  finally{$('go').disabled=false}
 }
 if(msg.stage==='wait'&&msg.world===world){try{send('ready',msg.ready[seat]?{}:kits.options())}catch(e){say(e.message)}}
}
syncPreferences()
$('reset').onclick=()=>{$('modal').hidden=true;send('reset')}
$('sound').onclick=()=>{enabled=!enabled;if(!enabled){silence()};syncPreferences();tone()}
$('auto').onclick=()=>{manual=false;fold=!fold;window.clearDrive();render()}
const arrows={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'}
function transmit(){
 const gas=keys.has('KeyW'),brake=keys.has('KeyS'),steer=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))
 manual=!!game&&keys.size>0
 if(game)$('auto').textContent=manual?'手动驾驶 · 松开自动':fold?'展开手牌':'收起手牌 · 驾驶'
 send('keys',{gas,brake,steer,manual})
}
window.driveKey=(key,down)=>{
 const k=arrows[key]||key
 if(!/^Key[WASD]$/.test(k))return
 if(down)keys.add(k);else keys.delete(k)
 transmit()
}
window.clearDrive=()=>{keys.clear();transmit()}
for(const b of document.querySelectorAll('[data-key]')){
 if(split&&seat)b.textContent=b.textContent.split(' ')[0]
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);driveKey(b.dataset.key,true)}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>driveKey(b.dataset.key,false)
}
window.onkeydown=e=>{
 if(settings.open)return
 if(e.repeat||e.target.tagName==='SELECT')return
 if(grave.visible()){if(e.code==='Escape')grave.close();return}
 if($('controls').classList.contains('respond')&&!$('controls').hidden){
  if(e.code==='Space'&&e.target.tagName!=='BUTTON')e.preventDefault()
  return
 }
 if(!$('modal').hidden){
  if(e.code==='Escape')$('panel').lastElementChild.click()
  return
 }
 if(e.code==='Space'){e.preventDefault();if(game)$('auto').click();else if(msg?.stage==='wait')$('go').click()}
 if(e.code==='KeyM'){manual=false;window.clearDrive();render()}
 if(split)parent.route(e.code,true);else driveKey(e.code,true)
}
window.onkeyup=e=>split?parent.route(e.code,false):driveKey(e.code,false)
window.onblur=()=>{if(!split)window.clearDrive()}
let last=performance.now()
function tick(now){
 meter.begin()
 s.frameSeconds=Math.max(0,(now-last)/1000);last=now
 const dt=Math.min(.12,s.frameSeconds)
 s.hits.forEach((h,i)=>{if(h&&(h.age+=dt)>1.48)s.hits[i]=null})
 s.stun=Math.max(0,s.stun-dt)
 const airborne=(s.flight??0)>.1
 if($('foe').hidden!==airborne)$('foe').hidden=airborne
 const flipping=!!s.flip&&s.flip.age<1.4
 if($('speedbox').hidden!==flipping)$('speedbox').hidden=flipping
 if(s.flip)s.flip.age+=dt
 if(s.cast)s.cast.age+=dt
 if(s.drawTime>=0)s.drawTime+=dt
 if(s.action>=0)s.attackTime+=dt
 s.steer=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))
 if(s.bounce&&(s.bounce.age+=dt)>.85)delete s.bounce
 if(game||s.phase==='race')sampleMotion(now)
 s.focusDuel=!!(game&&(s.action>=0||s.flip?.p===1||s.cast?.p===1||game.prompt?.rows.some(r=>r.enemy&&[4,8].includes(r.zone))))
 const speed=String(road(dt,s))
 if($('speed').textContent!==speed)$('speed').textContent=speed
 s.finishFrame=false;ui.position()
 meter.end(now)
 requestAnimationFrame(tick)
}
$('controls').hidden=$('race').hidden=true
prepareReadout()
say('连接本机房间…');Promise.all([loadCards(),fetch('/pool.json').then(r=>r.json()),prepared]).then(([,data])=>{setDB(data.catalog,data.models);kits.init(data);return loadCards(data.presets.flatMap(d=>[...d.main,...d.extra])).then(connect)}).catch(e=>say('卡池载入失败 · '+e.message));requestAnimationFrame(tick)
