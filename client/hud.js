import {readAudio} from './audio-buffer.js'
import {retryLater} from './retry-cache.js'
import {arrangeDials} from './dial-layout.js'
import * as mix from './duel-audio.js'
function dial(title,n,level){
 return '<div class="dial"><div class="core"><b>'+title+'</b><strong>'+n+'</strong>'+(level?'<em><i>★</i> '+level+'</em>':'')+'</div></div>'
}
// The payment animation owns the HUD until commit. No second debit on refresh.
export function paySP(el,{from,to,count,interval,lead},valid){
 const revision=el.spRevision=(el.spRevision||0)+1
 el.sp=to
 el.spShown=from
 for(let i=1;i<=count;i++)setTimeout(()=>{
  if(el.spRevision!==revision||el.sp!==to)return
  const current=valid()
  el.spShown=current?from-i:to
  el.querySelector('.charge b').textContent=el.spShown
  el.querySelector('.charge span').style.setProperty('--sp',el.spShown/12*100+'%')
  if(!current){el.spRevision++;return}
  mix.cue(i===count?'spLast':interval>250?'spSlow':interval>170?'spMid':'spFast')
 },lead+(i-1)*interval)
}
export function display(el,who,d){
 const lp=d?.lp??4000,sp=d?.sp??0
 if(!el.querySelector('.dial')){
  el.innerHTML='<div class="band"><div class="identity"></div><div class="charge"></div><div class="stock"></div></div>'+dial('LP',lp)
 }
 const find=k=>el.querySelector(k),life=find('strong'),old=el.lp

 const oldSP=el.sp
 el.sp=d?sp:undefined
 if(d&&oldSP!=null&&sp!==oldSP){
  const count=Math.abs(oldSP-sp),revision=el.spRevision=(el.spRevision||0)+1
  const change=idx=>{
   if(el.spRevision!==revision||el.sp!==sp)return
   const value=oldSP+Math.sign(sp-oldSP)*idx
   find('.charge b').textContent=value
   find('.charge span').style.setProperty('--sp',value/12*100+'%')
   if(idx)mix.cue('ping')
  }
  el.spShown=oldSP
  for(let i=1;i<=count;i++)setTimeout(()=>{if(el.spRevision===revision&&el.sp===sp){el.spShown=oldSP+Math.sign(sp-oldSP)*i;change(i)}},(lp!==old?1180:0)+(i-1)*510)
 }else if(!d||oldSP==null){el.spRevision=(el.spRevision||0)+1;el.spShown=sp}
 el.lp=lp
 const [name,side]=who.split(' · ')
 find('.identity').innerHTML=name+'<small>'+side+'</small>'
 find('.stock').textContent=(d?.publicHand?.length?'公开手牌 ':'手牌 ')+(d?.hand_size??0)+'  卡组 '+(d?.deck_size??40)+'  墓地 '+(d?.grave.length??0)
 find('.charge').innerHTML='SPC <b>'+el.spShown+'</b>'+'<span style="--sp:'+el.spShown/12*100+'%"></span>'
 if(old===lp)return
 cancelAnimationFrame(el.roll)
 mix.numberRoll(el,false)
 clearTimeout(el.recover)
 el.classList.remove('rolling')
 const from=parseInt(life.textContent),start=performance.now()
 const paint=n=>{
  life.textContent=n
  life.style.fontSize=(n>=100000?13:n>=10000?16:20)+'%'
  find('.core').style.setProperty('--pulse',Math.min(1,n/8000))
 }
 if(!d||old==null)return paint(lp)
 // A direct duel may unlock sound midway through the initial LP paint.
 // Never start the tail of a countdown that was silent at its onset.
 const audible=mix.cue('pop')
 void el.offsetWidth
 el.classList.add('rolling')
 el.recover=setTimeout(()=>el.classList.remove('rolling'),1470)
 function tick(now){
  const t=Math.min(1,Math.max(0,(now-start-190)/800))
  paint(Math.round(from+(lp-from)*t))
  if(audible&&t>0){
   // During a simultaneous payment give the panel its short attack
   // before both counters start sharing the same sound.
   const entering=t<.4&&[...activeDials.values()].some(d=>d.from!=null&&d.box.isConnected&&!d.changing&&d.shown!==d.to&&!d.delay)
   if(!entering)mix.numberRoll(el,t<1,lp===0?'zero':true)
  }
  if(t<1)el.roll=requestAnimationFrame(tick)
 }
 el.roll=requestAnimationFrame(tick)
}
// Rasterize the same gradient, mask, stroked numerals and caption used on
// first summon during lobby loading, without adding a live game announcement.
export function prepareReadout(){
 const probe=document.createElement('div')
 probe.className='summon-readout'
 probe.setAttribute('aria-hidden','true')
 probe.style.cssText='opacity:.004;will-change:opacity,transform'
 probe.innerHTML=dial('ATK',1800,4)
 document.getElementById('app').append(probe)
 // Wait through the first compositor commits even on a cold GPU.
 const animation=probe.animate([{transform:'translateY(32px) scale(.7)'},{transform:'none'}],{duration:300,fill:'both'})
 animation.onfinish=()=>probe.remove()
 setTimeout(()=>probe.remove(),1500)
}
const activeDials=new Map()
let scheduled=false
function trackDials(){
 scheduled=false
 const items=[]
 for(const [id,item] of activeDials){
  const {box,animation}=item
  if(!box.isConnected||animation.playState==='finished'){activeDials.delete(id);box.remove();continue}
  if(animation.currentTime==null||animation.currentTime<item.delay)continue
  items.push(item)
 }
 if(activeDials.size){scheduled=true;requestAnimationFrame(trackDials)}
 if(!items.length)return mix.numberRoll(activeDials,false)
 const {points,table}=items[0].project()
 const app=document.getElementById('app'),frame=app.getBoundingClientRect()
 const scale=1600/frame.width
 const blocks=[]
 for(const el of app.querySelectorAll('#hand .card,.zoneDock,#ops,#context,#large,#speedbox,#tools,#msg,#info,#log,.worldRail,.fieldPick,.pilePick,.pickBar,.extraShelf,#linkStage .face,#linkStage .aimText,#linkStage .aimCard,#battleGuide strong,#panel,#actionNote')){
  const r=el.getBoundingClientRect()
  if(!r.width||!r.height||getComputedStyle(el).visibility==='hidden')continue
  blocks.push({left:(r.left-frame.left)*scale,right:(r.right-frame.left)*scale,top:(r.top-frame.top)*scale,bottom:(r.bottom-frame.top)*scale})
 }
 const live=items.filter(item=>item.valid())
 for(const item of live)item.table=table
 const placed=arrangeDials(live,points,blocks)
 const audio=items[0].audio()
 const covered=app.querySelector('#linkStage:is([data-mode=single],[data-mode=build],[data-mode=resolve])')
 let rolling=false,settled=false,panel
 for(const item of items){
  const {box,animation,delay,duration,from,to}=item
  const pos=placed.find(b=>b.item===item)
  box.style.visibility=pos?'visible':'hidden'
  if(!pos)continue
  item.dir=pos.dir;item.scale=pos.scale;item.size=pos.size
  item.last={x:pos.x,y:pos.y}
  box.classList.toggle('cluster',live.length>2&&!table)
  if(live.length>2&&!table)box.style.setProperty('--bearing',pos.angle+'rad')
  box.style.left=Math.round(pos.x-pos.size/2)+'px'
  box.style.top=Math.round(pos.y-pos.size/2)+'px'
  box.style.setProperty('--size',pos.size+'px')
  const t=(animation.currentTime-delay)/duration
  if(!item.sounded&&t>0&&t<.84){
   item.sounded=true
   if(!covered&&!item.quiet)panel=item.sync?'syncPanel':'panel'
  }
  if(from!=null){
   const k=Math.max(0,Math.min(1,(t-.22)/.53))
   if(!covered&&k>0&&k<1)rolling=true
   if(!covered&&k===1&&item.changing)settled=true
   item.changing=k>0&&k<1
   const number=Math.round(from+(to-from)*k*k*(3-2*k))
   if(item.shown!==number){box.querySelector('strong').textContent=number;item.shown=number}
  }
 }
 if(panel)mix.dialSound(audio,panel)
 mix.numberRoll(activeDials,rolling,settled,audio)
}
export function announce(c,name,level,delay,duration,previous,sync=false,slot){
 if(!(c.position&5)||!slot)return
 const face=card=>card.position&4?dial('DEF',card.defense,level):dial('ATK',card.attack,level)
 const flip=previous&&(previous.position&5)&&!!(previous.position&4)!==!!(c.position&4)
 const id=slot.p*10+slot.i
 const box=document.createElement('div')
 box.className='summon-readout'
 box.dataset.slot=id
 box.setAttribute('aria-label',name)
 box.style.visibility='hidden'
 activeDials.get(id)?.box.remove()
 box.innerHTML=face(flip?previous:c)
 document.getElementById('app').append(box)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const animation=box.animate([{opacity:0,transform:reduced?'none':'rotateY(-85deg) scale(.76)'},{offset:Math.min(.28,190/duration),opacity:1,transform:'none'},{offset:.84,opacity:1,transform:'none'},{opacity:0,transform:reduced?'none':'scale(.94)'}],{delay,duration,fill:'both'})
 const item={...slot,box,animation,delay,duration,sync}
 if(flip){
  const turn=box.lastChild.animate([{transform:'none'},{transform:'rotateY(90deg)'}],{delay:180,duration:160,fill:'forwards'})
  turn.onfinish=()=>{
   if(!box.isConnected||animation.currentTime>=delay+duration*.84)return
   box.lastChild.outerHTML=face(c)
   mix.dialSound(item.audio(),'panel')
   box.lastChild.animate([{transform:'rotateY(-90deg)'},{transform:'none'}],180)
  }
  item.quiet=true
 }else if(previous?.position&5){
  const stat=c.position&4?'defense':'attack'
  if(!reduced){item.from=previous[stat];item.to=c[stat]}
 }
 activeDials.set(id,item)
 if(!scheduled){scheduled=true;requestAnimationFrame(trackDials)}
}

