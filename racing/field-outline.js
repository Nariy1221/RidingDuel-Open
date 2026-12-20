import * as T from 'three'

// Render just the hovered silhouettes, without the road, nameplates or status rings.
export function fieldOutline(renderer,cam,find){
 const buffer=new T.WebGLRenderTarget(1280,720,{depthBuffer:true})
 const shape=new T.Scene(),screen=new T.Scene(),pool=[],savedColor=new T.Color()
 const mat=new T.ShaderMaterial({
  uniforms:{mask:{value:buffer.texture}},
  transparent:true,depthWrite:false,depthTest:false,
  vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
   varying vec2 v;
   uniform sampler2D mask;
   void main(){
    vec4 center=texture2D(mask,v);
    if(center.a>.05)discard;
    vec4 edge=vec4(0.);
    for(int i=0;i<12;i++){
     float a=float(i)*.523599;
     vec2 d=vec2(cos(a),sin(a))/vec2(1280.,720.);
     vec4 c=texture2D(mask,v+d*2.3);
     if(c.a>edge.a)edge=c;
     vec4 glow=texture2D(mask,v+d*4.6)*.24;
     if(glow.a>edge.a)edge=glow;
    }
    if(edge.a<.01)discard;
    gl_FragColor=vec4(edge.rgb/max(.2,edge.a),edge.a*.93);
    #include <colorspace_fragment>
   }`
 })
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
 const active=new Map(),size=new T.Vector2(),v=new T.Vector3(),bounds=new T.Box3()
 const scissor=new T.Vector4()

 return function draw(marks,now){
  for(const m of marks)active.set(m.key,{...m,time:now})
  if(!active.size)return
  let count=0,minX=1,minY=1,maxX=-1,maxY=-1
  for(const [key,m] of active){
   const o=find(m),alpha=(1-(now-m.time)/130)*(m.soft?.48:1)
   if(!o?.visible||alpha<=0){active.delete(key);continue}
   bounds.setFromObject(m.i<0?o:o.children[0])
   for(let j=0;j<8;j++){
    v.set(j&1?bounds.min.x:bounds.max.x,j&2?bounds.min.y:bounds.max.y,j&4?bounds.min.z:bounds.max.z).project(cam)
    minX=Math.min(minX,v.x);minY=Math.min(minY,v.y);maxX=Math.max(maxX,v.x);maxY=Math.max(maxY,v.y)
   }
   const add=obj=>{
    if(!obj.isMesh||!obj.visible||obj===o.shadow)return
    if(!pool[count]){
     const mesh=new T.Mesh(obj.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}))
     mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;pool.push(mesh);shape.add(mesh)
    }
    const copy=pool[count++]
    copy.visible=true;copy.geometry=obj.geometry;copy.matrix.copy(obj.matrixWorld);copy.matrixWorldNeedsUpdate=true
    copy.material.color.set(m.color).multiplyScalar(alpha);copy.material.opacity=alpha
    copy.material.transparent=true;copy.material.blending=T.NoBlending
   }
   if(m.i<0)o.traverseVisible(add)
   else if(m.i<5)o.children[0].traverseVisible(add)
   else add(o.children[0])
  }
  if(!count)return
  for(let j=count;j<pool.length;j++)pool[j].visible=false
  const clear=renderer.autoClear,prior=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
  const priorTest=renderer.getScissorTest()
  renderer.getClearColor(savedColor);renderer.getScissor(scissor);renderer.getSize(size)
  try{
   renderer.autoClear=false;renderer.setRenderTarget(buffer)
   renderer.setClearColor(0,0);renderer.clear();renderer.render(shape,cam)
   renderer.setRenderTarget(prior)
   renderer.setScissor((minX+1)*size.x/2-18,(minY+1)*size.y/2-18,(maxX-minX)*size.x/2+36,(maxY-minY)*size.y/2+36)
   renderer.setScissorTest(true);renderer.render(screen,cam)
  }finally{
   renderer.autoClear=clear;renderer.setRenderTarget(prior);renderer.setScissor(scissor);renderer.setScissorTest(priorTest);renderer.setClearColor(savedColor,alpha)
  }
 }
}
