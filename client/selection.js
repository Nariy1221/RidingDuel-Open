import {cardMeta,mountList,rememberList} from './card-list.js'
import {origin,lane} from './card-location.js'
import {timingHint} from './timing-hint.js'
const $=id=>document.getElementById(id)
function node(tag,cls,text=''){
 const el=document.createElement(tag);el.className=cls;el.textContent=text;return el
}
function button(cls,text,fn){
 const b=node('button',cls,text)
 b.onclick=e=>{if(e.detail<2)fn()}
 return b
}
export function selectionUI({seat,preferTable=()=>false,forecastChoice,choose,answer,info,name,card,lookup,multi,valid,refresh}){
 const rail=node('aside','worldRail'),targets=node('section','fieldPick'),bar=node('section','pickBar')
 $('app').append(rail,targets,bar)
 const heading=node('div','worldHead','高速世界 Ⅱ'),value=node('b','')
 heading.append(value);rail.append(heading)
 const rows=[4,7,10].map((cost,i)=>{
  const b=node('button','worldEffect')
  b.dataset.cost=cost
  b.append(node('b','',cost),node('span','',['展示伤害','抽牌','破坏'][i]),node('small','','1 张'))
  rail.append(b);return b
 })
 const notice=node('div','worldConfirm')
 rail.append(notice)
 let list=null
 function enter(g,old){
  const q=g.prompt
  if(!list||!old||list.q!==old.prompt||q?.kind!=='SELECT_UNSELECT_CARD'||list.q.kind!==q.kind||
   g.turn!==old.turn||g.links.length!==old.links.length||!q.rows.some(r=>list.order.has(key(r)))||
   ![q,list.q].some(p=>p.rows.some(r=>r.label.startsWith('撤回')))){
   list=null
  }else list.q=q
 }
 // Preserve displayed order across engine responses. Answer indices are valid only for the latest prompt.
 const key=r=>[!!r.enemy,r.zone,r.slot,r.code].join(':')
 let lastPick=null,expanded=null,live=null,undo=null
 let boardPrompt=null,hit=null,ready=new Set(),handUpdate=null
 function dismiss(inCockpit=false){
  if(boardPrompt&&!inCockpit){
   const exit=node('div','fieldPick leaving')
   exit.inert=true
   exit.append(...targets.childNodes)
   targets.before(exit)
   setTimeout(()=>exit.remove(),200)
  }
  reset()
 }
 function reset(next){
  hit=live=undo=handUpdate=null
  if(next&&expanded!==next)expanded=null
  if(!next||boardPrompt!==next){
   boardPrompt=null;targets.replaceChildren();targets.hidden=true
  }
  bar.classList.remove('tuning');bar.replaceChildren()
  bar.hidden=notice.hidden=true
  $('controls').removeAttribute('data-pick')
  for(const b of rows)b.disabled=true
 }
 reset();rail.hidden=true
 function world(g,enabled){
  rail.hidden=!g
  if(!g){ready.clear();return}
  const me=g.sides[seat],q=g.prompt
  const spells=me.hand.filter(code=>name(code).startsWith('高速魔法')).length
  value.textContent=me.sp+' / 12 SPC'
  const idle=enabled&&q?.kind==='SELECT_IDLECMD'
  const legal=new Set()
  for(const b of rows){
   const cost=+b.dataset.cost
   const i=idle?q.rows.findIndex(r=>r.code===511600374&&parseInt(r.label)===cost):-1
   b.disabled=i<0
   if(cost===4)b.lastChild.textContent=spells*800+' LP'
   const alone=cost===10&&!g.sides[1-seat].field.some(Boolean)
   const why=me.sp<cost?'还差 '+(cost-me.sp)+' SPC':!idle?'等待我方主要阶段可操作时':cost===4&&!spells?'手牌没有高速魔法':cost===10&&!g.sides.some(s=>s.field.some(Boolean))?'场上没有可破坏的卡':'当前无法发动'
   b.title=i<0?why:'支付 '+cost+' SPC · '+(cost===4?'展示全部高速魔法，每张造成 800 伤害':cost===7?'抽 1 张卡':alone?'只能破坏己方卡':'选择场上 1 张卡破坏')
   b.classList.toggle('unlocked',i>=0&&!ready.has(cost))
   if(i<0)continue
   legal.add(cost)
   b.onclick=()=>{
    if(cost!==4&&!alone)return choose(q,i)
    notice.replaceChildren(node('p','',alone?'只能破坏己方卡，支付 10 SPC？':'展示手中全部 '+spells+' 张高速魔法，支付 4 SPC？'),
     button('','取消',()=>notice.hidden=true),button('go','发动',()=>choose(q,i)))
    notice.hidden=false
   }
  }
  if(idle)ready=legal
 }
 document.addEventListener('pointerdown',e=>{if(!rail.contains(e.target))notice.hidden=true})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')notice.hidden=true})
 function attackTargets(q,g){
  const {slot,replay,original,arrivals}=q.battle
  const attacker=g.sides[seat].field[slot]
  if(!attacker||!q.rows.every(r=>!r.zone||r.enemy&&r.zone===4))return false
  $('controls').dataset.pick='attack';hit=()=>true
  if(boardPrompt===q)return true
  boardPrompt=q
  targets.className='fieldPick attackPick';targets.hidden=false
  const panel=node('div','attackPanel'),row=node('div','attackRow')
  const title=node('strong','attackTitle',replay?'攻击卷回 · 重新选择目标':'选择攻击目标')
  panel.append(title)
  const field=g.sides[1-seat].field.slice(0,5)
  const newcomers=arrivals.map(i=>field[i]).filter(Boolean).map(c=>c.code?name(c.code):'里侧怪兽')
  const {direct,departed,progress,afterStop}=q.battle
  if(progress?.mode&&!replay)panel.append(node('div','attackReason',progress.mode==='special'?'可对特召怪兽各攻击一次':'每只怪兽各攻击一次'))
  if(replay){
   const reason=original===null?'原目标'+(departed?'「'+name(departed)+'」':'')+'已离场':
    original===-1&&!direct?(newcomers.length?newcomers.join('、')+'登场，':'')+'无法继续直接攻击':
    newcomers.length?'对方召唤了'+newcomers.join('、'):'可攻击的对象发生了变化'
   panel.append(node('div','attackReason',reason))
  }
  if(direct){
   const rider=button('opponentCard riderTarget','',()=>choose(q,0))
   const helmet=node('span','helmet')
   helmet.innerHTML='<svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="60" fill="#102334" stroke="#faad69" stroke-width="2"/><path fill="#ffb772" d="M23 76Q13 26 59 22Q98 18 107 60L73 52Q57 52 62 68L71 78L104 81L99 100L57 108Z"/><path fill="#72dbdf" d="M68 59L108 66L105 76L75 72Z"/><path fill="#8f4227" d="M28 52L56 32L47 54L37 64Z"/><circle cx="48" cy="68" r="10" fill="#242f3f" stroke="#ffe3b6" stroke-width="3"/></svg>'
   rider.append(node('small','','对方骑手'),helmet,node('strong','','LP '+g.sides[1-seat].lp),node('b','','直接攻击'))
   if(replay&&original===-1)rider.append(node('em','','原目标'))
   if(field.some(Boolean))row.classList.add('mixedTargets')
   row.append(rider)
  }
  field.forEach((c,i)=>{
   if(!c)return
   const index=q.rows.findIndex(r=>r.zone===4&&r.enemy&&r.slot===i)
   const b=index<0?node('div','opponentCard inactive'):button('opponentCard','',()=>{
    b.setAttribute('aria-pressed','true');choose(q,index)
   })
   b.dataset.slot=i
   const action=replay&&i===original?'原目标':replay&&arrivals.includes(i)?'新登场':''
   const stat=!c.code?'守 ？':c.position&12?'守 '+c.defense:'攻 '+c.attack
   b.append(card(c.code),node('strong','',c.code?name(c.code):'里侧怪兽'),node('b','',stat))
   const prior=progress?.targets[i],hits=prior?.hits||0
   const special=progress?.mode==='special'&&prior?.special
   if(index<0&&hits&&progress?.mode){
    b.tabIndex=0;b.setAttribute('aria-disabled','true')
    b.append(node('em','spentLabel','✓ 已攻击'),node('span','lockReason','本次战斗阶段已攻击过此目标'))
   }else if(index<0){
    const guarded=q.battle.guarded?.includes(i)
    const why=guarded?'冲锋陷阵的队长\n正在保护此卡':'不能成为本次攻击对象'
    b.tabIndex=0;b.setAttribute('aria-disabled','true')
    b.append(node('em','lockedLabel',guarded?'受保护':'不可攻击'),node('span','lockReason',why))
   }else if(action)b.append(node('em','',action))
   else if(hits)b.append(node('em','hitCount','已打 '+hits+' 次'))
   else if(progress?.mode==='special'&&prior?.special!=null){
    b.append(node('em',special?'':'normalTarget',special?'特召':'通召'))
    if(!special)b.append(node('span','lockReason','选它后不能继续逐只攻击'))
   }
   b.onmouseenter=b.onfocus=()=>info(c.code)
   row.append(b)
  })
  const source=node('div','attackSource',name(attacker.code)+'　攻 '+attacker.attack)
  if(progress?.total>0){
   const {used,total}=progress
   const text=replay?'第 '+used+' 次攻击':total>used?'剩余 '+(total-used)+' 次':'可再攻击'
   source.append(node('span','attempts',text))
  }
  panel.append(row,source)
  for(const [i,r] of q.rows.entries())if(!r.zone&&!(direct&&i===0)){
   const cancel=button('cancelAttack',r.label,()=>choose(q,i))
   if(replay&&r.label==='放弃本次攻击')cancel.append(node('small','',afterStop?'放弃后仍可攻击 '+afterStop+' 次':'将消耗这次攻击机会'))
   if(replay){
    // A click carried over from the preceding prompt must not consume an attack.
    cancel.addEventListener('mousedown',e=>{if(e.button!==0)e.preventDefault()})
    const readyAt=performance.now()+320
    cancel.addEventListener('click',e=>{if(performance.now()<readyAt||e.detail>1)e.stopImmediatePropagation()},true)
   }
   panel.append(cancel)
  }
  targets.append(panel)
  return true
 }
 function prompt(q,g){
  if(q.battle&&attackTargets(q,g))return true
  if(!['SELECT_CARD','SELECT_TRIBUTE','SELECT_UNSELECT_CARD','SELECT_SUM'].includes(q.kind))return false
  const all=q.rows.map((r,i)=>({r,i})),items=all.filter(({r})=>r.zone)
  if(!items.length)return false
  const field=items.every(({r})=>[4,8].includes(r.zone)&&r.slot<5)
  const hand=items.every(({r})=>r.hand!=null)&&new Set(items.map(({r})=>r.hand)).size===items.length
  const pile=items.every(({r})=>[1,16,32,64].includes(r.zone)&&r.code)
  if(!field&&!hand&&!pile)return false
  if(field&&new Set(items.map(({r})=>[r.enemy,r.zone,r.slot].join('-'))).size!==items.length)return false
  const mode=field?'field':hand?'hand':'pile'
  const picked=({r,i})=>multi.has(i)||r.label.startsWith('撤回')
  const link=g.links.at(-1)
  const tune=q.tune
  const movable=field&&q.kind==='SELECT_CARD'&&!!(link||tune)
  let title=({40975574:'红莲共鸣者 · 选择决定回复量的怪兽',511600374:'高速世界 · 选择破坏对象',100100516:'旋风 · 选择破坏对象',74860293:'废品破坏王 · 选择破坏对象',41197012:'真红莲地毯 · 选择复活对象'})[g.links.at(-1)?.code]||q.title
  if(hand&&q.kind==='SELECT_CARD'&&link?.zone===16&&link.code===9742784)title='喷气同调士 · 将 1 张手牌送去墓地'
  if(pile&&q.kind==='SELECT_CARD'&&items.every(({r})=>r.zone===32))title='选择除外的卡片'
  if(pile&&q.kind==='SELECT_CARD'&&items.every(({r})=>r.zone===16)){
   if([63977008,11069680].includes(link?.code))title=name(link.code)+' · 选择墓地复活对象'
   else if(!title.includes('墓地'))title='墓地 · '+title
  }
  if(pile&&q.kind==='SELECT_UNSELECT_CARD'){
   title='选择卡片'
   if(g.links.some(l=>l.code===77075360)){
    const pending=g.links.find(l=>l.code===11069680&&!l.done)?.targets[0]
    const revive=pending&&!pending.gone&&g.sides[pending.p].grave[pending.slot]
    title='选择不同等级的调整 · 空位 '+g.sides[seat].field.slice(0,5).filter(c=>!c).length+(revive?' · 稍后复活 '+name(revive):'')
   }
  }
  $('controls').dataset.pick=mode
  bar.hidden=false
  if(tune)tune.header(bar);else bar.append(node('strong','',title))
  const count=()=>multi.size+' / '+(q.multi.min===q.multi.max?'':'最多 ')+q.multi.max+' 张'
  const counter=q.multi&&node('span','',count())
  if(counter)bar.append(counter)
  for(const {r,i} of all)if(!r.zone)bar.append(button('',pile&&r.label==='确认素材'?'确认选择':r.label,()=>choose(q,i)))
  if(q.multi){
   const ok=button('go','确认选择',()=>answer([...multi]))
   ok.disabled=!valid();bar.append(ok)
   // Keep the hand mounted so untouched cards retain focus, scroll and motion.
   if(hand)handUpdate=(prompt,i)=>{
    if(prompt!==q)return false
    const x=items.find(item=>item.i===i)
    if(!x)return false
    markHand(x)
    counter.textContent=count()
    ok.disabled=!valid()
    return true
   }
  }
  if(movable){
   if(lastPick!==q){lastPick=q;expanded=preferTable()?q:null}
   const open=expanded===q
   const back=all.find(x=>!x.r.zone&&x.r.label==='取消')
   const note=node('small','pickNote','')
   const update=()=>{note.textContent=multi.size?'右键撤回上一个':back?'右键取消':q.multi?'点选后确认':'点选一张卡'}
   update()
   undo=()=>{
    if(multi.size){multi.delete([...multi].at(-1));refresh()}
    else if(back)choose(q,back.i)
    else note.textContent='已发动，须完成选择'
   }
   if(tune)undo=tune.undo;else bar.append(note)
   if(!tune?.automatic)bar.append(button('swapPick',open?'回到场上':'展开决斗场',()=>{
    expanded=open?null:q;boardPrompt=null;targets.replaceChildren();targets.hidden=true;refresh()
   }))
   if(!open){
    $('controls').dataset.pick='live'
    const entries=items.map(({r,i})=>({p:+r.enemy,i:r.slot+(r.zone===8?5:0),index:i}))
    live={q,entries,link,multi:tune?tune.chosen:multi,tune,select(t){
     const x=entries.find(a=>a.p===t.p&&a.i===t.i)
     if(!x)return
     if(tune)return tune.toggle(x.i)
     if(q.multi&&multi.size>=q.multi.max&&!multi.has(x.index)){note.textContent='已选满，点已选卡撤回';return}
     choose(q,x.index)
    }}
    return true
   }
  }
  function markHand(x){
   const b=$('hand').querySelectorAll('.card')[x.r.hand]
   b.classList.toggle('marked',picked(x))
   b.setAttribute('aria-pressed',String(picked(x)))
  }
  if(hand){
   items.forEach(markHand)
   return true
  }
  targets.hidden=false;targets.className=field?'fieldPick':'pilePick'
  if(pile){
   if(list?.q!==q)list={q,order:new Map(),compact:false,left:0,top:0}
   const state=list,current=new Map()
   for(const x of items){
    const id=key(x.r)
    state.order.set(id,x.r)
    current.set(id,x)
   }
   const different=new Set([...state.order.values()].map(r=>[!!r.enemy,r.zone].join(':'))).size>1
   const grid=node('div','pickGrid')
   for(const [id,r] of state.order){
    const x=current.get(id),tile=node('div','pickTile')
    const pick=button('pickArt','',()=>{
     if(!x)return
     rememberList(grid,state)
     choose(q,x.i,pick.firstElementChild)
    })
    const meta=cardMeta(lookup(r.code),name(r.code))
    if(different)meta.append(node('small','',origin(r)))
    pick.append(card(r.code),meta)
    pick.disabled=!x
    pick.setAttribute('aria-pressed',String(!!x&&picked(x)))
    if(x&&r.zone===16){
     if(q.multi&&(!multi.size||multi.has(x.i)||items.length-multi.size===1))forecastChoice(q,x.i)
     timingHint(pick,'row'+x.i,r.missed,name)
    }
    tile.onmouseenter=pick.onfocus=()=>{
     info(r.code)
     if(x&&q.multi&&r.zone===16){forecastChoice(q,x.i);timingHint(pick,'row'+x.i,r.missed,name)}
    }
    tile.append(pick);grid.append(tile)
   }
   mountList(targets,grid,state,refresh)
   return true
  }
  // Keep occupied and empty slots in place for the entire prompt, including local multi-select changes.
  hit=()=>true
  if(boardPrompt===q&&!tune){
   for(const b of targets.querySelectorAll('.pin')){
    const x=all[Number(b.dataset.index)]
    b.setAttribute('aria-pressed',String(picked(x)))
    if(q.multi)b.dataset.order=[...multi].indexOf(x.i)+1
   }
   return true
  }
  if(tune)targets.replaceChildren()
  boardPrompt=q
  const mat=node('div','duelMat')
  targets.append(mat)
  const num=n=>' ①②③④⑤⑥⑦⑧⑨⑩'[n]||'('+n+')'
  // One shared column template keeps opposite slots aligned, even across empty lanes.
  const occupied=(enemy,zone,slot)=>g.sides[seat^Number(enemy)].field[slot+(zone===8?5:0)]||
   items.some(({r})=>!!r.enemy===enemy&&r.zone===zone&&r.slot===slot)
  const slots=[0,1,2,3,4]
  const rows=[[true,8],[true,4],[false,4],[false,8]].filter(([e,z])=>slots.some(i=>occupied(e,z,i)))
  const used=slots.filter(i=>rows.some(([e,z])=>occupied(e,z,i)))
  const span=slots.slice(used[0],used.at(-1)+1)
  mat.dataset.rows=rows.length
  mat.dataset.columns=used.length
  mat.style.setProperty('--tracks',span.map(i=>used.includes(i)?'var(--cell)':'18px').join(' '))
  for(const [enemy,zone] of rows){
   const owner=seat^Number(enemy),side=enemy?'对方':'我方',area=zone===8?'后场':'怪兽'
   const row=node('div','zoneRow '+(enemy?'their':'our'))
   row.append(node('span','zoneLabel',side+area))
   for(const slot of span){
    const c=g.sides[owner].field[slot+(zone===8?5:0)]
    const x=items.find(({r})=>!!r.enemy===enemy&&r.zone===zone&&r.slot===slot)
    const where=side+area+' '+lane(slot)
    if(!c&&!x){
     row.append(node('div',used.includes(slot)?'vacant':'laneGap','·'))
     continue
    }
    const code=c?c.code:x.r.code
    const label=code?name(code):'盖卡'
    const links=g.links.filter(l=>!l.done&&!l.left)
    const src=links.filter(l=>l.sourceP===owner&&l.zone===zone&&l.slot===slot&&l.code===code)
    const prior=links.filter(l=>l.targets.some(t=>!t.gone&&t.zone===zone&&t.p===owner&&t.slot===slot))
    const badges=[]
    if(src.length)badges.push(src.map(l=>num(l.link)).join('')+(src.includes(g.links.at(-1))?'发动中':'发动'))
    if(prior.length)badges.push(prior.map(l=>num(l.link)).join('')+'已指定')
    if(x?.r.label.endsWith('原目标'))badges.push('原目标')
    const b=x?button('matCard pin','',()=>{
     if(tune)return tune.toggle(slot)
     if(!q.multi)b.setAttribute('aria-pressed','true')
     choose(q,x.i)
    }):node('div','matCard inactive')
    if(x){
     if(tune){b.dataset.order='★'+c.level;badges.push((tune.tuner(slot)?'调整 ':'')+'★'+c.level)}
     b.dataset.index=x.i
     if(q.multi)b.dataset.order=[...multi].indexOf(x.i)+1
     b.setAttribute('aria-pressed',String(picked(x)))
    }
    b.dataset.dest=[owner,zone,slot].join('-')
    b.setAttribute('aria-label',[where,label,...badges].join(' '))
    b.onmouseenter=b.onfocus=()=>info(code)
    const image=card(code)
    image.classList.add('matArt')
    const text=node('div','matText')
    text.append(node('strong','',label.replace('高速魔法·','')))
    if(badges.length)text.append(node('em','',badges.join(' · ')))
    else if(!code)text.append(node('small','hiddenName','未公开'))
    else if(!(c?.position&5))text.append(node('small','','盖放'))
    else if(zone===4)text.append(node('small','',c.position&12?'守 '+c.defense:'攻 '+c.attack))
    b.append(image,text);row.append(b)
   }
   mat.append(row)
  }
  return true
 }
 document.addEventListener('pointerdown',e=>{
  if(e.button!==2||!undo||$('controls').hidden||!$('modal').hidden||!$('log').hidden||$('settings').open)return
  if(!e.target.closest('#world,.fieldPick,.pickBar,.duelTable'))return
  e.preventDefault();e.stopPropagation();undo()
 },true)
 // Use the same action buttons in the cockpit so multi-select, tuning and
 // undo keep their original owners. Complex battle decisions retain their panel.
 function cockpit(){
  const mode=$('controls').dataset.pick
  if(!boardPrompt||targets.hidden||!['field','attack'].includes(mode))return null
  const actions=new Map()
  if(mode==='attack'){
   const battle=boardPrompt.battle
   if(!battle||battle.direct||battle.replay||battle.progress?.mode||targets.querySelector('.opponentCard.inactive'))return null
   for(const b of targets.querySelectorAll('button.opponentCard'))actions.set('1-'+b.dataset.slot,b)
  }else{
   for(const b of targets.querySelectorAll('.pin')){
    const [owner,zone,slot]=b.dataset.dest.split('-').map(Number)
    actions.set((owner^seat)+'-'+(slot+(zone===8?5:0)),b)
   }
  }
  return actions.size?actions:null
 }
 return {cockpit,enter,reset,dismiss,world,prompt,updateHand:(q,i)=>handUpdate?.(q,i),get live(){return live},hit:(p,i)=>hit?.(p,i)}
}
