import {turnBoardMs,hitRecovery} from '../racing/beats.mjs'

// Displacements sampled at 24 fps from the two directions of the row transition.
const offsets=[[-864,-693,-526,-370,-232,-116,-33],[855,703,561,431,314,212,126,60,16]]
export function createTurnBoard(names,blocked,replay=false){
 const portraits=typeof TURN_PORTRAITS==='undefined'?[]:TURN_PORTRAITS
 const panel=document.createElement('div')
 panel.className='turn-panel'
 panel.hidden=true
 panel.setAttribute('aria-hidden','true')
 const rows=names.map((name,p)=>{
  const row=document.createElement('div'),profile=portraits[p]
  row.className='turn-row'
  row.innerHTML=(p?'':'<div><b>DUELIST</b></div><div><b>LP</b></div><div><b>SPC</b></div>')+
   '<div class="turn-face"><strong></strong></div><div class="turn-num"><span></span></div><div class="turn-num"><span></span></div>'
  const face=row.querySelector('.turn-face'),label=face.querySelector('strong')
  label.textContent=profile?.name||name
  if(profile?.portrait){
   const figure=document.createElement('div')
   figure.style.width=profile.scale+'%'
   figure.style.top=profile.top+'%'
   for(const part of ['Body','Face']){
    const im=new Image()
    im.alt=''
    im.onerror=()=>figure.remove()
    im.src='/assets/turn'+p+part+'.png'
    figure.append(im)
   }
   face.prepend(figure)
  }
  panel.append(row)
  const [lp,sp]=row.querySelectorAll('span')
  return {row,face,lp,sp}
 })
 document.getElementById('app').append(panel)
 let ticket,hidden=false,slides=[]
 function dismiss(){
  hidden=true
  panel.hidden=true
  for(const slide of slides)slide.cancel()
  slides=[]
 }
 function close(){cancelAnimationFrame(ticket);dismiss()}
 function show(plan,active,valid,now,commit){
  close()
  const start=now(),slide=offsets[active]
  hidden=blocked()
  const delay=plan.damage?430:0,end=plan.damage?hitRecovery:turnBoardMs
  const update=plan.damage?delay+560:23000/24
  let updated=false,highlighted
  function paint(stats){
   rows.forEach(({lp,sp},p)=>{
    const value=stats[p]
    lp.textContent=value.lp
    sp.textContent=value.sp
    lp.classList.toggle('long',value.lp>=10000)
    lp.classList.toggle('danger',value.lp>0&&value.lp<=1000)
   })
  }
  function enter(){
   paint(plan.from)
   panel.hidden=false
   // Preserve the sampled timing but interpolate between samples on the
   // compositor. A paused or accelerated replay follows its own clock.
   const origin=document.timeline.currentTime
   slides=rows.map(({row},p)=>{
    const keys=[Math.sign(slide[0])*1000,...slide,0].map(x=>({transform:'translate3d('+x*(p?-1:1)/10+'%,0,0)'}))
    const animation=row.animate(keys,{duration:slide.length*1000/24,fill:'both'})
    if(replay)animation.pause()
    else if(origin!=null)animation.startTime=origin
    return animation
   })
  }
  function tick(){
   if(!valid()){close();return}
   const elapsed=now()-start
   if(!hidden&&blocked())dismiss()
   if(!hidden&&!slides.length&&elapsed>=delay&&elapsed<end)enter()
   if(!updated&&elapsed>=update){
    updated=true
    if(!hidden)paint(plan.to)
    commit?.()
   }
   if(elapsed>=end){close();return}
   if(!hidden&&slides.length){
    if(replay)for(const animation of slides)animation.currentTime=elapsed-delay
    const owner=elapsed<14000/24?plan.previous:active
    if(highlighted!==owner){
     highlighted=owner
     rows.forEach(({face},p)=>face.classList.toggle('dim',p!==owner))
    }
   }
   ticket=requestAnimationFrame(tick)
  }
  tick()
 }
 return {show,close,dismiss}
}
