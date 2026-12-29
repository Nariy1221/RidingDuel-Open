import * as T from 'three'

// Each strip follows its own section of road. Separate from bike contacts,
// moving attack effects and particles. Reuse one dynamic mesh for both teams.
export function escortShadows(scene){
 const rows=20,cols=8,stride=cols+1,points=stride*(rows+1),capacity=10
 const geo=new T.BufferGeometry(),indices=[]
 function attr(name,n){
  const a=new T.BufferAttribute(new Float32Array(capacity*points*n),n).setUsage(T.DynamicDrawUsage)
  geo.setAttribute(name,a)
  return a
 }
 const position=attr('position',3),factors=attr('factors',3)
 for(let k=0;k<capacity;k++)for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const a=k*points+j*stride+i
  indices.push(a,a+stride,a+1,a+1,a+stride,a+stride+1)
 }
 geo.setIndex(indices)
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`attribute vec3 factors; varying vec3 f;
   void main(){f=factors;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 f;
   void main(){
    float d=dot(f.xy,f.xy),a=max(0.,1.-d);
    gl_FragColor=vec4(.012,.009,.031,a*a*f.z);
   }`
 })
 const mesh=new T.Mesh(geo,mat),p=new T.Vector3()
 mesh.frustumCulled=false;mesh.renderOrder=1;mesh.visible=false
 scene.add(mesh)
 let count=0
 function cast(o,space,dir){
  const a=o.roadAnchor
  // Only measured actors can use the projected mesh. Others use the
  // environment's span-based contact shadow until their rig is ready.
  if(!a||!space||!o.dimensions||count===capacity)return false
  const size=o.scale.x,dim=o.dimensions
  const lift=Math.max(0,a.y)
  const reach=Math.max(.28,Math.min(dim.x*.53,dim.z*.41+dim.y*.2)*size)
  const rx=reach+.12*lift,rz=Math.max(.4,dim.z*size*.46)+.09*lift
  const x=a.x-dir.x*Math.min(3.1,lift*.41+.24)
  const z=a.z-dir.z*Math.min(3.7,lift*.49+.3)
  const alpha=.61/(1+.22*lift)
  let index=count++*points
  for(let j=0;j<=rows;j++){
   const v=2*j/rows-1,q=z+v*rz
   const frame=space.at(q),edge=space.width(q)
   const left=T.MathUtils.clamp(x-rx,-edge,edge),right=T.MathUtils.clamp(x+rx,-edge,edge)
   for(let i=0;i<=cols;i++){
    const lateral=T.MathUtils.lerp(left,right,i/cols)
    space.point(p,lateral,q,frame)
    position.setXYZ(index,p.x,p.y+.036,p.z)
    factors.setXYZ(index++,(lateral-x)/rx,v,alpha*T.MathUtils.smoothstep(edge-Math.abs(lateral),0,.6))
   }
  }
  return true
 }
 function finish(){
  mesh.visible=count>0
  geo.setDrawRange(0,count*rows*cols*6)
  if(count)for(const a of [position,factors]){
   a.clearUpdateRanges()
   a.addUpdateRange(0,count*points*3)
   a.needsUpdate=true
  }
  count=0
 }
 return {cast,finish}
}
