import {monsterTraits} from './monster-traits.js'
import {source} from './card-location.js'
const $=id=>document.getElementById(id)
const el=(tag,text='',cl='')=>{const n=document.createElement(tag);n.className=cl;n.textContent=text;return n}
function button(label,click,cl=''){
 const b=el('button',label,cl);b.onclick=click;return b
}
export function graveUI({seat,card,choose,answer,get,clear}){
 const layer=el('section','','graveShade')
 layer.id='graveView';layer.hidden=true
 layer.setAttribute('role','dialog');layer.setAttribute('aria-label','我方墓地')
 $('app').append(layer)
 const close=()=>{layer.hidden=true;layer.replaceChildren()}
 const entry=button('我方墓地',()=>open())
 entry.id='graveBtn';$('table').append(entry)
 let selected
 function matches(q,slot,code){
  return (q?.rows??[]).flatMap((r,i)=>r.zone===16&&!r.enemy&&r.slot===slot&&r.code===code?[i]:[])
 }
 function open(focus){
  const {game,db,multi,busy}=get()
  if(!game)return
  const q=busy||!get().online?null:game.prompt
  const pile=game.sides[seat].grave
  const slots=pile.map((_,i)=>i).reverse()
  const legal=i=>matches(q,i,pile[i])
  selected=focus??slots.find(i=>legal(i).length)??slots[0]
  clear()
  layer.hidden=false;layer.replaceChildren()
  const box=el('article','','graveBox'),bar=el('header'),list=el('div','','graveList'),detail=el('div','','graveDetail')
  bar.append(el('b','我方墓地  ·  '+pile.length),el('small','最近送墓在前'),button('返回  ×',close))
  box.append(bar);layer.append(box)
  if(!pile.length){box.append(el('p','墓地中还没有卡片。','graveEmpty'));return}
  box.append(list,detail)
  slots.sort((a,b)=>Number(!!legal(b).length)-Number(!!legal(a).length))
  function inspect(slot){
   selected=slot
   const code=pile[slot],d=db[code],actions=legal(slot)
   for(const b of list.children)b.setAttribute('aria-pressed',String(+b.dataset.slot===slot))
   detail.replaceChildren(card(code),el('h2',d.name))
   if(d.type&1)detail.append(el('small',monsterTraits(d),'monsterTraits'))
   detail.append(el('p',d.desc||'通常怪兽'))
   if(!actions.length)detail.append(el('small','当前没有可用操作'))
   for(const i of actions){
    const label=q.kind==='SELECT_EFFECTYN'||q.rows[i].label.startsWith('发动 ')?'发动效果':q.rows[i].label
    detail.append(button((multi.has(i)?'已选 · ':'')+label,()=>{close();choose(q,i)},'main'))
   }
  }
  for(const i of slots){
   const b=button('',()=>inspect(i))
   b.dataset.slot=i
   b.append(card(pile[i]),el('span',db[pile[i]].name))
   if(legal(i).length)b.append(el('strong',q.kind==='SELECT_CARD'?'可选':'可发动'))
   list.append(b)
  }
  inspect(selected)
 }
 layer.onclick=e=>{if(e.target===layer)close()}
 function refresh(){
  const {game,busy}=get(),pile=game?.sides[seat].grave??[]
  const can=!busy&&pile.some((code,i)=>matches(game?.prompt,i,code).length)
  entry.hidden=!game;entry.classList.toggle('on',can)
  entry.textContent='我方墓地  '+pile.length+(can?' · 可用':'')
  $('controls').classList.remove('respond')
  $('ops').removeAttribute('role')
  if(!layer.hidden&&game)open(selected<pile.length?selected:undefined)
 }
 function prompt(q){
  const {game,db,multi}=get()
  const graveTarget=q.kind==='SELECT_CARD'&&q.rows.some(r=>r.zone===16)&&q.rows.every(r=>r.zone===16||!r.code)
  if(!graveTarget&&!['SELECT_CHAIN','SELECT_EFFECTYN','SELECT_YESNO','SELECT_OPTION'].includes(q.kind))return false
  const ops=$('ops')
  $('controls').classList.add('respond')
  ops.replaceChildren();ops.setAttribute('role','dialog')
  const head=el('header')
  const title=graveTarget?'选择墓地中的卡':q.kind==='SELECT_CHAIN'?'连锁响应':q.kind==='SELECT_EFFECTYN'?'是否发动效果？':q.title
  head.append(el('b',title),button('我方墓地  '+game.sides[seat].grave.length,()=>open(),'viewPile'))
  ops.append(head)
  const cause=game.events.findLast(e=>e.kind==='chain'||e.kind==='declare')
  if(cause&&q.kind==='SELECT_CHAIN'){
   const who=cause.p===seat?'我方':'对方'
   ops.append(el('p',who+(cause.kind==='chain'?'发动 '+db[cause.code]?.name:'宣言攻击'),'reason'))
  }
  const list=el('div','','answers'),foot=el('footer')
  q.rows.forEach((r,i)=>{
   const click=()=>choose(q,i)
   if(!r.code){foot.append(button(r.label,click));return}
   const row=el('div','','reply'),txt=el('div')
   const location=source(r,q.rows)
   const d=db[r.code]
   txt.append(el('small',location),el('h3',d?.name??'未公开卡片'))
   if(r.effect)txt.append(el('small','本次效果 · '+r.effect))
   txt.append(el('p',d?.desc||(d?.type&16?'通常怪兽':'')))
   const label=graveTarget?(multi.has(i)?'取消选择':'选择 '+db[r.code].name):q.kind==='SELECT_EFFECTYN'||r.effect?'发动效果':r.label.split(' · 己')[0]
   const preview=card(r.code)
   if(graveTarget){preview.onclick=click;preview.style.cursor='pointer'}
   row.append(preview,txt,button(label,click,'main'));list.append(row)
  })
  if(q.multi){
   const done=button('确定 · '+multi.size,()=>answer([...multi]),'main')
   done.disabled=multi.size<q.multi.min;foot.append(done)
  }
  ops.append(list,foot)
  return true
 }
 return {refresh,prompt,close,visible:()=>!layer.hidden}
}
