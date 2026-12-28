import {cardMeta,mountList,rememberList} from './card-list.js'
import {timingHint} from './timing-hint.js'
const $=id=>document.getElementById(id)
function el(tag,cls,text=''){
 const a=document.createElement(tag);a.className=cls;a.textContent=text;return a
}
function button(cls,text,run){
 const b=el('button',cls,text)
 b.onclick=e=>{if(e.detail<2)run()}
 return b
}
export function extraDeck({get,send,answer,refresh,drag,info,name,card}){
 const shelf=el('section','extraShelf')
 shelf.hidden=true;$('app').append(shelf)
 let before=null,autoSeq=-1
 const layout={compact:false,left:0,top:0}
 function clearLayout(){
  layout.compact=false;layout.left=layout.top=0
 }
 function preview(index){
  const {seq}=get()
  stamp=seq;open=true;before={index};refresh()
  if(!send('accelPreview',{seq,index}))close()
 }
 function previewed(a){
  if(a.seq!==get().seq||a.index!==before?.index)return
  before.ids=a.ids;refresh()
 }
 function showPreview(){
  const {ids,index}=before
  const top=el('div','extraHead'),row=el('div','extraRow pickGrid')
  const go=button('go','发动',()=>{
   if(before&&get().seq===stamp&&answer(index)){shelf.hidden=true;open=false;before=null}
  })
  go.disabled=!ids
  top.append(el('strong','','加速同调　'+(ids?ids.length?'当前可召唤 '+ids.length+' 种':'暂时无法预览':'核对中…')),
   el('small','','发动后不能取消，结算时按场上情况选择'),button('returnHand','返回',close),go)
  shelf.classList.toggle('soloPreview',ids?.length===1)
  for(const id of [...ids||[]].sort((a,b)=>get().db[a].level-get().db[b].level)){
   const b=button('extraCard','',()=>info(id))
   b.onmouseenter=()=>info(id)
   timingHint(b,'pre'+id,get().q?.risks?.[id],name)
   b.append(card(id),cardMeta(get().db[id],name(id)))
   row.append(b)
  }
  const lower=get().links?.find(l=>l.code===53582587&&!l.done&&!l.negated)
  if(lower)top.insertBefore(el('span','pendingFlood','①②③④⑤⑥⑦⑧⑨⑩'[lower.link-1]+' 激流葬仍将结算 · 破坏场上所有怪兽'),top.children[2])
  shelf.replaceChildren(top);shelf.hidden=false
  mountList(shelf,row,layout,refresh)
  $('controls').dataset.pick='extra'
 }
 let only=false,open=false,pending=null,job=null,stamp=-1,serial=0,retry
 function stop(){
  clearTimeout(retry);pending=null
 }
 function request(t){
  if(pending!==t)return
  const {seq,online,me,q}=get()
  if(seq!==t.seq||online===false||!me||!q){stop();return}
  t.waiting=false;t.request=++serial
  if(!send('tune',{index:t.index,seq,request:t.request})){stop();refresh()}
 }
 function reset(){
  shelf.hidden=true;shelf.classList.remove('soloPreview')
  const {seq,me,online}=get()
  if(stamp!==seq||!me||online===false){only=false;clearLayout();stop();job=before=null;open=false;autoSeq=-1}
 }
 function back(){
  stop();job=null;open=true;refresh()
 }
 function close(){
  if(get().q?.accel)return
  only=false;clearLayout();stop();job=before=null;open=false;refresh()
 }
 function start(index){
  const {q,seq}=get()
  if(q?.rows[index]?.zone!==64||pending||job)return
  stamp=seq;pending={index,seq,retries:0};open=true
  request(pending)
  refresh();info(q.rows[index].code)
 }
 function receive(a){
  const {q,seq,me,quick,db}=get()
  const t=pending
  if(!t||t.waiting||a.seq!==seq||t.seq!==seq||t.index!==a.index||!q||!me||get().online===false)return
  if(a.request!=null&&a.request!==t.request)return
  if(a.incomplete&&t.retries<2){
   t.retries++;t.waiting=true
   retry=setTimeout(()=>request(t),120)
   return
  }
  stop()
  const sets=a.sets,index=a.index,code=q.rows[index].code
  if(a.incomplete||!sets.length){
   refresh()
   const title=shelf.querySelector('strong')
   if(title)title.textContent=a.incomplete?'素材核对未完成，请重新选择':'无法预览素材，请重新选择'
   return
  }
  function commit(plan){
   if(job!==prompt||get().seq!==seq||get().online===false)return
   if(answer(a.request==null?{tune:index,plan}:{tune:index,plan,request:a.request})){job=null;open=false}
  }
  const material=i=>i<0?me.hand[-1-i]:me.field[i].code
  const level=i=>i<0?db[material(i)].level:me.field[i].level
  const tuner=i=>!!(db[material(i)]?.type&4096)
  const chosen=new Set()
  const forced=q.accel?.slot,locked=!!q.accel,canSwitch=locked&&new Set(q.rows.map(r=>r.code)).size>1
  const automatic=locked&&!canSwitch&&quick&&sets.length===1
  if(locked)chosen.add(forced)
  if(quick)for(const slot of sets[0]){
   if(sets.length===1||tuner(slot)&&sets.every(s=>s.includes(slot)))chosen.add(slot)
  }
  const prompt={kind:'SELECT_CARD',rows:[],title:name(code)}
  const match=s=>[...chosen].every(i=>s.includes(i))
  const plan=()=>sets.findIndex(s=>s.length===chosen.size&&match(s))
  let eligible
  function update(){
   eligible=new Set(sets.filter(match).flat())
   prompt.rows=[...eligible].filter(i=>i>=0).map(slot=>({zone:4,slot,code:me.field[slot].code,enemy:false,label:chosen.has(slot)?'撤回':'选择'}))
   refresh()
  }
  function toggle(slot){
   if(automatic||slot===forced||job!==prompt||!eligible.has(slot))return
   if(!chosen.delete(slot))chosen.add(slot)
   update()
  }
  function undo(){
   if(automatic)return
   const last=[...chosen].findLast(i=>i!==forced)
   if(last!=null)toggle(last)
   else if(!locked||canSwitch)back()
  }
  function header(bar){
   bar.classList.add('tuning')
   const title=el('div','tuneTitle')
   title.append(el('strong','',name(code)),el('small','',locked?automatic?'加速同调 · 唯一组合':'方程式同调士必选':plan()>=0?(sets.length===1?'唯一组合 · 可调整':'已选齐 · 可调整'):chosen.size?'点选其余素材':'点击素材'))
   const stars=el('div','starSum'),sum=[...chosen].reduce((v,i)=>v+level(i),0),target=db[code].level
   const strip=el('div','starStrip')
   for(const i of chosen)strip.append(el('i',tuner(i)?'adjust':'support','★'.repeat(level(i))))
   strip.append(el('i','empty','☆'.repeat(Math.max(0,target-sum))))
   stars.append(strip,el('small','',([...chosen].map(level).join(' + ')||'0')+(sum===target?' = ':' / ')+target+' 星'))
   const ok=button('go','同调召唤',()=>{
    const n=plan()
    if(n>=0)commit(n)
   })
   ok.disabled=plan()<0
   const face=card(code);face.classList.add('tuneFace')
   bar.append(face,title,stars)
   for(const i of eligible)if(i<0){
    const selected=chosen.has(i)
    const pick=button(selected?'go':'',(selected?'✓ ':'')+'手牌 · '+name(material(i))+' ★'+level(i),()=>toggle(i))
    pick.setAttribute('aria-pressed',String(selected))
    pick.disabled=automatic
    pick.onmouseenter=pick.onfocus=()=>info(material(i))
    bar.append(pick)
   }
   if(!automatic)bar.append(ok)
   if(!locked||canSwitch)bar.append(button('cancelTune',locked?'返回选怪':'取消',back))
  }
  prompt.tune={header,chosen,undo,toggle,tuner,level,automatic,forced,locked,canSwitch}
  job=prompt;open=false;update()
  if(automatic)setTimeout(()=>commit(0),1300)
 }
 function paint(){
  const {me,q,seq,db}=get()
  if(!me||$('controls').hidden)return false
  if(before){showPreview();return true}
  if(job)return true
  if(q?.accel){
   stamp=seq;open=true
   if(get().quick&&q.rows.length===1&&autoSeq!==seq){autoSeq=seq;start(0);return true}
  }
  if(!q?.accel&&q&&q.kind!=='SELECT_IDLECMD'&&q.kind!=='SELECT_BATTLECMD')return false
  const legal=new Map()
  if(q?.accel||q?.kind==='SELECT_IDLECMD')q.rows.forEach((r,i)=>{if(r.zone===64&&(q.accel||r.label.startsWith('同调'))&&!legal.has(r.code))legal.set(r.code,i)})
  if(!open){
   const dock=el('div','zoneDock extraDock')
   const first=[...legal.keys()].sort((a,b)=>db[a].level-db[b].level)[0]
   const browse=filter=>{stamp=seq;only=filter;open=true;refresh()}
   const b=button('extraTab zoneTab','',()=>browse(false))
   b.append(card(0),el('small','','额外 '+me.extra.length))
   dock.append(b)
   if(legal.size){
    const id=first,index=legal.get(id)
    const ready=button('zoneReady extraReady','',()=>legal.size>1?browse(true):start(index))
    ready.append(el('strong','syncCount','可同调 '+legal.size),card(id),el('small','',name(id)))
    ready.onmouseenter=ready.onfocus=()=>info(id)
    ready.onmouseleave=ready.onblur=()=>info()
    drag.bind(ready,q,index,id,db[id],me,()=>start(index))
    dock.append(ready)
   }
   $('hand').append(dock)
   return false
  }
  $('controls').dataset.pick='extra'
  shelf.hidden=false;shelf.replaceChildren()
  const top=el('div','extraHead')
  if(q?.accel)top.append(el('strong','',pending?'核对素材…':'加速同调 · 选择怪兽'),
   el('small','',q.accel.removed?name(q.accel.removed)+'已离场 · 剩余 '+legal.size+' 种可选':legal.size>1?'效果已发动 · 可在确认前换怪':'效果已发动 · 仅此一种'))
  else top.append(el('strong','',pending?'正在核对素材…':'额外卡组　'+(legal.size?'可同调 '+legal.size+' 种':'暂无可同调怪兽')),
   el('small','',pending?'':'拖出或点击怪兽选择素材'),button('returnHand','返回手牌',close))
  if(!q?.accel&&legal.size&&legal.size<new Set(me.extra).size&&!pending)
   top.lastChild.before(button('',only?'查看全部':'只看可同调',()=>{only=!only;clearLayout();refresh()}))
  const row=el('div','extraRow pickGrid')
  const counts=new Map()
  for(const id of q?.accel?q.rows.map(r=>r.code):me.extra)counts.set(id,(counts.get(id)||0)+1)
  for(const [id,n] of [...counts].sort(([a],[b])=>Number(legal.has(b))-Number(legal.has(a))||db[a].level-db[b].level)){
   if(only&&!legal.has(id))continue
   const index=legal.get(id),ready=index!=null&&!pending
   const select=()=>{rememberList(row,layout);start(index)}
   const b=button('extraCard','',()=>ready?select():info(id))
   b.setAttribute('aria-label',name(id));b.setAttribute('aria-disabled',String(!ready))
   b.append(card(id),cardMeta(db[id],name(id),n))
   b.onmouseenter=b.onfocus=()=>info(id)
   if(q?.accel)timingHint(b,'row'+index,q.rows[index]?.missed,name,top)
   if(ready)drag.bind(b,q,index,id,db[id],me,select)
   row.append(b)
  }
  shelf.append(top)
  mountList(shelf,row,layout,refresh)
  return true
 }
 function active(){return !$('controls').hidden&&$('modal').hidden&&$('log').hidden&&!$('settings').open&&$('handDrag').hidden}
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&(open||job)&&active()){e.stopImmediatePropagation();if(job?.tune.locked){if(job.tune.canSwitch)back()}else job?back():close()}
 },true)
 // Consume the whole outside click so it cannot also play a card or operate the HUD.
 const outside=e=>e.button===0&&open&&!shelf.hidden&&!get().q?.accel&&active()&&!shelf.contains(e.target)&&!$('large').contains(e.target)
 window.addEventListener('pointerdown',e=>{
  if(e.button===2&&open&&active()){e.preventDefault();e.stopImmediatePropagation();close()}
  else if(outside(e)){e.preventDefault();e.stopImmediatePropagation()}
 },true)
 window.addEventListener('click',e=>{
  if(!outside(e))return
  e.preventDefault();e.stopImmediatePropagation();close()
 },true)
 return {preview,previewed,receive,paint,reset,close,get browsing(){return open&&!before&&!pending&&!get().q?.accel},get locked(){return !!(before||pending||job||get().q?.accel)},get prompt(){return job}}
}

