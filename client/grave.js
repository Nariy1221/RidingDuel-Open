import {monsterTraits} from './monster-traits.js'
const $=id=>document.getElementById(id)
const el=(tag,text='',cl='')=>{const n=document.createElement(tag);n.className=cl;n.textContent=text;return n}
function button(label,click,cl=''){
 const b=el('button',label,cl);b.onclick=click;return b
}
export function graveUI({seat,card,choose,menu,hover,get,clear}){
 const layer=el('section','','graveShade')
 layer.id='graveView';layer.hidden=true
 layer.setAttribute('role','dialog');layer.setAttribute('aria-label','我方墓地')
 $('app').append(layer)
 const close=()=>{layer.hidden=true;layer.replaceChildren()}
 let selected,filtered
 function actions(q,pile){
  const slots=new Map()
  if(q?.kind==='SELECT_IDLECMD'||q?.kind==='SELECT_BATTLECMD'){
   q.rows.forEach((r,i)=>{
    if(r.zone!==16||r.enemy||!r.code||pile[r.slot]!==r.code||!r.label.startsWith('发动'))return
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
 function paint(q){
  const {game,db}=get(),pile=game.sides[seat].grave,legal=actions(q,pile)
  const dock=el('div','','graveDock'),entry=button('',()=>open())
  entry.id='graveBtn'
  entry.append(card(pile.at(-1)??0),el('small','墓地 '+pile.length))
  entry.classList.toggle('empty',!pile.length)
  dock.append(entry)
  if(legal.size){
   const slot=[...legal.keys()].sort((a,b)=>b-a)[0],code=pile[slot]
   const b=button('',()=>legal.size>1?open(slot,true):menu(b,db[code].name,choices(q,legal.get(slot))),'graveReady')
   b.append(el('strong',legal.size>1?'可发动 '+legal.size:'可发动'),card(code),el('small',db[code].name))
   b.onmouseenter=b.onfocus=()=>hover(code)
   b.onmouseleave=b.onblur=()=>hover()
   dock.append(b)
  }
  $('hand').append(dock)
  return new Set([...legal.values()].flat())
 }
 function open(focus,only=false){
  const {game,db,busy,online}=get()
  if(!game)return
  const q=busy||!online?null:game.prompt
  const pile=game.sides[seat].grave,active=actions(q,pile)
  filtered=only&&active.size>0
  const slots=pile.map((_,i)=>i).reverse().filter(i=>!filtered||active.has(i))
  const legal=i=>active.get(i)||[]
  selected=slots.includes(focus)?focus:slots[0]
  clear()
  layer.hidden=false;layer.replaceChildren()
  const box=el('article','','graveBox'),bar=el('header'),list=el('div','','graveList'),detail=el('div','','graveDetail')
  bar.append(el('b',(filtered?'墓地可发动':'我方墓地')+'  ·  '+slots.length),el('small','最近送墓在前'),button('返回  ×',close))
  box.append(bar);layer.append(box)
  if(!pile.length){box.append(el('p','墓地中还没有卡片。','graveEmpty'));return}
  box.append(list,detail)
  function inspect(slot){
   selected=slot
   const code=pile[slot],d=db[code],actions=legal(slot)
   for(const b of list.children)b.setAttribute('aria-pressed',String(+b.dataset.slot===slot))
   detail.replaceChildren(card(code),el('h2',d.name))
   if(d.type&1)detail.append(el('small',monsterTraits(d),'monsterTraits'))
   detail.append(el('p',d.desc||'通常怪兽'))
   if(!actions.length)detail.append(el('small','当前没有可用操作'))
   for(const [text,run] of choices(q,actions))detail.append(button(text,run,'main'))
  }
  for(const i of slots){
   const b=button('',()=>inspect(i))
   b.dataset.slot=i
   b.append(card(pile[i]),el('span',db[pile[i]].name))
   if(legal(i).length)b.append(el('strong','可发动'))
   list.append(b)
  }
  inspect(selected)
 }
 layer.onclick=e=>{if(e.target===layer)close()}
 function refresh(){
  if(!layer.hidden&&get().game)open(selected,filtered)
 }
 return {refresh,paint,close,visible:()=>!layer.hidden}
}
