import * as T from 'three'

// Input curves contain the three segment elevations and three sweep angles
// relative to their cycle means. The pack supplies both motion and weights.
export function decodeWings(r,count){
 const bad=()=>{throw Error('翼骨数据无效')}
 if(!r||!Array.isArray(r.params)||r.params.length!==8||
    !r.params.every((n,i)=>Number.isFinite(n)&&Math.abs(n)<=(i===3?2:1.6))||
    !Array.isArray(r.curve)||r.curve.length!==540||!r.curve.every(n=>Number.isFinite(n)&&Math.abs(n)<=1)||
    typeof r.bind!=='string'||r.bind.length!==4*Math.ceil(count*2/3))bad()
 const raw=atob(r.bind)
 if(raw.length!==count*2)bad()
 const parts=[]
 for(let i=0;i<count;i++){
  const w=raw.charCodeAt(2*i),layer=raw.charCodeAt(2*i+1)
  if(layer>1)bad()
  if(w)parts.push(i*3,w/255,layer)
 }
 let shift=null
 if(r.rest68!=null){
  if(typeof r.rest68!=='string'||r.rest68.length!==16*count||r.params[3]||r.params[4])bad()
  const bytes=atob(r.rest68)
  if(bytes.length!==count*12)bad()
  shift=new Float32Array(Uint8Array.from(bytes,c=>c.charCodeAt(0)).buffer)
  if(!shift.every(v=>Number.isFinite(v)&&Math.abs(v)<3))bad()
 }
 return {shift,params:r.params,curve:r.curve,parts:new Float32Array(parts)}
}

export function wingChain(o,track){
 const data=o.actor,{params,parts,curve,shift}=data.wing63
 const [rx,ry,rz,extension,open,gain,rate,rigid]=params
 const rest=data.clips.idle[0],a=track.pos.array
 const rows=new Map()
 for(let j=0;j<parts.length;j+=3){
  const i=parts[j],w=parts[j+1],layer=parts[j+2]
  const x=rest[0]+rest[6][i]*rest[3],y=rest[1]+rest[6][i+1]*rest[4]
  const side=Math.sign(x)||1,id=side*(1+layer)
  if(!rows.has(id))rows.set(id,{side,layer,span:.05,vertices:[],bones:[],skin:[],bind:[]})
  const row=rows.get(id),reach=Math.max(0,Math.abs(x)-rx-(shift?Math.abs(shift[i])*w:0))
  const droop=Math.max(0,ry-y)
  const grow=shift?Math.abs(shift[i]):reach*extension+droop*open*T.MathUtils.smoothstep(reach,0,.138)
  const dy=shift?shift[i+1]:droop*open*.43
  row.span=Math.max(row.span,reach+grow*w)
  row.vertices.push(i,w,side*grow,dy,-grow*.19,reach)
 }
 for(const row of rows.values()){
  const {side,layer,span,bones,bind,skin}=row
  row.vertices=new Float32Array(row.vertices)
  for(let k=0;k<3;k++){
   const bone=new T.Bone()
   bone.name=(side>0?'WingL':'WingR')+(layer?'Lower':'Upper')+(k+1)
   if(k)bones[k-1].add(bone)
   bones.push(bone);bind.push(new T.Matrix4());skin.push(new T.Matrix4())
  }
 }
 const p=new T.Vector3(),q=new T.Vector3(),v=new T.Vector3()
 function update(t,u,clip){
  if(clip==='Death')return
  const expanded=!!shift||!o.oldWing
  const legacy=o.stroke63
  const cycle=t*rate/(legacy?2.55:2.82)
  const phase=((cycle%1+1)%1)*90
  const flight=clip==='Attack'||u!=null&&!clip
  const drive=o.drive??0
  const strength=o.pinWings||o.drive==null?0:gain*(1-.72*o.guard)*(1-.68*(o.foldMix58||0))*
   (clip==='Hit'?.28:flight?.46:clip==='Summon'?.77:1)*(.85+.22*drive)
  for(const {vertices,side,layer,span,bones,bind,skin} of rows.values()){
   const frame=(phase+90-layer*6)%90,k0=Math.floor(frame),f=frame-k0
   const sample=k=>T.MathUtils.lerp(curve[6*k0+k],curve[6*((k0+1)%90)+k],f)
   const step=side*span*(expanded?.36:.18),y0=ry-layer*.067
   // Resample the shoulder on a faster power stroke and slower recovery.
   // The tip trails the elbow. Flex and backward sweep peak on recovery.
   const theta=frame*Math.PI/45
   const flex=1-rigid
   const stroke=(delay)=>{
    const angle=theta-delay
    const at=((angle+.38*(1-Math.cos(angle)))*45/Math.PI+180)%90
    const j=Math.floor(at)
    return T.MathUtils.lerp(curve[j*6],curve[((j+1)%90)*6],at-j)
   }
   let last=0,prev=0,twist=0
   for(let k=0;k<3;k++){
    const bone=bones[k]
    let elev=strength*T.MathUtils.lerp(sample(k),sample(0),rigid)*(1-layer*.21)
    let sweep=strength*(T.MathUtils.lerp(sample(k+3),sample(3),rigid)*1.32+.32*elev)
    let feather=0
    if(!legacy){
     const delay=[0,.57,1.26][k]*flex
     const beat=stroke(delay)
     const recovery=Math.max(0,-Math.sin(theta-delay*.45))
     const factor=strength*(1-layer*.22)
     elev=factor*(beat*(1.16+.48*flex)-.20*k*flex*recovery+.075*sample(k))
     sweep=factor*(sample(k+3)*.65+flex*(.12+.22*k)*recovery-.14*Math.sin(theta))
     feather=factor*flex*(.17+.09*k)*Math.sin(theta-delay)
    }
    if(!k)bone.position.set(side*rx,y0,rz)
    else bone.position.set(step,0,0)
    bind[k].makeTranslation(-side*rx-step*k,-y0,-rz)
    bone.rotation.set(feather-twist,-side*(sweep-prev),side*(elev-last),'ZYX')
    last=elev;prev=sweep;twist=feather
   }
   bones[0].updateMatrixWorld(true)
   for(let k=0;k<3;k++)skin[k].multiplyMatrices(bones[k].matrixWorld,bind[k])
   for(let j=0;j<vertices.length;j+=6){
    const i=vertices[j],w=vertices[j+1]
    v.fromArray(a,i)
    // The neutral mesh already contains w*shift. Rotate the fully extended
    // endpoint about its hinge, leaving the unbound share at its source.
    if(shift){v.x-=shift[i]*w;v.y-=shift[i+1]*w;v.z-=shift[i+2]*w}
    p.copy(v)
    if(expanded){p.x+=vertices[j+2];p.y+=vertices[j+3];p.z+=vertices[j+4]}
    const along=vertices[j+5]+(expanded?Math.abs(vertices[j+2]):0)
    const s=T.MathUtils.clamp(along/Math.abs(step)-.54,0,2),k=Math.floor(s)
    q.copy(p);p.applyMatrix4(skin[k])
    if(s>k)p.lerp(q.applyMatrix4(skin[k+1]),s-k)
    v.lerp(p,w).toArray(a,i)
   }
  }
 }
 return {update,rows}
}
