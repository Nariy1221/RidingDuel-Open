import * as T from 'three'
const S=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
const V=(x,y,z)=>new T.Vector3(x,y,z)
export function accents(o,r,point){
 const k=o.actor.code,ice=k===61257789,red=k===77336644,life=k===25165047,small=k===91262474
 if(!ice&&!red&&!life&&!small)return
 const resources=[],body=o.children[0],src=r.spark1052
 let fade=1,native,buffer
 function add(geo,opts){
  const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,...opts})
  mat.forceSinglePass=true
  const node=new T.Mesh(geo,mat)
  node.visible=false;node.frustumCulled=false;body.add(node);resources.push(node);return node
 }
 if(src){
  const g=new T.BufferGeometry()
  buffer=new T.BufferAttribute(new Float32Array(src.frames[0].length),3)
  g.setAttribute('position',buffer);g.setAttribute('uv',new T.Float32BufferAttribute(src.uv,2));g.setIndex(src.tri)
  native=add(g,{map:o.actor.images[0]})
 }
 const ring=add(new T.TorusGeometry(1,.018,6,72),{color:ice?0x9ceaff:red?0xff461a:life?0xffd95a:0x92e8ff})
 const pts=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),life?42:28)
 body.add(pts);resources.push(pts);pts.visible=false;pts.frustumCulled=false
 const m=new T.Object3D(),tint=new T.Color()
 return {fade(a){fade=a;for(const node of resources)node.material.opacity=a*(node.userData.light||0)},
 update(t,x,power,u,f,h,clip,progress){
  for(const node of resources)node.visible=false
  if(o.clean983)return
  const show=(node,a)=>{node.userData.light=a;node.material.opacity=fade*a;node.visible=a>.001}
  if(native&&u>=0){
   const q=u*30-src.start,j=Math.floor(q)
   if(j>=0&&j<src.frames.length){
    const a=src.frames[j],b=src.frames[Math.min(j+1,src.frames.length-1)]
    for(let i=0;i<a.length;i++)buffer.array[i]=a[i]+(q-j)*(b[i]-a[i])
    buffer.needsUpdate=true
    show(native,(ice?.91:.42)*(1-S(src.frames.length-24,src.frames.length,q)))
   }
  }
  const back=clip==='Back'?1-progress:0,away=clip==='Away'||clip==='Material'
  const rupture=life&&u>=0?S(.41,1.86,u):0
  const peel=rupture?Math.sin(rupture*Math.PI):0
  const pulse=Math.max(power,Math.sin(back*Math.PI),peel)
  if(pulse<.003)return
  const ctr=point(small?'Gem':'Jaw').lerp(point('TailTip'),small?.04:.33)
  const stage=away?progress:back||rupture||Math.max(0,1-power)
  ring.rotation.set(1.27,t*.32,.14)
  ring.position.copy(ctr)
  ring.scale.setScalar(.09+(red?.84:.38)*(back||1-power))
  show(ring,.7*pulse)
  for(let i=0;i<pts.count;i++){
   const angle=i*2.39996+(ice?-2:2.6)*t
   const rad=.07+.27*(.5+.5*Math.sin(i*17))+.33*stage
   m.position.copy(ctr).add(V(Math.cos(angle)*rad,(i%7-3)*.042+stage*(i%3-.8)*.29,Math.sin(angle)*rad))
   m.rotation.set(angle,i*.4,angle*1.67)
   m.scale.set(1,.38,red?3.8:2.15).multiplyScalar((peel?.032:.009)*(.69+.31*Math.sin(i+t*9)))
   m.updateMatrix();pts.setMatrixAt(i,m.matrix)
   if(life&&!peel)tint.setHSL((i/pts.count+t*.23)%1,.92,.63)
   else tint.setHex(life?0xffb535:red?i%2?0xff3e10:0xff991c:i%2?0xb0ebff:0x62acff)
   pts.setColorAt(i,tint)
  }
  pts.instanceMatrix.needsUpdate=pts.instanceColor.needsUpdate=true;show(pts,pulse)
 },dispose(){for(const node of resources){node.removeFromParent();node.geometry.dispose();node.material.dispose();node.dispose?.()}}}
}
export function shoot(fx,o,goal,age){
 if(age<-.63||age>.34)return
 const k=o.actor.code,ice=k===61257789,red=k===77336644,life=k===25165047,small=k===91262474
 const p=o.muzzle(),r=o.scale.x,dir=goal.clone().sub(p).normalize(),len=p.distanceTo(goal)
 const side=V(0,1,0).cross(dir).normalize(),up=dir.clone().cross(side).normalize()
 const at=(d,radius=0,a=0)=>p.clone().addScaledVector(dir,d).addScaledVector(side,radius*Math.cos(a)).addScaledVector(up,radius*Math.sin(a))
 const color=o.perform983.spec.color
 const radius=(small?.022:ice?.046:red?.078:.067)*r
 const charge=S(small?-.26:-.6,-.132,age)*(1-S(-.013,.09,age))
 fx.glow(p,radius*(small?1.6:1.23)*charge,charge,color)
 const head=S(small?-.096:-.15,0,age),tail=S(.01,small?.086:.171,age)
 const power=S(-.158,-.072,age)*(1-S(.043,.176,age))
 const circle=(pt,w,c,alpha)=>fx.piece('ring',pt,V(w,w,w),c,alpha,dir)
 if(ice||life)for(let i=0;i<4;i++){
  const t=(age*3+i/4+3)%1
  circle(at((1-t)*r*.15),(.032+.152*(1-t))*r,color,t*charge)
 }
 if(head>tail&&power>.001){
  const end=at(head*len),near=at(tail*len)
  if(ice){
   for(let j=0;j<6;j++){
    const q=(j+1)/7,w=radius*(1+2.1*q)
    circle(near.clone().lerp(end,q),w,0x84edff,power*(1-.44*q))
   }
  }
  if(!small)fx.ray(near,end,radius*power,color,.67)
  fx.ray(near,end,radius*(small?1:.54)*power,life?0xfff9ab:0xfff9ed,.99)
  const count=red?27:small?5:12
  for(let i=0;i<count;i++){
   const f=(i*.381966+age*4+3)%1,a=i*2.4+age*(red?8:-5)
   const point=at(len*(tail+f*(head-tail)),radius*(.85+.67*Math.sin(f*Math.PI)),a)
   fx.piece('ice',point,V(.22,.16,red?1.35:1.86).multiplyScalar(radius*power),red&&i%2?0xff9a0c:color,power,dir)
  }
 }
 if(age>=0){
  const u=age/.34
  fx.glow(goal,radius*2.4,1-u,color)
  circle(goal,radius*(1+u*4.7),color,1-u)
 }
}
