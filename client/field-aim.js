import {availableBacks} from '../effects/backlight70.js'
import {effectAim} from './effect-aim.js'
const $=id=>document.getElementById(id)
const key=t=>t?t.p+':'+t.i:''
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function fieldAim({get,send,answer,points,pick,highlight,anchor,inspect,close,name,seat,info}){
 const world=$('world'),box=document.createElement('div')
 box.id='fieldAim'
 box.innerHTML='<svg viewBox="0 0 1600 900"><path/><circle r="8"/></svg><div></div><strong></strong>'
 $('app').append(box)
 const path=box.querySelector('path'),end=box.querySelector('circle'),hint=box.querySelector('strong'),pins=box.querySelector('div')
 const effects=effectAim(seat,name)
 let request=0,retry
 let aim=null,mouse=null,pressed=null,hover=null,last=null
 function cancel(){
  clearTimeout(retry)
  aim=pressed=hover=last=null;box.hidden=true;pins.replaceChildren()
  delete world.dataset.aim;delete world.dataset.snap
 }
 cancel()
 function point(e){
  const r=world.getBoundingClientRect()
  return {x:(e.clientX-r.left)*1600/r.width,y:(e.clientY-r.top)*900/r.height}
 }
 function legal(t){return t?.p===1&&aim?.slots?.includes(t.i)}
 const attack=(q,t)=>t?.p===0&&t.i<5&&q?.kind==='SELECT_BATTLECMD'?q.rows.findIndex(r=>r.slot===t.i&&r.label.startsWith('攻击 ')):-1
 function choose(m,list,q){
  if(!m)return null
  const {live}=get()
  const allowed=t=>!live||live.entries.some(a=>key(a)===key(t))
  const raw=pick(m.x/800-1,1-m.y/450)
  const exact=raw&&list.find(t=>key(t)===key(raw))
  const old=hover&&list.find(t=>key(t)===key(hover))
  let near=null,gap=Infinity
  for(const t of list){
   if(aim?!legal(t):t.i<0||!allowed(t))continue
   if(!aim&&!exact&&effects.marker(t,m))return t
   let d=dist(t,m)
   if(aim&&Math.abs(t.x-m.x)<(t.i<0?38:16)&&Math.abs(t.y-52-m.y)<15)d=0
   if(!aim&&attack(q,t)>=0){
    const a=anchor(t)
    if(a&&Math.abs(m.x-a.x)<44&&Math.abs(m.y-a.y+24)<17)d=0
   }
   if(d<gap&&d<(t.i<0?54:t.i<5?39:32)){near=t;gap=d}
  }
  // A protected monster must never redirect a click to its neighbour.
  if(exact&&(aim&&!legal(exact)||!allowed(exact)))return null
  const match=exact||near
  if(old&&allowed(old)&&(!aim||legal(old))&&(!near||key(near)===key(old))&&last&&dist(m,last)<10&&dist(m,old)<(old.i<0?69:55)&&!exact)return old
  return match
 }
 function current(e){
  const {q,enabled}=get()
  if(!enabled)return null
  return choose(point(e),points(),q)
 }
 world.addEventListener('pointermove',e=>{mouse=point(e)})
 world.addEventListener('pointerleave',()=>{mouse=hover=last=null;pressed=null})
 world.addEventListener('pointercancel',()=>{pressed=null})
 window.addEventListener('blur',()=>{mouse=null;cancel()})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')cancel()})
 document.addEventListener('pointerdown',e=>{
  if(aim&&(e.button===2||e.target!==world)){
   cancel()
   if(e.button===2){e.preventDefault();e.stopPropagation()}
  }
 },true)
 world.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  mouse=point(e)
  const t=current(e)
  pressed={key:key(t),q:get().q,id:e.pointerId,aim}
 })
 world.addEventListener('pointerup',e=>{
  if(e.button!==0)return
  const down=pressed;pressed=null
  const {q,seq,enabled}=get()
  if(!enabled||!down||down.q!==q||e.pointerId!==down.id||aim!==down.aim)return
  const t=current(e)
  if(key(t)!==down.key)return
  if(aim){
   if(legal(t)&&aim.seq===seq){
    const command={attack:aim.index,target:t.i}
    cancel();answer(command)
   }
   return
  }
  close()
  if(get().live){if(t)get().live.select(t);return}
  const index=attack(q,t)
  if(index<0){inspect(t,e);return}
  aim={seq,index,source:key(t),q}
  world.dataset.aim=aim.source;box.hidden=false
  hint.textContent='正在确认攻击目标…'
  query(aim)
 })
 function query(target){
  const {enabled,seq,q}=get()
  if(target!==aim||!enabled||target.seq!==seq||target.q!==q)return
  target.request=++request
  if(!send('fieldAim',{index:target.index,seq,request}))cancel()
 }
 function receive(a){
  if(!aim||aim.request==null||aim.seq!==a.seq||aim.index!==a.index||aim.request!==a.request)return
  const current=get()
  if(!current.enabled||current.seq!==aim.seq||current.q!==aim.q){cancel();return}
  aim.request=null
  if(a.incomplete&&!aim.retried){
   aim.retried=true
   retry=setTimeout(query,120,aim)
   return
  }
  aim.slots=a.slots
  for(const i of a.slots){
   const pin=document.createElement('i')
   pin.dataset.slot=i;pin.textContent=i===-1?'直攻 ▾':'▾';pins.append(pin)
  }
 }
 function draw(now){
  const {q,enabled,g,live}=get()
  if(!enabled||aim&&aim.q!==q)cancel()
  const show=enabled&&!aim&&!!(live||q?.rows.some(r=>[4,8].includes(r.zone)&&r.slot<5&&r.label.startsWith('发动')))
  const list=enabled&&(mouse||aim||show)?points():[],marks=[]
  const by=id=>list.find(t=>key(t)===id)
  const t=enabled&&mouse?choose(mouse,list,q):null
  if(key(t)!==key(hover)){
   last=mouse
   if(t&&!aim&&$('context').hidden&&(live||t.i>=5))info(g.sides[t.p^seat].field[t.i]?.code)
  }
  hover=t
  if(t){
   const usable=q?.rows.some(r=>r.enemy===!!t.p&&r.zone===(t.i<5?4:8)&&r.slot===t.i%5)
   marks.push({...t,key:key(t),color:aim?0xff7552:usable?0x53fff3:0xf2faff})
  }
  effects.update(g,show?q:null,show?live:null,list,t,mouse,marks)
  if(world.dataset.hover!==key(t))world.dataset.hover=key(t)
  world.style.cursor=t?'pointer':aim?'crosshair':''
  if(aim){
   const src=by(aim.source)
   if(!src){cancel();highlight([],now);return}
   marks.push({...src,key:key(src),color:0xffce59})
   for(const mark of pins.children){
    const dest=by('1:'+mark.dataset.slot)
    mark.hidden=!dest
    if(dest)mark.style.transform='translate('+dest.x+'px,'+(dest.y-52)+'px)'
   }
   const to=t||mouse||src,dx=to.x-src.x,dy=to.y-src.y
   const curve=Math.min(95,Math.hypot(dx,dy)*.19)
   path.setAttribute('d','M '+src.x+' '+src.y+' Q '+(src.x+dx/2)+' '+(src.y+dy/2-curve)+' '+to.x+' '+to.y)
   end.setAttribute('cx',to.x);end.setAttribute('cy',to.y)
   if(world.dataset.snap!==key(t))world.dataset.snap=key(t)
   box.classList.toggle('snapped',!!t)
   const c=t&&g.sides[1-seat].field[t.i]
   const label=t?(t.i===-1?'直接攻击':(c?.code?name(c.code):'里侧怪兽')):
    !aim.slots?'正在确认攻击目标…':!aim.slots.length?'请使用右下角攻击面板':aim.slots.includes(-1)?'点对方骑手'+(aim.slots.length>1?'或怪兽':''):'点对方怪兽'
   const message=label+'　·　右键取消'
   if(hint.textContent!==message)hint.textContent=message
  }
  highlight(marks,now)
 }
 function readyBacks(){
  const {q,live,canRespond}=get()
  return canRespond&&!live?availableBacks(q):0
 }
 return {draw,receive,cancel,readyBacks,get hoverSlot(){return hover?hover.p*10+hover.i:-1},get active(){return !!aim}}
}
