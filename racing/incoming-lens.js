import {MathUtils as M,Vector3} from 'three'
import {bodyAnchor} from '../effects/body-anchor.js'

// One editorial decision per strike. Stay on the launch side until release,
// then cut directly to the live defender camera, never chase the projectile.
export function incomingLens(){
 const focus=new Vector3(),eye=new Vector3(),origin=new Vector3(),v=new Vector3()
 const seen=new WeakSet()
 const forward=new Vector3(),right=new Vector3(),up=new Vector3(),neckPoint=new Vector3()
 let strike,subject,station,side,height,depth,heading,chest,neck
 function locate(actor){
  // Replacement rigs hide the original skinned child.
  if(chest)return chest.getWorldPosition(focus)
  return bodyAnchor(actor,focus)
 }
 function clear(){strike=subject=chest=neck=null}
 function update(cam,s,cards,gap,course,curve){
  const d=s.strike,t=s.attackTime??0
  const surface=course?.enabled&&course.surface
  function road(out,z,x,y){
   if(surface)return out.set(x,y,0).applyMatrix4(course.surface(z))
   return out.set((curve?.(z)??0)+x,y,z)
  }
  if(strike!==d){
   strike=d;subject=chest=neck=null
   if(seen.has(d))return
   seen.add(d)
   const actor=cards.children.find(o=>o.userData.p===1&&o.userData.i===s.action-10&&o.visible)
   if(!actor||t>d.impact*.35)return
   const bones=actor.nova?.meshes?.find(m=>m.skeleton)?.skeleton.bones
   chest=bones?.find(b=>(b.userData.name||b.name)==='Chest')
   neck=bones?.find(b=>(b.userData.name||b.name)==='Neck')
   if(!locate(actor))return
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   v.copy(focus).applyMatrix4(cam.matrixWorldInverse)
   const size=Math.max(1,(actor.height??1)*actor.scale.y)
   const fraction=size*cam.projectionMatrix.elements[5]/(-2*v.z)
   v.applyMatrix4(cam.projectionMatrix)
   if(v.z>=-1&&v.z<1&&Math.abs(v.x)<.84&&Math.abs(v.y)<.71&&fraction>=.14)return
   subject=actor
   // Estimate the launch station in the rider's road frame, independent
   // of the subsequent lunge. Keep the eye inside the road corridor.
   road(origin,gap,0,0)
   v.copy(focus).sub(origin)
   if(surface)v.transformDirection(course.surface(gap).clone().invert()).multiplyScalar(origin.distanceTo(focus))
   station=M.clamp(v.z,-36,10)
   heading=gap>=0?-1:1
   depth=M.clamp(size*1.28,6,18)
   side=v.x>=0?-1:1
   height=M.clamp(size*.42+1.3,2.4,6)
  }
  if(!subject)return
  const cue=d.shotCue,impact=d.impact
  const release=cue?.release??impact*.72
  // Allow the first beam frames, reserving the last 52 ms for contact.
  const melee=cue?.kind==='melee'
  const cut=Math.min(impact-.052,Math.max(impact*.45,release+(melee?.015:.055)))
  if(!(t<cut)||d.hit||!subject.visible||!locate(subject)){subject=null;return}
  const z=gap+station+heading*depth
  const roof=surface?course.heightAt?.(z):s.wiiHeight
  const width=surface?course.widthAt?.(s.trackMeters-z):8
  road(eye,z,side*Math.min(3.8,(width||8)*.55),roof>0?Math.min(height,Math.max(1.4,roof-1)):height)
  // A melee unit may already be crossing the gap. Do not whip around
  // or resume the shot if it returns through the original mark.
  road(origin,gap+station,0,0)
  const radius=melee?Math.max(10,depth*1.35):Math.max(23,depth*1.9)
  if(focus.distanceTo(origin)>radius||focus.distanceTo(eye)<3){subject=null;return}
  if(chest&&subject.nova?.labPalms){
   // The native rig aims at the defender, not the road tangent. Frame
   // both emitters and the head from the defender side of the launch.
   const palms=subject.nova.labPalms()
   if(neck)neck.getWorldPosition(neckPoint)
   else neckPoint.copy(focus)
   const center=origin.copy(focus).multiplyScalar(2).add(neckPoint)
   for(const p of palms)center.add(p)
   center.divideScalar(3+palms.length)
   forward.copy(d.contact??v.set(0,1,0)).sub(center)
   forward.y=0;forward.normalize()
   right.set(forward.z,0,-forward.x)
   forward.addScaledVector(right,.26*side).normalize()
   forward.y=-.16;forward.normalize()
   right.set(forward.z,0,-forward.x).normalize()
   up.crossVectors(forward,right)
   let distance=depth*1.5
   for(const p of [focus,neckPoint,...palms]){
    v.copy(p).sub(center)
    const margin=depth*.13
    distance=Math.max(distance,v.dot(forward)+Math.max(
     (Math.abs(v.dot(up))+margin)/.31,(Math.abs(v.dot(right))+margin)/.64))
   }
   eye.copy(center).addScaledVector(forward,distance)
   focus.copy(center)
  }
  cam.position.copy(eye);cam.lookAt(focus);cam.fov=52
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  cam.userData.incomingDepth=eye.distanceTo(focus)
  cam.userData.incomingShot=true
 }
 return {clear,update}
}
