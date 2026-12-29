import {incomingLens} from './incoming-lens.js'
import {Vector3,Quaternion,Matrix4,MathUtils as M} from 'three'
import {bodyAnchor} from '../effects/body-anchor.js'

// Move a local chase rig along the road. Interpolating world positions
// between two distant bikes would cut through bends and tunnel walls.
export function remoteLens(){
 const incoming=incomingLens()
 const origin=new Vector3(),end=new Vector3(),point=new Vector3(),eye=new Vector3(),aim=new Vector3()
 const base=new Vector3(),defaultEye=new Vector3()
 const rot=new Quaternion(),basis=new Matrix4(),low=new Vector3(),high=new Vector3()
 let weight=0,station=0,owner,reach=13
 function reset(){incoming.clear();weight=station=0;owner=null;reach=13;aim.set(0,2.6,0)}
 function update(cam,s,me,foe,cards,dt,course,curve){
  cam.userData.incomingShot=false
  if(!foe||!cards||!Number.isFinite(dt)){reset();return}
  if(owner!==s){reset();owner=s}
  const gap=s.motion?.gap??foe.position.z-me.position.z
  if(s.action>=10&&s.strike){
   weight=station=0;reach=13;aim.set(0,2.6,0)
   incoming.update(cam,s,cards,gap,course,curve)
   return
  }
  incoming.clear()
  const attacking=s.action>=0&&s.action<10&&s.strike
  const select=!(s.action>=0)&&s.remoteTargeting
  const distance=M.smoothstep(Math.abs(gap),gap>0?5:10,gap>0?11:23)
  const input=(select||attacking)?distance:0
  if(!weight&&!input)return
  const step=Math.min(.1,dt)
  const k=1-Math.exp(-step*14)
  const impact=Math.max(.1,s.strike?.impact??1)
  const time=s.attackTime??0
  const travel=M.smoothstep(time/impact,.19,.81)
  const remote=select?1:attacking?travel:0
  // Let the impact breathe, then yield to the current chase pose.
  const hold=attacking?1-M.smoothstep(time-impact,.32,1.05):1
  const strength=input*hold
  if(!weight)station=remote
  weight=M.damp(weight,strength,9,step)
  if(!strength&&weight<.001){reset();return}
  if(strength)station+=M.clamp(M.damp(station,remote,22,step)-station,-step*2.4,step*2.4)
  const native=course?.enabled&&course.surface
  function road(v,z,x,y){
   if(native)return v.set(x,y,0).applyMatrix4(course.surface(z))
   return v.set((curve?.(z)??0)+x,y,z)
  }
  const mix=M.smoothstep(weight,0,1)
  const z=gap*station*mix
  road(origin,z,0,0)
  // Anchor the shot to the destination rank, not wings, spells or trails.
  low.setScalar(Infinity);high.setScalar(-Infinity)
  let size=0
  if(select||attacking){
   for(const o of cards.children){
    const {p,i}=o.userData
    if(!o.visible||o.fixed||i>=5||!(select?p===1:10*p+i===s.target))continue
    if(!bodyAnchor(o,point))continue
    low.min(point);high.max(point)
    size=Math.max(size,Math.min(14,(o.span??o.height??1)*o.scale.x))
   }
  }
  end.copy(foe.position);end.y+=1.3
  if(size)end.addVectors(low,high).multiplyScalar(.5)
  const arrival=select?1:attacking?M.smoothstep(travel,.55,1):0
  const extent=size?Math.max(high.x-low.x,high.y-low.y,high.z-low.z):0
  const depth=select?Math.min(26,12+extent*.65+size*.24):10+size*.48
  reach=M.lerp(reach,depth,k)
  const roof=native?course.heightAt?.(z+reach):s.wiiHeight
  const height=roof>0?Math.min(4.8,Math.max(1.6,roof-1.1)):4.8
  road(eye,z+reach,0,height)
  road(base,gap,0,0)
  point.set(0,2.6,0).lerp(end.sub(base),arrival)
  // Filter only local aiming offsets, never the changing road station.
  aim.lerp(point,k)
  point.copy(origin).add(aim)
  rot.setFromRotationMatrix(basis.lookAt(eye,point,cam.up))
  road(base,reach,0,height)
  defaultEye.copy(cam.position).sub(base)
  cam.position.copy(eye).addScaledVector(defaultEye,1-mix)
  cam.quaternion.slerp(rot,mix)
  cam.fov=M.lerp(cam.fov,55,mix)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 return {update,reset}
}
