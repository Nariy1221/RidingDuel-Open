// Unlocking controls or replacing a hand emits boundary events even when
// the pointer is parked. Only an actual hover move or focus owns the detail.
export function bindHandHover(button,show,leave){
 let active=false
 button.onfocus=()=>{active=true;show()}
 button.onpointermove=e=>{
  if(active||e.buttons||e.pointerType==='touch')return
  active=true
  show()
 }
 button.onpointerleave=()=>{
  if(!active)return
  active=false
  leave()
 }
}
