import {chainScene} from './chain-scene.js'
const $=id=>document.getElementById(id)
const zones={1:'卡组',2:'手牌',4:'怪兽区',8:'后场',16:'墓地',32:'除外',64:'额外'}
const positions=(p,seat,zone,i)=>(p===seat?'我方':'对方')+(zones[zone]||'场上')+' '+(i+1)
const num=n=>' ①②③④⑤⑥⑦⑧⑨⑩'[n]||'#'+n
export function decision(g,seat,mode){
 const q=g?.prompt
 if(!q?.free||q.kind!=='SELECT_CHAIN'||q.pass<0)return false
 return mode==='off'?g.active!==seat&&[4,256].includes(g.phase)&&!q.endMain:mode==='auto'&&q.spe===0
}
export function cockpit({seat,fieldAnchor,get,send,show,card,name,choose,grave}){
 const node=(tag,text,cl='')=>{const n=document.createElement(tag);n.className=cl;n.textContent=text;return n}
 const btn=(label,fn,cl='')=>{const b=node('button',label,cl);b.onclick=e=>{if(e.detail<2)fn(e)};return b}
 const box=node('div','');box.id='timing'
 $('app').append(box)
 const scene=chainScene({card,name,fieldAnchor,seat})
 const chain=scene.play
 let base='auto',temp='',phase='',lastSeq=-1,skipSeq=-1,shown=null,lastClick=-Infinity,prevSlots=null
 const mode=()=>temp||base
 function reset(){scene.clear();lastSeq=-1;temp='';skipSeq=-1;phase='';shown=null;prevSlots=null;box.hidden=true}
 reset()
 function release(){
  if(temp==='off'){temp='all';skipSeq=-1;paint()}
 }
 window.addEventListener('blur',release)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)release()})
 const main=g=>g&&g.active!==seat&&[4,256].includes(g.phase)
 const mine=p=>p===seat?'我方':'对方'
 function target(g,c){
  const s=g.sides[c.p]
  const v=c.zone===16?s.grave[c.slot]:[4,8].includes(c.zone)?s.field[c.slot+(c.zone===8?5:0)]?.code:null
  return positions(c.p,seat,c.zone,c.originalSlot??c.slot)+(v?' '+name(v):'')
 }
 function line(g,l){
  return (g.links?.length>1?num(l.link)+' ':'')+mine(l.p)+' '+name(l.code)+(l.targets.length?' → '+l.targets.map(c=>c.text||target(g,c)).join('、'):'')+
   (l.negated?' · '+l.negated:l.done?' · 已处理':l.left?' · 卡已离场，效果待处理':'')
 }
 function paint(){
  const {g,ready}=get()
  box.hidden=!g||g.winner!=null
  if(box.hidden)return
  box.replaceChildren();box.dataset.mode=mode()
  if(temp==='off'){
   box.append(node('b','响应已关 · 主阶段末开启'),btn('现在全问',release,'main'),node('small','已跳过的机会无法追回'))
   return
  }
  const q=g.prompt
  const state=temp?'本阶段全问':'响应 · '+(base==='auto'?'自动':'全部')
  const toggle=btn(state,()=>{base=mode()==='auto'?'all':'auto';temp='';paint()})
  toggle.title=mode()==='auto'?'自动略过部分时点 · 点击切换全部':'点击切换自动，仅影响后续请求'
  box.append(toggle)
  if(main(g)&&q?.free&&!q.endMain&&ready&&shown===q){
   box.append(btn('关到主阶段末',()=>{
    if(!q.free||!canPass(q)||!main(g))return
    temp='off'
    if(!send(q.pass))temp=''
    paint()
   },'offBtn'),node('small','包含本次。新卡可用、我方卡被指定也跳过。'))
  }else if(temp&&base==='auto')box.append(node('small','换阶段后回到自动'))
 }
 function canPass(q){
  const {g,ready}=get()
  return !$('controls').dataset.pick&&ready&&q&&q===shown&&g?.prompt===q&&q.single&&!$('controls').hidden&&!grave.visible()&&$('modal').hidden&&$('log').hidden&&!$('settings').open
 }
 function pass(q){
  if(!canPass(q)||performance.now()-lastClick<320)return
  lastClick=performance.now();send(q.pass)
 }
 let right
 $('app').addEventListener('pointerdown',e=>{
  if(e.button!==2)return
  right=null
  if(!$('context').hidden){$('context').hidden=true;return}
  if(grave.visible()){grave.close();return}
  if(!$('log').hidden){$('log').querySelector('button').click();return}
  if(!$('modal').hidden){$('modal').hidden=true;return}
  if(!$('large').hidden&&e.target.closest('#large,.peek')){show();return}
  if(canPass(shown))right=shown
 })
 $('app').addEventListener('pointerup',e=>{if(e.button===2&&right){pass(right);right=null}})
 $('app').addEventListener('contextmenu',e=>{if(get().g)e.preventDefault()})
 function enter(g,seq,old){
  if(!g)return reset()
  if(seq===lastSeq)return
  lastSeq=seq;shown=null;right=null
  const key=g.turn+'-'+g.phase
  if(key!==phase){temp='';phase=key}
  if(temp==='off'&&g.prompt?.endMain)temp='all'
  if(g.winner!=null)temp=''
  skipSeq=decision(g,seat,mode())?seq:-1
  const links=g.closedChain?.length?g.closedChain:g.links
  if(links?.length){
   for(const l of links)l.targets.forEach((c,i)=>{
    c.text=c.gone?c.outcome||'原对象已离场':target(g.closedChain?.length&&old?old:g,c)
   })
   if(!g.closedChain?.length&&!g.events.some(e=>e.kind==='chain'))scene.restore(links)
  }else scene.clear()
  scene.sync(g)
  paint()
 }
 function auto(seq){
  const {g,ready,rejected}=get()
  if(rejected){temp='';skipSeq=-1;paint();return false}
  if(ready&&seq===skipSeq&&decision(g,seat,mode())){
   skipSeq=-1
   if(!send(g.prompt.pass,true))return false
   $('entries').append(node('div','我方 · '+(mode()==='off'?'响应已关':'自动')+' · 已放过 '+reason(g,g.prompt),'privatePass'))
   return true
  }
  return false
 }
 function reason(g,q){
  const top=g.links?.at(-1),a=g.attack
  if(q.trigger){
   if(q.sharedOnce)return '选一只发动回血效果'
   if(q.forced)return '必发效果 · 选择发动顺序'
   if(top)return num(top.link)+' '+name(top.code)+' 已发动'
   return q.rows.filter(x=>x.code).length>1?'选择先发动的效果':'选择是否发动效果'
  }
  if(q.endMain)return mine(g.active)+'准备离开主要阶段'
  if(q.self)return '追加到我方 '+name(top.code)+'？追加后先处理'
  if(top?.code===100100516&&top.targets.length&&g.links.length>1)return '要连锁对方的旋风吗？'
  if(top?.code===9753964&&top.targets.length===1)return '对方要无效'+(top.targets[0].publicCode?name(top.targets[0].publicCode):target(g,top.targets[0]))+'，要连锁吗？'
  if(top?.targets?.length>1)return '要连锁'+mine(top.p)+name(top.code)+'吗？'
  if(top)return line(g,top)
  if(a&&g.phase>=8&&g.phase<=128)return mine(a.p)+' '+name(g.sides[a.p].field[a.i]?.code)+' → '+(a.j<0?'直接攻击':target(g,{p:1-a.p,zone:4,slot:a.j}))
  if(q.summon)return mine(q.summon.p)+(q.summon.done?'召唤成功 · ':'正在召唤 ')+name(q.summon.code)
  return mine(g.active)+({1:'抽牌阶段',2:'准备阶段',4:'主要阶段',8:'进入战斗阶段',16:'战斗步骤',32:'伤害步骤',64:'伤害计算',128:'战斗结束',256:'主要阶段Ⅱ',512:'结束阶段'}[g.phase]||'行动后')+' · 可以发动效果'
 }
 function cost(g,r){
  if(r.code===44508094&&g.links.at(-1)?.code===53582587)return '解放自身 · 无效激流葬的发动并破坏'
  if(r.code===100100516){
   const foes=g.sides[1-seat].field.slice(5).some(Boolean)
   return '支付 2 SPC'+(!foes?' · 只能破坏己方卡':'')
  }
  if(r.code===84749824)return '支付 2000 LP · 无效发动并破坏'
  if(r.code===11069680&&r.zone===2){
   const tuners=g.sides[seat].hand.filter(c=>get().db[c]?.type&4096)
   return '丢弃自身和'+(tuners.length===1?name(tuners[0]):'1 只调整')+' · 检索同调士'
  }
  if(r.code===44508094&&r.zone===4&&g.links?.length){
   const top=g.links.at(-1)
   return '解放自身 · 无效'+mine(top.p)+name(top.code)
  }
  return r.effect||({14315573:'无效攻击并结束战斗阶段',56120475:'破坏攻击怪兽',97077563:'复活墓地怪兽',53582587:'破坏双方所有怪兽',97268402:'对方怪兽效果无效至回合结束',44095762:'破坏对方攻击表示怪兽',62279055:'无效攻击并造成伤害',77075360:'从卡组特召调整'}[r.code]||'发动效果')
 }
 function action(q,r){
  if(r.label.startsWith('特召 '))return '特殊召唤 '+name(r.code)
  if(q.kind==='SELECT_CHAIN'&&!q.trigger&&r.code===50091196)return '加速同调'
  if(r.progress||r.direct){
   const {total,used,mode}=r.progress||{}
   const verb=r.direct?'直接攻击':used?'再攻击':'攻击'
   const note=total>used?'余 '+(total-used)+' 次':mode?'逐只攻击':used?'可再攻击':''
   return verb+(note?' · '+note:'')
  }
  if(r.label.startsWith('发动 ')||r.label==='发动效果')return (get().db[r.code]?.type&1?'发动效果':'发动')+' · '+cost(get().g,r)
  return r.label
 }
 function prompt(q){
  const {g,multi}=get()
  if(!['SELECT_CHAIN','SELECT_EFFECTYN','SELECT_YESNO','SELECT_OPTION','SELECT_CARD','SELECT_UNSELECT_CARD','SELECT_TRIBUTE','SELECT_SUM'].includes(q.kind)){prevSlots=null;return false}
  const ops=$('ops'),chain=q.kind==='SELECT_CHAIN',effect=chain||q.kind==='SELECT_EFFECTYN'
  const title=node('div',chain?reason(g,q):q.title,'askTitle')
  if(q.trigger){
   const top=g.links.at(-1),next=num(g.links.length+1)
   const forced=top&&g.events.some(e=>e.onSummon&&e.link===top.link)
   title.classList.add('triggerTitle')
   if(forced)title.prepend(node('b','必发','mandatoryTag'))
   if(q.sharedOnce)title.append(node('small','同名回血效果每回合只能用一次','limitTag'))
   else if(top&&!q.forced)title.append(node('small','可选 · 追加为'+next+'，先于'+num(top.link)+'结算'))
   else if(q.rows.filter(r=>r.code).length>1)title.append(node('small','先选的成为'+next+'，后发动的先结算'))
  }
  const grid=node('div','','options'),foot=node('div','','passZone')
  const rows=q.rows.map((r,i)=>({r,i}))
  const real=rows.filter(({r})=>r.zone||r.code)
  if(q.multi){
   const code=g.links?.at(-1)?.code
   if(q.kind==='SELECT_CARD'&&[74860293,41197012].includes(code)){
    title.textContent=code===74860293?'废品破坏王 · 选择破坏对象':'真红莲地毯 · 选择复活对象'
    scene.previewTargets([...multi].map(i=>{const r=q.rows[i];return {p:r.enemy?1-seat:seat,zone:r.zone,slot:r.slot}}))
   }
   title.append(node('small','　已选 '+multi.size+' / '+(q.multi.min===q.multi.max?'':'最多 ')+q.multi.max))
  }
  if(q.kind==='SELECT_UNSELECT_CARD'&&g.links?.some(l=>l.code===77075360)){
   const pending=g.links.find(l=>l.code===11069680&&!l.done)?.targets[0]
   title.textContent='选择不同等级的调整 · 空位 '+g.sides[seat].field.slice(0,5).filter(c=>!c).length+(pending?' · 稍后复活 '+target(g,pending):'')
  }
  if(q.kind==='SELECT_UNSELECT_CARD'&&real.some(x=>x.r.zone===1)){
   const id=r=>r.zone+':'+r.code+':'+r.slot
   const slots=prevSlots||real.map(x=>x.r)
   for(const {r} of real)if(!slots.some(x=>id(x)===id(r)))slots.push(r)
   prevSlots=slots
   rows.splice(0,rows.length,...slots.map(r=>real.find(x=>id(x.r)===id(r))||{r,i:-1}),...rows.filter(x=>!real.includes(x)))
  }else prevSlots=null
  $('controls').classList.add('asking')
  ops.append(title,grid,foot)
  for(const {r,i} of rows){
   if(!r.zone&&!r.code){
    let label=r.label
    if(chain&&i===q.pass)label=q.trigger?(g.links.length?'不追加':real.length>1?'全部不发动':'不发动'):q.self?'不追加':g.links?.length?'不连锁':'这次不发动'
    const b=btn(label,()=>q.single&&i===q.pass?pass(q):choose(q,i))
    if(q.single&&i===q.pass)b.append(node('small','右键'))
    ;(q.kind==='SELECT_OPTION'?grid:foot).append(b);continue
   }
   const tile=node('div','','candidate'),peek=btn('',()=>show(r.code),'peek')
   tile.dataset.dest=[r.enemy?1-seat:seat,r.zone,r.slot].join('-')
   peek.append(card(r.code));peek.title='查看 '+name(r.code)
   peek.onmouseenter=()=>show(r.code)
   const label=effect?name(r.code):r.label
   const b=btn('',()=>choose(q,i),multi.has(i)?'picked':'')
   b.disabled=i<0
   b.append(node('small',effect?positions(r.enemy?1-seat:seat,seat,r.zone,r.slot):multi.has(i)?'✓ 已选':'选择'),node('strong',label))
   if(q.multi)b.setAttribute('aria-pressed',String(multi.has(i)))
   if(effect)b.append(node('span',chain&&!q.trigger&&r.code===50091196?'加速同调 · 查看候选':cost(g,r)))
   if(q.kind==='SELECT_CARD'&&[4,8,16,32].includes(r.zone)){
    const links=g.links||[],p=r.enemy?1-seat:seat
    const earlier=links.slice(0,-1).filter(l=>!l.done&&l.targets.some(t=>!t.gone&&t.zone===r.zone&&t.p===p&&t.slot===r.slot))
    if(earlier.length)b.append(node('span',earlier.map(l=>num(l.link)).join('')+' 已指定','priorAim'))
   }
   if(q.trigger){
    const required=q.forced
    tile.classList.add('triggerTile')
    b.prepend(node('b',required?'必发':g.links.length?'追加 '+num(g.links.length+1):'发动',required?'mandatoryTag':'triggerAct'))
    if(r.zone===4&&!r.enemy){
     const focus=()=>{$('ops').dataset.triggerSlot=r.slot;show(r.code)}
     const blur=()=>{delete $('ops').dataset.triggerSlot}
     tile.onmouseenter=b.onfocus=focus
     tile.onmouseleave=b.onblur=blur
    }
   }
   tile.append(peek,b);grid.append(tile)
  }
  if(q.multi){
   const ok=btn('确认选择',()=>send([...multi]),'main')
   ok.disabled=!get().valid();foot.append(ok)
  }
  shown=q;paint()
  return true
 }
 return {chain,prompt,action,auto,paint,enter,release,reset,skipping:seq=>skipSeq===seq&&decision(get().g,seat,mode())}
}
