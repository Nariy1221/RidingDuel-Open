import {attachStartup} from './startup.js'
import {retryLater} from './retry-cache.js'
import {pointerNDC,stagePoint} from './viewport.js'
import {bindHandHover} from './hand-hover.js'
import {syncHandLayout} from './sync-hand.js'
import {opponentAction} from './opponent-action.js'
import {lane,actionLabel} from './card-location.js'
import * as mix from './duel-audio.js'
import {category} from '../editor/deck-format.mjs'
import {timingHint} from './timing-hint.js'
import {extraDeck} from './extra-deck.js'
import {handDrag} from './hand-drag.js'
import {cockpit} from './response-v8.js'
import {duelTable} from './duel-table.js'
import {selectionUI} from './selection.js'
import {validSum} from '../engine/material-sum.mjs'
import {diagnostics,guardedFrames} from './diagnostics.js'
import {liveDelivery,hasMovement} from './live-delivery.js'
import {roomConnection} from './room-connection.js'
import {createPresentation} from './presentation.js'
import {loadout} from './loadout.js'
import {setCardSources,loadCards,prefetchCards,fillLater,decodedPrint,printedCard,frameFallback} from './card-textures.js'
import {graveUI} from './grave.js'
import {timeline,closingLabel,collisionVoice} from '../racing/motion.mjs'
import {prepareReadout,preload,announce,paySP,display,callout,playDraw,playBump,silence,stopWave} from './hud.js'
import {installProfiles} from '../effects/profiles.js'
import {loadActor} from '../effects/actor.js'
import {loadModel} from '../effects/monster.js'
import {interaction} from './interaction.js'
import {fieldAim} from './field-aim.js'
import {battleGuide} from './battle-guide.js'
import {roadsideView,prepared,meter,riderAnchor,fieldAnchor,pickField,aimPoints,highlightField,road,showCards,setTrack} from '../racing/road.js'
import {trackPicker} from './track-picker.js'
import {strike} from '../effects/strike.js'
import {deck} from '../engine/field.mjs'
import images from './portraits.json'
import {art} from './cockpit-art.js'
const $=id=>document.getElementById(id),seat=+document.documentElement.dataset.seat,other=1-seat
const solo=new URLSearchParams(location.search).has('solo')
let quick=true
try{quick=localStorage.ridingQuick!=='off'}catch{}
import {movieMotion} from './movie-motion.mjs'
import {movieSound} from './movie-sound.js'
let trackedVoice=false
import {movieClock,mountMovie} from './movie.js'
const watching=location.pathname==='/watch',clock=watching?movieClock():null
const names=PACK_NAMES,split=!watching&&parent!==window
const kits=loadout(seat,solo)
const pics=images.map(src=>{const im=new Image();im.src=src;return im})
import {baseCodes} from '../engine/model-cards.mjs'
const codes=[...baseCodes,0,54343893,100100023,14315573,76103675]
let db={},models={},msg,game,selected=-1,multi=new Set(),busy=false,fold=false,manual=false,enabled=!watching&&(!split||seat===0),audio,seq=-1
const soundKey=split?'riding.sound.p'+seat:'riding.sound.solo'
if(!watching)try{
 const saved=localStorage.getItem(soundKey)
 if(saved==='off'||saved==='on')enabled=saved==='on'
}catch{}
const keys=new Set()
const name=id=>db[id]?.name||'盖卡'
const arr=f=>[0,1].map(f)
const actors={}
const looks={look:3,environment:3,airflow:true,trail:false,trailOptIn:true,custom:true}
try{
 const saved=JSON.parse(localStorage.ridingLooks||'{}')
 for(const [key,max] of [['look',5],['environment',3]])if(Number.isInteger(saved[key])&&saved[key]>=0&&saved[key]<=max)looks[key]=saved[key]
 looks.custom=saved.custom!==false
 // Old settings stored both switches as off even before the player touched them.
 if(!('signature' in saved))looks.airflow=saved.airflow!==false
 // Previous versions saved the default even when only the style changed.
 looks.trail=saved.trailOptIn===true&&saved.trail===true
}catch{}
// The old full preset forced airflow, with the same lighting as mode 3.
if(looks.environment===2){looks.environment=3;looks.airflow=true}
const params20=new URLSearchParams(location.search)
const showPrefs={mode:'standard',follow:false,shake:0,impact:true,board:true}
try{
 const saved=localStorage.ridingTempo
 if(['full','standard','fast'].includes(saved))showPrefs.mode=saved
 if([0,.26,1,1.65].includes(+localStorage.ridingShake))showPrefs.shake=+localStorage.ridingShake
 showPrefs.board=localStorage.ridingBoard!=='off'
 showPrefs.impact=localStorage.ridingImpact!=='off'
 showPrefs.follow=localStorage.ridingEntryFollow==='on'
}catch{}
function initial(){return {actors,seat,looks,tempo:showPrefs.mode,shake:showPrefs.shake,impactLight:showPrefs.impact,followEntry:showPrefs.follow,phase:'ready',hits:[null,null],departures:new Map(),active:0,sp:[0,0],fields:arr(()=>Array(10).fill(null)),def:arr(()=>new Set()),buffs:arr(()=>Array(5).fill(0)),levels:[[],[]],values:[[],[]],models,action:-1,drawTime:-1,attackTime:0,x:-1.65,startX:seat?2.4:-2.4,foeX:seat?-2.4:2.4,steer:0,throttle:0,stun:0,race:{meters:0,enemyMeters:0,speed:0,enemySpeed:0,x:0}}}
const syncHand=syncHandLayout($('app'),$('controls'),$('hand'))
const syncSize=new ResizeObserver(syncHand.invalidate)
for(const id of ['app','hand'])syncSize.observe($(id))
function syncLocked(){return busy&&msg?.stage==='duel'&&msg.online.every(Boolean)&&!s.interrupt20}
let s=initial()
const mode20=$('sync20'),op20=$('op20')
mode20.value=[params20.get('mode20'),localStorage.sync20,'close'].find(v=>['ride','close','blue'].includes(v))
mode20.onchange=()=>{localStorage.sync20=mode20.value;params20.delete('mode20');history.replaceState(null,'','?'+params20)}
function opponent20(on){op20.setAttribute('aria-checked',String(on));op20.textContent=on?'开启':'关闭';op20.classList.toggle('on',on)}
opponent20(params20.has('op20')?params20.get('op20')==='on':localStorage.opponent20==='on')
op20.onclick=()=>{const on=op20.getAttribute('aria-checked')!=='true';opponent20(on);localStorage.opponent20=on?'on':'off';params20.delete('op20');history.replaceState(null,'','?'+params20)}
$('skip20').onclick=()=>{s.skip20=true}

function btn(parent,label,fn,cl=''){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;b.className=cl;$(parent).append(b);return b
}
function say(text){$('msg').textContent=text}
function voice(key,optional=false,onStart,valid){
 if(!enabled||!key||trackedVoice)return onStart?.(0)
 audio??=new AudioContext()
 if(audio.state==='suspended'&&!clock?.paused)audio.resume()
 return callout(audio,key,optional,onStart,1,valid)
}

