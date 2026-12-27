import * as T from 'three'
const U=value=>({value}),vec=()=>new T.Vector3()
export const fx={rev864:U(1),on861:U(0),depth861:U(null),size861:U(new T.Vector2()),clip861:U(new T.Vector2()),dusk861:U(0),flash861:U(vec()),hit861:U(vec())}
export const declarations=`
uniform sampler2D depth861;
uniform vec2 size861,clip861;
uniform float on861,dusk861,rev864;
uniform vec3 flash861,hit861;
`
export const lighting=`
 if(on861>.5){
  if(artMode<2.5){
   float ink=0.,occ=0.;
   float d=-ap.z;
   for(int i=0;i<8;i++){
    float a=float(i)*.785398;
    vec2 uv=(gl_FragCoord.xy+vec2(cos(a),sin(a))*(artMode<1.5?1.22:3.65))/size861;
    float z=texture2D(depth861,uv).r;
    float gap=clip861.x/(1.-z*(1.-clip861.x/clip861.y))-d;
    ink+=smoothstep(.014,.06,gap/max(.1,d));
    occ+=smoothstep(.018,.105,-gap)*(1.-smoothstep(.24,.78,-gap));
   }
   if(artMode<1.5){
    ac=mix(ac,vec3(.026,.036,.075),mix(min(.48,ink*.082),min(.095,ink*.022),rev864)*(1.-farMix));
   }else{
    ac*=1.-min(.39,occ*mix(.061,.035,rev864));
    ac+=mix(1.,.48,rev864)*rim*mix(vec3(.022,.044,.085),vec3(.093,.062,.025),lit);
    ac/=1.+.13*max(vec3(0.),ac-.62);
   }
  }
  vec3 world861=cameraPosition+ap*mat3(viewMatrix);
  vec3 delta861=world861-hit861;
  ac+=min(flash861,vec3(1.4))*(.046+.18*max(0.,an.z))/(1.+.12*dot(delta861,delta861));
  float hot861=max(0.,ac.r-.72*ac.b);
  ac+=dusk861*vec3(-.09,.13,.064)*hot861;
 }`
const fragment=`
 uniform vec3 cards861[10],flash861,hit861;
 uniform int count861;
 varying vec3 point;
 varying vec2 local;
 void main(){
  float distance861=length(cameraPosition-point);
  float fade=(1.-smoothstep(10.,27.,distance861))*(1.-smoothstep(.79,1.,abs(local.x)))*(1.-smoothstep(7.,11.,point.z));
  if(fade<.002)discard;
  vec3 col=vec3(.002,.004,.01);
  float alpha=0.;
  float shade=0.;
  for(int i=0;i<10;i++){
   if(i>=count861)break;
   vec3 card=cards861[i];
   vec2 q=(point.xz-card.xz+vec2(.20,-.19)*max(.1,card.y-point.y))/vec2(.58,.85);
   shade=max(shade,.51*exp(-dot(q,q)*1.39));
  }
  alpha=shade;
  vec3 h=point-hit861;
  alpha+=min(.12,length(flash861)*.11)/(1.+.26*dot(h,h));col+=min(vec3(1.5),flash861)*.38/(1.+.26*dot(h,h));
  gl_FragColor=vec4(max(col,vec3(0.)),alpha*fade);
  #include <colorspace_fragment>
 }`
export function finish861(renderer,scene,mode,upgraded,cheap){
 const shell=new T.Scene(),cache=new Map(),clear=new T.Color(),pos=vec()
 const depth=new T.WebGLRenderTarget(1,1)
 depth.depthTexture=new T.DepthTexture(1,1)
 fx.depth861.value=depth.depthTexture
 const cards861=U(Array.from({length:10},vec)),count861=U(0)
 const g=new T.PlaneGeometry(2,2,1,80)
 const road=new T.Mesh(g,new T.ShaderMaterial({
  uniforms:{...fx,cards861,count861},
  transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,
  vertexShader:`varying vec3 point;varying vec2 local;
  void main(){point=position;local=vec2(uv.x*2.-1.,uv.y*40.-29.);gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}`,
  fragmentShader:fragment
 }))
 road.frustumCulled=false;road.visible=false;road.renderOrder=-20;scene.add(road)
 function copy(root,mat){
  root.updateWorldMatrix(true,true)
  root.traverseVisible(o=>{
   if(!o.isMesh||(!o.material.map&&!o.material.uniforms?.albedo?.value)||o.material.opacity<.3)return
   let mesh=cache.get(o)
   if(!mesh){
    mesh=new T.Mesh(o.geometry,new T.MeshBasicMaterial({map:o.material.map??o.material.uniforms.albedo.value,side:T.DoubleSide,alphaTest:.22}))
    mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;cache.set(o,mesh);shell.add(mesh)
   }
   mesh.geometry=o.geometry;mesh.material.map=o.material.map??o.material.uniforms.albedo.value;
   mesh.visible=true;mesh.matrix.multiplyMatrices(mat,o.matrixWorld);mesh.matrixWorldNeedsUpdate=true
  })
 }
 const identity=new T.Matrix4()
 return (cam,me,foe,cards,dist,curve,wii,state)=>{
  fx.on861.value=0;road.visible=false
  if(!mode.value||!upgraded.value||state.fall)return
  const needDepth=mode.value<3
  cam.updateMatrixWorld()
  renderer.getDrawingBufferSize(fx.size861.value)
  const size=fx.size861.value
  if(needDepth)depth.setSize(size.x,size.y)
  fx.clip861.value.set(cam.near,cam.far)
  for(const mesh of cache.values())mesh.visible=false
  const surface=z=>wii?.enabled?wii.surface(z):null
  const add=root=>copy(root,identity)
  if(needDepth)for(const b of [me,foe])if(b.visible)add(b.children[0])
  count861.value=0
  for(const b of cards.children){
   if(needDepth&&fx.rev864.value&&b.visible&&b.userData.i<5&&b.children[0])add(b.children[0])
   if(!b.visible||!(b.userData.i>=5)||count861.value>=10)continue
   b.getWorldPosition(cards861.value[count861.value++])

  }
  for(const [o,m] of cache)if(!m.visible){shell.remove(m);m.material.dispose();cache.delete(o)}
  if(needDepth){
  const target=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
  renderer.getClearColor(clear)
  try{
   renderer.setClearColor(0,0);renderer.setRenderTarget(depth);renderer.clear()
   renderer.render(shell,cam)
  }finally{renderer.setRenderTarget(target);renderer.setClearColor(clear,alpha)}
  }
  for(let i=0;i<=80;i++){
   const z=11-i*.5,m=surface(z),width=m?wii.widthAt(dist-z):7.1
   for(let j=0;j<2;j++){
    const x=(j*2-1)*width
    if(m)pos.set(x,.028,0).applyMatrix4(m)
    else pos.set(curve(z)+x,.022,z)
    g.attributes.position.setXYZ(i*2+j,pos.x,pos.y,pos.z)
   }
  }
  g.attributes.position.needsUpdate=true;road.visible=true;fx.on861.value=1
 }
}
