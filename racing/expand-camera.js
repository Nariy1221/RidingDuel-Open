import {viewport} from '../client/viewport.js'

// Keep the composition lens at 16:9. Negative offsets open the frustum
// beyond the design frame and survive subsequent FOV/zoom changes.
export function expandCamera(cam,view=viewport()){
 const {width,height,left,top}=view
 const prev=cam.view
 if(Math.abs(left)+Math.abs(top)<1e-8){
  if(prev?.enabled)cam.clearViewOffset()
 }else if(!prev?.enabled||prev.width!==width||prev.height!==height){
  cam.setViewOffset(1600,900,left,top,width,height)
 }
}