// Direct duel links skip the lobby's ready button. Unlock on a local
// gesture, never by starting audio for a muted seat or a replay.
function unlockDuel(){
 if(!game||!enabled)return
 window.removeEventListener('pointerdown',unlockDuel,true)
 window.removeEventListener('keydown',unlockDuel,true)
 audio??=new AudioContext()
 if(audio.state==='suspended')audio.resume().catch(()=>{})
 mix.prepare(audio)?.catch(()=>{})
}
if(!watching){
 window.addEventListener('pointerdown',unlockDuel,true)
 window.addEventListener('keydown',unlockDuel,true)
}
function tone(f=550){
 if(!enabled)return
 audio??=new AudioContext()
 const o=audio.createOscillator(),g=audio.createGain()
 o.connect(g);g.connect(mix.effectOutput(audio));o.frequency.value=f;g.gain.value=.045;g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.18);o.start();o.stop(audio.currentTime+.2)
}
function card(code){
 const printed=printedCard(code)
 if(printed)return printed
 if(!code)return fillLater(0,art(-1))
 if(!db[code])return art(-1)
 const d=db[code],id=codes.indexOf(code),monster=d.type&1
 const color=d.type&4?'#ffa6da':d.type&2?'#7affcd':d.type&8192?'#fff4d4':'#ffcf85'
 const el=art(monster?[1,0,5,0,1][id]??(models[id]===6?1:2):d.type&4?4:3),g=el.getContext('2d')
 if(id<5&&pics[id]?.naturalWidth){
  g.fillStyle='#183f60';g.fillRect(13,59,274,255);g.drawImage(pics[id],13,59,274,255)
 }
 g.fillStyle='#071428';g.fillRect(7,7,286,52);g.fillRect(7,314,286,99)
 g.fillStyle=color;g.font='bold 36px Microsoft YaHei';g.fillText(d.name,15,46,270)
 g.font='bold 29px Microsoft YaHei'
 g.fillText(monster?'★ '+d.level+(d.type&4096?'　调整':d.type&8192?'　同调':'　怪兽'):d.type&4?'陷阱':d.world?'场地魔法':category(d)||'魔法卡',16,349)
 g.fillStyle='white';g.fillText(monster?'攻 '+d.attack+' 守 '+d.defense:d.desc?.split(/[。，]/)[0]||'',16,396,268)
 return fillLater(code,frameFallback(el,d))
}
const fieldPrint=code=>decodedPrint(code)??card(code)
const draw=id=>fieldPrint(codes[id])
import {zoneTransfer,zoneDock} from './zone-transfer.js'
import {exitPlan,flyOut} from './hand-exit.js'
import {publicFlight} from './public-flight.js'
function preview(code){
 const im=decodedPrint(code)
 if(!im)return card(code)
 const node=im.cloneNode()
 node.alt=name(code)
 return node
}
let available={}
const actorIds=new Set(),finishIds=new Set(),pendingActors=new Map()
const pendingModels=new Map()
import {loadMotion} from '../effects/actor-motion.js'
import {enableNova} from '../racing/beats.mjs'
import {load940} from '../effects/scar940.js'
import {load938} from '../effects/speeder938.js'
import {load936} from '../effects/synchron936.js'
import {load934} from '../effects/pair934.js'
import {load932} from '../effects/rising932.js'
import {load930} from '../effects/pair930.js'
import {decodeActor as decode930} from '../effects/actor.js'
import {load928} from '../effects/resonator928.js'
import {load925} from '../effects/formula925.js'
import {load915} from '../effects/runner915.js'
import {shooting913} from '../effects/shooting913.js'
import {refined} from '../effects/skin909.js'
let nova902=false,star905=false,star909=false
function ensureModel(code){
 if((+code===53855410||+code===53855411)&&actorIds.has(53855409)){
  const slot=codes.indexOf(+code)
  if(slot<0||actors[slot])return
  return Promise.resolve(ensureModel(53855409)).then(()=>{
   const parent=actors[codes.indexOf(53855409)]
   if(parent&&!actors[slot])actors[slot]={...parent,code:+code,token930:true,bodyLayouts:{[code]:{...parent.bodyLayouts[53855409],target:.56}},span:parent.span*.74,entry:null}
  })
 }
 const legacy=ensureLegacy(code)
 if(!actorIds.has(code)||actors[codes.indexOf(code)])return legacy
 if(!pendingActors.has(code)){
  const slot=codes.indexOf(code)
  const model=+code===80666118?
   load940(+code).catch(()=>{diag.record('detail-fallback',+code);return loadActor(code)}):+code===77075360?
   load938(+code).catch(()=>{diag.record('detail-fallback',+code);return loadActor(code)}):[9742784,37799519].includes(+code)?
   load936(+code).catch(()=>{diag.record('detail-fallback',+code);return loadActor(code)}):[13764881,89127526].includes(+code)?
   load934(+code).catch(()=>{diag.record('detail-fallback',+code);return loadActor(code)}):+code===66141736?
   load932().catch(()=>{diag.record('detail-fallback',+code);return loadActor(code)}):[63977008,53855409].includes(+code)?
   load930(+code,decode930).catch(()=>{diag.record('detail-fallback',+code);return loadActor(code)}):[62991792,34761841].includes(+code)?
   load928(+code).catch(()=>{diag.record('detail-fallback',+code);return loadActor(code)}):+code===50091196?
   load925().catch(()=>{diag.record('detail-fallback',+code);return loadActor(code)}):+code===60800381?
   refined(923).catch(()=>{diag.record('detail-fallback',+code);return loadActor(code)}):+code===35952884?
   refined(921).catch(()=>{diag.record('detail-fallback',+code);return loadActor(code)}):+code===97489701?
   refined(919).catch(()=>{diag.record('detail-fallback',+code);return loadActor(code)}):+code===70902743?
   refined(true).catch(()=>{diag.record('detail-fallback',+code);return loadActor(code)}):+code===11069680?
   load915().catch(()=>{diag.record('detail-fallback',+code);return loadActor(code)}):+code===24696097?
   shooting913().catch(error=>{console.warn('流星龙使用旧版',error);return loadActor(code)}):star909&&+code===44508094?refined().catch(error=>{console.warn('精修回退',error);return loadActor(code)}):loadActor(code)
  const task=model.then(async actor=>{
   if(!actor.refined)
   await loadMotion(actor,{nova902,star905})
   actors[slot]=actor
  }).catch(error=>{
   retryLater(pendingActors,code,task)
   diag.record('actor-fallback',+code);console.warn('扩展模型不可用，保留基础外观',code,error.message)
  })
  pendingActors.set(code,task)
 }
 return Promise.all([legacy,pendingActors.get(code)])
}
// Only the local, already selected deck. No access to draw order or opposing cards.
// Share the normal loader and caches. Visible summons always bypass this queue.
let warmGeneration=0
const nextIdle=()=>new Promise(resolve=>requestAnimationFrame(()=>{
 if(window.requestIdleCallback)window.requestIdleCallback(resolve,{timeout:100})
 else setTimeout(resolve,0)
}))
async function warmModels(cards,opening=false){
 const generation=++warmGeneration
 const candidates=[...new Set(cards.map(Number))].filter(id=>actorIds.has(id)||available[id]!=null)
 candidates.sort((a,b)=>Number(actorIds.has(b))-Number(actorIds.has(a)))
 if(opening){
  const extra=[...new Set(kits.ownExtra().map(Number))].filter(id=>actorIds.has(id))
  candidates.splice(20)
  candidates.push(...extra.slice(0,5))
 }
 for(const id of candidates){
  await nextIdle()
  if(generation!==warmGeneration||(opening&&msg?.stage!=='count'))return
  try{await ensureModel(id)}catch{/* An optional preload must never block play. */}
 }
}
function ensureLegacy(code){
 const n=available[code]
 if(n==null||baseCodes.includes(+code))return
 const slot=codes.indexOf(+code)
 if(models[slot]===n+10)return
 if(!pendingModels.has(n)){
  const task=loadModel(n,finishIds.has(+code)?+code:null).catch(error=>{
   retryLater(pendingModels,n,task)
   diag.record('model-fallback',+code);console.warn('模型不可用，使用通用外观',n,error);return null
  })
  pendingModels.set(n,task)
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
 deck[5]=['未公开怪兽',0,0,0];models[5]=5
}
import {zipSync,strToU8} from 'three/addons/libs/fflate.module.js'
// Keep the lab and its presets out of the player bundle at build time.
const openLab=typeof RD_LAB!=='undefined'&&RD_LAB?()=>import('./lab.js'):null
const testing=!!openLab&&location.pathname==='/dev'
const diag=diagnostics(BUILD_INFO,zipSync,strToU8,testing)
const delivery=liveDelivery(receive,a=>stream.add(a,performance.now()))
let readyAttempt
const connection=roomConnection({
 seat,solo,say,record:diag.record,track:()=>tracks.payload(),state:()=>msg,receive:delivery.receive,
 occupied:()=>{globalThis.stageCurtain?.hide();$('start').hidden=true},
 offline:()=>{
  readyAttempt=null
  delivery.reset();timing.release();msg.online[seat]=false
  keys.clear();manual=false
  $('go').disabled=true
  render()
 }
})
const {send,connect}=connection
if(watching){
 const css=document.createElement('style')
 css.textContent='#tools,#ops,#start,#actionNote button,#settings,#manual,#auto{display:none!important}#controls{pointer-events:none}'
 document.head.append(css)
}
function receive(a){
 if(a.type==='timingHint'){
  const q=game?.prompt
  if(a.seq!==seq||!q||connection.pending)return
  if(a.choice){
   if(!q.multi||q.rows[a.index]?.code!==a.code)return
   const key=a.choice.join(',')
   const risks=q.forecasts?.get(key)
   if(!risks)return
   risks.set(a.index,a.risk)
   if(comboKey(q,a.index)!==key)return
  }
  const pre=a.activate!=null
  if(pre)(q.risks??={})[a.code]=a.risk
  else if(q.rows[a.index]?.code===a.code)q.rows[a.index].missed=a.risk
  else return
  const key=pre?'pre'+a.code:'row'+a.index
  const b=document.querySelector('[data-timing="'+key+'"]')
  if(b)timingHint(b,key,a.risk,name,pre?undefined:b.closest('.extraShelf')?.querySelector('.extraHead'))
  return
 }
 if(a.type==='accelPreview'){extra.previewed(a);return}
 if(a.type==='tune'){extra.receive(a);return}
 if(a.type==='fieldAim'){aim.receive(a);return}
 if(readyAttempt&&(a.type==='deckError'||a.type==='trackMismatch'||a.stage&&(
    a.stage!=='wait'||a.seq!==readyAttempt.seq||a.world!==readyAttempt.world||a.ready?.[seat]!==readyAttempt.ready||
    a.track?.hash&&a.track.hash!==readyAttempt.hash))){
  readyAttempt=null
  $('go').disabled=!msg?.online[seat]||!tracks.hash
 }
 if(a.type==='deckError'){say(a.error);return}
 if(a.type==='trackError'){say('赛道配置无效 · '+a.error);return}
 if(a.type==='trackMismatch'){
  if(a.roomTrack&&!tracks.apply(a.roomTrack,true))return
  if(msg?.stage==='wait')kits.lock(msg.ready[seat],msg.world,tracks.room,msg.online)
  say(a.message||'当前赛道与房间锁定赛道不一致，请确认后再准备')
  return
 }
 if(!tracks.room&&(a.type==='pace'||a.type==='race'))return
 if(a.type==='pace'){stream.add(a,performance.now());if(a.pass&&!busy)voice(a.pass,true);return}
 if(a.stage)window.parent?.ridingMusic?.countdown?.(a.stage==='count'||(a.stage==='wait'&&(solo?!!a.ready?.[seat]:!!a.ready?.some(Boolean))))
 if(a.stage==='count'&&msg?.stage!=='count')warmModels(kits.ownMain(),true)
 if(a.type==='race'){
  if(msg.stage!==a.stage)diag.record('race-stage',a.stamp,a.left)
  if(a.stage==='count'&&settings.open)settings.close()
  msg.stage=a.stage;track(a);if(a.stage==='race')stream.add(a,performance.now());s.phase=a.stage==='race'?'race':'ready'
  $('app').dataset.phase=s.phase
  if(s.phase==='race'&&$('tools').hidden&&$('chase-view'))$('tools').hidden=false
  s.countdown=a.stage==='count'?a.left/20:null
  s.rev=a.stage==='count'&&a.left<=37?Math.min(1,(38-a.left)/9):0
  const raceHint=a.sprint?.hint||tracks.room?.sprint?.hint||'全速冲刺 · 率先过线者先攻'
  say(a.stage==='race'?raceHint:a.left>68?(msg.world===1?'高速世界 Ⅰ 设置':'高速世界 Ⅱ 设置'):a.left>14?'骑乘决斗！':'加速！')
  if(a.stage==='count')$('raceInfo').textContent='起跑倒计时　'+Math.ceil(a.left/20)
  return
 }
 if(watching&&a.stage==='end')trackedVoice=false
 if(a.movieId&&!watching&&audio&&audio.rdMovie!==a.movieId){
  const id=a.movieId
  let serial=0
  audio.rdMovie=id
  audio.rdTrace=(source,key,delay,duration,bump)=>{
   const n=++serial
   send('movieCue',{id,n,key,bump,delay:Math.max(0,delay*1000),duration:duration*1000})
   source.addEventListener('ended',()=>send('movieCue',{id,n,end:true}),{once:true})
  }
 }
 if(!a.still&&a.stage==='count'&&msg?.stage!=='count'){
  const due=performance.now()+150
  voice('start'+a.world,false,undefined,()=>watching||msg?.stage==='count'&&msg.online[seat]&&audio.state==='running'&&performance.now()<=due)
 }
 if(a.track&&!tracks.apply(a.track,false))return
 tracks.update(a.stage)
 const change=a.seq!==seq||(!game&&a.game)
 if(!msg||!msg.online[seat])$('go').disabled=!a.online[seat]
 diag.state?.(a,seat)
 connection.sync(a,change)
 if(change||a.stage!=='duel')turnPanel.close()
 msg=a;seq=a.seq
 if(!watching&&!a.online.every(Boolean)){keys.clear();manual=false}
 if(a.stage==='count'&&!watching){
  track(a);s.phase='ready';s.countdown=a.left/20
  $('raceInfo').textContent='起跑倒计时　'+Math.ceil(a.left/20)
 }
 if(a.stage!=='duel'||!a.online.every(Boolean))syncHand.update(null)
 if(a.stage==='wait'){
  warmGeneration++
  activation=null;timing.reset();guide.reset()
  handFaces.length=0;selected=-1;multi.clear()
  $('hand').replaceChildren();$('ops').replaceChildren();$('info').replaceChildren()
  delete $('ops').prompt
  requestedSlot=null;grave.close();ui.update(null);inspected=null;lastContact=0;s.rev=0;s.countdown=null;$('contact').hidden=$('actionNote').hidden=true
  document.querySelectorAll('.summon-readout').forEach(el=>el.remove())
  silence();mix.reset();delete s.fall;delete $('app').dataset.fall
  $('interval').hidden=true
  if(msg.ready[seat]===false)window.clearDrive()
  if(s.phase!=='ready'||game){s=initial();showCards(s,draw);game=null;manual=fold=false}
  stream=timeline(seat);delete s.motion;delete s.bounce;track(a);busy=false;presentation.reset()
 }
 if(a.stage==='error'){mix.reset();silence();delete s.fall;delete $('app').dataset.fall;busy=false;presentation.reset();game=null}
 if(a.game&&change){
  if(!game){if(watching){s.countdown=null;s.rev=0}track(a);s.x=s.race.x;s.finishFrame=true}
  stream.add(a,performance.now())
  if(a.game.prompt&&a.game.prompt.kind!=='SELECT_IDLECMD'&&settings.open)settings.close()
  const old=game;game=a.game;picks.enter(game,old);guide.enter(game);visibleBoard=!a.still&&old&&hasMovement(game)?old:game;timing.enter(game,seq,old)
  if((game.prompt&&!timing.skipping(seq))||game.winner!=null){grave.close();$('modal').hidden=true}
  ui.update(visibleBoard);inspected=null;selected=-1;multi.clear()
  if(visibleBoard===game&&!game.events.some(e=>e.onSummon))updateAction(old,game)
  else $('actionNote').hidden=true
  if(game.prompt&&!timing.skipping(seq))fold=false
  transmit();if(!old&&game.turn===1)say(names[game.first]+'率先过线，获得先攻')
  if(watching&&a.still){
   s.phase='plan';visibleBoard=game;board(game);render()
   return
  }
  return presentation.present(s,old,game,a.seq).catch(()=>showRecovery())
 }else render()
}
$('speedbox').insertAdjacentHTML('afterbegin','<div id="interval" hidden></div>')
$('app').insertAdjacentHTML('beforeend','<div id="contact" hidden></div><div id="actionNote" hidden></div>')
const interval=$('interval'),gapLabel=document.createTextNode(''),otherSpeed=document.createElement('b'),rateLabel=document.createElement('span')
interval.replaceChildren(otherSpeed,gapLabel,rateLabel)
let lastContact=0,contactTimer,stream=watching?movieMotion(seat):timeline(seat)
function showContact(r,jack){
 if(!r.contact||lastContact===r.contact)return
 lastContact=r.contact
 const tag=$('contact')
 s.bounce={age:0,dir:Math.sign(r.kick),rear:r.impact!=='侧撞',push:r.impact==='被追尾'?1:-1}
 tag.hidden=false;tag.textContent=r.impact+(r.change?'　'+(r.change>0?'+':'')+r.change+' km/h':'')
 clearTimeout(contactTimer)
 contactTimer=setTimeout(()=>tag.hidden=true,720)
 if(enabled&&audio){
  if(!trackedVoice)playBump(audio,collisionVoice(jack,PACK_VOICE.bump))
  if(mix.cue(Math.abs(r.change)>=30||Math.abs(r.kick)>=1.85?'crash':'scrape',0,undefined,-Math.sign(r.kick||0)*.55))return
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
  o.type='triangle'
  o.frequency.setValueAtTime(132,t)
  o.frequency.exponentialRampToValueAtTime(68,t+.07)
  o.frequency.exponentialRampToValueAtTime(184,t+.24)
  g.gain.setValueAtTime(.14,t)
  g.gain.exponentialRampToValueAtTime(.001,t+.35)
  o.connect(g);g.connect(mix.effectOutput(audio,'road'));o.start(t);o.stop(t+.36)
 }
}
function updateAction(old,g){
 const note=$('actionNote')
 const action=opponentAction(old,g,other,names,name,db)
 note.hidden=!action
 if(note.hidden){note.replaceChildren();return}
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
  const sprint=tracks.room?.sprint
  if(!sprint)return
  const remaining=Math.max(0,Math.ceil(sprint.gateMeters-b.meters))
  const info='距先攻线 '+remaining+' m　·　'+distance
  if($('raceInfo').textContent!==info)$('raceInfo').textContent=info
  return
 }
 const el=interval
 if(el.hidden)el.hidden=false
 if(el.dataset.side!==side)el.dataset.side=side
 const text='对方 '+Math.round(b.otherV)+' km/h'
 if(otherSpeed.textContent!==text)otherSpeed.textContent=text
 if(gapLabel.data!==distance)gapLabel.data=distance
 const rate=closingLabel(b)
 if(rateLabel.textContent!==rate)rateLabel.textContent=rate
}
function track(a){
 const r=a.race[seat],foe=a.race[other]
 s.race={...r,enemySpeed:foe.speed,enemyMeters:foe.meters};s.foeX=foe.x
}
const missedSlots=new Map()
const mutedCards=new Map()
function updateMuted(){
 for(const [icon,slot] of missedSlots){
  const pt=game&&fieldAnchor(slot)
  icon.hidden=!pt
  if(pt)icon.style.transform='translate('+Math.round(pt.x-23)+'px,'+Math.round(pt.y-48)+'px)'
 }
 for(const [key,icon] of mutedCards){
  const p=Math.floor(key/10),i=key%10
  const pt=game&&fieldAnchor({p,i})
  if(!game){icon.remove();mutedCards.delete(key);continue}
  icon.hidden=!pt
  if(pt)icon.style.transform='translate('+Math.round(pt.x+26)+'px,'+Math.round(pt.y-12)+'px)'
 }
}
function board(g){
 s.revealed=[[],[]]
 s.disabled=new Set()
 s.active=g.active^seat
 for(let p=0;p<2;p++){
  const row=g.sides[p^seat];s.sp[p]=row.sp;s.def[p].clear()
  row.field.forEach((c,i)=>{
   const key=p*10+i
   if(c?.disabled)s.disabled.add(key)
   if(c?.disabled&&!mutedCards.has(key)){
    const icon=document.createElement('span')
    icon.className='mutedMonster'
    icon.setAttribute('aria-label','效果无效')
    $('fieldMarkers').append(icon);mutedCards.set(key,icon)
   }else if(!c?.disabled&&mutedCards.has(key)){
    mutedCards.get(key).remove();mutedCards.delete(key)
   }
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
const guide=battleGuide({fieldAnchor,declarationAnchor:slot=>s.declarationAnchor?.(slot),riderAnchor,seat,name,
 tableAnchor:()=>table?.visible?table.anchor:null})
import {createTurnBoard} from './turn-board.js'
const turnPanel=createTurnBoard(names,()=>!showPrefs.board||manual||document.hidden||msg?.stage!=='duel'||!msg.online.every(Boolean),!!clock)
const presentation=createPresentation({
 ...(clock?{now:clock.now,wait:clock.wait,later:clock.later}:{}),
 seat,names,current:(g,version)=>seq===version&&game===g,
 assets:{loadCards:prefetchCards,ensureModel,warmModels,name,codes,draw,synchro:code=>!!(db[code]?.type&8192),tuner:code=>!!(db[code]?.type&4096),level:code=>db[code]?.level,
  strike:(id,blocked)=>strike(models[id],blocked)},
 sound:{
  voice,tone,stopWave,cue:mix.supported?(...args)=>enabled&&mix.cue(...args):null,
  prepare(cue,create=false){
   if(!enabled)return
   if(create)audio??=new AudioContext()
   if(audio)preload(audio,cue).catch(()=>{})
  },
  draw(cue,lead,valid){
   if(!enabled||trackedVoice)return
   audio??=new AudioContext()
   playDraw(audio,cue,lead,valid)
  }
 },
 view:{
  turnBoard(board,g,valid,now,old){
   turnPanel.show(board,g.active,valid,now,()=>{
    for(const p of [0,1]){
     const a=p^seat
     s.sp[p]=board.to[a].sp
     display($('p'+p),names[a]+(p?(solo?' · 电脑':' · 对方'):' · 我方'),{...(old??g).sides[a],...board.to[a]})
    }
   })
  },
  damageBoard(plan,active,valid,now){
   turnPanel.show(plan,active,valid,now)
  },
  skid:skidReaction,
  paySP(p,plan,valid){paySP($('p'+p),plan,valid)},
  transfer(moves,fast){
   return zoneTransfer($('app'),moves,seat,table?.visible,preview,name,fast)
  },
  handExit(moves,old,beforeDraw){
   if(fold||!busy||!$('controls').inert||!fan.isConnected)return
   const plan=exitPlan(handFaces.map(f=>f.code),moves)
   if(!plan)return
   const flights=[]
   if(plan.exits.length){
    $('controls').classList.add('leavingHand')
    if(beforeDraw){
     $('actionNote').hidden=true
     say('回合结束 · 丢弃 '+plan.exits.length+' 张手牌')
    }
   }
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    for(const [i,{origin,to}] of plan.exits.entries()){
     const dock=zoneDock({p:seat,zone:to},seat,table?.visible)
     const flight=flyOut($('app'),handFaces[origin].canvas,dock,i,plan.exits.length)
     if(flight)flights.push(flight)
    }
   }
   const hand=moves.at(-1).hand
   syncPresentedHand(hand,false,null,0,[],plan.keep)
   if(!beforeDraw)return flights.length?Promise.all(flights):undefined
   // End-of-turn discards and the next player's draw can share one packet.
   // Update only our own paid cards; the next hand and board are not visible yet.
   const source=game
   return Promise.all(flights).then(()=>{
    if(game!==source||!busy)return
    say(names[source.active]+' · 抽牌阶段')
    updateAction(old,source)
    $('round').textContent='高速世界 '+(msg.world===2?'Ⅱ':'Ⅰ')+'　/　TURN '+source.turn
    $('phase').textContent=names[source.active]+' · 抽牌'
    const paid=moves.flatMap(m=>m.items)
    const side=old.sides[seat]
    if(!paid.every(a=>a.to===16)||side.hand.length!==hand.length+paid.length)return
    const paidGrave=side.grave.concat(paid.map(a=>a.code)),sides=old.sides.slice()
    sides[seat]={...side,hand,hand_size:hand.length,grave:paidGrave,publicHand:undefined}
    const snapshot={...old,sides,turn:source.turn}
    display($('p0'),names[seat]+' · 我方',sides[seat])
    table?.commit(snapshot)
    grave.syncDocks(snapshot)
   })
  },
  gain(moves,old,shown){
   const own=moves.filter(m=>m.p===seat)
   const hand=own.at(-1)?.hand,flights=new Map(),away=[]
   const picked=pileOrigins.get(old.prompt)
   const moving=!matchMedia('(prefers-reduced-motion: reduce)').matches
   const cards=moves.flatMap(m=>m.items.map(a=>({...a,from:m.from,p:m.p})))
   for(const [i,a] of cards.entries()){
    const {from,code}=a
    if(from.draw||!shown&&!moving)continue
    let origin=a.p===seat&&picked?.code===code?picked.rect:null
    if(from.slot!=null){
     const pt=fieldAnchor({p:from.p^seat,i:from.slot}),r=$('app').getBoundingClientRect()
     const scale=r.width/1600
     if(pt)origin={left:r.left+(pt.x-50)*scale,top:r.top+(pt.y-70)*scale,width:100*scale,height:140*scale}
    }else if(!origin&&a.p===seat){
     const dock=from.zone===16?$('graveBtn'):from.zone===32?$('banishedBtn'):null
     origin=dock?.getBoundingClientRect()
    }
    const visible=code??(from.slot!=null?old.sides[from.p]?.field[from.slot]?.code:0)
    if(!visible||!shown&&!origin?.width)continue
    const flight=publicFlight($('app'),preview(visible),name(visible),origin,shown,i,cards.length)
    if(a.p===seat&&!fold)flights.set(a.index,flight)
    else away.push(flight)
   }
   return {
    land(ms){
     if(hand&&!fold&&busy&&$('controls').inert)syncPresentedHand(hand,false,flights,ms,own.flatMap(m=>m.items))
     for(const f of away)f.leave(ms)
     for(const f of flights.values())if(!f.started)f.close()
    },
    close(){for(const f of [...flights.values(),...away])f.close()}
   }
  },
  revealTuners(e){
   const box=document.createElement('section'),cards=document.createElement('div')
   box.className='starReveal'
   const title=document.createElement('strong')
   title.textContent='流星龙　·　翻出 '+e.count+' 张调整'
   box.append(title,cards)
   e.codes.forEach((code,i)=>{
    const item=document.createElement('div')
    item.append(preview(code))
    item.className=e.adjust[i]?'tuner':'other'
    const caption=document.createElement('span')
    caption.textContent=e.adjust[i]?'调整':'非调整'
    item.append(caption);cards.append(item)
   })
   const result=document.createElement('b')
   result.textContent=e.count?'本战斗阶段可攻击 '+e.count+' 次':'本回合无法攻击'
   box.append(result);$('app').append(box)
   return ()=>box.remove()
  },
  battle:guide.play,say,info,
  announce(c,label,level,delay,duration,previous,sync,slot){
   announce(c,label,level,delay,duration,previous,sync,{...slot,
    audio:()=>enabled?audio:null,
    valid:()=>s.fields[slot.p]?.[slot.i]===codes.indexOf(c.code),
    project(){
     const points=aimPoints().filter(a=>a.i>=0&&a.i<5)
     if(!table?.visible)return {points}
     return {table:true,points:points.map(a=>({...a,...table.anchor(a)}))}
    }})
  },
  showCards:scene=>showCards(scene,draw),
  lock(value){
   // Never expose an obsolete choice or auto-pass between two queued boards.
   if(!value&&delivery.waiting)return
   busy=value
   if(!value){
    if(activation&&!game?.links?.length&&!game?.summoning){
     activation=null
     ui.show()
    }
    guide.unlock(game)
   }
   diag.record(value?'presentation-start':'presentation-end',seq)
   render()
  },
  failed(error){
   diag.failure?.(error);diag.record('presentation-error',seq)
   if(watching)parent.movieError?.(window,'本步演出中断，请检查诊断包')
   console.error('演出中断',error)
   say('演出已中断，请核对场面。若无法操作请点重开')
  },
  detail(link,depth){
   activation=link&&(depth>1||link.zone===8||db[link.code]?.type&6)?link.code:null
   clearTimeout(leaveTimer)
   ui.show(activation)
  },
  chain: (...args)=>timing.chain(...args),
  lateResponse(){
   const notice=document.createElement('div')
   notice.className='timingMiss lateResponse'
   notice.setAttribute('role','status')
   const title=document.createElement('strong')
   title.textContent='流星龙 · 无法响应激流葬'
   notice.append(title,'必须在激流葬发动时直接连锁，流星龙登场时已在结算')
   $('linkStage').parentElement.append(notice)
   setTimeout(()=>notice.remove(),2100)
  },
  missed(step){
   const notice=document.createElement('div')
   notice.className='timingMiss'
   notice.setAttribute('role','status')
   const title=document.createElement('strong')
   const lost=step.missedEffects
   const same=lost.every(x=>x.code===lost[0].code)
   title.textContent='◷ '+(same?name(lost[0].code)+(lost.length>1?' ×'+lost.length:''):lost.length+' 张卡')+' · 错过发动时点'
   const slots=lost.filter(x=>x.zone===4)
   if(slots.length>1){
    const places=document.createElement('div')
    places.className='missSlots'
    for(const x of slots){
     const slot=(x.p===seat?'我方':'对方')+' · '+lane(x.i)
     const tag=document.createElement('span')
     tag.textContent=slot
     places.append(tag)
     const icon=document.createElement('span')
     icon.className='missClock'
     icon.textContent='◷'
     icon.setAttribute('aria-label',slot+' '+name(x.code)+' 错过发动时点')
     $('fieldMarkers').append(icon)
     missedSlots.set(icon,{p:x.p^seat,i:x.i})
     setTimeout(()=>{missedSlots.delete(icon);icon.remove()},2100)
    }
    notice.append(places)
    updateMuted()
   }
   notice.prepend(title)
   notice.append(step.stack?'仍需结算'+(' ①②③④⑤⑥⑦⑧⑨⑩'[step.link]||step.link)+name(step.stack.at(-1).code):'后续处理结束时，已错过发动时点')
   $('linkStage').parentElement.append(notice)
   tone(340)
   setTimeout(()=>notice.remove(),2100)
  },
  shield(p,i){
   const point=fieldAnchor({p,i})
   if(!point)return
   const wave=document.createElement('div')
   wave.className='mirrorWave'
   wave.style.left=point.x+'px';wave.style.top=(point.y+65)+'px'
   $('app').append(wave)
   wave.onanimationend=()=>wave.remove()
  },
  cost(g){header(g)},
  drawHand(hand){
   if(busy&&!fold&&$('controls').inert)syncPresentedHand(hand,true)
  },
  commit(g){board(g)},
  settle(g,previous){
   if(previous&&busy&&!fold&&$('controls').inert)syncPresentedHand(g.sides[seat].hand)
   visibleBoard=g;header(g);table?.commit(g)
   if(hasMovement(g))grave.syncDocks(g)
   grave.refresh()
   if(g===game&&hasMovement(game)){
    ui.update(game)
    if(!game.frames?.length&&!game.events.some(e=>e.onSummon))updateAction(previous,game)
   }
  },
  trigger(code,old,g){ui.show(code);updateAction(old,g)},
  hit(p,owner,side){
   const b=$('impact');b.style.setProperty('--hit',p?'#77eeff99':'#ff5d5599');b.className='';void b.offsetWidth;b.className='hit'
   display($('p'+p),names[owner]+(p?(solo?' · 电脑':' · 对方'):' · 我方'),side)
  }
 }
})
function header(state=game){
 if(busy&&state&&msg.world===2)picks.world(state,false)
 for(let p=0;p<2;p++){
  const a=seat^p,d=state?.sides[a]
  display($('p'+p),names[a]+(p?(solo?' · 电脑':' · 对方'):' · 我方'),d)
 }
 $('round').textContent='高速世界 '+(msg.world===2?'Ⅱ':'Ⅰ')+'　/　'+(state?'TURN '+state.turn:solo?'CPU':'LOCAL 02')
 $('phase').textContent=state?names[state.active]+' · '+({1:'抽牌',2:'准备',4:'主要 Ⅰ',8:'战斗开始',16:'战斗',32:'伤害',64:'计算',128:'战斗结束',256:'主要 Ⅱ',512:'结束'}[state.phase]||'结算'):msg.stage==='wait'?'等待起跑':'争夺先攻'
}
let inspected=null,visibleBoard=null,activation=null
function focusCode(){
 return inspected??game.sides[seat].hand[selected]
}
let leaveTimer
function leaveCard(){
 clearTimeout(leaveTimer)
 leaveTimer=setTimeout(()=>{if(!busy&&game&&!$('large').matches(':hover'))info()},360)
}
function info(code){
 clearTimeout(leaveTimer)
 ui.show(code??activation)
 $('info').innerHTML='<b>驾驶辅助</b><br>'+shortcut('KeyW')+' 加速 · '+shortcut('KeyS')+' 刹车 · '+shortcut('KeyA')+' / '+shortcut('KeyD')+' 转向<br>松开自动驾驶 · '+shortcut('Space')+'收起手牌'
}
function clearCardFocus(){
 selected=-1;inspected=null;clearTimeout(leaveTimer)
 $('hand').querySelector('.card.on')?.classList.remove('on')
}
const ui=interaction({seat,names,detail:()=>activation,card:preview,lookup:code=>db[code],clear:clearCardFocus,pick:pickField,fieldAnchor,inspect({p,i},event){
 if(!game||busy||connection.pending)return
 if(picks.hit(p,i))return
 const c=game.sides[p^seat].field[i]
 if(!c)return
 if(fold){fold=false;render()}
 const code=c.code
 inspected=code;selected=-1
 $('hand').querySelector('.on')?.classList.remove('on')
 info(code)
 if(c.disabled)ui.show(code,c)
 const q=game.prompt
 const choices=[]
 if(q?.trigger&&i<5&&p===0){
  const ids=q.rows.flatMap((r,j)=>!r.enemy&&r.zone===4&&r.slot===i?[j]:[])
  if(ids.length===1)return choose(q,ids[0])
 }
 if(q)q.rows.forEach((r,j)=>{
  if(r.zone!==(i<5?4:8)||r.enemy!==!!p||r.slot!==i%5)return
  choices.push([timing.action(q,r),()=>choose(q,j)])
 })
 if(choices.length&&q?.multi&&validSum(q.multi,[...multi]))choices.push(['确定选择',()=>answer([...multi])])
 const point=event?.currentTarget===$('world')?stagePoint(pointerNDC(event,$('world').getBoundingClientRect())):null
 ui.menu(event?.currentTarget?.closest?.('.tableCard')||{p,i,point},name(code),choices)
}})
// These two permanent field cards never enter a player's hand or deck.
for(const [id,world] of [['w1',1],['w2',2],['round',null]]){
 const el=$(id)
 el.onmouseenter=()=>{
  if(!msg||busy||!['wait','duel'].includes(msg.stage))return
  ui.show(511600372+(world??msg.world))
 }
 el.onmouseleave=()=>{
  if($('large').classList.contains('worldCard'))ui.show(game?focusCode():undefined)
 }
}
const picks=selectionUI({seat,preferTable:()=>table?.active,forecastChoice,choose,answer,info,name,card:preview,lookup:id=>db[id],multi,refresh:render,valid:()=>validSum(game.prompt.multi,[...multi])})
const aim=fieldAim({get:()=>({live:picks.live,g:game,q:game?.prompt,seq,canRespond:!busy&&!connection.pending&&msg?.stage==='duel'&&msg.online.every(Boolean),enabled:!!game&&!table?.visible&&!busy&&!fold&&!connection.pending&&msg?.stage==='duel'&&msg.online.every(Boolean)&&(!$('controls').dataset.pick||!!picks.live)&&!grave.visible()&&$('modal').hidden&&$('log').hidden&&!$('settings').open}),
 send,answer,seat,points:aimPoints,pick:pickField,highlight:highlightField,
 inspect:ui.fieldClick,close:ui.hideMenu,info:(code,state)=>{
  clearTimeout(leaveTimer)
  ui.show(code??activation,state)
 },leave:leaveCard,name})
function answer(index,automatic=false){
 if(busy||connection.pending||!game?.prompt||!msg.online.every(Boolean))return
 if(!automatic){grave.close();ui.hideMenu();window.clearDrive()}
 if(!connection.submit(seq,index))return
 aim.cancel()
 picks.dismiss(table?.visible)
 $('slots').hidden=true
 displayControls(true)
 return true
}
// Preserve the last presented hand, never the next server hand, while waiting.
function displayControls(pending,arriving=false){
 const controls=$('controls'),locked=busy||pending
 if(locked)table?.suspend()
 const visible=!!game&&!fold&&msg.stage==='duel'&&msg.online.every(Boolean)
 const keep=visible&&locked&&handFaces.length>0&&(hasMovement(game)||table?.visible||pending||arriving||game.prompt?.kind==='SELECT_PLACE'||game.links?.length||
  game.events.some(e=>['draw','chain','solving','resolve','reveal'].includes(e.kind))||
  handOrigins(game.sides[seat].hand).includes(-1))
 controls.hidden=!visible||!!(locked&&!keep)
 controls.inert=!!locked
 controls.classList.toggle('handOnly',!!keep)
 if(!locked)controls.classList.remove('leavingHand')
}
// An unselected card previews adding it, a selected card reflects the current set only.
function comboKey(q,i){
 const ids=[...multi]
 if(!multi.has(i))ids.push(i)
 return ids.length<=q.multi.max?ids.join(','):null
}
function forecastChoice(q,i){
 if(!q?.multi||q.multi.sum||q.kind!=='SELECT_CARD'||game.links.length<2||q.rows[i]?.zone!==16)return
 const key=comboKey(q,i)
 if(!key)return
 const choice=key.split(',').map(Number)
 if(choice.length<q.multi.min)return
 q.forecasts??=new Map()
 if(!q.forecasts.has(key)){
  q.forecasts.set(key,new Map())
  if(!send('timingChoice',{seq,choice}))q.forecasts.delete(key)
 }
 q.rows[i].missed=q.forecasts.get(key)?.get(i)
}
const pileOrigins=new WeakMap()
function choose(q,i,origin){
 if(q!==game?.prompt||busy||connection.pending||!msg.online.every(Boolean))return
 if(origin?.getBoundingClientRect&&(!q.multi||q.multi.max===1))pileOrigins.set(q,{code:q.rows[i].code,rect:origin.getBoundingClientRect()})
 if(q.kind==='SELECT_CHAIN'&&!q.trigger&&q.rows[i]?.code===50091196)return extra.preview(i)
 if(!q.multi||i>=q.multi.count)return answer(i)
 if(multi.has(i))multi.delete(i);else if(multi.size<q.multi.max)multi.add(i)
 if(q.multi.max===1&&multi.size===1)return answer([...multi])
 if(q.forecasts)for(const [j,r] of q.rows.entries())r.missed=q.forecasts.get(comboKey(q,j))?.get(j)
 for(const j of multi)forecastChoice(q,j)
 if(!picks.updateHand(q,i))render()
}
let requestedSlot=null
const drag=handDrag({card,seat,onSlot:(q,index,slot)=>{
 if(choose(q,index))requestedSlot={seq,slot}
},riderAnchor,aimPoints,choose,info,ui,
 current:()=>!busy&&!fold&&!connection.pending&&msg?.online.every(Boolean)&&$('modal').hidden&&$('log').hidden&&!grave.visible()&&!$('settings').open?game?.prompt:null})
// Keep the preview alive while crossing the gap to its scrollable text.
// Inspection during a locked animation is read-only. Use the last
// presented board, never the pending result or a private opponent card.
$('world').addEventListener('pointermove',e=>{
 if(!busy||!activation||!visibleBoard||table?.visible)return
 const {x,y}=pointerNDC(e,$('world').getBoundingClientRect())
 const hit=pickField(x,y)
 const c=hit&&visibleBoard.sides[hit.p^seat].field[hit.i]
 if(c?.code&&(!hit.p||c.position&5))ui.show(c.code,c)
 else ui.show(activation)
})
$('large').onmouseenter=()=>clearTimeout(leaveTimer)
$('large').onmouseleave=()=>{if(game&&(!busy||activation))info()}
$('app').addEventListener('mouseleave',e=>{
 if(e.target.matches('.extraCard,.pickTile,.opponentCard,.matCard,.candidate,#entries .inspect'))leaveCard()
},true)
const extra=extraDeck({get:()=>({links:game?.links,q:game?.prompt,me:game?.sides[seat],seq,quick,db,online:msg?.online.every(Boolean)}),send,answer,refresh:()=>{clearCardFocus();render()},drag,info:code=>code?info(code):leaveCard(),name,card:preview})
const fan=document.createElement('div'),strip=document.createElement('div')
fan.className='handFan'
function pageHand(delta,label){
 const b=document.createElement('button')
 b.className='handPage'
 b.setAttribute('aria-label',label);b.textContent=delta<0?'‹':'›'
 b.onclick=()=>{ui.hideMenu();strip.scrollBy({left:delta*Math.max(112,strip.clientWidth-115),behavior:'smooth'})}
 return b
}
const prevHand=pageHand(-1,'前面的手牌'),nextHand=pageHand(1,'后面的手牌')
fan.append(prevHand,strip,nextHand)
function updatePages(){
 const overflow=strip.scrollWidth-strip.clientWidth
 fan.classList.toggle('paged',overflow>1)
 fan.classList.toggle('stacked',strip.children.length*110>strip.clientWidth)
 prevHand.disabled=strip.scrollLeft<=1
 nextHand.disabled=strip.scrollLeft>=overflow-1
}
new ResizeObserver(updatePages).observe(fan)
strip.onscroll=updatePages
strip.className='handStrip'
strip.onwheel=e=>{
 if(strip.scrollWidth<=strip.clientWidth)return
 ui.hideMenu()
 e.preventDefault();e.stopPropagation()
 strip.scrollLeft+=(e.deltaY||e.deltaX)*(e.deltaMode===1?36:1)
}
const handFaces=[]
let table
// Match each copy once. A cost can shift every later slot, even for duplicate cards.
function handOrigins(hand,incoming=[]){
 const remaining=handFaces.map(f=>f.code)
 return hand.map((code,index)=>{
  if(incoming.some(a=>a.index===index&&a.code===code))return -1
  const i=remaining.indexOf(code)
  if(i>=0)remaining[i]=null
  return i
 })
}
function syncPresentedHand(hand,draw=false,flights=null,travel=0,incoming=[],keep=null){
 if(!incoming.length&&hand.length===handFaces.length&&hand.every((code,i)=>handFaces[i].code===code))return
 const count=handFaces.length
 if(draw&&(hand.length<=count||!handFaces.every((f,i)=>f.code===hand[i])))return
 if(!fan.isConnected){
  if(count||!hand.length)return
  strip.replaceChildren()
  $('hand').append(fan)
 }
 const animate=busy&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const old=Array.from(strip.children)
 const origins=animate?old.map(b=>b.getBoundingClientRect().left):[]
 const left=strip.scrollLeft
 const previous=handFaces.slice(),indices=keep??handOrigins(hand,incoming),added=[]
 const cards=hand.map((code,i)=>{
  const j=indices[i]
  if(j>=0){
   handFaces[i]=previous[j]
   return old[j]
  }
  const b=document.createElement('button'),caption=document.createElement('small')
  b.className='card';caption.textContent=name(code)
  handFaces[i]={code,canvas:card(code)}
  b.append(handFaces[i].canvas,caption)
  added.push(i)
  return b
 })
 handFaces.length=hand.length
 strip.replaceChildren(...cards)
 strip.style.setProperty('--steps',Math.max(1,hand.length-1))
 if(busy)displayControls(false,added.length>0)
 updatePages()
 strip.scrollLeft=added.length?strip.scrollWidth:left
 if(!animate||$('controls').hidden)return
 const scale=$('app').getBoundingClientRect().width/1600
 const ease='cubic-bezier(.2,.74,.26,1)'
 cards.forEach((b,i)=>{
  const j=indices[i]
  if(j<0)return
  const dx=(origins[j]-b.getBoundingClientRect().left)/scale
  if(Math.abs(dx)>.5)handFaces[i].motion=b.animate([{translate:dx+'px 0'},{translate:'0 0'}],{duration:330,easing:ease})
 })
 const stagger=Math.min(125,300/Math.max(1,added.length-1))
 added.forEach((index,i)=>{
  const flight=flights?.get(index)
  if(flight){
   flight.land(handFaces[index].canvas.getBoundingClientRect(),travel)
   handFaces[index].motion=cards[index].animate([{opacity:0},{opacity:1}],{duration:85,delay:travel-85,fill:'backwards'})
   return
  }
  handFaces[index].motion=cards[index].animate([
   {opacity:0,translate:'38px -65px',rotate:'9deg',scale:'.8'},
   {opacity:1,translate:'5px -43px',rotate:'-2deg',scale:'1.03',offset:.46},
   {opacity:1,translate:'0 0',rotate:'0deg',scale:'1'}
  ],{duration:540,delay:stagger*i,fill:'backwards',easing:'ease-in-out'})
 })
}
function render(){
 try{return renderMain()}finally{
  table?.paint()
  syncHand.invalidate()
  if(!busy)syncHand.update(null)
 }
}
function renderMain(){
 drag.cancel();extra.reset()
 picks.reset(!busy&&!fold&&!connection.pending&&msg?.stage==='duel'&&msg.online.every(Boolean)?extra.prompt||game?.prompt:null)
 ui.hideMenu();grave.refresh()
 $('controls').classList.remove('asking','fieldResponse')
 timing.paint()
 $('ops').classList.remove('decision','commands')
 if(!msg)return
 $('slots').hidden=true
 syncPreferences()
 const {stage,online,ready,world,reset}=msg
 const waitRoom=stage==='wait',q=game?.prompt
 // Keep the chain inspectable during responses. A resolving choice owns the screen
 // until presentation resumes, including the round trip after confirmation.
 $('controls').classList.toggle('chainChoice',!!(!busy&&q&&game.links?.length&&
  (q.kind!=='SELECT_CHAIN'||q.forced||q.trigger||game.links.some(l=>l.done))))
 $('app').dataset.phase=s.phase

 $('tools').hidden=stage==='count'&&!$('retryRender')
 $('tools').classList.toggle('lobby',waitRoom)
 $('start').hidden=!waitRoom;$('race').hidden=!['race','count'].includes(stage)
 $('reset').textContent=reset[seat]?'等待重开':reset[other]?'同意重开':'重开'
 $('auto').hidden=!game
 $('auto').textContent=manual?'手动驾驶 · 松开自动':fold?'展开手牌':'收起手牌 · 驾驶'
 displayControls(connection.pending)
 $('foe').replaceChildren()
 picks.world(stage==='duel'&&world===2?(busy?visibleBoard:game):null,!$('controls').hidden&&!busy&&!connection.pending)
 if(!busy)header()
 if(stage==='error'){say(msg.notice);return}
 if(!online[seat]){say(connection.disconnectHint());return}
 if(waitRoom){
  header()
  say(connection.lobbyHint(msg))
  for(const w of [1,2]){
   $('w'+w).className=w===world?'on':''
   $('w'+w).setAttribute('aria-pressed',String(w===world))
   $('w'+w).disabled=!!seat&&!solo
   $('w'+w).onclick=()=>send('configure',{world:w})
  }
  if(enabled&&audio)preload(audio,'start'+world).catch(()=>{})
  kits.lock(ready[seat],world,tracks.room,online)
  $('go').textContent=ready[seat]?'取消准备':'准备起跑'
  return
 }
 if(!online.every(Boolean)){say('对手掉线 · 等待重连，可点重开释放座位');return}
 if(busy&&game&&!game.handMoves?.length&&game.events.some(e=>e.kind==='chain')&&!game.events.some(e=>e.kind==='draw')){
  const remaining=[...game.sides[seat].hand]
  const held=handFaces.map(f=>f.code).filter(code=>{
   const index=remaining.indexOf(code)
   if(index<0)return false
   remaining.splice(index,1);return true
  })
  if(held.length<handFaces.length)syncPresentedHand(held)
 }
 if(busy||connection.pending)return
 if(!game)return
 if(watching){
  if(!fan.isConnected)$('hand').append(fan)
  syncPresentedHand(game.sides[seat].hand)
  say(game.winner!=null?(game.winner===2?'平局':names[game.winner]+' 获胜'):'录像回放 · '+names[game.active]+'的回合')
  return
 }
 if(stage==='end'){say((game.winner===2?'平局':game.winner===seat?'决斗胜利':'决斗落败')+(solo?' · 点击重开再战':' · 双方点击重开再战'));return}
 if(timing.auto(seq))return
 const declare=game.events.find(e=>e.kind==='declare'&&e.p===seat)
 const auto=game.events.find(e=>e.onSummon)
 const tip=auto?name(auto.code)+' · 登场效果自动发动　':declare?names[declare.p]+(declare.redirect?' 调整目标 ':' 攻击 ')+(declare.j<0?'骑手':name(game.sides[1-declare.p].field[declare.j]?.code))+' · ':game.events.some(e=>e.kind==='chain'&&e.p===seat)?'连锁 · '+name(game.events.filter(e=>e.kind==='chain').at(-1).code)+'　':''
 if(connection.rejected&&q)say('回答未确认，请重新选择 · '+q.title)
 else say(tip+(q?q.kind==='SELECT_CHAIN'?'请选择响应卡片，或不发动':q.kind==='SELECT_IDLECMD'?'请选择操作':q.title:'等待'+names[game.actor]+'操作')+(fold?'　'+shortcut('Space')+'展开':''))
 if(fold&&q)say('等待选择 · '+shortcut('Space')+'展开手牌')
 const foe=game.sides[other]
 $('foe').innerHTML=foe.field.slice(0,5).map((c,i)=>c?'<div>'+name(c.code)+(c.code?' ★'+(c.level??db[c.code]?.level):'')+'　'+(!c.code?'未公开':c.position&12?'守 '+c.defense:'攻 '+c.attack)+'</div>':'').join('')
 const scroll=$('ops').prompt===q?$('ops').querySelector('.actionList')?.scrollTop:0
 delete $('ops').dataset.triggerSlot
 $('ops').prompt=q
 if(!connection.rejected&&q?.kind==='SELECT_PLACE'&&!q.multi){
  const preferred=requestedSlot?.seq===seq-1?requestedSlot.slot:null
  requestedSlot=null
  for(const n of [preferred,0,1,4,2,3]){
   if(n==null)continue
   const i=q.rows.findIndex(r=>r.place===n)
   if(i>=0)return answer(i)
  }
 }
 if(q&&quick&&!connection.rejected){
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

 }
 const handLeft=handFaces.length===game.sides[seat].hand.length?strip.scrollLeft:0
 $('hand').replaceChildren();$('ops').replaceChildren()
 const hand=game.sides[seat].hand
 handFaces.length=hand.length
 const idle=q?.kind==='SELECT_IDLECMD'
 info(focusCode())
 hand.forEach((code,i)=>{
  const legal=q?.rows.some(r=>r.hand===i)
  const b=btn('hand','',event=>{
   const actions=(q?.rows??[]).flatMap((r,j)=>r.hand===i?[[timing.action(q,r),()=>choose(q,j)]]:[])
   if((q?.multi||q?.kind==='SELECT_CARD'||q?.kind==='SELECT_UNSELECT_CARD')&&actions.length===1)return actions[0][1]()
   inspected=null;selected=selected===i?-1:i;render()
   if(selected===i&&actions.length)ui.menu(strip.children[i],name(code),actions)
  },'card'+(selected===i?' on':'')+(legal?' legal':''))
  if(legal&&idle)drag.bind(b,q,i,code,db[code],game.sides[seat])
  if(handFaces[i]?.code!==code)handFaces[i]={code,canvas:card(code)}
  // Unlock rebuilds interactive buttons. Continue the same animation without delaying input.
  const motion=handFaces[i].motion
  if(motion?.playState==='running')motion.effect.target=b
  else delete handFaces[i].motion
  b.style.setProperty('--tilt',Math.max(-6,Math.min(6,(i-(hand.length-1)/2)*2))+'deg')
  b.append(handFaces[i].canvas);b.setAttribute('aria-label',name(code));
  const caption=document.createElement('small');caption.textContent=name(code);b.append(caption)
  bindHandHover(b,()=>info(code),leaveCard)
 })
 if(hand.length){
  strip.replaceChildren(...$('hand').children)
  strip.style.setProperty('--steps',Math.max(1,hand.length-1))
  $('hand').append(fan)
 }
 if(extra.paint()){if(extra.prompt)picks.prompt(extra.prompt,game);return}
 const graveActions=grave.paint(q)
 if(hand.length){
  fan.classList.remove('paged')
  updatePages()
  strip.scrollLeft=handLeft
  updatePages()
 }
 if(!q){$('ops').innerHTML='<b>对手操作中</b><br>出现响应机会时自动接管驾驶。';return}

 if(picks.prompt(q,game))return
 if(timing.prompt(q)){
  if(q.trigger||['SELECT_CHAIN','SELECT_EFFECTYN'].includes(q.kind)&&q.rows.some(r=>[4,8].includes(r.zone)&&r.slot<5)&&q.rows.every(r=>!r.zone||[4,8].includes(r.zone)))$('controls').classList.add('fieldResponse')
  return
 }
 const decision=!idle&&q.kind!=='SELECT_BATTLECMD'
 const box=$('ops')
 box.classList.add(decision?'decision':'commands')
 const title=document.createElement('b'),list=document.createElement('div'),bar=document.createElement('div')
 title.textContent=idle?'主要阶段':(decision?'请选择　':'')+q.title
 title.setAttribute('role','status')
 list.className='actionList';bar.className='actionBar'
 box.append(title,list,bar)
 if(q.kind==='ANNOUNCE_CARD'&&q.rows.length>60){
  const input=document.createElement('input')
  input.type='search';input.placeholder='输入卡名或卡号';input.setAttribute('aria-label',input.placeholder)
  title.append(' ',input)
  const search=()=>{
   const key=input.value.trim().toLowerCase()
   list.replaceChildren()
   q.rows.forEach((r,i)=>{
    if(list.childElementCount>=60||!r.label.toLowerCase().includes(key))return
    list.append(btn('ops',r.label,()=>choose(q,i)))
   })
   if(!list.childElementCount)list.textContent='没有匹配的卡片'
   list.scrollTop=0
  }
  input.oninput=search;search()
  return
 }
 if(q.blocked){
  const lock=document.createElement('button')
  lock.disabled=true;lock.className='attackLock';lock.textContent='无法攻击'
  const why=document.createElement('small');why.textContent=q.blocked
  lock.append(why);list.append(lock)
 }
 q.rows.forEach((r,i)=>{
  if(graveActions.has(i))return
  if(!decision&&r.hand!=null||idle&&r.code===511600374)return
  if(idle&&r.zone===64&&r.label.startsWith('同调'))return
  const status=r.progress
  const label=status?(r.direct?'直接攻击':status.used?'再攻击':'攻击')+' · '+name(r.code):r.direct?'直接攻击 · '+name(r.code):actionLabel(r)
  const fixed=/^(战斗阶段|主要阶段|结束回合|确认素材|取消$)/.test(label)
  const b=btn('ops',(multi.has(i)?'✓ ':'')+label,()=>choose(q,i),multi.has(i)?'on':/战斗阶段|^同调|确认素材/.test(label)?'main':'')
  if([4,8].includes(r.zone)&&!r.enemy&&!status&&r.slot<5&&game.sides[seat].field[r.slot+(r.zone===8?5:0)]?.code)b.classList.add('fieldCommand')
  if(q.kind==='SELECT_BATTLECMD'&&r.label.startsWith('攻击 '))b.classList.add('attackChoice')
  if(status){
   const tag=document.createElement('span');tag.className='attempts'
   tag.textContent=status.total>status.used?'余 '+(status.total-status.used)+' 次':status.mode?'逐只攻击':'可再攻击'
   b.append(tag)
  }
  if(r.code){b.onmouseenter=()=>info(r.code);b.onmouseleave=leaveCard}
  if(q.multi&&i<q.multi.count)b.setAttribute('aria-pressed',String(multi.has(i)))
  if(fixed)bar.append(b)
  else list.append(b)
 })
 if(q.multi){
  const confirm=btn('ops',q.multi.sum?'确认素材 · 已选 '+multi.size+' 张':'确认选择　'+multi.size+' / '+q.multi.max,()=>answer([...multi]),'main')
  confirm.disabled=!validSum(q.multi,[...multi])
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
$('help').onclick=()=>panel('本地双人 · 骑乘决斗','<p>单人可选场地，双人由左侧玩家选择场地，两人各点准备。倒计时后按住加速，率先通过黑白格先攻线的一方先攻。双屏分别使用 P1 和 P2 的驾驶键，可在设置中的「操作」页查看或修改。随时按住驾驶键接管，松开自动驾驶。过线后，SPC、过弯线路、油门和受击会改变车距。追近后可借尾流超车，顺位不改变回合。<br><br>快捷模式　点手牌，在牌旁选择召唤、盖放或发动。有多种操作时点选其一。点场上怪兽或盖卡即可操作。召唤为表侧攻击，守备召唤为表侧守备。可将手牌拖到相应动作上松手。玩家可放弃复活。点额外卡组选择同调怪兽，快捷模式下唯一素材自动确认，有多组时自行选。先攻可以再盖放攻击无力化。<br><br>从第二回合起，双方每个准备阶段各 +1 SPC，上限 12。发动非高速魔法卡时，发动者受到2000点伤害。盖放或仅发动已表侧魔法的效果不受此伤害。Ⅰ每次受伤每满千扣 1 点。Ⅱ支付 4 展示全部高速魔法，每张造成 800 伤害，7 抽 1 张，10 破坏 1 张。<br>双方各有 40 张测试预组。每局双方重新洗牌。双方点重开重新比赛。</p>')

import {recordPreferences} from './record-preferences.js'
import {shortcutPage} from './shortcut-page.js'
import {command,releaseCode,shortcut,pedalHint} from './shortcuts.js'
import {settingsUI} from './settings-ui.js'
const settings=$('settings')
function syncPreferences(){
 const note=looks.environment===3?'':'开启环境与战斗光照后可调整气流线和尾迹'
 if($('lightNote').textContent!==note)$('lightNote').textContent=note
 for(const [id,value,label] of [['airflow',looks.environment===3&&looks.airflow,'气流线'],['trail',looks.environment>=2&&looks.trail,'速度尾迹'],['customLook',looks.custom,'专属材质'],['entryFollow',showPrefs.follow,'登场跟拍'],['showBoard',showPrefs.board,'报幕板'],['impactLight',showPrefs.impact,'命中冲击光'],['quick',quick,'快捷出牌'],['sound',enabled,'语音与音效']]){
  const button=$(id)
  if(id==='airflow'||id==='trail')button.disabled=id==='trail'?looks.environment<2:looks.environment!==3
  button.setAttribute('aria-label',label)
  button.setAttribute('aria-checked',String(value))
  button.textContent=value?'开':'关'
 }
}
function saveLook(){
 try{localStorage.ridingLooks=JSON.stringify(looks)}catch{say('偏好仅本次生效')}
}
for(const id of ['look','environment']){
 $(id).value=String(looks[id])
 $(id).onchange=()=>{looks[id]=Number($(id).value);saveLook();syncPreferences()}
}
for(const id of ['airflow','trail'])$(id).onclick=()=>{looks[id]=!looks[id];saveLook();syncPreferences()}
$('customLook').onclick=()=>{looks.custom=!looks.custom;saveLook();syncPreferences()}
$('showTempo').value=showPrefs.mode
$('showTempo').onchange=()=>{
 s.tempo=showPrefs.mode=$('showTempo').value
 try{localStorage.ridingTempo=s.tempo}catch{say('偏好仅本次生效')}
}
if($('battleShake')){
 $('battleShake').value=showPrefs.shake
 $('battleShake').onchange=()=>{
  s.shake=showPrefs.shake=+$('battleShake').value
  try{localStorage.ridingShake=s.shake}catch{say('偏好仅本次生效')}
 }
 $('impactLight').onclick=()=>{
  s.impactLight=showPrefs.impact=!showPrefs.impact
  try{localStorage.ridingImpact=s.impactLight?'on':'off'}catch{say('偏好仅本次生效')}
  syncPreferences()
 }
}
$('showBoard').onclick=()=>{
 showPrefs.board=!showPrefs.board
 if(!showPrefs.board)turnPanel.dismiss()
 try{localStorage.ridingBoard=showPrefs.board?'on':'off'}catch{say('偏好仅本次生效')}
 syncPreferences()
}
$('entryFollow').onclick=()=>{
 s.followEntry=showPrefs.follow=!showPrefs.follow
 try{localStorage.ridingEntryFollow=s.followEntry?'on':'off'}catch{say('偏好仅本次生效')}
 syncPreferences()
}
$('quick').onclick=()=>{quick=!quick;try{localStorage.ridingQuick=quick?'on':'off'}catch{say('偏好仅本次生效')}syncPreferences()}
const tracks=trackPicker({$,seat,solo,setTrack,send,say,getStage:()=>msg?.stage})
const refreshSettings=settingsUI(settings)
shortcutPage(settings)
recordPreferences(settings)
$('settingsOpen').onclick=()=>{window.clearDrive();ui.hideMenu();refreshSettings();settings.showModal()}
$('settingsClose').onclick=()=>settings.close()
settings.onclick=e=>{
 if(e.target!==settings)return
 const r=settings.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)settings.close()
}
settings.onclose=()=>$('settingsOpen').blur()

const grave=graveUI({seat,card,choose,menu:ui.menu,hover:code=>code?info(code):leaveCard(),get:()=>({game:game&&busy&&visibleBoard||game,db,busy:busy||connection.pending,multi,online:msg?.online.every(Boolean)}),clear:()=>{clearCardFocus();ui.hideMenu();window.clearDrive()}})
table=duelTable({seat,names,media:LOBBY_MEDIA,selection:picks.cockpit,ui,grave,extra,card:preview,name,info,leave:leaveCard,clear:clearCardFocus,
 get:()=>({game,world:msg?.world,online:!watching&&msg?.stage==='duel'&&msg.online.every(Boolean),busy:busy||connection.pending,fold})})
import {musicControl} from './music.js'
const timing=cockpit({seat,fieldAnchor:slot=>slot.box?s.declarationAnchor?.(slot):fieldAnchor(slot),grave,choose,send:answer,name,show:info,card:preview,get:()=>({g:game,db,multi,valid:()=>validSum(game.prompt.multi,[...multi]),ready:!busy&&!connection.pending&&msg?.stage==='duel'&&msg.online.every(Boolean),rejected:connection.rejected})})
const startMusic=musicControl($('music'),mix.setVolume,soundKey)
$('go').onclick=async()=>{
 if(!msg?.online[seat]||msg.stage!=='wait'||readyAttempt||$('go').disabled)return
 const {world,online}=msg,hash=tracks.hash,ready=msg.ready[seat]
 mix.reset()
 if(!ready)startMusic(true)
 // One request through the server acknowledgement, including a muted seat.
 const request=readyAttempt={world,hash,ready,seq:msg.seq}
 $('go').disabled=true
 if(enabled&&!ready){
  try{
   audio??=new AudioContext()
   // Unlock on the gesture. Only the bounded countdown cue is on the ready path.
   audio.resume().catch(()=>{})
   const intro=preload(audio,'start'+world)
   mix.prepare(audio)?.catch(()=>{})
   for(const key of typeof PACK_VOICE==="undefined"?[]:PACK_VOICE.bump)preload(audio,key).catch(()=>{})
   await intro
  }catch{if(readyAttempt===request)say('开场音频不可用，继续起跑')}
 }
 if(readyAttempt!==request)return
 if(online[seat]&&msg.online[seat]&&msg.stage==='wait'&&msg.seq===request.seq&&msg.world===world&&tracks.hash===hash&&msg.ready[seat]===ready){
  try{if(send('ready',ready?{}:{...kits.options(),trackHash:hash}))return}
  catch(e){say(e.message)}
 }
 readyAttempt=null
 if(online[seat]&&msg.online[seat]&&tracks.hash)$('go').disabled=false
}
syncPreferences()
$('reset').onclick=()=>{$('modal').hidden=true;send('reset')}
$('sound').onclick=()=>{enabled=!enabled;try{localStorage.setItem(soundKey,enabled?'on':'off')}catch{say('声音设置仅本次生效')}mix.mute(!enabled);if(!enabled){presentation.cancelWave();silence()}else{audio??=new AudioContext();audio.resume();mix.prepare(audio)};syncPreferences();tone()}
$('auto').onclick=()=>{manual=false;fold=!fold;window.clearDrive();render()}
const arrows={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'}
function transmit(){
 if(watching)return
 const gas=keys.has('KeyW'),brake=keys.has('KeyS'),steer=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))
 manual=!!game&&keys.size>0
 if(manual)turnPanel.dismiss()
 if(game)$('auto').textContent=manual?'手动驾驶 · 松开自动':fold?'展开手牌':'收起手牌 · 驾驶'
 // Carry held controls through the server tick that opens the duel.
 send('keys',{gas,brake,steer,manual:keys.size>0})
}
window.driveKey=(key,down)=>{
 const k=arrows[key]||key
 if(!/^Key[WASD]$/.test(k))return
 if(down&&!msg?.online.every(Boolean))return
 if(down)keys.add(k);else keys.delete(k)
 transmit()
}
window.clearDrive=()=>{keys.clear();transmit()}
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);driveKey(b.dataset.key,true)}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>driveKey(b.dataset.key,false)
}
function refreshKeys(){
 for(const hint of document.querySelectorAll('kbd[data-command]'))hint.textContent=shortcut(hint.dataset.command)
 for(const b of document.querySelectorAll('[data-key]')){
  const id=split&&seat?Object.keys(arrows).find(k=>arrows[k]===b.dataset.key):b.dataset.key
  b.textContent=pedalHint(b.dataset.key,id)
 }
 if(split)parent.showKeys?.(shortcut)
 if(keys.size)window.clearDrive()
}
if(split){window.duelCommand=command;window.duelRelease=releaseCode}
window.addEventListener('ridingkeys',refreshKeys)
refreshKeys()
window.onkeydown=e=>{
 if(settings.open)return
 if(msg?.stage==='wait'&&kits.key(e))return
 if(e.repeat||e.target.tagName==='SELECT'||e.target.tagName==='OPTION'||e.target.tagName==='INPUT')return
 if(grave.visible()){if(e.code==='Escape')grave.close();return}
 if($('controls').classList.contains('respond')&&!$('controls').hidden){
  if(e.code==='Space'&&e.target.tagName!=='BUTTON')e.preventDefault()
  return
 }
 if(!$('modal').hidden){
  if(e.code==='Escape')$('panel').lastElementChild.click()
  return
 }
 const code=command(e)
 if(!code)return
 if(code!=='KeyF'&&(e.code==='F3'||e.code==='Space'||e.code.startsWith('Arrow')))e.preventDefault()
 if(code==='Space'){e.preventDefault();if(game)$('auto').click();else if(msg?.stage==='wait')$('go').click()}
 if(code==='KeyM'){manual=false;window.clearDrive();render()}
 if(split)parent.route(code,true);else driveKey(code,true)
}
window.onkeyup=e=>{
 const code=releaseCode(e)
 if(!code||settings.open)return
 if(split)parent.route(code,false);else driveKey(code,false)
}
window.onblur=()=>{if(!split)window.clearDrive()}
let last=performance.now()
function showRecovery(){
 window.stageCurtain.hide()
 const tools=$('tools')
 tools.hidden=false
 $('reset').hidden=false
 say('画面异常，请导出诊断记录后重开或刷新页面')
}
let firstScene=true
function tick(now){
 diag.frame(now,s.motion??s.race)
 meter.begin()
 s.frameSeconds=Math.max(0,(now-last)/1000);last=now
 const dt=Math.min(.12,s.frameSeconds)
 s.hits.forEach((h,i)=>{if(h&&(h.age+=dt)>1.48)s.hits[i]=null})
 s.stun=Math.max(0,s.stun-dt)
 const airborne=(s.flight??0)>.1
 if($('foe').hidden!==airborne)$('foe').hidden=airborne
 const flipping=!!s.flip&&s.flip.age<1.4
 if($('speedbox').hidden!==flipping)$('speedbox').hidden=flipping
 if(s.flip)s.flip.age=(performance.now()-s.flip.started)/1000
 if(s.cast)s.cast.age=s.cast.spell?(performance.now()-s.cast.started)/1000:s.cast.age+dt
 if(s.drawTime>=0)s.drawTime+=dt
 if(s.fall)s.fall.age=Math.max(0,(performance.now()-s.fall.start)/1000)
 if(s.action>=0)s.attackTime=Math.max(s.attackTime,s.strike?.began!=null?(now-s.strike.began)/1000:s.attackTime+dt)
 s.steer=watching?(s.motion?.own?.steer||0):Number(keys.has('KeyD'))-Number(keys.has('KeyA'))
 if(s.bounce&&(s.bounce.age+=dt)>.85)delete s.bounce
 const moving=game?(game.winner==null||busy):s.phase==='race'
 if(moving&&!s.fall)sampleMotion(now)
 if(audio){
  mix.init(audio)
  const m=s.motion
  const r=moving&&m?{...m.own,enemySpeed:m.otherV,enemyMeters:m.other.meters,foeX:m.other.x}:moving||msg?.stage==='count'?{...s.race,foeX:s.foeX}:null
  const throttle=watching?(r?.gas??(s.phase==='race'&&!r?.brake)):keys.has('KeyW')
  mix.ride(enabled,r,throttle||!!(s.countdown!=null&&s.rev>.3),watching?!!r?.brake:keys.has('KeyS'),!!game,watching?!!r?.manual:manual,s.fall,tracks.room,moving?(m?.meters??r?.meters):undefined,
   s.tierHeight>8||(s.action>=0&&s.strike?.flightGoal)||Object.values(s.stars??{}).some(g=>g.count>1&&(g.spent??0)<g.count))
 }
 // Frame actionable opposing targets only. Declares, casts and phase
 // changes have their own presentation and are not selection requests.
 s.remoteTargeting=!!(game&&!busy&&!fold&&!table?.visible&&!connection.pending&&
  (aim.active||picks.live?.entries.some(t=>t.p===1)))
 s.handOpen=!!game&&!fold; s.focusDuel=!!(game&&(game.prompt?.kind==='SELECT_BATTLECMD'||game.events.some(e=>e.kind==='declare')||aim.active||picks.live||game.prompt?.rows.some(r=>r.zone===8&&r.slot<5)||s.action>=0||s.flip?.p===1||s.cast?.p===1||game.prompt?.rows.some(r=>r.enemy&&[4,8].includes(r.zone))))
 s.theme=tracks.room?.theme
 if(msg?.stage==='wait')kits.capture(p=>{
  // Both bikes use the same side camera. Keep the other bike outside the shot.
  road(0,{...initial(),closeup:'yusei',startX:p===seat?-2:12,foeX:p===seat?12:-2})
  return $('world')
 })
 s.readyBack70=aim.readyBacks()
 s.hoverSlot=aim.hoverSlot
 s.driving20=manual
 // The next decision can arrive with the summon. It cannot interrupt the
 // current presentation until the controls actually accept a response.
 s.interrupt20=!!(!busy&&game?.prompt&&game.prompt.kind!=='SELECT_IDLECMD'&&!game.summoning&&game.prompt.kind!=='SELECT_BATTLECMD')||!!s.fall||!!s.closeup||s.action>=0
 if(!s.onSyncView){
  const owner=s
  s.onSyncView=frame=>owner===s&&syncHand.update(frame,syncLocked())
 }
 const speed=String(road(dt,s))
 table.frame(now)
 if(audio)mix.roadside(moving&&!s.fall?roadsideView():null)
 aim.draw(now)
 drag.draw()
 if($('speed').textContent!==speed)$('speed').textContent=speed
 s.finishFrame=false;ui.position();updateMuted()
 if(msg&&firstScene){firstScene=false;window.stageCurtain.reveal()}
 meter.end(now)
}
$('controls').hidden=$('race').hidden=true
prepareReadout()
export function launch(prints,openingCards){
 attachStartup(diag.record)
 say('连接本机房间…')
 const start=performance.now()
 const pool=fetch('/pool.json').then(r=>r.json())
 return Promise.all([prints,pool,prepared]).then(([,data])=>{
 diag.record('startup-scene',Math.round(performance.now()-start))
 if(!testing)startFrames()
 setCardSources(data.images);star909=data.star909;star905=data.star905;nova902=data.nova902;if(nova902)enableNova();if(data.actors?.includes(53855409)){
 const profiles=data.profiles??={}
 for(const id of [53855410,53855411]){
  if(!data.actors.includes(id))data.actors.push(id)
  profiles[id]={attack:'jab',material:'plain',tint:id===53855410?'#a4dcff':'#c0bbff'}
 }
}installProfiles(data.actors??[],data.profiles);setDB(data.catalog,data.models);for(const id of data.actors??[])actorIds.add(id);for(const code of data.finishes??[])finishIds.add(code);
 if(testing)return openLab().then(({lab})=>lab({initial,draw,codes,models,actors,db,actorIds,available,ensureModel,loadCards,road,setTrack,showCards,strike,diag}))
 kits.init(data)
 if(watching){
  window.onkeydown=window.onkeyup=null
  return mountMovie({clock,stream,seat,receive,diag,tracks,loadCards,ensureModel,
   pass:(key,optional)=>voice(key,optional),
   initSound(cues){
    audio??=new AudioContext()
    const engine=movieSound(audio,cues,clock,diag.record)
    trackedVoice=engine.hasVoices
    return {...engine,set(stop,rate,sound){enabled=sound;engine.set(stop,rate,sound)}}
   },audioState(stop,sound){
   enabled=sound
   if(sound&&!stop){audio??=new AudioContext();audio.resume().catch(()=>{})}
   else if(audio)audio.suspend().catch(()=>{})
  }}).catch(e=>{console.error(e);parent.movieError?.(window,e.message)})
 }
 return openingCards(data.presets.flatMap(d=>[...d.main,...d.extra])).then(connect)}).catch(e=>{window.stageCurtain.hide();say('卡池载入失败 · '+e.message);if(watching)parent.movieError?.(window,'卡池加载失败')})
}
function startFrames(){guardedFrames(clock?real=>clock.frame(real,tick):tick,(error,count)=>{
 diag.failure?.(error);diag.record('render-error',count,seq)
 console.error('绘制中断',error)
 if(count===3){
  showRecovery()
  const retry=document.createElement('button')
  retry.id='retryRender'
  retry.textContent='恢复画面'
  retry.onclick=()=>{retry.remove();startFrames()}
  $('tools').append(retry)
 }
})}

// Vehicle movement remains available with silent or asset-free clients.
function skidReaction(owner,fatal){
 if(s.fall)return
 if(!fatal){
  if(enabled&&!mix.cue('hurt'+owner)&&typeof AudioContext!=='undefined')tone(125)
  return
 }
 silence()
 s.fall={owner,p:owner^seat,start:performance.now(),age:0}
 $('app').dataset.fall='true'
 $('interval').hidden=true
 if(enabled&&!mix.cue('fall'+owner)&&typeof AudioContext!=='undefined')tone(125)
}
