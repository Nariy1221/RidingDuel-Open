import {Box3,Vector3,MathUtils} from 'three'
import {command,shortcut} from '../client/shortcuts.js'
let overview,wide=false,active=false
function panorama(on){
 wide=on
 last=0
 if(!overview)return
 overview.textContent=on?'返回追车':'怪兽全景'
 overview.setAttribute('aria-pressed',String(on))
 overview.style.background=on?'#145455eb':'#0b1d31de'
}
import * as T from 'three'
export let panelMix=0
let portraitSide=1
let button,track='',index=0,near=false
const titles=['高远追车','低近斜后','正后居中','骑手近景']
function select(value){
 panorama(false)
 index=value
 near=index===3
 if(!button)return
 updateLabel()
}
function updateLabel(){
 const next=titles[(index+1)%titles.length]
 button.textContent=titles[index]+' · '+shortcut('KeyF')
 button.title='当前为'+titles[index]+'，点击或按 '+shortcut('KeyF')+' 切换到'+next
 button.setAttribute('aria-label',button.title)
 button.setAttribute('aria-keyshortcuts',shortcut('KeyF').replaceAll(' ',''))
 button.dataset.view=String(index)
 button.style.background=near?'#145455eb':'#0b1d31de'
}
export function setChaseTrack(id){
 if(track===id)return
 track=id
 panelMix=0
 portraitSide=1
 select(0)
}
function init(){
 button=document.createElement('button')
 button.type='button'
 button.id='chase-view'
 button.onclick=()=>{select((index+1)%titles.length);button.blur()}
 overview=document.createElement('button')
 overview.type='button'
 overview.id='monster-view'
 overview.onclick=()=>{panorama(!wide);overview.blur()}
 select(index)
 document.getElementById('tools').prepend(overview,button)
 window.addEventListener('ridingkeys',updateLabel)
 window.addEventListener('keydown',e=>{
  if(command(e)!=='KeyF'||document.getElementById('settings')?.open||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return
  if(e.target.closest?.('input,textarea,select,[contenteditable]')||!button.getClientRects().length)return
  e.preventDefault()
  button.click()
 })
}
import {remoteLens} from './remote-lens.js'
const remote=remoteLens()
export function riderView(cam,me,state,wii,curve,foe,cards,dt){
 if(!button)init()
 const lobby=state.phase==='ready'
 if(button.hidden!==lobby)button.hidden=lobby
 const field=state.fields?.some(row=>row.some((id,i)=>i<5&&id!=null))
 if(wide&&(lobby||!field))panorama(false)
 if(overview.hidden!==(lobby||!field))overview.hidden=lobby||!field
 active=wide&&!lobby&&!state.fall&&!state.closeup
 cam.userData.incomingShot=false
 cam.userData.monsterOverview=false
 overviewCamera=active?cam:null
 if(active||lobby||state.fall||state.closeup||near)remote.reset()
 if(active)return
 if(lobby&&!state.closeup){
  if(index)select(0)
  portraitSide=1
 }
 if(lobby||state.fall||state.closeup)return
 if(!near){
  if(track!=='wrgp-anime'&&curve)protectLens(cam,me,state,wii,curve)
  remote.update(cam,state,me,foe,cards,dt,wii,curve)
  return
 }
 const {x,y,z}=me.position
 if(track!=='wrgp-anime'){
  const limit=wii?.enabled?wii.widthAt(state.trackMeters+1.6):8.25
  if((me.chaseX??x)*portraitSide>limit-2.95)portraitSide*=-1
 }
 const yaw=me.chaseYaw??0,c=Math.cos(yaw),s=Math.sin(yaw)
 cam.position.set(x+portraitSide*2.27*c-1.6*s,y+1.86,z-1.6*c-portraitSide*2.27*s)
 cam.lookAt(x,y+1.28,z)
 cam.fov=36
 if(track!=='wrgp-anime'&&curve)protectLens(cam,me,state,wii,curve)
 cam.updateProjectionMatrix()
 cam.updateMatrixWorld()
}
export function followChase(cam,state,me,dt,seat,slope=0){
 panelMix=T.MathUtils.damp(panelMix,state.handOpen?1:0,10,dt)
 const mode=index
 if(state.closeup||state.fall||state.phase==='ready')return
 if(mode===2){
  // Reuse the grey model's middle lens, with room for the opened hand.
  const {y,z}=me.position,x=me.chaseX??me.position.x
  cam.position.set(x,y+2.47,z+8.93)
  const pitch=slope-.005-.115*panelMix
  cam.lookAt(x,cam.position.y+Math.tan(pitch),z+7.93)
  cam.fov=53
  return
 }
 if(mode!==1)return
 const weight=1-T.MathUtils.smoothstep(Math.max((state.wide||0)*Math.max(panelMix,state.duelMix),(state.duelMix||0)*.38),0,.9)
 if(weight<=0)return
 const x=me.chaseX??me.position.x
 const side=seat?-1:1
 const p=new T.Vector3(x+3.48*side,2.38+1.04*panelMix,6.72+1.16*panelMix)
 p.x=T.MathUtils.clamp(p.x,-6.8,6.8)
 const aim=new T.Vector3(x+side*(.48+.38*panelMix),1.68-.15*panelMix,0)
 const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(p,aim,cam.up))
 cam.position.lerp(p,weight);cam.quaternion.slerp(q,weight);cam.fov=T.MathUtils.lerp(cam.fov,53,weight)
}