let current,interruptible,lastEnd=-Infinity,pending=0,generation=0,queue=Promise.resolve()
const buffers=new Map()
// Compensate the two quieter countdown mixes once, before caching.
// Keep the original sample count so the engine cue stays on the starting grid.
export function balanceIntro(key,buffer){
 const db=key==='start1'?4:key==='start2'?5:0
 if(!db)return buffer
 const gain=10**(db/20)
 for(let c=0;c<buffer.numberOfChannels;c++){
  const data=buffer.getChannelData(c)
  for(let i=0;i<data.length;i++){
   const x=data[i]*gain,a=Math.abs(x)
   data[i]=a<=.88?x:Math.sign(x)*(.88+.11*Math.tanh((a-.88)/.11))
  }
 }
 return buffer
}
export function preload(ctx,key){
 if(!buffers.has(key)){
  const start=key.startsWith('start'),n=Math.round(ctx.sampleRate*(start?2.2:.19))
  const buf=ctx.createBuffer(1,n,ctx.sampleRate),v=buf.getChannelData(0)
  const hz=220+([...key].reduce((a,b)=>a+b.charCodeAt(0),0)%8)*55
  for(let i=0;i<n;i++){
   const t=i/ctx.sampleRate,u=start?t%.55:t
   v[i]=.18*Math.sin(2*Math.PI*(start?(t>1.65?880:440):hz)*u)*Math.exp(-u*22)
  }
  // Countdown has its own short gesture-time budget. Never queue a late
  // opening line over the start signal or wait for a stalled decoder.
  const url='/assets/'+key+'.wav'
  const sound=PACK_SOUNDS.includes(key)?(start?readAudio(ctx,url,1000,'high'):readAudio(ctx,url)).then(b=>balanceIntro(key,b)).catch(()=>{
   retryLater(buffers,key,sound)
   return buf
  }):Promise.resolve(buf)
  buffers.set(key,sound)
 }
 return buffers.get(key)
}
// Contact is synchronized to the physics frame, independent of the spoken line queue.
let bump=null,loadingBump=false
export async function playBump(ctx,key){
 if(!ctx||!key||bump||loadingBump)return
 const version=generation
 loadingBump=true
 try{
  if(ctx.state==='suspended')await ctx.resume()
  const buffer=await preload(ctx,key)
  if(version!==generation)return
  const source=ctx.createBufferSource(),gain=ctx.createGain()
  source.buffer=buffer
  gain.gain.value=pending ? .43 : .59
  source.connect(gain);gain.connect(mix.output(ctx))
  source.onended=()=>{if(bump===source)bump=null;source.disconnect();gain.disconnect()}
  source.start();ctx.rdTrace?.(source,key,0,buffer.duration,true);mix.duck(buffer.duration*1000)
  bump=source
 }catch{buffers.delete(key)}
 finally{if(version===generation)loadingBump=false}
}
// Draw has a frame deadline. Skip a missed cue instead of talking over a card.
export function playDraw(ctx,key,lead,valid){
 return callout(ctx,key,'routine',undefined,1,valid,ctx.currentTime+lead)
}
export function silence(){
 loadingBump=false
 if(bump){bump.stop();bump=null}
 mix.dialogue(false)
 generation++;pending=0;lastEnd=-Infinity
 interruptible?.cancel()
 interruptible=null
 if(current)current.stop()
 current=null
 queue=Promise.resolve()
}
export function stopWave(){
 if(interruptible?.wave)interruptible.cancel()
}
export function callout(ctx,key,optional=false,onStart,volume=1,valid,start){
 if(!ctx||!key)return
 // An effect describes the current action. Keep at most one, even when
 // it is still decoding or waiting for a protected summon to finish.
 const wave=optional==='wave'
 const effect=wave||optional==='effect'||optional==='explain'
 const handoff=optional==='handoff'
 const priority=optional===true?0:optional==='reaction'?1:(handoff||optional==='routine')?2:effect?3:4
 if(priority===0&&ctx.currentTime-lastEnd<8)return
 const previous=interruptible
 // An entrance follows the effect that brought the group out. Let
 // its explanation finish, even if automatic placement took one frame.
 const afterEffect=wave&&previous?.effect&&!previous.wave&&previous.source
 if(!afterEffect&&previous&&(priority>previous.priority||previous.effect&&priority>=2)){
  // Within the final syllable, yielding naturally sounds better than a cut.
  if(!previous.effect||!previous.source||previous.end-ctx.currentTime>.45)previous.cancel()
  interruptible=null
 }else if(optional&&!effect&&pending){
  // Queue one turn declaration behind the ending line, never behind a chant.
  if(!handoff||pending!==1||previous?.priority!==2)return
 }
 const version=generation,requested=ctx.currentTime
 pending++
 const clip=preload(ctx,key).catch(()=>{buffers.delete(key);return null})
 // A slow optional download must not hold up a chant or a named card.
 let ticket
 const ready=optional?Promise.race([clip,new Promise(resolve=>{
  ticket=interruptible={priority,effect,wave,cancel(){
   if(ticket.cancelled)return
   ticket.cancelled=true
   if(ticket.timer){clearTimeout(ticket.timer);ticket.release()}
   if(ticket.source){
    const t=ctx.currentTime
    if(effect&&ticket.level.linearRampToValueAtTime){
     ticket.level.setValueAtTime(ticket.level.value,t)
     ticket.level.linearRampToValueAtTime(0,t+.075)
     ticket.source.stop(t+.075)
    }else ticket.source.stop()
   }
   resolve(null)
  }}
 })]):clip
 // Give immediate follow-up choices a chance to supersede an automatic
 // explanation without playing the beginning of a word.
 const grace=optional==='explain'?new Promise(resolve=>{
  ticket.timer=setTimeout(resolve,340)
  ticket.release=resolve
 }):null
 queue=queue.then(async()=>{
  if(grace)await grace
  const buffer=await ready
  if(!buffer||ticket?.cancelled||version!==generation||valid&&!valid())return
  if(wave&&buffer.duration<=.2)return // Missing media yields a synthetic beep.
  if(optional&&!wave&&ctx.currentTime-requested>.6)return
  const late=start==null?0:Math.max(0,ctx.currentTime-start)
  if(late>=buffer.duration||late>.12)return
  const source=current=ctx.createBufferSource()
  if(ticket){ticket.source=source;ticket.end=ctx.currentTime+buffer.duration-late}
  source.buffer=buffer
  const gain=ctx.createGain();gain.gain.value=.76*volume
  if(ticket)ticket.level=gain.gain
  source.connect(gain);gain.connect(mix.output(ctx))
  await new Promise(done=>{
   source.onended=()=>{
    if(current===source){current=null;mix.dialogue(false);lastEnd=ctx.currentTime}
    source.disconnect();gain.disconnect();done()
   }
   const when=Math.max(ctx.currentTime,start??0)
   if(ctx.rdShots){
    ctx.rdShots.set(source,1)
    source.playbackRate.value=ctx.rdClock.speed
    source.addEventListener('ended',()=>ctx.rdShots.delete(source),{once:true})
   }
   source.start(when,late)
   ctx.rdTrace?.(source,key,when-ctx.currentTime,buffer.duration-late,false)
   mix.dialogue(true)
   onStart?.(buffer.duration*1000)
  })
 }).catch(()=>{buffers.delete(key)}).finally(()=>{
  if(interruptible===ticket)interruptible=null
  if(version===generation)pending--
  onStart?.(0)
 })
 return queue
}
