import * as T from 'three'

export const fieldActors={
 10875327:{size:184,lift:4,x:-57,z:172},
 93483212:{size:131,lift:0,x:-48,z:165}
}
export function placeField(o,player,travel,side=0){
 const cfg=fieldActors[o.actor.code]
 o.currentSpan=cfg.size
 o.scale.setScalar(cfg.size)
 o.position.set(side?-cfg.x:cfg.x,cfg.lift,travel-cfg.z)
 o.rotation.set(0,Math.atan2(player.x-o.position.x,player.z-o.position.z),0)
}
// Explicit inspection view only. Normal play retains the riding camera.
export function watchField(cam,hero,p){
 const focus=hero.position.clone().add(new T.Vector3(0,hero.height*hero.scale.x*.46,0))
 const angle=Math.atan2(focus.x-p.x,p.z-focus.z)
 const bearing=Math.hypot(focus.x-p.x,p.z-focus.z)
 const roof=hero.position.y+hero.height*hero.scale.x*(hero.actor.code===10875327?1.55:1.34)
 const apex=Math.atan2(roof,Math.max(1,bearing+10))
 const pitch=(apex-.14)*.51
 const dir=new T.Vector3(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),-Math.cos(angle)*Math.cos(pitch))
 cam.position.copy(p).add(new T.Vector3(-Math.sin(angle)*13.6,1.45,Math.cos(angle)*13.6))
 cam.lookAt(cam.position.clone().addScaledVector(dir,13))
 cam.fov=Math.max(68,(apex+.51)*180/Math.PI)
 if(cam.aspect<1.25)cam.fov=Math.min(100,cam.fov+(1.25-cam.aspect)*42)
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
