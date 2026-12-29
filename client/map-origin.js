import {viewport} from './viewport.js'

// Resolve CSS lengths (including calc and max) in design coordinates once
// per layout change. Canvas drawing already accounts for stage translation.
let anchor,layout,point
export function mapOrigin(){
 const view=viewport()
 if(!anchor){
  const app=document.getElementById('app')
  if(!app)return {x:992,y:14}
  anchor=document.createElement('div')
  anchor.id='mapAnchor'
  anchor.style.cssText='position:absolute;pointer-events:none;visibility:hidden;left:var(--map-x,992px);top:var(--map-y,14px);width:138px;height:130px'
  app.append(anchor)
  const observer=new MutationObserver(()=>{layout=null})
  for(const node of app.querySelectorAll('#start,.duelTable'))observer.observe(node,{attributes:true,attributeFilter:['hidden']})
 }
 if(layout!==view){
  const style=getComputedStyle(anchor)
  point={x:parseFloat(style.left),y:parseFloat(style.top)}
  layout=view
 }
 return point
}
