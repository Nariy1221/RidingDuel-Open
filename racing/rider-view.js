import {Vector3,Box3,MathUtils} from 'three'

let button,overview,near=false,wide=false,active=false
function select(mode){
 near=mode==='rider'
 wide=mode==='group'
 last=0
 for(const [el,pressed,label] of [[button,near,'骑手近景'],[overview,wide,'怪兽全景']]){
  el.textContent=pressed?'返回追车':label
  el.setAttribute('aria-pressed',String(pressed))
  el.style.background=pressed?'#145455eb':'#0b1d31de'
 }
}
function control(id,mode){
 const el=document.createElement('button')
 el.type='button'
 el.id=id
 el.onclick=()=>{select(el.getAttribute('aria-pressed')==='true'?null:mode);el.blur()}
 return el
}
export function riderView(cam,me,state){
 if(!button){
  button=control('rider-view','rider')
  overview=control('monster-view','group')
  select(null)
  document.getElementById('tools').prepend(overview,button)
 }
 const lobby=state.phase==='ready'
 if(button.hidden!==lobby)button.hidden=lobby
 const hide=lobby||(!wide&&!state.fields?.some(row=>row.some((id,i)=>i<5&&id!=null)))
 if(overview.hidden!==hide)overview.hidden=hide
 if(lobby&&(near||wide))select(null)
 active=wide&&!lobby&&!state.fall&&!state.closeup
 if(!near||lobby||state.fall)return
 const {x,y,z}=me.position
 cam.position.set(x+2.27,y+1.86,z-1.6)
 cam.lookAt(x,y+1.28,z)
 cam.fov=36
 cam.updateProjectionMatrix()
 cam.updateMatrixWorld()
}

// Only fit the skinned bodies, never attack particles, scenery or HUD sprites.
// Use a low sampling rate and damp shrinking to avoid tracking every wingbeat.
const bounds=new Box3(),part=new Box3(),centre=new Vector3(),target=new Vector3()
const from=new Vector3(),to=new Vector3()
const corner=new Vector3(),right=new Vector3(),up=new Vector3(),back=new Vector3()
const bodies=Array.from({length:10},()=>new Box3())
let last=0,scan=0,side=1
export function groupView(cam,cards){
 if(!active){last=0;return}
 const now=performance.now()
 if(!last||now>=scan){
  scan=now+100
  let count=0,teams=0
  bounds.makeEmpty()
  for(const o of cards.children){
   if(!o.visible||o.fixed||o.userData.i>=5||o.position.z>10||o.position.z< -110)continue
   const body=o.children[0]
   if(!body)continue
   const hull=bodies[count]?.makeEmpty()
   if(!hull)break
   if(!o.actor)hull.expandByObject(body)
   else for(const mesh of body.children){
    if(!mesh.visible||!mesh.geometry)continue
    mesh.geometry.computeBoundingBox()
    part.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld)
    if(Number.isFinite(part.min.x+part.min.y+part.min.z+part.max.x+part.max.y+part.max.z))hull.union(part)
   }
   if(!hull.isEmpty()){bounds.union(hull);teams|=1<<o.userData.p;count++}
  }
  if(bounds.isEmpty()){last=0;return}
  bounds.getCenter(target)
  // Fit each rank separately from across the track, leaving room for HUD.
  if(!last)side=target.x>0?-1:1
  // Keep the eye inside the road corridor instead of behind buildings.
  const height=bounds.max.y-bounds.min.y
  const tilt=MathUtils.smoothstep(Math.max(height,(bounds.max.z-bounds.min.z)*.46),5,14)
  if(teams===3&&bounds.max.x-bounds.min.x>bounds.max.z-bounds.min.z)back.set(0,.44,.9).normalize()
  else back.set(side*MathUtils.lerp(.68,.38,tilt),MathUtils.lerp(.68,.92,tilt),.115).normalize()
  right.set(back.z,0,-back.x).normalize()
  up.crossVectors(back,right)
  let distance=7
  for(let i=0;i<count;i++){
   const {min,max}=bodies[i]
   for(let j=0;j<8;j++){
    corner.set(j&1?max.x:min.x,j&2?max.y:min.y,j&4?max.z:min.z).sub(target)
    const reach=Math.max(Math.abs(corner.dot(up))/.34,Math.abs(corner.dot(right))/(.41*cam.aspect))
    distance=Math.max(distance,corner.dot(back)+reach)
   }
  }
  to.copy(target).addScaledVector(back,distance)
  const limit=6.4
  if(Math.abs(to.x)>limit){
   const excess=Math.abs(to.x)-limit
   to.x=MathUtils.clamp(to.x,-limit,limit)
   to.y+=excess*.55
  }
  target.y-=distance*.012
 }
 const alpha=last?1-Math.exp(-5*(now-last)/1000):1
 last=now
 from.lerp(to,alpha)
 centre.lerp(target,alpha)
 cam.position.copy(from)
 cam.lookAt(centre)
 cam.fov=56
 cam.updateProjectionMatrix()
 cam.updateMatrixWorld()
}
