import * as T from 'three'

export function checkChain(c,count){
 const {start,end,cap,anchor,length,root}=c
 return [start,end,cap,anchor].every(Number.isInteger)&&anchor>=0&&anchor<start&&start<end&&
  cap>=3&&end+cap*2===count&&length>.05&&length<=3&&Array.isArray(root)&&root.length===3&&root.every(x=>Number.isFinite(x)&&Math.abs(x)<2)
}

// CPU skinning shares the same final position buffer as pose sampling, normals,
// tunnel folding, picking and departure shards. The rest pose points along -Z.
export function tailChain(o,a,c){
 const {start,end,cap,anchor,root,length}=c
 const motion=({
  16172067:[2.22,.85,.031],80666118:[2.52,.82,.042],39765958:[2.74,1.12,.028],
  66141736:[3.12,1.06,.051],54343893:[3.26,1.18,.064],37799519:[3.42,.91,.059],97682931:[3.9,.72,.091],63184227:[2.14,.86,.068]
 })[o.actor.code]??[2.6,1,.038]
 const bones=[],matrices=[],inverse=[]
 const step=length/7
 for(let i=0;i<7;i++){
  const joint=new T.Bone()
  joint.name='Tail'+(i+1)
  if(i){bones[i-1].add(joint);joint.position.z=-step}
  else joint.position.fromArray(root)
  bones.push(joint)
  matrices.push(new T.Matrix4())
  inverse.push(new T.Matrix4().makeTranslation(-root[0],-root[1],i*step-root[2]))
 }
 const count=a.length/3
 const rest=new Float32Array(a.length),weights=new Float32Array(count)
 const point=new T.Vector3(),next=new T.Vector3(),offset=new T.Vector3()
 let ready=false
 function update(t,u,clip){
  if(clip==='Death')return
  if(!ready){
   rest.set(a)
   for(let i=start;i<count;i++)weights[i]=T.MathUtils.clamp((root[2]-a[i*3+2])/step,0,6)
   ready=true
  }
  offset.fromArray(a,anchor*3).sub(point.fromArray(rest,anchor*3))
  bones[0].position.fromArray(root).add(offset)
  const speed=o.drive??0,lean=u==null&&o.glide>0?T.MathUtils.lerp(o.tilt,1.03,(o.duck58||0)*o.glide):0
  const [rate,gain,curl]=motion
  const phase=t*rate,amplitude=o.oldTail?0:gain*(1-o.guard*.58)*(1-speed*.32)
  const strike=clip==='Attack'||(u!=null&&!clip)?Math.sin(Math.PI*Math.min(1,u)):0
  for(let i=0;i<7;i++){
   const lag=phase-i*.77
   const yaw=amplitude*(.19*Math.sin(lag)+.055*Math.sin(lag*2+.3)+.15*strike*Math.sin(i*.9))
   const pitch=i===0?-.87*lean-(o.actor.code===63184227?.39:.055):amplitude*(.097*Math.sin(lag+.9)+curl)
   bones[i].rotation.set(pitch,yaw,0,'YXZ')
  }
  bones[0].updateMatrixWorld(true)
  for(let i=0;i<7;i++)matrices[i].multiplyMatrices(bones[i].matrixWorld,inverse[i])
  for(let i=start;i<count;i++){
   if(i===end)i+=cap
   const w=weights[i],j=Math.floor(w),k=i*3
   point.fromArray(rest,k);next.copy(point)
   point.applyMatrix4(matrices[j])
   if(w>j)point.lerp(next.applyMatrix4(matrices[j+1]),w-j)
   point.toArray(a,k)
  }
 }
 return {bones,update}
}
