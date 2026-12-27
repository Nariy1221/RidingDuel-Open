import * as T from 'three'
const V=(...n)=>new T.Vector3(...n)
export function marks84(o,point){
 const k=o.actor.code,drill=k===3429238,bug=k===26593852,gaia=k===97204936
 const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),84)
 mesh.frustumCulled=false;o.add(mesh)
 const mat=new T.Matrix4(),col=new T.Color(),v=V()
 let count,alpha=1,power=0,frame
 function mark(p,r,c,len=r){
  mesh.setMatrixAt(count,mat.makeScale(r,r,len).setPosition(p))
  mesh.setColorAt(count++,col.setHex(c))
 }
 function orbit(a,b,wind,loops,width,color){
  const dir=b.clone().sub(a).normalize(),u=dir.clone().cross(V(0,1,0)).normalize(),n=dir.clone().cross(u)
  for(let j=0;j<36;j++){
   const q=j/35,theta=q*loops*6.283+wind,sz=width*(1-.84*q)
   v.copy(a).lerp(b,q).addScaledVector(u,sz*Math.cos(theta)).addScaledVector(n,sz*Math.sin(theta))
   mark(v,.010+q*.003,j%4?color:0xfffce8,.018)
  }
 }
 function paint(){
  if(!mesh.visible)return
  const [t,x,m]=frame
  count=0
  if(drill)orbit(point('Base'),point('Tip'),t*21,2.35,.117,0xffd251)
  if(gaia)orbit(point('Grip.R'),point('Tip.R'),-14*t,1.07,.058,0xff5c27)
  if(bug&&m>.01){
   const eye=point('Eye')
   mark(eye,.056,0xcaff69)
   for(let j=0;j<28;j++){
    const r=.14-.088*m
    v.copy(eye);v.z+=.026;v.x+=r*Math.cos(j*2.4);v.y+=r*Math.sin(j*2.4)
    mark(v,.011,0x4cff95)
   }
  }else if(!gaia){
   const ends=bug?['Blade0.L','Blade0.R']:drill?['Tip']:['Fist.R']
   for(const n of ends){
    const tip=point(n)
    for(let i=0;i<24;i++){
     const q=(t*2+i*.618)%1,a=i*2.4,h=(bug?.04:drill?.06:.117)*(.7+q)
     v.copy(tip);v.x+=h*Math.cos(a);v.y+=h*Math.sin(a);v.z-=q*q*(bug?.112:.238)
     mark(v,(1-q)*.014,i%3?bug?0xffce4d:drill?0xffb837:0x43bcff:0xffffff,.036*(1-q))
    }
   }
  }
  mesh.count=count;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
  mesh.material.opacity=alpha*power
 }
 return {follow84:paint,update(t,x,m,u,f,h,clip,progress){
  const S=T.MathUtils.smoothstep
  frame=[t,x,m]
  power=Math.max(m,S(x,.39,.581)*(1-S(x,.67,.804)),clip==='Back'?Math.sin(progress*Math.PI)*.66:0)
  mesh.visible=!o.clean983&&power>.008&&f<.05&&h<.05
  paint()
 },fade(a){alpha=a;mesh.material.opacity=power*alpha},dispose(){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh.dispose()}}
}
