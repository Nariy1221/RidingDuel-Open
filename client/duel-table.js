const $=id=>document.getElementById(id)
function node(tag,cl,text=''){
 const n=document.createElement(tag)
 n.className=cl;n.textContent=text
 return n
}

// Only the browsing preference survives an action. Selection belongs to selectionUI.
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
 function side(game,p,pick){
  const who=seat^p,d=game.sides[who],half=node('div','panel boards'+(p?' foe':''))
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
   button.append(node('b','',count))
   if(key&&!pick){
    button.append(node('kbd','',(p?'⇧ ':'')+key))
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
     if(board.hidden||get().game!==game||get().busy)return
     if(target){if(target.isConnected)target.click()}
     else if(available())ui.fieldClick({p,i},e)
    }
    row.append(b)
   }
   row.append(offset?zone(1,'卡组',d.deck_size):p?zone(32,'除外',d.banished.length,'X'):zone(16,'墓地',d.grave.length,'G'))
   half.append(row)
  }
  return half
 }
 const feed=node('button','panel feed'),screen=node('canvas','')
 screen.width=320;screen.height=180
 feed.append(node('small','','前方路况'),node('span','','● LIVE'),screen)
 feed.onclick=()=>toggle()
 let nextFrame=0,ctx
 function frame(now){
  if(board.hidden||now<nextFrame||grave.visible()||document.hidden)return
  nextFrame=now+80
  ctx??=screen.getContext('2d',{alpha:false})
  const world=$('world')
  if(!ctx||!world.width||!world.height)return
  try{ctx.drawImage(world,0,0,320,180)}
  catch{nextFrame=now+1000} // A lost WebGL context must not interrupt the duel.
 }
 function paint(){
  const {game,online,busy,fold,world}=get()
  if(!game||game.winner!=null){active=false;shown=null;board.replaceChildren()}
  entry.hidden=!online||!game
  entry.setAttribute('aria-pressed',String(active))
  entry.disabled=!available()
  const pick=active&&online&&!busy&&!fold&&game&&game.winner==null&&selection()
  if(!active||(entry.disabled&&!pick)||extra.browsing){board.hidden=true;return}
  if(shown!==game||pick||board.classList?.contains?.('choosing')){
   const middle=node('div','tableMid')
   for(const p of [seat^1,seat]){
    const list=game.sides[p].publicHand
    if(list?.length)middle.append(node('span','',(p===seat?'我方':'对方')+'公开手牌　'+list.map(name).join(' / ')))
   }
   const wrist=node('div','wrist','高速世界 '+(world===1?'Ⅰ':'Ⅱ'))
   if(world)wrist.append(card(world===1?511600373:511600374))
   board.classList.toggle('choosing',!!pick)
   feed.disabled=!!pick
   const turn=node('div','cockpitTurn','TURN '+game.turn+'　/　'+($('phase')?.textContent||''))
   board.replaceChildren(node('div','shell'),turn,side(game,1,pick),middle,side(game,0,pick),feed,wrist,node('div','lip'))
   shown=game
  }
  const ops=$('ops')
  if(!pick&&ops?.querySelector&&!ops.querySelector('.cockpitExit')){
   const exit=node('button','cockpitExit','返回骑乘视角 ')
   exit.append(node('kbd','','Z'));exit.onclick=toggle;ops.append(exit)
  }
  board.hidden=false
 }

 function suspend(){
  if(!board.hidden){board.hidden=true;leave()}
  entry.disabled=true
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
  if(e.code==='Escape')return back(e)
  if(e.code==='Space'&&!board.hidden&&available()&&!grave.visible()){toggle();$('auto').click();e.preventDefault();e.stopImmediatePropagation();return}
  if(!['KeyZ','KeyG','KeyE','KeyX'].includes(e.code)||e.shiftKey&&['KeyZ','KeyE'].includes(e.code))return
  const swap=e.code==='KeyZ'&&document.querySelector('.swapPick')
  if(swap?.offsetWidth&&!get().busy){swap.click()}
  else if(!available())return
  else if(e.code==='KeyZ')toggle()
  else if(e.code==='KeyE')browseExtra()
  else pile(e.code==='KeyG'?16:32,seat^Number(e.shiftKey))
  e.preventDefault();e.stopImmediatePropagation()
 },true)
 return {paint,suspend,frame,get active(){return active},get visible(){return !board.hidden}}
}
