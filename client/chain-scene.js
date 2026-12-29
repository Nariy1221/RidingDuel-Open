import {origin,lane} from './card-location.js'
// The cards stay mounted across prompts, target selection and individual engine updates.
export function chainScene({card,name,fieldAnchor,seat}){
 const root=document.createElement('div')
 root.id='linkStage'
 const title=document.createElement('strong'),flow=document.createElement('div')
 flow.className='effectPath'
 root.append(flow,title)
 let shared=0,holding=false
 function sameSource(stack){
  const src=stack.at(-1),t=src.targets?.[0]
  if(src?.targets?.length!==1||t.gone||![4,8].includes(t.zone)||!t.publicCode)return 0
  const matches=stack.slice(0,-1).filter(l=>!l.left&&l.sourceP===t.p&&l.code===t.publicCode&&l.zone===t.zone&&l.slot===t.slot)
  return matches.length===1?matches[0].link:0
 }
 document.getElementById('app').append(root)
 const faces=new Map()
 const numbers=Array.from({length:256},(_,i)=>' ①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳'[i]||'('+i+')')
 const silenced=new Map(),missed=new Map()
 let multi=false,top=0,active=0
 const panel=document.createElement('div'),caption=document.createElement('div')
 panel.className='aimCard';caption.className='aimText'
 root.append(panel,caption)
 const tracks=new Map()
 let board=null,hover=0,delayed=0
 const side=p=>p===seat?'我方':'对方'
 const short=code=>code===100100516?'旋风':name(code)
 const svgNS='http://www.w3.org/2000/svg'
 const arc=document.createElementNS(svgNS,'svg')
 arc.setAttribute('viewBox','0 0 1600 900')
 arc.setAttribute('class','targetArc')
 root.append(arc)
 let stack=[],lastRef=null
 function curve(from,to,dock){
  arc.replaceChildren()
  arc.dataset.from=from;arc.dataset.to=to
  const x=i=>800+faces.get(i).x
  const left=x(to),right=x(from),y=dock?192:260,high=dock?156:166
  const path=document.createElementNS(svgNS,'path')
  path.setAttribute('d','M '+right+' '+y+' C '+right+' '+high+' '+left+' '+high+' '+left+' '+(y+12))
  path.setAttribute('pathLength','1')
  const tip=document.createElementNS(svgNS,'path')
  tip.setAttribute('d','M -16 -12 L 0 15 L 16 -12 L 0 -6 Z')
  tip.setAttribute('transform','translate('+left+' '+(y+12)+') scale('+(dock?.55:1)+')')
  arc.setAttribute('class','targetArc '+(dock?'small':'wide'))
  arc.append(path,tip)
 }
 function sources(t){
  if(!t?.ref)return []
  return stack.filter(l=>!l.done&&l.targets.some(x=>x.ref===t.ref)).map(l=>l.link)
 }
 function badgeFor(el,ids){
  if(ids.length<2)return
  const note=document.createElement('small')
  note.className='commonAim'
  note.textContent=ids.map(i=>numbers[i]||i).join('')+' 指定'
  el.append(note)
 }
 function resetAim(){
  arc.replaceChildren()
  for(const note of root.querySelectorAll('.commonAim'))note.remove()
  document.querySelectorAll('.aimChoice').forEach(x=>x.classList.remove('aimChoice'))
  for(const [spot,id] of tracks){cancelAnimationFrame(id);spot.remove()}
  tracks.clear();clearTimeout(delayed)
  if(!caption.hidden)for(const anim of caption.getAnimations())anim.cancel()
  panel.hidden=caption.hidden=true
  root.classList.remove('aiming','following')
  for(const f of faces.values())f.el.classList.remove('viewing','aimed')
 }
 function mark(c,broken=false){
  if(!c||c.gone||![4,8].includes(c.zone))return
  const field={p:c.p^seat,i:c.slot+(c.zone===8?5:0),box:true}
  let highlighted=null
  const pointer=document.createElement('div');root.append(pointer)
  pointer.className='aimSpot'+(broken?' broken':'')
  function track(){
   const pt=fieldAnchor(field)
   const controls=document.getElementById('controls'),ops=document.getElementById('ops')
   const covered=pt&&!controls.hidden&&ops.offsetHeight&&(pt.y+90)*root.clientWidth/1600>ops.getBoundingClientRect().top-root.getBoundingClientRect().top
   const button=covered?ops.querySelector('[data-dest="'+c.p+'-'+c.zone+'-'+c.slot+'"]'):null
   if(button!==highlighted){
    highlighted?.classList.remove('aimChoice');highlighted=button;button?.classList.add('aimChoice')
   }
   pointer.hidden=!pt||!!covered&&!broken
   if(!pointer.hidden){
    pointer.style.transform='translate('+pt.x+'px,'+pt.y+'px)'
    pointer.style.setProperty('--aim-w',(pt.w??98)+'px')
    pointer.style.setProperty('--aim-h',(pt.h??119)+'px')
   }
   tracks.set(pointer,requestAnimationFrame(track))
  }
  track()
 }
 function describe(c){
  const s=board.sides[c.p]
  const code=c.publicCode||(c.gone?0:c.zone===16?s.grave[c.slot]:c.zone===32?s.banished?.[c.slot]:[4,8].includes(c.zone)?s.field[c.slot+(c.zone===8?5:0)]?.code:0)
  const place=origin({...c,enemy:c.p!==seat})+(!code&&[4,8].includes(c.zone)?' · '+lane(c.slot):'')
  const hidden=c.zone===32?'未公开':'盖卡'
  return {text:place+' '+(code?short(code):hidden),place,code,hidden,status:c.gone?(c.revivedBy?'已由'+numbers[c.revivedBy]+'复活':c.outcome||'已离场'):''}
 }
 function aim(i=top){
  resetAim()
  const f=faces.get(i),mode=root.dataset.mode
  if(!board||!f||!['dock','rest','resolve'].includes(mode))return
  if(f.el.dataset.denied)return
  const list=f.targets||[]
  const source=stack.find(l=>l.link===i)
  const lost=mode==='resolve'&&source?.lostSource
  const deadTarget=mode==='resolve'&&list.length===1&&list[0].gone&&list[0].destroyedBy&&list[0].originLink
  if(hover)f.el.classList.add('viewing')
  if(mode==='dock'&&hover){
   const incoming=stack.filter(l=>!l.done&&sameSource(stack.filter(x=>x.link<=l.link))===i)
   if(incoming.length){
    for(const l of incoming)faces.get(l.link)?.el.classList.add('aimed')
    root.classList.add('aiming');caption.hidden=false
    caption.textContent=incoming.map(l=>numbers[l.link]).join('')+' 指定 '+numbers[i]+' '+f.who+short(f.code)
    if(incoming.length===1)curve(incoming[0].link,i,true)
    return
   }
  }
  if(!list.length)return
  const ids=sources(list[0])
  const targets=list.map(describe),many=list.length>1
  const prefix=(multi?(numbers[i]||i)+' ':'')+f.who+short(f.code)
  const left=targets.filter(t=>!t.status).length
  const verb=[27551,97077563].includes(f.code)?'复活':f.code===100100516?'破坏':f.code===97268402?'无效':'指定'
  const show=mode==='resolve'||(mode==='dock'&&(hover||ids.length>1||list[0].revivedBy)&&list.some(t=>t.zone===16))
  root.classList.add('aiming')
  caption.hidden=false
  const action=active===i?verb:'指定'
  const detail=targets.map(t=>t.text+(t.status?'（'+t.status+'）':'')).join('、')
  caption.textContent=prefix+' → '+action+' '+detail
  if(many&&show)caption.textContent=prefix+' · '+(!left?'没有剩余对象':left===list.length?'指定 '+left+' 张':'剩余 '+left+' 张对象')
  if(!many&&!left)caption.textContent=prefix+' · '+(targets[0].code?short(targets[0].code):targets[0].place)+(targets[0].status||'已离场')
  if(!show&&many&&left<list.length)caption.textContent=prefix+' · '+targets.map(t=>t.place+' '+(t.status||'待处理')).join('、')
  if(!left&&mode!=='resolve'&&!list[0].revivedBy)caption.textContent=prefix+' · 没有剩余对象'
  if(lost){
   const reason=source.destroyedBy?'已被'+numbers[source.destroyedBy]+'旋风破坏':'已离场'
   caption.textContent=prefix+reason+'，未能复活'
   f.el.classList.add('lostSource')
  }
  if(deadTarget&&faces.has(deadTarget)){
   const t=list[0]
   const recipient=faces.get(deadTarget)
   recipient.el.classList.add('formerTarget')
   caption.textContent=prefix+' · '+numbers[deadTarget]+short(t.publicCode)+'已被'+numbers[t.destroyedBy]+'破坏'
   return
  }
  if(show&&mode==='resolve'&&shared&&!lost){
   const a=faces.get(shared)
   if(i-shared>1)curve(i,shared,false)
   badgeFor(a.el,ids)
   caption.textContent=prefix+' → '+(f.code===9753964?'无效':verb)+' '+numbers[shared]+' '+a.who+short(a.code)
   return
  }
  if(show){
   const reuse=!many&&list[0].ref&&list[0].ref===lastRef&&panel.firstElementChild
   if(!reuse)panel.replaceChildren()
   lastRef=many?null:list[0].ref
   panel.classList.toggle('many',many)
   panel.classList.toggle('empty',!left||!!lost)
   panel.classList.toggle('interrupted',!!lost)
   panel.style.setProperty('--count',targets.length)
   for(const t of targets){
    const cell=reuse||document.createElement('div')
    if(reuse)cell.querySelectorAll('span,b,small').forEach(x=>x.remove())
    cell.className='aimItem'+(t.status?' gone':'')
    if(!reuse){
     if(t.code)cell.append(card(t.code))
     else {const back=document.createElement('div');back.className='aimBack';back.textContent=t.hidden;cell.append(back)}
    }
    if(many||t.status||lost){
     const label=document.createElement('span')
     label.textContent=lost&&!t.status?'仍在墓地':t.place
     cell.append(label)
    }
    if(t.status){const state=document.createElement('b');state.textContent=t.status;cell.append(state)}
    if(!many&&!t.status)badgeFor(cell,ids)
    if(!reuse)panel.append(cell)
   }
   panel.hidden=false
  }
  if(mode!=='resolve'){
   const linked=mode==='dock'&&sameSource(stack.filter(l=>l.link<=i))
   if(linked&&faces.has(linked)){
    const dest=faces.get(linked)
    dest.el.classList.add('aimed')
    if(i-linked>1||hover)curve(i,linked,true)
    caption.textContent=!hover&&ids.length>1?ids.map(j=>numbers[j]).join('')+' 指定 '+numbers[linked]+' '+dest.who+short(dest.code):prefix+' → '+numbers[linked]+' '+dest.who+short(dest.code)
   }else list.forEach(t=>mark(t))
  }
 }
 function previewTargets(list){
  resetAim()
  list.forEach(t=>mark(t))
 }
 function sync(g){
  if(g.frames?.length)return
  board=g;hover=0;stack=g.links||[]
  for(const l of g.links||[]){
   const f=faces.get(l.link)
   if(f&&f.code===l.code)f.targets=l.targets
  }
  // A placement answer can close the same link without another target
  // event. Keep its live tracker and opacity through that handoff.
  if(g.closedChain?.length&&!stack.length&&tracks.size&&root.dataset.mode==='rest')return
  if(!g.events.some(e=>e.kind==='chain'||e.kind==='target'))aim()
 }
 function inspect(i){
  if(active||root.dataset.mode!=='dock')return
  hover=i;aim(i||top)
 }
 function follow(e,old){
  resetAim()
  const code=old.sides[e.p].field[e.i]?.code
  caption.hidden=false;root.classList.add('following')
  caption.textContent='活死人的呼声离场，复活的'+(code?name(code):'怪兽')+'随之破坏'
  mark({p:e.p,zone:4,slot:e.i},true)
 }
 resetAim()
 function clear(){
  resetAim();hover=0
  for(const f of faces.values()){f.el.remove();f.wire.remove()}
  faces.clear();multi=false;top=active=0
  silenced.clear();missed.clear();root.classList.remove('longStack','rapid','dust910');root.dataset.mode='idle';title.textContent=''
  shared=0;holding=false;flow.hidden=true;lastRef=null;stack=[]
 }
 clear()
 function ensure(l){
  if(faces.has(l.link))return
  const el=document.createElement('div')
  el.className='face';el.dataset.slot=l.link
  const img=card(l.code),badge=document.createElement('b')
  const p=l.p^seat,who=p?'对方':'我方'
  el.dataset.side=p?'opponent':'self'
  el.setAttribute('aria-label',who+' '+name(l.code))
  const owner=document.createElement('span')
  owner.textContent=who+(l.code===11069680?(l.zone===2?' · 丢弃':l.zone===16?' · 苏生':''):'')
  badge.append(owner,String(l.link))
  el.append(img,badge);root.append(el)
  const i=l.i??(l.slot+(l.zone===8?5:0))
  const point=[4,8].includes(l.zone)&&i>=0&&i<10?fieldAnchor({p:(l.sourceP??l.p)^seat,i}):null
  const x=p?Math.max(165,(point?.x??980)-800):Math.min(-165,(point?.x??620)-800)
  const y=p?Math.min(-156,(point?.y??218)-450):Math.max(156,(point?.y??714)-450)
  const origin='translate('+x+'px,'+y+'px) rotate('+(p?8:-8)+'deg) scale(.21)'
  const wire=document.createElement('div')
  wire.className='wire';wire.dataset.from=l.link;wire.style.opacity='0';root.prepend(wire)
  faces.set(l.link,{el,wire,code:l.code,badge,origin,who,targets:l.targets||[]})
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')inspect(l.link)})
  el.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&hover===l.link)inspect(0)})
  el.addEventListener('pointerdown',e=>{
   if(active||e.button!==0)return
   e.stopPropagation()
   if(e.pointerType!=='mouse'){
    inspect(l.link);delayed=setTimeout(()=>inspect(0),1800)
   }
  })
  el.style.transform=origin
  void el.offsetWidth
 }
 function layout(mode){
  if(mode!=='resolve')root.classList.remove('counter')
  root.dataset.mode=mode
  const dock=mode==='dock',res=mode==='resolve',single=mode==='single'
  const paired=res&&shared
  const cross=paired&&top-shared>1
  const targeted=res&&!paired&&faces.get(top)?.targets?.length
  const originalMissing=res&&stack.at(-1)?.targets?.length===1&&stack.at(-1).targets.some(t=>t.gone&&t.originLink&&t.destroyedBy)
  const sourceMissing=res&&stack.at(-1)?.lostSource
  const n=top,wide=n>5||n===5&&root.classList.contains('rapid')
  const endpoint=shared||(originalMissing?stack.at(-1).targets[0].originLink:0)
  const compact=i=>n>8&&i<top-2&&i!==endpoint
  const gap=dock?Math.min(109,1330/n):single?0:res&&root.classList.contains('counter')?320:res?206:244
  const y=dock?-197:single?-38:-14
  // Retain chain order. Reserve extra space for the two ends of the current action.
  const positions=[0]
  const radius=i=>i===top?118:i===endpoint?98:compact(i)?32:47
  for(let b=1;b<n;b++){
   const i=top-b
   positions.push(positions[b-1]-(paired&&!cross&&b===1?370:radius(i)+radius(i+1)+35))
  }
  const limit=targeted&&!originalMissing?565:1300
  const width=Math.min(limit,-positions.at(-1))
  const center=targeted&&!originalMissing?-150:width/2
  const offset=b=>wide&&!dock?center+(positions[b]??positions.at(-1))*width/(-positions.at(-1)||1):originalMissing?((n-1)/2-b)*242:sourceMissing&&n===2?-120-b*235:cross?((n-1)/2-b)*(n>=4?242:268):paired?(n>2?90:0)+185-(b?370+(b-1)*222:0):targeted?-150-Math.min(b,n)*(n>3?132:184):(.5*(n-1)-Math.min(b,n))*gap
  flow.hidden=!paired||!!cross
  flow.className='effectPath'
  if(paired&&!cross){
   flow.style.left=(800+offset(1)+109)+'px'
   flow.dataset.to=shared
   void flow.offsetWidth
   flow.classList.add('moving')
  }
  for(const [i,{el,badge,origin,wire}] of faces){
   const back=top-i,live=back===0
   const x=offset(back),prev=offset(back+1)
   faces.get(i).x=x
   wire.style.opacity=multi&&i>1&&back<n-1&&!(paired&&!cross&&live)?'1':'0'
   wire.style.transform='translate('+((x+prev)/2)+'px,'+y+'px) scale('+((x-prev)/300)+','+(dock?.54:1)+')'
   el.classList.toggle('recipient',!!paired&&shared===i)
   const src=stack.find(l=>l.link===i)
   el.classList.remove('formerTarget')
   const badgeText=res&&src?.destroyedBy&&(!live||src.lostSource)?'已被'+numbers[src.destroyedBy]+'破坏':''
   if(badgeText)el.dataset.departed=badgeText
   else delete el.dataset.departed
   const disabled=src?.zone===4&&!src.left&&board?.sides[src.sourceP].field[src.slot]?.disabled
   el.classList.toggle('mutedSource',!!disabled&&!live&&res)
   el.classList.toggle('folded',compact(i))
   el.classList.toggle('minor',wide&&!dock&&!live&&i!==endpoint)
   if(silenced.has(i)&&!live)el.dataset.sealed='被'+numbers[silenced.get(i)]+'无效'
   else delete el.dataset.sealed
   const size=compact(i)?.33:wide&&!dock&&!live&&i!==endpoint?Math.min(.43,.43*width/-positions.at(-1)):originalMissing&&stack.at(-1).targets[0].originLink===i?.82:paired&&shared===i?.87:dock?(live?.34:.28):single?.78:live?(res?1.08:1):res?.59:.78
   const angle=wide||dock||paired&&shared===i?0:single?0:live?(res?0:4):-7
   badge.hidden=!multi
   el.style.zIndex=1+i
   el.style.opacity=back>=n||mode==='rest'?'0':'1'
   el.style.transform=mode==='rest'?origin:'translate('+x+'px,'+(y+(live?0:dock?0:-18))+'px) rotate('+angle+'deg) scale('+size+')'
   el.classList.toggle('lead',live)
   el.classList.toggle('lit',live&&active===i)
  }
  const current=faces.get(top)
  root.dataset.side=current?.el.dataset.side||''
  aim()
  title.textContent=multi&&current?(active?'结算 ':'连锁 ')+(numbers[top]||top)+' · '+current.who+' '+name(current.code):''
 }
 function restore(links){
  if(!links.length||faces.size)return
  stack=links
  multi=links.length>1
  for(const l of links)if(!l.done){ensure(l);top=l.link}
  if(top)layout(multi?'dock':'rest')
 }
 function deny(e){
  const f=faces.get(e.link)
  if(!f||f.el.dataset.denied)return
  resetAim()
  const broken=e.reason==='发动无效'
  f.el.dataset.denied=e.reason
  const label=document.createElement('em')
  label.textContent=e.reason
  f.el.append(label)
  if(broken){
   f.el.classList.add('cut')
   faces.get(e.link+1)?.wire.classList.add('sever')
   const leader=faces.get(top)?.el
   if(leader&&leader!==f.el){
    const a=leader.getBoundingClientRect(),b=f.el.getBoundingClientRect(),rect=root.getBoundingClientRect()
    const x=r=>(r.left+r.width/2-rect.left)*1600/rect.width
    const arc=document.createElement('div')
    arc.className='cutArc'
    arc.style.left=x(b)+'px';arc.style.width=Math.max(0,x(a)-x(b))+'px'
    root.append(arc);arc.onanimationend=()=>arc.remove()
   }
  }else{
   f.el.classList.add('silenced')
   if(shared&&e.link===top){flow.classList.add('blocked');arc.classList.add('blocked')}
  }
  if(!broken&&silenced.has(e.link))title.textContent=numbers[e.link]+short(f.code)+' · 已被'+numbers[silenced.get(e.link)]+'遮蒙者无效'
  else if(!broken)title.textContent=(multi?(numbers[e.link]||e.link)+' ':'')+f.who+name(f.code)+' · '+e.reason
 }
 function play(mode,e,g){
  if(mode==='fade'){
   // Fade inside the existing effect, keeping the frame attached to the
   // moving body. Never delay input or leave a detached marker behind.
   if(root.dataset.mode!=='rest'||caption.hidden)return
   const duration=Math.min(150,e/2)
   for(const el of [caption,...tracks.keys()]){
    el.animate([{opacity:1},{opacity:0}],{duration,delay:e-duration,easing:'ease-out',fill:'forwards'})
   }
   return
  }
  if(mode==='finish')return clear()
  if(mode==='pending'){
   resetAim();holding=false;flow.hidden=true;active=0;top=e.link-1
   stack=e.stack.slice(0,-1)
   root.dataset.mode='pending'
   for(const [i,f] of faces){
    f.wire.style.opacity='0'
    f.el.classList.remove('lit','lead')
    if(i>top){
     f.el.style.opacity='0';f.el.style.transform='translate(0px,-205px) scale(.25)'
     setTimeout(()=>f.el.remove(),360);f.wire.remove();faces.delete(i);continue
    }
    f.el.style.transform='translate('+(560-(top-i)*92)+'px,-200px) scale(.39)'
    f.el.style.opacity='1'
   }
   title.textContent=(numbers[top]||top)+' '+short(stack.at(-1).code)+' · 待结算'
   return
  }
  if(mode==='result'){
   const src=stack.at(-1),dest=src?.targets?.[0]
   if(missed.has(e.link)&&!e.lostSource&&src?.code===40975574){
    const summon=g.events.find(x=>x.kind==='arrival'&&x.p===src.p&&x.special)
    const monster=summon&&g.sides[summon.p].field[summon.i]
    if(monster?.code&&monster.position&5){
     root.classList.add('aiming');caption.hidden=false
     caption.textContent=missed.get(e.link).join('')+'遮蒙者未生效 · '+numbers[e.link]+short(src.code)+'特殊召唤'+short(monster.code)
    }
   }
   if(src?.code===97268402&&shared&&dest&&!dest.gone&&g.sides[dest.p].field[dest.slot]?.disabled&&!src.negated)
    silenced.set(shared,e.link)
   return
  }
  if(mode==='hold'){
   holding=!!shared||e.depth>=4
   return holding
  }
  if(mode==='deny')return deny(e)
  if(mode==='skip'){
   const f=faces.get(e.link)
   if(f){if(!f.el.dataset.denied)deny({link:e.link,reason:'发动无效'});f.el.classList.add('skipped')}
   return
  }
  if(mode==='follow')return follow(e,g)
  if(mode==='bond'){
   const a=fieldAnchor({p:e.p^seat,i:e.i}),b=fieldAnchor({p:e.binding.owner^seat,i:e.binding.monster})
   if(a&&b){
    const line=document.createElement('div')
    const dx=b.x-a.x,dy=b.y-a.y+19
    line.className='callBond'
    line.style.cssText='left:'+a.x+'px;top:'+(a.y+35)+'px;width:'+Math.hypot(dx,dy)+'px;transform:rotate('+Math.atan2(dy,dx)+'rad)'
    root.append(line)
    setTimeout(()=>line.remove(),1550)
   }
   return
  }
  if(mode==='target'){
   stack=g.links||[]
   const f=faces.get(e.link)
   if(f){
    board=g;f.targets=g.links?.find(l=>l.link===e.link)?.targets||[e.dest]
    // The next packet can supersede a single activation before its dock cue.
    if(root.dataset.mode==='single'&&e.link===top)layout('rest')
    else aim(e.link)
    return !caption.hidden
   }
   return
  }
  if(mode==='build'){
   if(e.link===1)clear()
   // Cost selection is actionable immediately. Resolve will ensure the card again.
   if(costChoice936(e,g))return
   root.classList.toggle('dust910',e.code===44508094&&e.zone===4&&e.slot===0&&e.link<=3)
   const links=g.closedChain?.length?g.closedChain:g.links||[]
   for(const l of links)if(l.link<e.link)ensure(l)
   ensure(e)
   board=g
   top=e.link;multi=top>1;active=0
   // Keep the first link at its field origin. A second link expands both
   // existing faces without replaying the first activation.
   layout(multi?'build':e.monster?'single':'rest')
  }else if(mode==='dock'){
   if(top)layout(multi?'dock':'rest')
  }else if(mode==='resolve'){
   root.classList.toggle('dust910',e.stack.at(-1)?.code===44508094&&e.stack.at(-1)?.zone===4&&e.depth<=3)
   const resume=root.dataset.mode==='pending'
   board=g;hover=0;holding=false;stack=e.stack;shared=sameSource(stack)
   root.classList.toggle('longStack',e.depth>=4)
   root.classList.toggle('rapid',e.depth>=6)
   for(const l of e.stack){ensure(l);faces.get(l.link).targets=l.targets}
   active=top=e.link;multi=e.depth>1
   root.classList.toggle('counter',!!e.denials?.some(d=>d.reason==='发动无效'))
   layout(!multi&&stack.at(-1)?.zone===8?'rest':'resolve')
   if(resume)title.textContent='继续结算 '+(numbers[top]||top)+' '+short(stack.at(-1).code)+(stack.at(-1).code===53582587?' · 破坏场上所有怪兽':'')
   if(e.stopTune)title.textContent=e.stopTune
   if(e.depth>=6){
    const src=stack.at(-1),t=src.targets[0],id=numbers[e.link]
    if(!e.denials?.length&&src.code===97268402&&t?.gone&&t.originLink&&t.destroyedBy){
     if(!missed.has(t.originLink))missed.set(t.originLink,[])
     missed.get(t.originLink).push(id)
     caption.textContent=id+'遮蒙者未生效 · '+numbers[t.originLink]+short(t.publicCode)+'已被'+numbers[t.destroyedBy]+'破坏'
    }else if(src.code===53582587){
     title.textContent=id+' 激流葬 · 破坏场上怪兽'
    }else if(src.code===100100516&&src.destroyedBy&&shared){
     caption.textContent=id+'旋风已被破坏，仍破坏'+numbers[shared]+short(faces.get(shared).code)
    }else if(missed.has(e.link)&&!e.denials?.length&&!src.targets.length){
     title.textContent=missed.get(e.link).join('')+'遮蒙者未生效 · '+id+short(src.code)+'继续结算'
    }
   }
  }else if(mode==='pop'){
   board=g
   stack=stack.filter(l=>l.link<e.link)
   const f=faces.get(e.link)
   if(!f)return
   if(!f.el.dataset.denied)f.el.classList.add('spent')
   f.wire.remove()
   f.el.style.opacity='0'
   f.el.style.transform+=' translateY(-170px) scale(.68)'
   setTimeout(()=>f.el.remove(),280)
   faces.delete(e.link);active=0;top=e.link-1
   for(const l of e.remaining||[])if(faces.has(l.link))faces.get(l.link).targets=l.targets
   if(top&&holding){
    holding=false;shared=0;flow.hidden=true;resetAim()
    title.textContent=''
    root.dataset.mode='passage'
   }else if(top)layout('dock')
   else clear()
  }
 }
 return {previewTargets,play,restore,clear,sync}
}

export function costChoice936(e,g){
 if(e.link!==1||!g.prompt)return false
 return e.code===9742784&&e.zone===16&&g.prompt.kind==='SELECT_CARD'&&g.prompt.rows.some(r=>r.zone===2)
  ||e.code===37799519&&[2,16].includes(e.zone)&&['SELECT_UNSELECT_CARD','SELECT_CARD'].includes(g.prompt.kind)&&g.prompt.rows.some(r=>r.zone===4)
}
