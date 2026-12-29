import {MathUtils as M,Vector3} from 'three'

export function focusMix(s,dt){
 // Integrate the 0.68 s smoothstep against the exponential response.
 // Start at the current ramp on a reversal, including another attack.
 // Close-range framing cannot include a distant rider. Leave distant
 // selections and attacks to remoteLens, even during repeated casts.
 const closeFocus=s.focusDuel&&Math.abs(s.motion?.gap??0)<=18
 const dir=closeFocus?1:-1,w=.68,k=6*w*dir
 const u=s.focusRamp??0,v=M.clamp(u+dir*dt/w,0,1)
 const a=3+6/k,b=-2*a/k,c=-b/k
 const curve=x=>-2*x**3+a*x*x+b*x+c
 const span=Math.abs(v-u)*w
 const y=curve(v)+((s.duelMix??0)-curve(u))*Math.exp(-6*span)
 s.focusRamp=v
 return M.clamp(M.damp(y,M.smoothstep(v,0,1),6,Math.max(0,dt-span)),0,1)
}

export function riderDynamics(b,motion,p,dt){
 const speed=(p?motion?.otherV:motion?.v)??145
 const lane=(p?motion?.otherX:motion?.x)??b.position.x
 const d=(b.userData??={}).escort??={speed,lane,acc:0,drift:0}
 const inv=1/Math.max(dt,.001)
 d.acc=M.damp(d.acc,M.clamp((speed-d.speed)*inv/32.4,-1,1),5,dt)
 d.drift=M.damp(d.drift,M.clamp((lane-d.lane)*inv,-4,4),6,dt)
 d.speed=speed;d.lane=lane
 d.turn=M.clamp(b.rotation.z*2.45,-1,1)
 return d
}

const clamp=M.clamp
const response=[5.2,3.5,7.4,10,6.8]
export function escortStep(o,r,road,turn,role,sign,width,lift,air,t,dt,goal){
  const phase=(sign>0?2.35:0)+role*1.86
  const pulse=Math.sin(1.45*t+phase),orbit=t*.67+phase
  const boost=clamp(r.acc/9,-1,1),rush=clamp((r.v-26)/27,0,1)
  // Side escort, rear guard, lead fighter, close wing and high patrol.
  const side=[2.55+.48*pulse,2.25+1.13*Math.cos(orbit),1.48+.37*pulse,2.02+.13*pulse,-.96+.14*pulse][role]
  const fore=[4.4+1.3*Math.sin(orbit),9+3.65*Math.sin(orbit),6.1+rush*1.7,.08+.28*pulse,-2.65+.3*pulse][role]
  const lag=boost*[2.1,3.2,1.25,.76,1.14][role]
  const z=!air&&role<2?-12-role*5+lag:-fore+lag
  const curve=0
  let x=r.x+sign*side+curve-road.xAt(r.z)+turn*(air?1.14:.38)+r.dx*(air?.4:.14)
  if(air){
   const min=Math.max(3.9,width*.49+.45)
   x=curve+sign*clamp(sign*(x-curve),min,role?5.32:5.12)
  }else x=curve+sign*clamp(sign*(x-curve),role===4?.95:1.35,6.42)
  let y=lift
  if(air)y=Math.max(lift,(role?15.15:4.45)+.42*pulse+turn*.48+boost*.27)
  else if(role===2)y+=.12*(pulse+1)
  if(!o.anchor){o.fresh=true;o.anchor=new Vector3();o.velocity=new Vector3();o.viewPoint=new Vector3()}
  const tx=goal?.x??x,ty=goal?.y??y,tz=goal?.z??z
  const pos=o.anchor,v=o.velocity,w=response[role]
  if(o.fresh!==false){pos.set(tx,ty,tz);o.fresh=false}
  const steps=Math.max(1,Math.ceil(dt*90)),h=dt/steps
  for(let j=0;j<steps;j++){
   v.x+=((tx-pos.x)*w*w-1.82*w*v.x)*h
   v.y+=((ty-pos.y)*w*w-1.82*w*v.y)*h
   v.z+=((tz-pos.z)*w*w-1.82*w*v.z)*h
   pos.addScaledVector(v,h)
  }
  const worldZ=pos.z+r.z
  const yaw=road.yawAt(worldZ)+Math.atan2(v.x,Math.max(15,r.v-v.z))+(air?turn*.14:turn*.045)
  const bank=clamp(r.bank*(air?1.02:.31)+v.x*(air?.095:.032),-.52,.52)
  // Rotation around a distant origin turns idle pitch into a second body bob.
  const sway=o.perform983?.cruiseManaged?0:.035*Math.sin(orbit)
  o.rotation.set(air?.09*boost+sway:0,Math.PI-yaw,bank,'YXZ')
  return o.viewPoint.set(pos.x+road.xAt(worldZ),pos.y,pos.z)
}

export function accompany(o,b,d,role,sign,span,lift,air,t,dt,goal,road){
 const r={x:b.position.x,z:b.position.z,v:d.speed/3.6,acc:d.acc*9,dx:d.drift,bank:-b.rotation.z}
 return escortStep(o,r,road,road.turn,role,sign,(o.dimensions?.x??1)*span,lift,air,t,dt,goal)
}

// Hide just the overhead pieces inside the flight corridor while a dragon
// is airborne. Leave ground markers, pillars and distant gantries in place.
export function roadInstance(state,section,local,out){
 const matrix=out.multiplyMatrices(section.matrix,local)
 if(local.elements[13]<8.8||Math.abs(local.elements[12])>3||section.position.z< -21||section.position.z>16)return matrix
 const flying=state.action>=0&&state.strike?.flightGoal
 if(state.tierHeight>8||flying||Object.values(state.stars??{}).some(g=>g.count>1&&(g.spent??0)<g.count))matrix.elements[13]=-30
 return matrix
}
