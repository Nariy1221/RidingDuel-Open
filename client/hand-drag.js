const $=id=>document.getElementById(id)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const pos=(el,x,y)=>{el.style.left=x+'px';el.style.top=y+'px'}
function options(q,i,code,data,me){
 const actions=[]
 const monster=!!(data.type&1)
 const speed=data.name.startsWith('高速魔法')&&data.desc?.match(/(移除|支付|至少)\s*(\d+)\s*SPC/i)
 q.rows.forEach((r,j)=>{
  if(r.hand!==i||r.code!==code)return
  const verb=r.label.match(/^(召唤|特召|发动|守备召唤|盖放)/)?.[0]
  if(!verb)return
  const set=verb.startsWith('盖'),act=verb==='发动'
  const note=act&&speed?speed[0]:verb==='特召'?({14778250:'丢弃 1 张手牌',20932152:'送墓 1 只手牌怪兽',56410040:'不占通召'})[code]:
   verb==='守备召唤'?'表侧守备':verb==='召唤'?'表侧攻击':act&&monster?r.effect:''
  actions.push({j,label:verb==='特召'?'特殊召唤':verb,note,set,guard:verb==='守备召唤',monster,act,order:set||verb==='守备召唤'?3:act?2:verb==='特召'?1:0})
 })
 if(!monster&&(data.type&2)&&actions.some(a=>a.set)&&!actions.some(a=>a.act)){
  actions.push({monster,label:'发动',order:2,note:speed&&me.sp<+speed[2]?'还差 '+(+speed[2]-me.sp)+' SPC':'当前不可发动'})
 }
 // Identical effects need the full click menu to disambiguate them.
 if(new Set(actions.map(a=>a.label)).size<actions.length)return []
 return actions.sort((a,b)=>a.order-b.order)
}
export function handDrag({card,onSlot,riderAnchor,aimPoints,choose,info,ui,current}){
 const layer=document.createElement('div')
 layer.id='handDrag';layer.hidden=true
 layer.innerHTML='<div class="drops"></div><div class="landing"></div><div class="held"></div><small>拖入动作松手 · 右键取消</small>'
 $('app').append(layer)
 const [rail,landing,held,hint]=layer.children
 let d=null,suppress=false
 function cancel(){
  if(!d)return
  d.slot?.classList.remove('dropping')
  if(d.cockpit){
   $('context').inert=false
   ui.hideMenu()
  }
  const {b,id}=d;d=null
  layer.hidden=true;b.classList.remove('lifting')
  if(b.hasPointerCapture(id))b.releasePointerCapture(id)
 }
 function point(e){
  const r=$('app').getBoundingClientRect()
  return {x:(e.clientX-r.left)*1600/r.width,y:(e.clientY-r.top)*900/r.height}
 }
 function start(){
  d.cockpit=onSlot&&document.querySelector?.('.duelTable:not([hidden])')
  const {b,actions,x,y,code}=d
  suppress=true;d.active=true;ui.hideMenu();info(code)
  b.classList.add('lifting')
  held.replaceChildren(card(code),card(0))
  rail.replaceChildren()
  layer.classList.toggle('cockpitDrag',!!d.cockpit)
  if(d.cockpit){
   layer.hidden=false
   held.className='held'
   landing.hidden=true
   // Pointer capture owns this gesture. Enable the choices only on release.
   cockpitMenu(held,d)
   $('context').inert=true
   return
  }
  const center=clamp(x,110+actions.length*80,1490-actions.length*80)
  const top=clamp(y-218,340,544)
  for(const [k,a] of actions.entries()){
   const el=document.createElement('div')
   el.textContent=a.label
   const sub=document.createElement('small');sub.textContent=a.note||''
   el.append(sub);rail.append(el)
   el.dataset.action=a.label
   el.setAttribute('aria-disabled',String(a.j==null))
   a.el=el;a.x=center+160*(k-(actions.length-1)/2);a.y=top
   pos(el,a.x,a.y)
  }
  pos(hint,center,top+68)
  layer.hidden=false
 }
 function cockpitMenu(anchor,{q,actions,cockpit,slot}){
  const choices=actions.map(a=>[a.label,()=>{
   if(!slot||a.j==null||q!==current()||!slot.isConnected||cockpit.hidden)return
   if(a.act&&a.monster)choose(q,a.j)
   else onSlot(q,a.j,+slot.dataset.drop%5)
  }])
  ui.menu(anchor,'选择出牌方式',choices)
  const buttons=$('context').querySelectorAll('button')
  actions.forEach((a,i)=>{
   if(a.j==null){
    buttons[i].disabled=true
    buttons[i].textContent+=' · '+a.note
   }
  })
 }
 function moveInCockpit(e,x,y){
  const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-drop]')
  const monster=d.monster
  const slot=hit&&d.cockpit.contains(hit)&&monster===(Number(hit.dataset.drop)<5)?hit:null
  if(d.slot!==slot){
   d.slot?.classList.remove('dropping')
   d.slot=slot
   slot?.classList.add('dropping')
  }
  if(slot){
   const rect=slot.getBoundingClientRect()
   const at=point({clientX:rect.left+rect.width/2,clientY:rect.top})
   x=at.x;y=at.y+51
  }
  // Keep the action bar attached to the card, including at viewport edges.
  const margin=$('context').offsetWidth/2+10
  x=clamp(x,margin,1600-margin)
  y=clamp(y,$('context').offsetHeight+75,798)
  pos(held,x,y)
  pos(hint,x,y+75)
  hint.textContent=slot?'松手选择出牌方式 · 右键取消':monster?'拖到我方怪兽区':'拖到我方魔陷区'
  ui.position()
 }
 function move(e){
  if(!d||e.pointerId!==d.id)return
  if(e.buttons&2)return cancel()
  if(current()!==d.q)return cancel()
  const {x,y}=point(e)
  if(!d.active){
   if(d.y-y<16)return
   start()
  }
  if(d.cockpit)return moveInCockpit(e,x,y)
  const action=d.actions.find(a=>Math.abs(a.x-x)<72&&Math.abs(a.y-y)<44)
  for(const a of d.actions)a.el.classList.toggle('over',a===action)
  d.pick=action?.j!=null?action:null
  held.className='held'+(d.pick?.set?' back':'')+(d.pick?.guard?' sideways':'')
  pos(held,x,y-112)
  hint.textContent=action?.j==null&&action?action.note+' · 松手取消':d.pick?'松手'+d.pick.label+' · 右键取消':'拖入动作松手 · 右键取消'
  draw()
 }
 function preview(p){
  if(d?.cockpit||!p||p.tune||p.act&&p.monster||p.label==='特殊召唤'&&/丢弃|送墓/.test(p.note))return null
  const rider=riderAnchor(0)
  if(!rider)return null
  return {x:rider.x-(p.monster?152:48),y:rider.y+(p.monster?-16:106)}
 }
 function draw(){
  if(!d?.active)return
  if(current()!==d.q)return cancel()
  const at=preview(d.pick)
  landing.hidden=!at
  if(!at)return
  pos(landing,at.x,at.y)
  landing.className='landing'+(d.pick.guard?' sideways':'')
 }
 function finish(e){
  if(!d||d.id!==e.pointerId||e.button!==0)return
  if(!d.active){cancel();return}
  move(e)
  if(!d)return
  const {q,pick,me,slot,actions,cockpit}=d
  cancel()
  if(cockpit){
   if(!slot||q!==current())return
   cockpitMenu(slot,{q,actions,cockpit,slot})
   const ghost=held.firstChild
   ghost.classList.add('slotPreview')
   $('context').append(ghost)
   ui.position()
   return
  }
  if(!pick||q!==current())return
  const at=preview(pick)
  if(at&&!pick.act){
   const ghost=held.cloneNode(false)
   ghost.classList.add('flying');ghost.append(held.firstChild);$('app').append(ghost)
   const x=parseFloat(held.style.left),y=parseFloat(held.style.top),start=performance.now()
   function fly(now){
    const t=Math.min(1,(now-start)/245),k=1-(1-t)**2
    const to=aimPoints().find(a=>!a.p&&a.i>=0&&(a.i<5)===pick.monster&&!me.field[a.i])||preview(pick)||at
    pos(ghost,x+(to.x-x)*k,y+(to.y-y)*k)
    ghost.style.scale=1-.62*k;ghost.style.opacity=Math.min(1,3*(1-t))
    if(t<1)requestAnimationFrame(fly);else ghost.remove()
   }
   requestAnimationFrame(fly)
  }
  if(pick.tune)pick.tune();else choose(q,pick.j)
 }
 function bind(b,q,i,code,data,me,tune){
  const actions=tune?[{j:i,label:'选择素材',note:'同调召唤',tune}]:options(q,i,code,data,me)
  if(!actions.length)return
  b.style.touchAction='none'
  b.ondragstart=e=>e.preventDefault()
  b.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||q!==current())return
   d={b,id:e.pointerId,q,actions,code,me,monster:!!(data.type&1),...point(e)}
   b.setPointerCapture(e.pointerId)
  }
  b.onpointermove=move;b.onpointerup=finish
  b.onpointercancel=b.onlostpointercapture=()=>{if(d?.b===b)cancel()}
 }
 // A second mouse button during capture does not fire pointerdown.
 window.addEventListener('mousedown',e=>{
  if(d&&e.button===2){cancel();e.preventDefault();e.stopImmediatePropagation()}
 },true)
 window.addEventListener('pointerdown',e=>{
  if(d&&e.button===2){cancel();e.preventDefault();e.stopImmediatePropagation()}
  else if(e.button===0){cancel();suppress=false}
 },true)
 window.addEventListener('click',e=>{if(suppress&&e.detail){e.preventDefault();e.stopImmediatePropagation();suppress=false}},true)
 window.addEventListener('keydown',e=>{if(d&&e.key==='Escape'){cancel();e.stopImmediatePropagation()}},true)
 window.addEventListener('blur',cancel)
 return {bind,cancel,draw}
}
