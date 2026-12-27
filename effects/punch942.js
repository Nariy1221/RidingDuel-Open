import * as T from 'three'
const S=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
export function meet(root,goal,tip,t){
 // Brake at the reach of the fully extended arm before the elbow opens.
 // Only correct the live knuckle in the final contact frames.
 // Brake at the reach of the fully extended arm before the elbow opens.
 // Only correct the live knuckle in the final contact frames.
 const w=S(-.79,-.31,t)*(1-S(.13,.58,t))
 if(!w)return
 const size=root.scale.x
 const reach=new T.Vector3(...root.actor.reach)
 const pitch=Math.atan2(reach.y,reach.z)-Math.asin(T.MathUtils.clamp((goal.y-.21)/(size*Math.hypot(reach.z,reach.y)),0,1))
 root.rotateX(w*T.MathUtils.clamp(pitch+(root.scar ? .16 : 0),-.37,.91))
 reach.lerp(tip,S(-.029,0,t)*(1-S(.022,.08,t)))
 const end=goal.clone().sub(reach.multiplyScalar(size).applyQuaternion(root.quaternion))
 const recoil=1-S(-.21,0,t)+S(.04,.26,t)
 end.add(new T.Vector3(0,.025,-.045).applyQuaternion(root.quaternion).multiplyScalar(recoil*size))
 root.position.lerp(end,w)
 root.clearRoad(.034)
}
