let button,near=false
function setNear(value){
 near=value
 button.textContent=near?'返回追车':'骑手近景'
 button.setAttribute('aria-pressed',String(near))
 button.style.background=near?'#145455eb':'#0b1d31de'
}
export function riderView(cam,me,state){
 if(!button){
  button=document.createElement('button')
  button.type='button'
  button.id='rider-view'
  button.onclick=()=>{setNear(!near);button.blur()}
  setNear(false)
  document.getElementById('tools').prepend(button)
 }
 const lobby=state.phase==='ready'
 if(button.hidden!==lobby)button.hidden=lobby
 if(lobby&&near)setNear(false)
 if(!near||lobby||state.fall)return
 const {x,y,z}=me.position
 cam.position.set(x+2.27,y+1.86,z-1.6)
 cam.lookAt(x,y+1.28,z)
 cam.fov=36
 cam.updateProjectionMatrix()
 cam.updateMatrixWorld()
}
