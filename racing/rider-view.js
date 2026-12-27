import * as T from 'three'
export let panelMix=0
let portraitSide=1
let button,track='',index=0,near=false
const titles=['高远追车','低近斜后','正后居中','骑手近景']
function select(value){
 index=value
 near=index===3
 if(!button)return
 const next=titles[(index+1)%titles.length]
 button.textContent=titles[index]+' · F'
 button.title='当前为'+titles[index]+'，点击或按 F 切换到'+next
 button.setAttribute('aria-label',button.title)
 button.setAttribute('aria-keyshortcuts','F')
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
 select(index)
 document.getElementById('tools').prepend(button)
 window.addEventListener('keydown',e=>{
  if(e.code!=='KeyF'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return
  if(e.target.closest?.('input,textarea,select,[contenteditable]')||!button.getClientRects().length)return
  button.click()
 })
}
export function riderView(cam,me,state,wii,curve){
 if(!button)init()
 const lobby=state.phase==='ready'
 if(button.hidden!==lobby)button.hidden=lobby
 if(lobby&&!state.closeup){
  if(index)select(0)
  portraitSide=1
 }
 if(lobby||state.fall||state.closeup)return
 if(!near){
  if(track!=='wrgp-anime'&&curve)protectLens(cam,me,state,wii,curve)
  return
 }
 const {x,y,z}=me.position
 if(track!=='wrgp-anime'){
  const limit=wii?.enabled?wii.widthAt(state.trackMeters+1.6):8.25
  if(x*portraitSide>limit-2.95)portraitSide*=-1
 }
 cam.position.set(x+portraitSide*2.27,y+1.86,z-1.6)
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
  const {x,y,z}=me.position
  cam.position.set(x,y+2.47,z+8.93)
  const pitch=slope-.005-.115*panelMix
  cam.lookAt(x,cam.position.y+Math.tan(pitch),z+7.93)
  cam.fov=53
  return
 }
 if(mode!==1)return
 const weight=1-T.MathUtils.smoothstep(Math.max((state.wide||0)*Math.max(panelMix,state.duelMix),(state.duelMix||0)*.38),0,.9)
 if(weight<=0)return
 const x=me.position.x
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
