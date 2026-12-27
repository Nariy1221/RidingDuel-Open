// Per-vertex channels, bound on the welded rest mesh. No dynamic vertex classification.
export function decodeRig(encoded,count){
 if(typeof encoded!=='string'||encoded.length!==count*4)throw Error('附肢权重长度错误')
 const bytes=atob(encoded)
 if(bytes.length!==count*3)throw Error('附肢权重无效')
 const wing=[],tail=[]
 for(let i=0;i<bytes.length;i+=3){
  const w=bytes.charCodeAt(i)/255,t=bytes.charCodeAt(i+1)/255
  if(w)wing.push(i,w)
  if(t)tail.push(i,t,bytes.charCodeAt(i+2)/255)
 }
 return {wing:new Float32Array(wing),tail:new Float32Array(tail)}
}
export function articulate(o,track,t,u,clip){
 const {wing,tail}=o.actor.rig60,a=track.pos.array
 if(clip==='Death')return // already deformed at the point of impact
 if(wing.length&&!o.oldWing&&!o.actor.wing63){
  const frame=o.actor.clips.idle[0]
  const f=track.boundWing??=new Float32Array(a.length/3)
  for(let j=0;j<wing.length;j+=2){
   const i=wing[j],w=wing[j+1]
   const x=frame[0]+frame[6][i]*frame[3],y=frame[1]+frame[6][i+1]*frame[4]
   const arm=Math.max(0,Math.abs(x)-.104)*w
   // Keep shoulder and hand positions. Fan the two sets apart and sweep aft.
   a[i]+=Math.sign(x)*arm*1.12
   a[i+1]+=arm*Math.min(0,.11*Math.tanh((y-.805)*19)+.025)
   a[i+2]-=arm*.22
   f[i/3]=w*(.77+.19*Math.tanh((y-.805)*12))
  }
 }
 if(o.oldTail||!tail.length)return
 const speed=o.drive??0,phase=t*2.78
 const force=(1-.58*o.guard)*(clip==='Hit' ? .46 : 1)
 if(wing.length){
  // A fused, closed loop cannot be straightened without tearing the ankle.
  for(let j=0;j<tail.length;j+=3){
   const i=tail[j],w=tail[j+1]*force,p=phase-tail[j+2]*4.9
   a[i]+=w*.047*Math.sin(p)
   a[i+1]+=w*.032*(.86+Math.cos(p))
   a[i+2]-=w*(.058+.062*speed+.044*Math.sin(p-.8))
  }
  return
 }
 // Interpolate rotations along the bent tail. Carry the tip backwards at speed.
 const bend=o.tailBend??=new Float32Array(33*4)
 let dx=0,dz=0
 for(let j=0;j<=32;j++){
  const s=j/32,p=phase-3.9*s,angle=force*s*(.57+.68*speed+.56*Math.sin(p))
  const c=Math.cos(angle)-1,b=Math.sin(angle),k=j*4
  dx-=c*.014;dz-=b*.014
  bend[k]=dx;bend[k+1]=dz;bend[k+2]=force*s*(.05+.082*Math.cos(p));bend[k+3]=b
 }
 for(let j=0;j<tail.length;j+=3){
  const i=tail[j],w=tail[j+1],s=tail[j+2]*32,k=Math.min(31,Math.floor(s)),r=s-k,h=k*4
  const side=(a[i]+s*.014)
  a[i]+=w*((1-r)*bend[h]+r*bend[h+4])
  a[i+1]+=w*((1-r)*bend[h+2]+r*bend[h+6])
  a[i+2]+=w*((1-r)*bend[h+1]+r*bend[h+5]+side*((1-r)*bend[h+3]+r*bend[h+7])*.58)
 }
}
