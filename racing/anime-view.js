import {followChase,setChaseTrack,panelMix} from './rider-view.js'
import * as T from 'three'
import {bayState} from './art-style.js'
let queued=null
let lastChaseTrack=''
const bikeContactShadow=new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 st;void main(){vec2 p=abs(st-.5);float fall=1.-smoothstep(.12,.48,length(p));float contact=1.-smoothstep(.01,.135,length(vec2(p.x,1.6*(p.y-.30))));gl_FragColor=vec4(.012,.019,.038,.39*fall+.43*contact);}'})
let anime=false,world=null,building=null

document.addEventListener('click',e=>{
 if(!anime||world||!e.target.closest?.('#go'))return
 e.preventDefault();e.stopImmediatePropagation()
 if(!building||queued===building)return
 const pending=queued=building
 pending.then(()=>{if(anime&&world&&building===pending&&queued===pending)document.getElementById('go')?.click()})
},true)
function selectBay(id,renderer,seat,me,foe){
 anime=id==='wrgp-anime'
 bayState.value.set(0,0,0)
 setChaseTrack(id)
 if(id!==lastChaseTrack){queued=null}
 lastChaseTrack=id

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
 followChase(cam,state,me,dt,seat,anime&&world?world.forwardPitch():0)
}
export {selectBay,followBay,panelMix,anime,world,bikeContactShadow}
