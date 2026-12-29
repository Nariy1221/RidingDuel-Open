// HUD coordinates remain centred on the original 1600 × 900 stage.
let last,w,h
export function viewport(){
 const width=globalThis.innerWidth,height=globalThis.innerHeight
 // A temporarily hidden split pane must not reset the projection or the HUD.
 const valid=Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0
 if(last&&(!valid||(width===w&&height===h)))return last
 w=width;h=height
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
// Clear the entire effects buffer, including the expanded margins. Keep the
// map and projected effects in the same logical coordinates as the HUD.
export function beginOverlay(ctx){
 const {width,height,left,top}=viewport(),canvas=ctx.canvas
 const scale=Math.min(1,4096/Math.max(width,height))
 const w=Math.round(width*scale),h=Math.round(height*scale)
 if(canvas.width!==w)canvas.width=w
 if(canvas.height!==h)canvas.height=h
 ctx.resetTransform()
 ctx.clearRect(0,0,w,h)
 ctx.setTransform(w/width,0,0,h/height,-left*w/width,-top*h/height)
}
export function stagePoint(v){
 const {width,height}=viewport()
 return {x:800+v.x*width/2,y:450-v.y*height/2}
}
export function pointerNDC(event,rect){
 return {x:(event.clientX-rect.left)*2/rect.width-1,y:1-(event.clientY-rect.top)*2/rect.height}
}
