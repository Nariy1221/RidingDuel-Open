import {command,keyHint} from './shortcuts.js'
const $=id=>document.getElementById(id)
function node(tag,cl,text=''){
 const n=document.createElement(tag)
 n.className=cl;n.textContent=text
 return n
}

// Visibility belongs to the player. Presentation commits the visible board independently of input.
export function duelTable({seat,names=[],media={},selection=()=>null,ui,grave,extra,card,name,info,leave,clear,get}){
 const board=node('section','duelTable'),entry=$('tableOpen')
 board.setAttribute('aria-label','决斗场')
 board.hidden=true;$('app').append(board)
 let active=false,shown=null
 function available(){
  const {game,online,busy,fold}=get(),q=game?.prompt
  return online&&game&&game.winner==null&&!busy&&!fold&&!extra.locked&&!game.links?.length&&
   (!q||['SELECT_IDLECMD','SELECT_BATTLECMD'].includes(q.kind))&&(!$('controls').dataset.pick||extra.browsing)
 }
 function pile(z,p){
  if(!available())return
  if(extra.browsing)extra.close()
  if(grave.isOpen(z,p))grave.close()
  else grave.open(z,false,p)
 }
 const halves=[node('div','panel boards'),node('div','panel boards foe')]
 const turn=node('div','cockpitTurn'),middle=node('div','tableMid'),wrist=node('div','wrist')
 function side(game,p,pick){
  const who=seat^p,d=game.sides[who],half=halves[p]
  half.replaceChildren()
  const label=node('div','label'),portrait=media['rider'+who]
  if(portrait){
   const photo=node('div','pilot')
   photo.style.backgroundImage='url("'+portrait+'")'
   label.append(photo)
  }
  label.append(node('strong','',names[who]),node('small','',(p?'对方':'我方')+'　/　手牌 '+d.hand_size),node('b','',d.lp+' LP　/　'+d.sp+' SPC'))
  half.append(label)
  function zone(z,title,count,key){
   const button=node(key&&!pick?'button':'div','slot zone',title)
   button.dataset.zone=z
   button.append(node('b','',count))
   if(key&&!pick){
    button.append(keyHint((p?'Shift+':'')+'Key'+key))
    button.onclick=()=>z===64?browseExtra():pile(z,who)
    if(!p&&game.prompt?.rows.some(r=>r.zone===z&&!r.enemy&&r.label.startsWith(z===64?'同调':'发动')))button.classList.add('ready')
   }
   return button
  }
  for(const offset of p?[5,0]:[0,5]){
   const row=node('div','row')
   row.append(offset?zone(64,'额外',d.extra_size,p?null:'E'):p?zone(16,'墓地',d.grave.length,'G'):zone(32,'除外',d.banished.length,'X'))
   for(let slot=0;slot<5;slot++){
    const i=offset+slot,c=d.field[i],place=p+'-'+i
    if(!c){
     const blank=node('div','slot emptySlot',offset?'魔陷':'怪兽')
     if(!p&&!pick)blank.dataset.drop=i
     row.append(blank);continue
    }
    const b=node('button','slot tableCard'),code=c.code,down=!(c.position&5)
    const target=pick?.get(place)
    const can=pick?!!target:game.prompt?.rows.some(r=>r.zone===(offset?8:4)&&!!r.enemy===!!p&&r.slot===slot)
    b.classList.toggle('ready',!!can);b.classList.toggle('def',!offset&&!!(c.position&12))
    b.dataset.place=place
    b.setAttribute('aria-label',target?.getAttribute('aria-label')||(code?name(code):'盖放'))
    b.append(card(code))
    let text=offset?(down?'盖放':name(code)):!code?'未公开':c.position&12?'守 '+c.defense:'攻 '+c.attack
    if(p&&down)text=''
    if(pick){
     b.classList.toggle('dim',!can)
     const mark=target?.querySelector('em')?.textContent
     if(mark)text=mark
     if(target?.getAttribute('aria-pressed')==='true'){
      b.setAttribute('aria-pressed','true')
      text='✓ '+(target.dataset.order||'')+' '+(mark?.includes('★')?'':text)
     }
    }
    if(text)b.append(node('span','stat',text))
    if(code){
     b.onmouseenter=b.onfocus=()=>info(code)
     b.onmouseleave=b.onblur=()=>leave()
    }
    b.disabled=pick?!target:!code
    b.onclick=e=>{
     if(board.hidden||board.inert||get().game!==game||get().busy)return
     if(target){if(target.isConnected)target.click()}
     else if(available())ui.fieldClick({p,i},e)
    }
    row.append(b)
   }
   row.append(offset?zone(1,'卡组',d.deck_size):p?zone(32,'除外',d.banished.length,'X'):zone(16,'墓地',d.grave.length,'G'))
   half.append(row)
  }
 }
 const feed=node('button','panel feed'),screen=node('canvas','')
 screen.width=320;screen.height=180
 feed.append(node('small','','前方路况'),node('span','','● LIVE'),screen)
 feed.onclick=()=>toggle()
 let nextFrame=0,ctx
 function anchor({p,i}){
  const target=halves[p].querySelector(i<0?'.label':'[data-place="'+p+'-'+i+'"]')
  if(!target||board.hidden)return null
  const r=target.getBoundingClientRect(),area=board.getBoundingClientRect()
  return {x:(r.left+r.width/2-area.left)*1600/area.width,y:(r.top+r.height/2-area.top)*900/area.height}
 }
 function frame(now){
  if(board.hidden||now<nextFrame||document.hidden)return
  nextFrame=now+80
  ctx??=screen.getContext('2d',{alpha:false})
  const world=$('world')
  if(!ctx||!world.width||!world.height)return
  // The expanded world adds peripheral scenery. Keep the original centre
  // in the 16:9 monitor, using backing pixels even under dynamic resolution.
  const scale=Math.min(world.width/screen.width,world.height/screen.height)
  const w=screen.width*scale,h=screen.height*scale
  try{ctx.drawImage(world,(world.width-w)/2,(world.height-h)/2,w,h,0,0,screen.width,screen.height)}
  catch{nextFrame=now+1000} // A lost WebGL context must not interrupt the duel.
 }
 board.append(node('div','shell'),turn,halves[1],middle,halves[0],feed,wrist,node('div','lip'))
 let choosing=false,lastWorld
 function display(game,pick){
  if(shown===game&&!pick&&!choosing)return
  shown=game;choosing=!!pick
  board.classList.toggle('choosing',choosing)
  middle.replaceChildren()
  for(const p of [seat^1,seat]){
   const list=game.sides[p].publicHand
   if(list?.length)middle.append(node('span','',(p===seat?'我方':'对方')+'公开手牌　'+list.map(name).join(' / ')))
  }
  const {world}=get()
  if(world&&lastWorld!==world){
   lastWorld=world
   wrist.textContent='高速世界 '+(world===1?'Ⅰ':'Ⅱ')
   wrist.append(card(world===1?511600373:511600374))
  }
  turn.textContent='TURN '+game.turn+'　/　'+($('phase')?.textContent||'')
  side(game,1,pick);side(game,0,pick)
 }
 function suspend(){
  board.inert=true
  entry.disabled=true
 }
 // A received result may be several steps ahead. Only the presentation callback
 // can advance the visible snapshot while locked, including intermediate frames.
 function commit(snapshot){
  if(active&&snapshot)display(snapshot,null)
 }
 function paint(){
  const {game,online,busy,fold}=get()
  if(!game||(!busy&&game.winner!=null)){active=false;shown=null}
  entry.hidden=!online||!game
  entry.setAttribute('aria-pressed',String(active))
  entry.disabled=!available()
  const live=$('controls').dataset.pick==='live'
  const visible=active&&game&&!fold&&!live&&(online||busy)
  if(!visible){board.hidden=true;return}
  if(busy){
   suspend()
   return
  }
  const pick=selection()
  const free=!entry.disabled&&!extra.browsing
  board.inert=!free&&!pick
  feed.disabled=!free
  display(game,pick)
  const ops=$('ops')
  if(free&&ops?.querySelector&&!ops.querySelector('.cockpitExit')){
   const exit=node('button','cockpitExit','返回骑乘视角 ')
   exit.append(keyHint('KeyZ'));exit.onclick=toggle;ops.append(exit)
  }
  if(board.hidden)board.hidden=false
 }
 function browseExtra(){
  grave.close()
  if(extra.browsing)extra.close()
  else document.querySelector('.extraTab')?.click()
 }
 function toggle(){
  if(!available())return
  const fromPile=grave.visible()||extra.browsing
  grave.close()
  if(extra.browsing)extra.close()
  clear();leave();ui.hideMenu();window.clearDrive()
  active=fromPile||!active;paint()
 }
 entry.onclick=toggle
 feed.setAttribute('aria-label','前方路况，返回骑乘视角')
 const blocked=()=>$('settings').open||!$('modal').hidden||!$('log').hidden||!$('handDrag').hidden
 function back(e){
  if(blocked()||board.hidden||grave.visible()||!available())return
  if(!$('context').hidden)ui.hideMenu()
  else toggle()
  e.preventDefault();e.stopImmediatePropagation()
 }
 window.addEventListener('pointerdown',e=>{if(e.button===2)back(e)},true)
 window.addEventListener('keydown',e=>{
  if(e.repeat||e.isComposing||e.altKey||e.metaKey||e.ctrlKey||e.target.closest?.('select,input,textarea,[contenteditable]')||blocked())return
  const code=command(e)
  if(code==='Escape')return back(e)
  if(code==='Space'&&!board.hidden&&available()&&!grave.visible()){toggle();$('auto').click();e.preventDefault();e.stopImmediatePropagation();return}
  if(!['KeyZ','KeyG','KeyE','KeyX','Shift+KeyG','Shift+KeyX'].includes(code))return
  const swap=code==='KeyZ'&&document.querySelector('.swapPick')
  if(swap?.offsetWidth&&!get().busy){swap.click()}
  else if(!available())return
  else if(code==='KeyZ')toggle()
  else if(code==='KeyE')browseExtra()
  else pile(code.endsWith('KeyG')?16:32,seat^Number(code.startsWith('Shift+')))
  e.preventDefault();e.stopImmediatePropagation()
 },true)
 return {paint,suspend,commit,frame,anchor,get active(){return active},get visible(){return !board.hidden}}
}
