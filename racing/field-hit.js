import {viewport} from '../client/viewport.js'
export function fieldHit(pointerRay,cam,cards,_projVec,x,y){
 pointerRay.setFromCamera({x,y},cam)
 let best=null
 for(const root of cards.children){
  if(!root.visible)continue
  const {p,i}=root.userData
  // Nameplates are drawn above the geometry without depth testing.
  const tag=root.tag
  if(i<5&&tag?.visible&&pointerRay.intersectObject(tag,false).length){
   const v=tag.getWorldPosition(_projVec).project(cam)
   const {width,height}=viewport()
   const d=Math.hypot((v.x-x)*width/2,(v.y-y)*height/2)
   if(!best?.tag||d<best.d)best={p,i,d,tag:true}
   continue
  }
  if(best?.tag)continue
  const test=m=>{
   if(!m.isMesh||m.material?.visible===false)return
   const hit=pointerRay.intersectObject(m,false)[0]
   if(hit&&(!best||hit.distance<best.d))best={p,i,d:hit.distance}
  }
  if(i<5)root.children[0].traverseVisible(test)
  else for(const m of root.children.slice(0,2))if(m.visible)test(m)
 }
 return best
}
