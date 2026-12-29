// HUD coordinates remain centred on the original 1600 × 900 stage.
let last,w,h
export function viewport(){
 const width=globalThis.innerWidth,height=globalThis.innerHeight
 if(last&&width===w&&height===h)return last
 w=width;h=height
 const valid=w>0&&h>0
 const scale=valid?Math.min(w/1600,h/900):1
 const W=valid?w/scale:1600,H=valid?h/scale:900
 return last=Object.freeze({width:W,height:H,scale,left:800-W/2,top:450-H/2,aspect:W/H})
}
export function fitViewport(){
 const view=viewport(),style=globalThis.document?.documentElement?.style
 if(style){
  style.setProperty('--stage-scale',view.scale)
  for(const k of ['width','height','left','top'])style.setProperty('--view-'+k,view[k]+'px')
 }
 return view
}
export function stagePoint(v){
 const {width,height}=viewport()
 return {x:800+v.x*width/2,y:450-v.y*height/2}
}
export function pointerNDC(event,rect){
 return {x:(event.clientX-rect.left)*2/rect.width-1,y:1-(event.clientY-rect.top)*2/rect.height}
}
