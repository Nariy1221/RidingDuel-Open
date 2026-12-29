import {saved,problems,zones} from '../editor/deck-format.mjs'
import {courseMenu} from './course-menu.js'

const $=id=>document.getElementById(id)
const defaults=['junkplus','redplus']
function el(tag,text='',cls=''){
 const n=document.createElement(tag);n.textContent=text;n.className=cls;return n
}
function button(text,fn,cls){
 const b=el('button',text,cls);b.onclick=fn;return b
}
function image(parent,key){
 const src=LOBBY_MEDIA[key]
 if(!src)return
 const img=el('img')
 img.alt='';img.src=src
 img.onerror=()=>img.remove()
 parent.append(img)
}
// The catalog owns the rule. Only format the opening sentence for the lobby.
export function worldRule(catalog,world){
 const text=catalog[511600372+world]?.desc?.split(/[。\n]/,1)[0]||'发动非高速魔法卡时，自己受到2000点伤害'
 return text.split(/(\d+\s*点伤害)/)
}
export function loadout(seat,solo){
 const params=new URLSearchParams(location.search),names=PACK_NAMES
 const order=solo?[seat,1-seat]:[0,1]
 const menu=courseMenu($,image),shade=$('kitShade'),box=$('kitBox')
 const photos=order.map((_,p)=>{
  const box=el('div','','riderPhoto')
  image(box,'rider'+p)
  return box
 })
 const difficulty=$('cpuLevel')
 const fixed=typeof CLASSIC_ONLY!=='undefined'&&CLASSIC_ONLY
 if(solo){
  $('cpuLevelLabel').hidden=false
  if(fixed)difficulty.value='easy'
  else{
   try{
    const saved=sessionStorage.getItem('solo-difficulty')
    if(['easy','normal','hard'].includes(saved))difficulty.value=saved
   }catch{}
   difficulty.onchange=()=>{
    try{sessionStorage.setItem('solo-difficulty',difficulty.value)}catch{}
    difficulty.blur()
   }
  }
 }
 const trial=solo&&params.get('trial')
 const key='prep-decks-'+(solo?'solo':seat)
 let presets,catalog,locked=true,world=2,room,online=[],editing=null
 let picks=[]
 try{
  const ids=JSON.parse(sessionStorage.getItem(key))
  if(Array.isArray(ids))picks=ids.slice(0,2).map(v=>typeof v==='string'?v:null)
 }catch{}
 if(trial)picks[0]=trial
 function remember(){
  try{sessionStorage.setItem(key,JSON.stringify(picks));return true}catch{return false}
 }
 function find(i){
  const id=picks[i]||defaults[order[i]]
  return presets.find(d=>d.id===id)||saved().find(d=>d.id===id)
 }
 function label(d){
  if(!d)return '请重新选择卡组'
  return presets.includes(d)&&!['jack','yusei'].includes(d.id)?d.name.split(' · ').at(-1):d.name
 }
 function value(i){
  const d=find(i)
  if(!d)throw Error('卡组不可用，请重新选择')
  if(presets.includes(d))return d.id
  const errors=problems(d,catalog)
  if(errors.length)throw Error(d.name+' · '+errors[0])
  return Object.fromEntries(zones.map(z=>[z,d[z]]))
 }
 function swap(){
  if(!solo||locked)return
  if(!remember()&&picks.some(Boolean)){
   $('msg').textContent='无法暂存卡组，请允许会话存储后再切换骑手';return
  }
  const url=new URL(location.href)
  url.searchParams.set('seat',1-seat)
  url.searchParams.set('world',world)
  url.searchParams.set('track',room.id)
  window.stageCurtain.switchTo(url)
 }
 function paint(){
  $('lineup').replaceChildren()
  order.forEach((p,i)=>{
   const own=p===seat,hidden=!solo&&!own
   const tile=el('div','','riderTile')
   tile.dataset.team=p
   tile.classList.toggle('editing',editing===i)
   const badge=solo?(own?'P1 · 我方':'CPU · 对手'):'P'+(p+1)+' · '+(own?'我方':online[p]?'对手':'等待加入')
   const role=button('',swap,'pilot')
   role.disabled=locked||!solo
   role.append(photos[p],el('small',badge),el('strong',names[p]))
   role.setAttribute('aria-label',badge+' '+names[p]+(solo?'，交换双方骑手':''))
   if(solo)role.title='交换双方骑手，保留手动选择的卡组'
   const text=hidden?'对方卡组保密':label(find(i))
   const deck=button('',()=>open(i),'chooseDeck')
   deck.append(el('span',text))
   deck.setAttribute('aria-label',badge+' · '+text)
   deck.disabled=locked||hidden
   tile.append(role,deck);$('lineup').append(tile)
  })
 }
 function close(){
  const last=editing
  editing=null;shade.hidden=true;box.replaceChildren()
  $('lineup').querySelector('.editing')?.classList.remove('editing')
  if(last!=null)$('lineup').children[last]?.querySelector('.chooseDeck').focus()
 }
 function open(i){
  if(locked||!solo&&order[i]!==seat)return
  editing=i
  $('lineup').children[i].classList.add('editing')
  let candidate=find(i),personal=candidate&&!presets.includes(candidate)
  const title=el('div',(solo&&i?'CPU':'P'+(i+1))+' · 选择卡组','prepLabel')
  const back=button('返回　×',close)
  title.id='kitTitle';title.append(back)
  const tabs=el('div','','kitTabs'),list=el('div','','kitList'),foot=el('div','','kitFoot')
  function render(){
   list.replaceChildren()
   for(const [j,b] of [...tabs.children].entries())b.setAttribute('aria-pressed',String(!!j===!!personal))
   function group(name,decks){
    const row=el('div','','kitRow')
    for(const d of decks){
     const errors=personal?problems(d,catalog):[]
     const b=button(label(d),()=>{candidate=d;select()})
     b.dataset.id=d.id;b.title=errors[0]||d.name
     if(errors.length){b.disabled=true;b.append(el('small',errors[0]))}
     row.append(b)
    }
    list.append(el('div',name,'kitGroup'),row)
   }
   if(personal){
    const custom=saved()
    if(custom.length)group('本机保存',custom)
    else{
     const link=el('a','还没有保存的卡组，前往组卡 ↗')
     link.href='/decks';link.target='_blank';link.rel='noopener'
     list.append(link)
    }
   }else names.forEach((name,p)=>group(name,presets.filter((d,j)=>j%2===p)))
   select()
  }
  function select(){
   for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.id===candidate?.id))
   const apply=button('使用卡组　›',()=>{
    if(locked||editing!==i||!candidate)return
    picks[i]=candidate.id;remember()
    if(trial&&i===0){
     const url=new URL(location.href);url.searchParams.delete('trial')
     history.replaceState(history.state,'',url)
    }
    paint();close()
   },'main')
   apply.disabled=!candidate||!list.querySelector('[aria-pressed=true]:enabled')
   foot.replaceChildren(el('span',names[order[i]]+'　＋　'+label(candidate)),apply)
  }
  tabs.append(button('预组卡组',()=>{personal=false;render()}),button('我的卡组',()=>{personal=true;render()}))
  box.replaceChildren(title,tabs,list,foot);shade.hidden=false
  render();back.focus()
 }
 shade.onclick=e=>{if(e.target===shade)close()}
 function init(data){
  presets=data.presets;catalog=data.catalog
  $('roomMode').textContent=solo?'单人决斗':'本地双人'
  $('localPlay').hidden=!solo
  for(const i of [1,2]){
   const front=el('div',i===1?'Ⅰ':'Ⅱ','worldArt')
   image(front,511600372+i)
   $('w'+i).prepend(front)
  }
  const quality=$('quality'),quick=$('prepQuality')
  quick.replaceChildren(...[...quality.options].map(o=>o.cloneNode(true)))
  quick.value=quality.value
  // Auto resolution changes as the renderer measures frame time.
  new MutationObserver(()=>{
   quick.options[0].textContent=quality.options[0].textContent
  }).observe(quality.options[0],{childList:true})
  quick.onchange=()=>{
   quality.value=quick.value;quality.dispatchEvent(new Event('change'));quick.blur()
  }
  quality.addEventListener('change',()=>{quick.value=quality.value})
 }
 // Use the game's own close-up once per missing portrait, never a second WebGL context.
 let captured=false
 function capture(render){
  if(captured)return
  captured=true
  for(const [p,box] of photos.entries()){
   if(box.firstChild){
    if(!box.firstChild.complete)captured=false
    continue
   }
   const frame=el('canvas')
   frame.width=480;frame.height=270
   const ctx=frame.getContext('2d')
   if(!ctx)continue
   ctx.drawImage(render(p),0,0,frame.width,frame.height)
   box.append(frame)
  }
 }
 return {init,capture,ownMain:()=>find(solo?0:seat)?.main??[],ownExtra:()=>find(solo?0:seat)?.extra??[],lock(value,w,t,players){
  if(solo)difficulty.disabled=fixed||value
  locked=value;world=w;room=t;online=players
  document.querySelector('.prepRule').replaceChildren(...worldRule(catalog,w).map((s,i)=>i%2?el('b',s):s))
  if(locked&&editing!=null)close()
  paint();menu.update(room)
 },key(e){
  if(editing!=null){
   if(e.code==='Escape')close()
   if(e.code==='Tab'){
    const nodes=[...box.querySelectorAll('button:enabled,a')]
    const next=nodes.indexOf(document.activeElement)+(e.shiftKey?-1:1)
    e.preventDefault();nodes[(next+nodes.length)%nodes.length].focus()
   }
   return true
  }
  if(e.code==='Escape')return menu.collapse()
  return e.code==='Space'&&e.target.tagName==='BUTTON'
 },options(){
  if(editing!=null)throw Error('请先确认卡组或返回')
  return {choice:value(solo?0:seat),...(solo?{opponent:value(1),difficulty:difficulty.value}:{})}
 }}
}
