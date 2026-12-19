const $=id=>document.getElementById(id)
export function interaction({seat,names,card,lookup,clear,pick,fieldAnchor,inspect}){
 $('app').insertAdjacentHTML('beforeend',`
 <aside id="large" hidden></aside>
 <div id="context" hidden></div>
 <button id="logTab" aria-expanded="false" hidden>记录</button>
 <aside id="log" hidden><div class="logHead">对局记录<button>收起 ›</button></div><div id="entries"></div></aside>`)
 const large=$('large'),popup=$('context'),tab=$('logTab'),log=$('log'),entries=$('entries')
 let drawn=0,lastTurn=-1,current
 function show(code){
  const d=lookup(code)
  large.hidden=!d
  if(!d){current=null;return}
  if(current===code)return
  current=code
  const desc=document.createElement('div')
  desc.textContent=d.desc||(d.type&1?'通常怪兽':'')
  const heading=document.createElement('strong')
  heading.textContent=d.name
  const stats=document.createElement('small')
  if(d.type&1)stats.textContent='ATK '+d.attack+'   DEF '+d.defense
  large.replaceChildren(card(code),heading,stats,desc)
 }
 function toggle(open){
  log.hidden=!open;tab.setAttribute('aria-expanded',String(open))
  if(open)entries.scrollTop=entries.scrollHeight
 }
 log.querySelector('button').onclick=()=>toggle(false)
 tab.onclick=()=>toggle(log.hidden)
 function update(g){
  popup.hidden=true;show()
  tab.hidden=!g
  if(!g){
   anchor=null;popup.replaceChildren();large.replaceChildren()
   drawn=0;lastTurn=-1;entries.replaceChildren();toggle(false);return
  }
  const nearEnd=entries.scrollTop+entries.clientHeight>=entries.scrollHeight-40
  for(const row of g.history.slice(drawn)){
   if(lastTurn!==row.turn){
    lastTurn=row.turn
    const h=document.createElement('h4')
    h.textContent='回合 '+row.turn;entries.append(h)
   }
   const item=document.createElement('div'),who=document.createElement('b')
   who.textContent=names[row.p];who.className=row.p===seat?'mine':'theirs'
   item.append(who,row.text)
   if(row.detail){const small=document.createElement('small');small.textContent=row.detail;item.append(small)}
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
  }else point=fieldAnchor(anchor)
  if(!point){popup.hidden=true;return}
  popup.style.left=Math.max(8,Math.min(1592-popup.offsetWidth,point.x-popup.offsetWidth/2))+'px'
  popup.style.top=Math.max(8,Math.min(892-popup.offsetHeight,point.y-popup.offsetHeight-12))+'px'
 }
 function menu(target,label,choices){
  anchor=target
  popup.replaceChildren()
  popup.setAttribute('aria-label',label)
  const labels=choices.map(([text])=>text.match(/^(召唤|特召|盖怪|盖放|发动|攻击|转表示|选择|撤回) /)?.[1]||text.split(' · ')[0])
  choices.forEach(([text,action],i)=>{
   const b=document.createElement('button')
   b.textContent=labels.indexOf(labels[i])===labels.lastIndexOf(labels[i])?(labels[i]===label?'选择':labels[i]):text
   b.title=text
   b.onclick=()=>{popup.hidden=true;action()};popup.append(b)
  })
  popup.hidden=!choices.length
  position()
 }
 const world=$('world')
 const hit=e=>{
  const r=world.getBoundingClientRect()
  return pick(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height)
 }
 world.onclick=e=>{
  popup.hidden=true
  const target=hit(e)
  if(!target){clear();show();return}
  inspect(target,e)
 }
 let pending=false
 world.onpointermove=e=>{
  if(pending)return
  pending=true;requestAnimationFrame(()=>{pending=false;world.style.cursor=hit(e)?'pointer':''})
 }
 document.addEventListener('pointerdown',e=>{if(!popup.contains(e.target))popup.hidden=true})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){popup.hidden=true;clear();show();toggle(false)}})
 return {show,update,menu,position,hideMenu:()=>{popup.hidden=true}}
}
