import * as T from 'three'
const S=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
export function overtones(root,soul){
 const hub=new T.Group()
 root.add(hub)
 const hoop=new T.TorusGeometry(1,.025,5,32)
 const gem=new T.OctahedronGeometry(1)
 const metals=[soul?0x6affe2:0xff3853,0xffd663,0xfffbd9].map(color=>new T.MeshBasicMaterial({
  color,blending:T.AdditiveBlending,transparent:true,depthWrite:false
 }))
 const rings=metals.map(m=>new T.Mesh(hoop,m)),core=new T.Mesh(gem,metals[2])
 hub.add(core,...rings)
 function update(point,axis,s,clip){
  const f=clip==='Death'||clip==='Material'||clip==='Hit'?0:Math.min(1,s.energy+.21*s.charge)
  hub.visible=f>.004
  if(!hub.visible)return
  hub.position.copy(point)
  hub.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),axis)
  core.scale.setScalar(.013+.035*f)
  for(let i=0;i<3;i++){
   const ring=rings[i],u=(s.phase*.41+i/3)%1
   ring.scale.setScalar(.033+.26*f*u*(soul?.89:1.07))
   ring.position.z=(u-.5)*f*.21
   ring.rotation.x=(soul?.27:.74)*Math.sin(i+s.phase)
   ring.material.opacity=f*(1-S(.26,1,u))*S(0,.12,u)
  }
 }
 function dispose(){hub.removeFromParent();gem.dispose();hoop.dispose();metals.forEach(m=>m.dispose())}
 return {update,dispose}
}
export function meet(root,goal,tip,t){
 const w=S(-.345,-.012,t)*(1-S(.035,.394,t))
 if(!w)return
 const size=root.scale.x
 const reach=new T.Vector3(...root.actor.reach)
 // Aim with the contact pose. Leave the wind-up and rebound free of endpoint locking.
 const pitch=Math.atan2(reach.y,reach.z)-Math.asin(T.MathUtils.clamp((goal.y-.21)/(size*Math.hypot(reach.z,reach.y)),0,1))
 root.rotateX(w*T.MathUtils.clamp(pitch,-.37,.72))
 reach.lerp(tip,S(-.035,0,t)*(1-S(.028,.12,t)))
 reach.z+=.39*(1-S(-.17,0,t)+S(.04,.28,t))
 const end=goal.clone().sub(reach.multiplyScalar(size).applyQuaternion(root.quaternion))
 root.position.lerp(end,w)
 root.clearRoad(.034)
}
