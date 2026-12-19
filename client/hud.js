function dial(title,n,level){
 return '<div class="dial"><div class="core"><b>'+title+'</b><strong>'+n+'</strong>'+(level?'<em><i>★</i> '+level+'</em>':'')+'</div></div>'
}
export function display(el,who,d){
 const lp=d?.lp??4000,sp=d?.sp??0
 if(!el.querySelector('.dial')){
  el.innerHTML='<div class="band"><div class="identity"></div><div class="charge"></div><div class="stock"></div></div>'+dial('LP',lp)
 }
 const find=k=>el.querySelector(k),life=find('strong'),old=el.lp

 el.lp=lp
 const [name,side]=who.split(' · ')
 find('.identity').innerHTML=name+'<small>'+side+'</small>'
 find('.stock').textContent='手牌 '+(d?.hand_size??0)+'  卡组 '+(d?.deck_size??40)+'  墓地 '+(d?.grave.length??0)
 find('.charge').innerHTML='SPC <b>'+sp+'</b>'+'<span style="--sp:'+sp/12*100+'%"></span>'
 if(old===lp)return
 cancelAnimationFrame(el.roll)
 clearTimeout(el.recover)
 el.classList.remove('rolling')
 const from=parseInt(life.textContent),start=performance.now()
 const paint=n=>{
  life.textContent=n
  life.style.fontSize=(n>=100000?13:n>=10000?16:20)+'%'
  find('.core').style.setProperty('--pulse',Math.min(1,n/8000))
 }
 if(!d||old==null)return paint(lp)
 void el.offsetWidth
 el.classList.add('rolling')
 el.recover=setTimeout(()=>el.classList.remove('rolling'),1470)
 function tick(now){
  const t=Math.min(1,Math.max(0,(now-start-190)/800))
  paint(Math.round(from+(lp-from)*t))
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
 probe.innerHTML='<div class="caption">召唤</div>'+dial('ATK',1800,4)
 document.getElementById('app').append(probe)
 // Wait through the first compositor commits even on a cold GPU.
 const animation=probe.animate([{transform:'translateY(32px) scale(.7)'},{transform:'none'}],{duration:300,fill:'both'})
 animation.onfinish=()=>probe.remove()
 setTimeout(()=>probe.remove(),1500)
}
export function announce(c,name,level,delay,duration,previous){
 if(!(c.position&5))return
 const face=card=>card.position&4?dial('DEF',card.defense,level):dial('ATK',card.attack,level)
 const flip=previous&&(previous.position&5)&&!!(previous.position&4)!==!!(c.position&4)
 const box=document.createElement('div')
 box.className='summon-readout'
 document.querySelectorAll('.summon-readout').forEach(el=>el.remove())
 box.innerHTML='<div class="caption"></div>'+face(flip?previous:c)
 if(flip){
  const turn=box.lastChild.animate([{transform:'rotateY(0)'},{transform:'rotateY(90deg)'}],{delay:180,duration:160,fill:'forwards'})
  turn.onfinish=()=>{
   if(!box.isConnected)return
   box.lastChild.outerHTML=face(c)
   box.lastChild.animate([{transform:'rotateY(-90deg)'},{transform:'rotateY(0)'}],180)
  }
 }
 box.firstChild.textContent=name
 document.getElementById('app').append(box)
 const animation=box.animate([{opacity:0,transform:'translateY(32px) scale(.7)'},{offset:.16,opacity:1,transform:'none'},{offset:.84,opacity:1,transform:'none'},{opacity:0,transform:'scale(.94)'}],{delay,duration,fill:'both'})
 animation.onfinish=()=>box.remove()
}
let current,optionalSource,pending=0,generation=0,queue=Promise.resolve()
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
  const sound=PACK_SOUNDS.includes(key)?fetch('/assets/'+key+'.wav',{signal:AbortSignal.timeout(4000)}).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>balanceIntro(key,b)).catch(()=>buf):Promise.resolve(buf)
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
  source.connect(gain);gain.connect(ctx.destination)
  source.onended=()=>{if(bump===source)bump=null;source.disconnect();gain.disconnect()}
  source.start()
  bump=source
 }catch{buffers.delete(key)}
 finally{if(version===generation)loadingBump=false}
}
// Draw speech follows the rider, independent of the dialogue queue.
let drawSource=null
export async function playDraw(ctx,key,lead,valid){
 const version=generation,start=ctx.currentTime+lead
 try{
  const buffer=await preload(ctx,key)
  const late=Math.max(0,ctx.currentTime-start)
  if(version!==generation||!valid()||late>=buffer.duration||late>.12)return
  if(drawSource)drawSource.stop()
  if(optionalSource){optionalSource.stop();optionalSource=null}
  const source=drawSource=ctx.createBufferSource(),gain=ctx.createGain()
  source.buffer=buffer;gain.gain.value=.76
  source.connect(gain);gain.connect(ctx.destination)
  source.onended=()=>{if(drawSource===source)drawSource=null;source.disconnect();gain.disconnect()}
  source.start(Math.max(ctx.currentTime,start),late)
 }catch{buffers.delete(key)}
}
export function silence(){
 if(drawSource){drawSource.stop();drawSource=null}
 loadingBump=false
 if(bump){bump.stop();bump=null}
 generation++;pending=0;optionalSource=null
 if(current)current.stop()
 current=null
 queue=Promise.resolve()
}
export function callout(ctx,key,optional=false,onStart,volume=1,valid){
 if(!ctx||!key)return
 if(optional&&pending)return
 if(!optional&&optionalSource){optionalSource.stop();optionalSource=null}
 const version=generation
 pending++
 const clip=preload(ctx,key).catch(()=>{buffers.delete(key);return null})
 queue=queue.then(async()=>{
  const buffer=await clip
  if(!buffer||version!==generation||optional&&pending>1||valid&&!valid())return
  const source=current=ctx.createBufferSource()
  if(optional)optionalSource=source
  source.buffer=buffer
  const gain=ctx.createGain();gain.gain.value=.76*volume
  source.connect(gain);gain.connect(ctx.destination)
  await new Promise(done=>{
   source.onended=()=>{if(current===source)current=null;if(optionalSource===source)optionalSource=null;done()}
   source.start()
   onStart?.(buffer.duration*1000)
  })
 }).catch(()=>{buffers.delete(key)}).finally(()=>{if(version===generation)pending--;onStart?.(0)})
}
