import * as T from 'three'
const V=(...x)=>new T.Vector3(...x),tau=2*Math.PI,clamp=x=>Math.min(1,Math.max(0,x)),S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const hash=i=>((Math.sin(i*127.1+3.71)*43758.54)%1+1)%1
export function brush(scene){
 const geom=new T.BufferGeometry(),max=54000,pos=new T.BufferAttribute(new Float32Array(max*3),3),rgba=new T.BufferAttribute(new Float32Array(max*4),4)
 for(const [k,v] of [['position',pos],['tintFx',rgba]])geom.setAttribute(k,v.setUsage(T.DynamicDrawUsage))
 const root=new T.Mesh(geom,new T.ShaderMaterial({side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:'attribute vec4 tintFx; varying vec4 fx;void main(){fx=tintFx;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec4 fx;void main(){gl_FragColor=fx;}'}))
 root.name="effect-chain";root.frustumCulled=false;root.renderOrder=6;scene.add(root)
 let count=0,eye,right,up
 function tri(x,y,z,c,a,b=a,d=a){
  if(count>=max-3||Math.max(a,b,d)<.001)return
  for(const p of [x,y,z]){pos.setXYZ(count,p.x,Math.max(.065,p.y),p.z);rgba.setXYZW(count++,(c>>16)/255,((c>>8)&255)/255,(c&255)/255,p===x?a:p===y?b:d)}
 }
 const offset=(p,x,y,z=0)=>p.clone().addScaledVector(right,x).addScaledVector(up,y).addScaledVector(eye,z)
 function ray(p,q,w,c,a,end=a){
  const n=q.clone().sub(p).cross(eye).normalize().multiplyScalar(w)
  const l=p.clone().sub(n),r=p.clone().add(n),v=q.clone().sub(n),u=q.clone().add(n)
  tri(l,r,v,c,a,a,end);tri(v,r,u,c,end,a,end)
 }
 function draw(p,q,w,c,a){
  ray(p,q,w*3.2,c,a*.13);ray(p,q,w,c,a)
 }
 function curve(fn,n,w,c,a){
  let p=fn(0)
  for(let j=1;j<=n;j++){const q=fn(j/n);draw(p,q,w,c,a);p=q}
 }
 function star(p,r,c,a){
  for(const [x,y] of [[r,0],[0,r*1.35]]){
   const u=offset(p,x,y),l=offset(p,-x,-y)
   const h=offset(p,-y*.13,x*.13),b=offset(p,y*.13,-x*.13)
   tri(h,b,l,c,a,a,0);tri(h,b,u,c,a,a,0)
  }
 }
 function ring(p,r,c,a,k=1,phase=0,len=1,w=.024){
  curve(u=>offset(p,r*Math.cos(phase+u*tau*len),k*r*Math.sin(phase+u*tau*len)),Math.max(10,Math.ceil(38*len)),w,c,a)
 }
 function leaf(p,r,rot,c,a,feather=false){
  const pt=(x,y)=>offset(p,r*(x*Math.cos(rot)-y*Math.sin(rot)),r*(x*Math.sin(rot)+y*Math.cos(rot)))
  const stem=pt(0,-1),tip=pt(.17,feather?1.8:.68)
  for(const side of [-1,1]){
   const mid=pt(side*(feather?.26:.6),.17),top=pt(side*.34,.91)
   tri(stem,mid,tip,c,a*.53,a,a*.85);tri(mid,top,tip,c,a,a*.68,a)
   if(feather)for(let j=0;j<3;j++)ray(pt(0,j*.3-.53),pt(side*.38,j*.3-.21),r*.046,c,a)
  }
  ray(stem,tip,r*.043,0xffffff,a*.6)
 }

 return (cam,paint)=>{
 count=0
 right=V(1,0,0).applyQuaternion(cam.quaternion);up=V(0,1,0).applyQuaternion(cam.quaternion);eye=V(0,0,1).applyQuaternion(cam.quaternion)
 paint({offset,draw,curve,tri,star,ring,leaf,ray,hash,tau})
   for(const attr of [pos,rgba]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,count*attr.itemSize);attr.needsUpdate=true
  }
  geom.setDrawRange(0,count);root.visible=count>0
 }

}