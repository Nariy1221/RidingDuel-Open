import {cardMeta,mountList} from './card-list.js'
const $=id=>document.getElementById(id)
const el=(tag,text='',cl='')=>{const n=document.createElement(tag);n.className=cl;n.textContent=text;return n}
function button(label,click,cl=''){
 const b=el('button',label,cl);b.onclick=click;return b
}
export function graveUI({seat,card,choose,menu,hover,get,clear}){
 const layer=el('section','','extraShelf zoneShelf')
 layer.hidden=true;layer.setAttribute('role','dialog')
 $('app').append(layer)
 let owner=seat,zone,filtered,layout
 const close=()=>{
  if(layer.hidden)return
  layer.hidden=true;layer.replaceChildren();clear();hover()
 }
 function actions(q,pile,location){
  const slots=new Map()
  if(q?.kind==='SELECT_IDLECMD'||q?.kind==='SELECT_BATTLECMD'){
   q.rows.forEach((r,i)=>{
    if(r.zone!==location||r.enemy||!r.code||pile[r.slot]!==r.code||!r.label.startsWith('发动'))return
    if(!slots.has(r.slot))slots.set(r.slot,[])
    slots.get(r.slot).push(i)
   })
  }
  return slots
 }
 function choices(q,ids){
  return ids.map((i,n)=>{
   const r=q.rows[i],text=ids.length===1?'发动效果':'发动效果 · '+(r.effect||r.label.split(' · ')[1]||('效果 '+(n+1)))
   return [text,()=>{
    const {game,busy,online}=get()
    if(!busy&&online&&game?.prompt===q){close();choose(q,i)}
   }]
  })
 }
 const title=z=>z===16?'墓地':'除外'
 const cards=(game,z,who=seat)=>game.sides[who][z===16?'grave':'banished']||[]
 function drawPile(entry,z,pile){
  entry.replaceChildren(card(pile.at(-1)??0),el('small',title(z)+' '+pile.length))
  entry.classList.toggle('empty',!pile.length)
 }
 // Only redraw already mounted buttons. Choices are rebuilt on unlock.
 function syncDocks(g){
  for(const z of [16,32]){
   const entry=$(z===16?'graveBtn':'banishedBtn')
   if(entry)drawPile(entry,z,cards(g,z))
  }
 }
 function paint(q){
  const {game,db}=get(),used=new Set()
  for(const z of [16,32]){
   const pile=cards(game,z),legal=actions(q,pile,z)
   if(z===32&&!pile.length)continue
   const dock=el('div','','zoneDock'),entry=button('',()=>open(z,false),'zoneTab')
   entry.id=z===16?'graveBtn':'banishedBtn'
   drawPile(entry,z,pile)
   dock.append(entry)
   if(legal.size){
    for(const ids of legal.values())for(const i of ids)used.add(i)
    const slot=Math.max(...legal.keys()),code=pile[slot]
    const b=button('',()=>legal.size>1?open(z,true):menu(b,db[code].name,choices(q,legal.get(slot))),
     'zoneReady '+(z===16?'graveReady':'banishedReady'))
    b.append(el('strong','可发动 '+legal.size),card(code),el('small',db[code].name))
    b.onmouseenter=b.onfocus=()=>hover(code)
    b.onmouseleave=b.onblur=()=>hover()
    dock.append(b)
   }
   $('hand').append(dock)
  }
  return used
 }
 function open(z,only=false,who=seat){
  owner=who
  zone=z;filtered=only;layout={compact:false,left:0,top:0}
  clear();layer.hidden=false;refresh()
 }
 function refresh(){
  if(layer.hidden)return
  const {game,db,busy,online}=get()
  if(!game)return close()
  const q=busy||!online?null:game.prompt
  const pile=cards(game,zone,owner),active=owner===seat?actions(q,pile,zone):new Map()
  if(!active.size)filtered=false
  const slots=pile.map((_,i)=>i).reverse().filter(i=>!filtered||active.has(i))
  layer.replaceChildren();layer.setAttribute('aria-label',title(zone))
  const bar=el('div','','extraHead'),list=el('div','','extraRow pickGrid')
  bar.append(el('strong',(owner===seat?'我方':'对方')+title(zone)+'　'+(filtered?'可发动 ':'共 ')+slots.length+' 张'))
  if(active.size&&active.size<pile.length)bar.append(button(filtered?'查看全部':'只看可发动',()=>open(zone,!filtered)))
  bar.append(button('返回手牌',close,'returnHand'))
  layer.append(bar)
  if(!slots.length){layer.append(el('p',title(zone)+'中还没有卡片。'));return}
  for(const i of slots){
   const code=pile[i],d=db[code],ids=active.get(i)
   const b=button('',()=>{
    hover(code)
    if(ids)menu(b,d.name,choices(q,ids))
   },'extraCard')
   b.dataset.slot=i
   if(active.size)b.setAttribute('aria-disabled',String(!ids))
   b.append(card(code),cardMeta(d,d?.name||'未公开'))
   b.onmouseenter=b.onfocus=()=>hover(code)
   list.append(b)
  }
  mountList(layer,list,layout,refresh)
 }
 const outside=e=>!layer.hidden&&!layer.contains(e.target)&&!$('context').contains(e.target)&&!$('large').contains(e.target)
 for(const type of ['pointerdown','click'])globalThis.addEventListener?.(type,e=>{
  if(layer.hidden||!(e.button===2||outside(e)))return
  e.preventDefault();e.stopImmediatePropagation()
  if(type==='click'||e.button===2)close()
 },true)
 return {refresh,syncDocks,paint,close,open,isOpen:(z,p)=>!layer.hidden&&zone===z&&owner===p,visible:()=>!layer.hidden}
}
