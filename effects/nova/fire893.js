import * as T from 'three'
export function fire(side){
 const root=new T.Group()

 const geo=new T.PlaneGeometry(1.55,1.55)
 const time={value:0}
 const mat=new T.ShaderMaterial({
 uniforms:{time},transparent:true,depthWrite:false,side:T.FrontSide,
 vertexShader:`
 varying vec3 p;
 void main(){
  vec3 q=vec3(position.xy,(float(gl_InstanceID)-17.5)*.033);
  p=transpose(mat3(modelViewMatrix))*q/max(length(modelViewMatrix[0].xyz),.000001)+vec3(0.,.48,0.);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`
 varying vec3 p;uniform float time;
 float hash(vec3 a){
  a=fract(a*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
 }
 float noise(vec3 q){
  vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
  vec2 d=vec2(0,1);
  return mix(mix(mix(hash(i),hash(i+d.yxx),f.x),mix(hash(i+d.xyx),hash(i+d.yyx),f.x),f.y),
   mix(mix(hash(i+d.xxy),hash(i+d.yxy),f.x),mix(hash(i+d.xyy),hash(i+1.),f.x),f.y),f.z);
 }
 void main(){
  float h=p.y;
  if(h<-.025||h>1.17||length(p.xz)>.51)discard;
  vec3 drift=vec3(0.,time*1.08,0.);
  vec3 uv=p-drift;
  float t=time*4.4;
  vec2 q=p.xz-.12*h*vec2(sin(8.*h-t)+.27*sin(16.*h-2.*t),cos(7.*h-t*.72));
  float a=noise(uv*5.4+vec3(3,1,2))-.5;
  float b=noise(uv*12.7+vec3(0,time,4))-.5;
  float c=noise(uv*24.)-.5;
  float r=length(q);
  float width=.295*pow(max(.0,1.-h),.77)*smoothstep(-.04,.18,h);
  float field=width-r+(.23*a+.106*b+.052*c)*smoothstep(.0,.2,h)+.011*sin(t*2.-h*18.);
  float foot=.19-length(vec3(p.x,p.y-.15,p.z));
  field=max(field,foot);
  for(int j=0;j<3;j++){
   float m=float(j)*2.094+t*.16;
   float tip=.52+.16*sin(t*.81+float(j)*4.);
   float u=clamp(h/tip,0.,1.);
   vec2 off=vec2(cos(m),sin(m))*(.16+.12*sin(3.14*u));
   float tongue=.092*(1.-u*u)-length(p.xz-off)+.11*a+.05*b;
   field=max(field,min(tongue,min(h-.13,tip-h)));
  }
  float hot=smoothstep(.00,.078,field+.025-.066*h);
  vec3 col=mix(vec3(1.,.13,.009),vec3(1.,.64,.015),smoothstep(-.02,.055,field));
  col=mix(col,vec3(1.,.99,.41),hot);
  float opacity=(.29*smoothstep(-.013,.028,field)+.034*exp(-max(0.,-field)*17.))*smoothstep(-.025,.03,h)*(1.-smoothstep(.85,1.16,h));
  if(opacity<.001)discard;
  gl_FragColor=vec4(col,opacity);
 }`
 })
 const volume=new T.InstancedMesh(geo,mat,36)
 volume.frustumCulled=false;volume.renderOrder=2;root.add(volume)
 const glow=new T.PointLight(0xff7115,1.1,1.62,1.6);glow.position.y=.32;root.add(glow)
 const sparks=new T.Group(),gem=new T.OctahedronGeometry(.009),amber=new T.MeshBasicMaterial({color:0xffbd39,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 for(let i=0;i<19;i++){const o=new T.Mesh(gem,amber);o.renderOrder=4;sparks.add(o)}
 root.add(sparks)
 root.tick=sec=>{
  const t=sec+(side<0?13.31:0);time.value=t
  glow.intensity=.68+.08*Math.sin(7*t)+.05*Math.sin(16*t)
  sparks.children.forEach((o,i)=>{
   const u=(t*(.68+.18*Math.sin(i*62))+i*.618)%1,theta=i*2.4+u*1.3
   const r=.23+.16*Math.sin(i*27+u*2)
   o.position.set(r*Math.cos(theta),.18+u*(.72+.31*Math.sin(31*i)),r*Math.sin(theta))
   o.scale.set(1,2.3,1).multiplyScalar(Math.sin(u*Math.PI)*(.78+.3*Math.sin(i)))
   o.rotation.z=.4*Math.sin(theta)
  })
 }
 return root
}
