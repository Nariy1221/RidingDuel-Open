import * as T from 'three'
const V=()=>new T.Vector3(),cache=new WeakMap()
function sample(s){
 if(cache.has(s))return cache.get(s)
 let seed=317
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const faces=[],samples=[],a=V(),b=V(),c=V()
 let total=0
 for(const m of s.meshes){
  const {index,attributes}=m.geometry,t=index?.count??attributes.position.count
  for(let j=0;j+2<t;j+=3){
   const x=index?index.getX(j):j,y=index?index.getX(j+1):j+1,z=index?index.getX(j+2):j+2
   m.getVertexPosition(x,a);m.getVertexPosition(y,b);m.getVertexPosition(z,c)
   a.applyMatrix4(m.matrixWorld);b.applyMatrix4(m.matrixWorld);c.applyMatrix4(m.matrixWorld)
   const area=b.sub(a).cross(c.sub(a)).length()
   if(area>1e-9)faces.push({m,x,y,z,sum:total+=area})
  }
 }
 if(total)for(let j=0,k=0;j<(s.limit);j++){
  const d=(j+rnd())/s.limit*total
  while(k+1<faces.length&&faces[k].sum<d)k++
  const u=Math.sqrt(rnd()),v=rnd()
  samples.push([faces[k],1-u,u*(1-v),u*v])
 }
 cache.set(s,samples);return samples
}
export function departure(scene,body,down,fast){
 const progress={value:-1},grave={value:0},geo=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(36000),3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos)
 const mat=new T.ShaderMaterial({uniforms:{u:progress,g:grave,px:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`
 uniform float u,g,px;
 varying vec4 col;
 float hash(float v){return fract(sin(v)*43758.5453);}
 void main(){
 float id=float(gl_VertexID)+1.,r=hash(id*1.35),s=hash(id*3.1),b=hash(id*7.1);
 float d=smoothstep(.18+.43*r,1.,u);
 vec3 p=position+vec3((s-.5)*3.8,(.68+b*2.25)*(1.-2.*g),(hash(id)-.5)*2.)*d;
 p.y=max(.1,p.y);p.x+=.32*sin(8.*d+12.*b)*d;
 vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
 float halo=step(.92,b);
 gl_PointSize=clamp(px*(.022+.047*s+halo*.56)/max(1.,-v.z),1.,66.);
 vec3 ink=mix(vec3(1.,.25,.66),vec3(.45,.25,1.),s);
 ink=mix(ink,vec3(.32,.61,1.),g);
 col=vec4(mix(ink,vec3(1.,.86,1.),r*r),mix(.59,.052,halo)*smoothstep(.06,.42,u)*(1.-smoothstep(.64+.16*r,1.,u)));
 }`,
 fragmentShader:`varying vec4 col;void main(){vec2 q=gl_PointCoord*2.-1.;float a=max(0.,1.-dot(q,q));gl_FragColor=vec4(col.rgb,col.a*a*a);}`})
 const cloud=new T.Points(geo,mat);cloud.frustumCulled=false;cloud.renderOrder=7;scene.add(cloud)

 const s={meshes:body.children[0].children.filter(m=>m.isMesh),limit:12000}
 cloud.name='tribute-particles'
 body.updateWorldMatrix(true,true)
 const samples=sample(s),a=V(),b=V(),c=V(),base=body.position.clone()
 const affected=s.meshes.map(m=>m.material.uniforms).filter(u=>u?.exit34)
 function capture(){
 body.updateWorldMatrix(true,true)
 base.copy(body.position)
 let i=0
 for(const [{m,x,y,z},l,k,h] of samples){
  m.getVertexPosition(x,a);m.getVertexPosition(y,b);m.getVertexPosition(z,c)
  a.multiplyScalar(l).addScaledVector(b,k).addScaledVector(c,h).applyMatrix4(m.matrixWorld)
  pos.setXYZ(i++,a.x,a.y,a.z)
 }
 geo.setDrawRange(0,i);pos.needsUpdate=true
 }
 grave.value=+down
 let locked=false
 cloud.onBeforeRender=renderer=>{mat.uniforms.px.value=renderer.domElement.height}
 return {run(p,u,unused,time=0){
  if(!locked){
   if(body.actor&&!body.fixed)body.pose(time+(body.userData.i??0)*.63,null)
   capture();locked=u>=.17
  }
  cloud.position.copy(p).sub(base)
  for(const uniforms of affected){
   uniforms.exit34.value=u;uniforms.grave34.value=+down
  }
  progress.value=u
  if(affected.length)body.fade(1)
  else body.fade(1-T.MathUtils.smoothstep(u,.16,.63),Math.sin(Math.PI*Math.min(1,u/.72)))
 },dispose(){for(const v of affected)v.exit34.value=-1;scene.remove(cloud);geo.dispose();mat.dispose()}}
}

// Birth points lie on the visible triangles of the current pose. One
// instanced draw covers the whole burst, even for multi-part actors.
export function fragments(scene,o,fast){
 const n=fast?72:196
 o.updateWorldMatrix(true,true)
 const origin=o.position.clone()
 const samples=sample({meshes:o.children[0].children.filter(m=>m.isMesh),limit:n})
 const mesh=new T.InstancedMesh(new T.OctahedronGeometry(.5),new T.MeshBasicMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending}),n)
 const tmp=new T.Object3D(),a=V(),b=V(),c=V()
 const points=samples.map(([{m,x,y,z},l,k,h],j)=>{
  m.getVertexPosition(x,a);m.getVertexPosition(y,b);m.getVertexPosition(z,c)
  mesh.setColorAt(j,new T.Color([0x9aeaff,0xffd375,0xfff7de,0x7bcaff][j%4]))
  return a.multiplyScalar(l).addScaledVector(b,k).addScaledVector(c,h).applyMatrix4(m.matrixWorld).sub(origin).clone()
 })
 mesh.count=points.length;mesh.frustumCulled=false;mesh.name='break-fragments'
 scene.add(mesh)
 return {run(p,u){
  const f=T.MathUtils.smoothstep(u,.07,.92)
  mesh.material.opacity=T.MathUtils.smoothstep(u,0,.24)*(1-T.MathUtils.smoothstep(u,.54,1))
  for(const [j,point] of points.entries()){
   const spin=j*2.4+f*3,reach=f*(.45+j%11*.23)
   tmp.position.copy(p).add(point)
   tmp.position.x+=Math.cos(spin)*reach
   tmp.position.y=Math.max(.06,tmp.position.y+reach*(1.4-f)-2*f*f)
   tmp.position.z+=Math.sin(spin)*reach
   tmp.rotation.set(spin,j+f*9,spin*.73)
   tmp.scale.set(.072,.32,.11).multiplyScalar((.62+j%6*.16)*(1-f*.7))
   tmp.updateMatrix();mesh.setMatrixAt(j,tmp.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
 },dispose(){scene.remove(mesh);mesh.dispose();mesh.geometry.dispose();mesh.material.dispose()}}
}
