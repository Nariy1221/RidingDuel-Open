import * as T from 'three'
const V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion()
const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
export function bow67(o,r,mats,origins,palette,point,neutral){
 const id=n=>r.names.indexOf(n),idx=id('Bow'),forward=V(0,0,1)
 const rest=neutral('Rest'),grip=neutral('Grip'),nock=neutral('Nock')
 const diff=(a,b)=>a.clone().sub(b),rot=i=>Q().setFromRotationMatrix(mats[i])
 const pose=(i,at,q)=>{
  const e=mats[i].makeRotationFromQuaternion(q).setPosition(diff(at,origins[i].clone().applyQuaternion(q))).elements
  for(let a=0;a<3;a++)for(let b=0;b<4;b++)palette[12*i+4*a+b]=e[b*4+a]
 }
 function reach(n,mark,target,hand,pole,w){
  const a=id('Arm'+n),b=id('Forearm'+n),c=id('Hand'+n)
  const src=origins[a].clone().applyMatrix4(mats[a]),arm=diff(origins[b],origins[a]),fore=diff(origins[c],origins[b])
  const off=diff(mark,origins[c]).applyQuaternion(hand),ray=diff(target,src).sub(off)
  const l=arm.length(),h=fore.length(),d=T.MathUtils.clamp(ray.length(),Math.abs(l-h)+.002,l+h-.0005)
  const along=(l*l-h*h+d*d)/(2*d),dist=Math.sqrt(Math.max(0,l*l-along*along))
  ray.normalize();pole.addScaledVector(ray,-ray.dot(pole)).normalize()
  const u=ray.clone().multiplyScalar(along).addScaledVector(pole,dist),v=ray.multiplyScalar(d).sub(u)
  const q1=rot(a).slerp(Q().setFromUnitVectors(arm.clone().normalize(),u.normalize()),w)
  const q2=rot(b).slerp(Q().setFromUnitVectors(fore.clone().normalize(),v.normalize()),w)
  const elbow=src.clone().add(arm.applyQuaternion(q1)),wrist=elbow.clone().add(fore.applyQuaternion(q2))
  pose(a,src,q1);pose(b,elbow,q2);pose(c,wrist,rot(c).slerp(hand,w))
 }
 const wires=[],y=V(0,1,0)
 function segment(radius,color,cone=false){
  const mesh=new T.Mesh(new T.CylinderGeometry(cone?0:radius,radius,1,8),new T.MeshBasicMaterial({color,transparent:true}))
  o.add(mesh);wires.push(mesh)
  return (a,b,k=1)=>{
   mesh.visible=k>.001
   if(!mesh.visible)return
   mesh.position.lerpVectors(a,b,.5);mesh.scale.set(k,a.distanceTo(b),k);mesh.quaternion.setFromUnitVectors(y,diff(b,a).normalize())
  }
 }
 const top=segment(.002,0xe3fcff),low=segment(.002,0xe3fcff),shaft=segment(.005,0xd3e6f8),head=segment(.019,0xeafaff,true),tail=segment(.01,0xffad32)
 const light=segment(.015,0x69e9ff),aura=segment(.026,0x3494da)
 let goal=null,draw=0,shot=0
 return {solve(x,m,aim){
  goal=aim
  const raise=S(.03,.266,x)*(1-S(.666,.937,x)),pull=S(.247,.448,x)*(1-S(.557,.69,x))
  draw=Math.max(raise,m);shot=x
  const ease=draw
  const s=origins[id('Arm.L')].clone().applyMatrix4(mats[id('Arm.L')])
  const dir=aim?diff(aim,s).normalize():forward
  const bow=Q().setFromUnitVectors(forward,dir).multiply(Q().setFromAxisAngle(forward,-.105+.19*m))
  const anchor=V(-.194,.722,.265+.163*pull).addScaledVector(dir,.034)
  anchor.y+=dir.y*.3-.058*(1-pull)
  const hand=Q().setFromEuler(new T.Euler(-1.35,-.45,.16))
  reach('.L',grip,anchor,hand,V(.67,-1,-.1),ease)
  const at=grip.clone().applyMatrix4(mats[id('Hand.L')])
  pose(idx,at.clone().add(diff(origins[idx],grip).applyQuaternion(bow)),bow)
  const rail=rest.clone().applyMatrix4(mats[idx])
  const finger=rail.clone().addScaledVector(dir,-.122-.246*pull).add(V(-.12*S(.562,.643,x),0,-.077*S(.56,.636,x)))
  reach('.R',nock,finger,Q().setFromEuler(new T.Euler(-1.09,-.14,-.54)),V(-.8,.09,-1),ease)
 },update(t,x,m){
  const a=point('BowTop'),b=point('BowBottom'),r=point('Rest'),hand=point('Nock')
  const release=S(.552,.572,shot),fly=S(.56,.64,shot)
  const mid=a.clone().lerp(b,.45),joint=mid.clone().lerp(hand,draw*(1-release))
  top(a,joint);low(joint,b)
  const aim=goal||r.clone().addScaledVector(forward,.63)
  const dir=diff(r,joint).normalize().lerp(diff(aim,r).normalize(),release).normalize()
  const tip=joint.clone().addScaledVector(dir,.443).lerp(aim,fly),back=tip.clone().addScaledVector(dir,-.443)
  const opacity=Math.max(m,S(.15,.247,shot)*(1-S(.64,.655,shot)))
  const glow=o.clean983?0:opacity*Math.max(m,S(.35,.55,shot))
  light(back,tip,glow);aura(back,tip,glow*.92)
  shaft(back,tip,opacity);head(tip.clone().addScaledVector(dir,-.055),tip,opacity);tail(back,back.clone().addScaledVector(dir,.051),opacity)
 },fade(a){for(const n of wires)n.material.opacity=a*(wires.indexOf(n)>=5?.31:1)},dispose(){for(const n of wires){n.removeFromParent();n.geometry.dispose();n.material.dispose()}}}
}
