import * as T from 'three'
import {bayState} from './art-style.js'
let queued=null
let lastChaseTrack=''
const bikeContactShadow=new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 st;void main(){vec2 p=abs(st-.5);float fall=1.-smoothstep(.12,.48,length(p));float contact=1.-smoothstep(.01,.135,length(vec2(p.x,1.6*(p.y-.30))));gl_FragColor=vec4(.012,.019,.038,.39*fall+.43*contact);}'})
let anime=false,world=null,building=null,low=false,switched=false
let panelMix=0
document.addEventListener('click',e=>{
 if(!anime||world||!e.target.closest?.('#go'))return
 e.preventDefault();e.stopImmediatePropagation()
 if(!building||queued===building)return
 const pending=queued=building
 pending.then(()=>{if(anime&&world&&building===pending&&queued===pending)document.getElementById('go')?.click()})
},true)
const view=document.createElement('button')
view.id='chase-view';view.type='button';view.title='切换追车远近 (F)'
function mark(){
 view.textContent=low?'切高远 · F':'切低近 · F'
 view.setAttribute('aria-pressed',String(low))
}
mark()
view.onclick=()=>{low=!low;switched=true;mark();view.blur()}
window.addEventListener('keydown',e=>{
 if(e.code==='KeyF'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.target.closest?.('input,textarea,select,[contenteditable]')&&view.isConnected&&!view.parentElement.classList.contains("lobby"))view.click()
})
function selectBay(id,renderer,seat,me,foe){
 anime=id==='wrgp-anime'
 bayState.value.set(0,0,0)
 if(!document.getElementById('chase-view'))document.getElementById('tools')?.append(view)
 if(!switched||id!==lastChaseTrack)low=false
 if(id!==lastChaseTrack){queued=null;panelMix=0}
 lastChaseTrack=id

 mark()
 const body=(seat===0?me:foe).children[0]
 body.scale.setScalar(anime ? .41/3.36 : .137)
 if(!anime||building)return
 const tag=document.createElement('div')
 tag.style.cssText='position:fixed;left:50%;top:13%;transform:translateX(-50%);background:#102640;color:white;padding:10px 21px;z-index:9999;border-radius:8px;pointer-events:none'
 tag.textContent='正在准备动画版 WRGP…'
 document.body.append(tag)
 const url='/wrgp-anime/scene.mjs'
 building=import(url).then(m=>m.make(T,renderer)).then(result=>{world=result;tag.remove()}).catch(e=>{building=null;console.error(e);tag.textContent='动画版加载失败，请切换地图后重试';setTimeout(()=>tag.remove(),4500)})
}
function followBay(cam,state,me,dt,seat){
 panelMix=T.MathUtils.damp(panelMix,state.handOpen?1:0,10,dt)
 if(!low||state.closeup||state.fall)return
 const weight=1-T.MathUtils.smoothstep(Math.max((state.wide||0)*(anime?Math.max(panelMix,state.duelMix):1),(state.duelMix||0)*.38),0,.9)
 if(weight<=0)return
 const x=me.position.x
 const side=seat?-1:1
 const p=new T.Vector3(x+3.48*side,2.38+1.04*panelMix,6.72+1.16*panelMix)
 p.x=T.MathUtils.clamp(p.x,-6.8,6.8)
 const aim=new T.Vector3(x+side*(.48+.38*panelMix),1.68-.15*panelMix,0)
 const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(p,aim,cam.up))
 cam.position.lerp(p,weight);cam.quaternion.slerp(q,weight);cam.fov=T.MathUtils.lerp(cam.fov,53,weight)
}

export {selectBay,followBay,panelMix,anime,world,bikeContactShadow}