// Constrain the entire sight line in road-local coordinates, including the
// portal behind the bike. Project each correction back onto the lens.
const aimPoint=new T.Vector3(),sample=new T.Vector3()
function protectLens(cam,me,state,wii,curve){
 const eye=cam.position,b=me.position
 const native=wii?.enabled
 const ox=eye.x,oy=eye.y
 if(near)aimPoint.set(b.x,b.y+1.28,b.z)
 else cam.getWorldDirection(aimPoint).multiplyScalar(Math.max(6,eye.z+2)).add(eye)
 const steps=native?Math.max(2,Math.ceil(Math.abs(eye.z-b.z)/3)):3
 for(let i=1;i<=steps;i++){
  const t=i/steps
  sample.copy(b);sample.y+=1.25;sample.lerp(eye,t)
  const z=sample.z
  const m=native?wii.surface(z).elements:null
  const x=sample.x-(m?m[12]:curve(z)),y=sample.y-(m?m[13]:0)
  const right=m?m[0]:1,bank=m?m[1]:0,up=m?m[5]:1,tilt=m?m[4]:0
  const dz=m?z-m[14]:0
  const lateral=x*right+y*bank+(m?dz*m[2]:0)
  const height=x*tilt+y*up+(m?dz*m[6]:0)
  const half=Math.max(1,(native?wii.widthAt(state.trackMeters-z):8.25)-.62)
  const roof=native?wii.heightAt(z):state.wiiHeight||100
  const dx=(T.MathUtils.clamp(lateral,-half,half)-lateral)/t
  const dy=(T.MathUtils.clamp(height,1.05,Math.max(1.5,roof-.82))-height)/t
  eye.x+=right*dx+tilt*dy
  eye.y+=bank*dx+up*dy
 }
 if(Math.abs(eye.x-ox)+Math.abs(eye.y-oy)>.001)cam.lookAt(aimPoint)
}

// Only fit the skinned bodies, never attack particles, scenery or HUD sprites.
// Hold the framing between changes of formation.
const bounds=new Box3(),part=new Box3(),centre=new Vector3(),target=new Vector3()
const from=new Vector3(),to=new Vector3()
const corner=new Vector3(),right=new Vector3(),up=new Vector3(),back=new Vector3()
const bodies=Array.from({length:10},()=>new Box3())
let last=0,scan=0,side=1,overviewCamera,roster=''
const fixedAim=new Vector3(),fixedEye=new Vector3()
export function groupView(cam,cards,paused=false){
 if(active&&cam!==overviewCamera)return
 if(paused||!active){last=0;return}
 const now=performance.now()
 if(!last||now>=scan){
  scan=now+100
  let count=0,teams=0,key=String(cam.aspect)
  bounds.makeEmpty()
  for(const o of cards.children){
   if(!o.visible||o.fixed||o.userData.i>=5||o.position.z>10||o.position.z< -110)continue
   const body=o.children[0]
   if(!body)continue
   const hull=bodies[count]?.makeEmpty()
   if(!hull)break
   key+=':'+o.id
   // Use the neutral pose, never a moving wing, spell or exhaust trail.
   if(o.overviewBounds&&!o.overviewBounds.isEmpty()){
    hull.copy(o.overviewBounds).applyMatrix4(body.matrixWorld)
   }else if(!o.actor)hull.expandByObject(body)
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
  const changed=!last||key!==roster
  if(!last)side=target.x>0?-1:1
  // Keep the eye inside the road corridor instead of behind buildings.
  const height=bounds.max.y-bounds.min.y
  const tilt=MathUtils.smoothstep(Math.max(height,(bounds.max.z-bounds.min.z)*.46),5,14)
  if(changed){
   if(teams===3&&bounds.max.x-bounds.min.x>bounds.max.z-bounds.min.z)back.set(0,.44,.9).normalize()
   else back.set(side*MathUtils.lerp(.68,.38,tilt),MathUtils.lerp(.68,.92,tilt),.115).normalize()
  }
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
  // Keep a still frame inside the safe area. Reframe only for a new lineup
  // or a sustained move beyond the margin, never for idle sway.
  const margin=Math.max(.55,distance*.045)
  if(changed||target.distanceTo(fixedAim)>margin||to.distanceTo(fixedEye)>margin*1.6){
   fixedAim.copy(target);fixedEye.copy(to);roster=key
  }
 }
 const alpha=last?1-Math.exp(-2.6*Math.min(now-last,80)/1000):1
 last=now
 from.lerp(fixedEye,alpha)
 centre.lerp(fixedAim,alpha)
 cam.userData.monsterOverview=true
 cam.position.copy(from)
 cam.lookAt(centre)
 cam.fov=56
 cam.updateProjectionMatrix()
 cam.updateMatrixWorld()
}
