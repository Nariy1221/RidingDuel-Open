import {viewport} from './viewport.js'
import {monsterTraits} from './monster-traits.js'
const $=id=>document.getElementById(id)
export function interaction({seat,names,card,lookup,clear,pick,fieldAnchor,inspect,detail}){
 $('app').insertAdjacentHTML('beforeend',`
 <aside id="large" hidden></aside>
 <div id="context" hidden></div>
 <button id="logTab" aria-expanded="false" hidden>记录</button>
 <aside id="log" hidden><div class="logHead">对局记录<button>收起 ›</button></div><div id="entries"></div></aside>`)
 const large=$('large'),popup=$('context'),tab=$('logTab'),log=$('log'),entries=$('entries')
 let drawn=0,lastTurn=-1,lastPhase,current
 function show(code,state){
  const d=lookup(code)
  large.classList.toggle('worldCard',!!d?.world)
  large.hidden=!d
  if(!d){current=null;return}
  const key=code+'-'+!!state?.disabled+'-'+!!state?.veiler
  if(current===key)return
  current=key
  const desc=document.createElement('div')
  desc.className='cardText'
  desc.textContent=d.desc||(d.type&1?'通常怪兽':'')
  const heading=document.createElement('strong')
  heading.textContent=d.name
  const stats=document.createElement('small')
  if(d.type&1)stats.textContent='ATK '+d.attack+'   DEF '+d.defense
  const traits=document.createElement('small')
  traits.className='monsterTraits'
  traits.textContent=monsterTraits(d)
  large.onwheel=e=>{
   e.preventDefault();e.stopPropagation()
   desc.scrollTop+=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?desc.clientHeight:1)
  }
  large.replaceChildren(card(code),heading,traits,stats,desc)
  large.scrollTop=0
  if(state?.disabled){
   const note=document.createElement('div')
   note.className='mutedNote'
   note.textContent=state.veiler?'⊘ 效果无效 · 效果遮蒙者，直到回合结束':'⊘ 效果无效'
   stats.after(note)
  }
 }
 function toggle(open){
  log.hidden=!open;tab.setAttribute('aria-expanded',String(open))
  if(open)entries.scrollTop=entries.scrollHeight
 }
 log.querySelector('button').onclick=()=>toggle(false)
 tab.onclick=()=>toggle(log.hidden)
 function update(g){
  popup.hidden=true
  // Placement is an intermediate answer. Keep the card being played until
  // its activation arrives, including the transition into a lower link.
  if(g?.prompt?.kind!=='SELECT_PLACE')show(g?detail?.():undefined)
  tab.hidden=!g
  if(!g){
   anchor=null;popup.replaceChildren();large.replaceChildren()
   drawn=0;lastTurn=-1;entries.replaceChildren();toggle(false);return
  }
  const nearEnd=entries.scrollTop+entries.clientHeight>=entries.scrollHeight-40
  for(const row of g.history.slice(drawn)){
   if(lastTurn!==row.turn){
    lastTurn=row.turn;lastPhase=null
    const h=document.createElement('h4')
    h.textContent='回合 '+row.turn;entries.append(h)
   }
   if(row.phase&&lastPhase!==row.phase){
    lastPhase=row.phase
    const phase=document.createElement('small')
    phase.textContent=({1:'抽牌',2:'准备',4:'主要',8:'战斗开始',16:'战斗',32:'伤害步骤',64:'伤害计算',128:'战斗结束',256:'主要Ⅱ',512:'结束'})[lastPhase]||''
    entries.append(phase)
   }
   const item=document.createElement('div'),who=document.createElement('b')
   who.textContent=names[row.p];who.className=row.p===seat?'mine':'theirs'
   item.append(who,row.text)
   if(row.detail){
    const more=document.createElement('details'),title=document.createElement('summary')
    title.textContent='效果说明';more.append(title,row.detail);item.append(more)
   }
   if(row.code){item.className='inspect';item.onclick=()=>show(row.code)}
   entries.append(item);drawn++
  }
  if(nearEnd)entries.scrollTop=entries.scrollHeight
 }
 let anchor
 function position(){
  if(popup.hidden)return
  let point
  if(anchor instanceof Element){
   const rect=$('app').getBoundingClientRect(),scale=rect.width/1600
   const b=anchor.getBoundingClientRect()
   point={x:(b.left+b.width/2-rect.left)/scale,y:(b.top-rect.top)/scale}
  }else point=anchor.point||fieldAnchor(anchor)
  if(!point){popup.hidden=true;return}
  const {left,top,width,height}=viewport()
  popup.style.left=Math.max(left+8,Math.min(left+width-8-popup.offsetWidth,point.x-popup.offsetWidth/2))+'px'
  popup.style.top=Math.max(top+8,Math.min(top+height-8-popup.offsetHeight,point.y-popup.offsetHeight-12))+'px'
 }
 function menu(target,label,choices){
  anchor=target
  if(!(target instanceof Element)){
   anchor={...target,point:target.point||fieldAnchor(target)}
   popup.dataset.field=target.p+':'+target.i
  }else delete popup.dataset.field
  popup.replaceChildren()
  popup.setAttribute('aria-label',label)
  const labels=choices.map(([text])=>text.match(/^(召唤|特殊召唤|守备召唤|盖放|发动|攻击|转表示|选择|撤回) /)?.[1]||text.split(' · ')[0])
  choices.forEach(([text,action],i)=>{
   const b=document.createElement('button')
   const repeat=labels.indexOf(labels[i])!==labels.lastIndexOf(labels[i])
   b.textContent=labels[i].startsWith('发动')?(repeat?text.split(' · ').slice(1).join(' · ')||'发动效果':labels[i]):repeat?text:labels[i]===label?'选择':labels[i]
   if(labels[i].startsWith('发动')&&!repeat&&/支付|丢弃|解放/.test(text)){
    const note=document.createElement('small')
    note.textContent=text.split(' · ').slice(1).join(' · ')
    popup.append(note)
   }
   b.title=text
   b.onclick=()=>{popup.hidden=true;action()};popup.append(b)
  })
  popup.hidden=!choices.length
  position()
 }
 function fieldClick(target,e){
  popup.hidden=true
  if(!target){clear();show();return}
  inspect(target,e)
 }
 document.addEventListener('pointerdown',e=>{if(!popup.contains(e.target))popup.hidden=true})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){popup.hidden=true;clear();show();toggle(false)}})
 return {fieldClick,show,update,menu,position,hideMenu:()=>{popup.hidden=true}}
}
