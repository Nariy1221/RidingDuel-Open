import * as T from 'three'
const S=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
export function redGate(scene){
 const g=new T.Group();scene.add(g)
 const plane=new T.Plane(new T.Vector3(0,1,0),-.042)
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:{value:0},alpha:{value:0}},
  vertexShader:'varying vec2 p;void main(){p=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
  varying vec2 p;
  uniform float t,alpha;
  float line(float x,float w){return 1.-smoothstep(w,w+max(fwidth(x),.001),abs(x));}
  void main(){
   float r=length(p),a=atan(p.y,p.x);
   float k=a*12.+t*3.6;
   float v=sin(a*5.+t*4.)*.018+cos(a*11.-t*6.)*.014;
   float d=r-.66;
   float halo=exp(-13.*abs(d));
   float lava=exp(-7.*abs(d))*(.62+.22*cos(r*41.-t*7.+v*120.)+.16*sin(k));
   float rim=line(d,.013)+line(r-.603,.004)+line(r-.721,.004);
   float marks=line(r-.686,.015)*step(.65,cos(6.*k));
   float arc=line(r-.763,.004)*smoothstep(-.02,.1,cos(6.*a-t*2.));
   float hot=max(0.,1.-abs(d)*48.);
   vec3 c=vec3(.055,.001,.009)+vec3(.61,.002,.009)*lava+vec3(1.,.012,.024)*(halo+rim+arc)+vec3(.99,.44,.19)*hot+vec3(1.,.15,.05)*marks;
   float opacity=clamp(1.-smoothstep(.62,.88,r)+halo+arc,0.,1.);
   gl_FragColor=vec4(c,opacity*alpha);
  }`})
 const portal=new T.Mesh(new T.PlaneGeometry(12,12),mat);portal.rotation.x=-Math.PI/2;g.add(portal)
 const spark=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),84)
 const dummy=new T.Object3D()
 spark.frustumCulled=false;g.add(spark)
 for(let j=0;j<spark.count;j++)spark.setColorAt(j,new T.Color(j%5?0xff2511:0xffad58))
 let body
 function clear(){if(body)for(const mesh of body.children)mesh.material.clippingPlanes=null;body=null}
 return {run(o,t){
  const rise=S(1.39,2.32,t),fade=1-S(2.39,3.22,t),open=S(.02,.86,t)
  g.position.set(o.position.x,.045,o.position.z);g.visible=t<3.23
  const radius=open*(1+.08*Math.sin(t*5)*S(.95,1.48,t)+.18*rise)
  portal.scale.setScalar(radius)
  mat.uniforms.alpha.value=fade*open;mat.uniforms.t.value=t
  if(g.visible){
   spark.material.opacity=open*fade
   for(let j=0;j<spark.count;j++){
    const v=(t*(.63+.04*(j%9))+j*.618)%1,a=j*2.4+t*.39,r=radius*(3.95+.26*Math.sin(j*53)+v*.43)
    dummy.position.set(Math.cos(a)*r,v*(.7+2.25*rise+.33*(j%4)),Math.sin(a)*r)
    dummy.scale.set(.024,.08+rise*.24,.024).multiplyScalar(Math.sin(Math.PI*v))
    dummy.rotation.set(.18*Math.sin(j),0,.25*Math.cos(j));dummy.updateMatrix();spark.setMatrixAt(j,dummy.matrix)
   }
   spark.instanceMatrix.needsUpdate=true
  }
  o.children[1].visible=t>3.2;o.children[2].visible=false
  if(t<1.39){o.visible=false;return}
  if(t<2.32){
   if(!body){body=o.children[0];for(const mesh of body.children)mesh.material.clippingPlanes=[plane]}
   o.position.y=T.MathUtils.lerp(-o.entryTop*o.scale.x-.1,o.position.y,rise)
  }else clear()
 },dispose(){clear();scene.remove(g);spark.dispose();for(const m of g.children){m.geometry.dispose();m.material.dispose()}}}
}
