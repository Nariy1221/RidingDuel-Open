// Move outside the clipped hand strip. Only a confirmed card gets a public caption.
export function publicFlight(app,face,name,origin,shown,index,count){
 const box=document.createElement('div'),caption=document.createElement('span')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const offset=(index-(count-1)/2)*Math.min(220,1120/count)
 box.className=shown?'publicGain':'handTransfer'
 box.style.left=700+offset+'px'
 box.append(face)
 if(shown){
  caption.textContent='公开 · '+name
  box.append(caption)
 }
 app.append(box)
 function at(rect){
  const stage=app.getBoundingClientRect(),scale=stage.width/1600
  const x=(rect.left+rect.width/2-stage.left)/scale-800-offset
  const y=(rect.top+rect.height/2-stage.top)/scale-410
  return 'translate('+x+'px,'+y+'px) scale('+rect.width/(200*scale)+')'
 }
 const start=origin?.width?at(origin):'translateY(-45px) scale(.78)'
 if(shown&&!reduced){
  box.animate([{transform:start,opacity:origin?1:0},{transform:'none',opacity:1}],
   {duration:245,easing:'cubic-bezier(.22,.74,.28,1)'})
  caption.animate([{opacity:0},{opacity:1}],{duration:120,delay:140,fill:'backwards'})
 }
 function finish(transform,ms){
  if(shown)caption.animate([{opacity:1},{opacity:0}],{duration:90,fill:'forwards'})
  box.animate([{transform:shown?'none':start},{transform:reduced?'none':transform}],
   {duration:ms,easing:'cubic-bezier(.48,.05,.25,1)',fill:'forwards'})
  const fade=box.animate([{opacity:1},{opacity:0}],{delay:ms-85,duration:85,fill:'forwards'})
  fade.onfinish=fade.oncancel=()=>box.remove()
 }
 return {
  land(rect,ms){this.started=true;finish(at(rect),ms)},
  leave(ms){finish('translateY(-360px) scale(.35)',ms)},
  close:()=>box.remove()
 }
}
