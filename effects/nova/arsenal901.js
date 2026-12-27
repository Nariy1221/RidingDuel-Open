import * as T from 'three'
import {fire} from './fire893.js'
import {smooth as S,release,impact,cut} from './strike900.mjs'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1),Z=V(0,0,1),pi=Math.PI
const gold=0xffbd35,red=0xff3b0b,hot=0xfff6b9
const geom=new T.SphereGeometry(1,26,18),ring=new T.TorusGeometry(1,.016,6,80),shard=new T.OctahedronGeometry(1)
function part(parent,g,color,add=false){
 const mat=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending})
 const mesh=new T.Mesh(g,mat)
 mesh.frustumCulled=false;parent.add(mesh)
 return mesh
}
function torus(o,p,n,r,a){
 o.position.copy(p);o.scale.setScalar(Math.max(.0001,r));o.quaternion.setFromUnitVectors(Z,n)
 o.material.opacity=a;o.visible=a>.001;o.renderOrder=9
}
function orb(parent){
 const core=part(parent,geom,hot),mid=part(parent,geom,gold),edge=part(parent,geom,red)
 const halo=new T.Sprite(new T.SpriteMaterial({map:glow(),transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 parent.add(halo)
 return (p,r,power)=>{
 for(const [i,m] of [edge,mid,core].entries()){
 m.position.copy(p);m.scale.setScalar(Math.max(.0001,r*[1.24,1.08,.86][i]))
 m.material.opacity=power*[.63,.92,1][i];m.renderOrder=5+i;m.visible=power>.001
 }
 halo.position.copy(p);halo.scale.setScalar(4.6*r);halo.material.opacity=.48*power;halo.renderOrder=10
 }
}
let texture
function glow(){
 if(texture)return texture
 const a=document.createElement('canvas');a.width=a.height=128
 const c=a.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64)
 for(const [t,v] of [[0,'#fffcd0'],[.2,'#ffb519da'],[.5,'#ff43074d'],[1,'#ff170000']])g.addColorStop(t,v)
 c.fillStyle=g;c.fillRect(0,0,128,128);return texture=new T.CanvasTexture(a)
}
function ray(group,seed){
 const geo=new T.CylinderGeometry(1,1,1,64,26,true)
 const layers=[0,1,2].map(i=>{
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,
 uniforms:{t:{value:0},alpha:{value:0},layer:{value:i}},
 vertexShader:`
 uniform float t,layer;
 varying vec2 st;
 void main(){
 st=uv;
 float a=uv.x*6.2831853,u=uv.y;
 float flow=sin(9.*a+17.*u-36.*t)+.65*sin(17.*a-5.*u+21.*t)+.29*sin(29.*a+26.*u-58.*t);
 vec3 v=position;
 v.xz*=(1.+flow*(.022+.027*layer))*(.72+.28*smoothstep(0.,.16,u))*(1.+.14*u);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
 }`,
 fragmentShader:`
 varying vec2 st;
 uniform float t,layer,alpha;
 void main(){
 float a=st.x*6.2831853,u=st.y;
 float fil=sin(14.*a+3.*u-8.*t+sin(6.*a+7.*u-24.*t))*.5+.5;
 float bands=sin(18.*u-56.*t+2.*sin(11.*a+11.*u-21.*t))*.5+.5;
 vec3 c=vec3(1.,.99,.76+.2*fil);
 float opacity=1.;
 if(layer>0.5){c=mix(vec3(1.,.065,.008),vec3(1.,.78,.15),fil*.8+.2*bands);opacity=.93;}
 if(layer>1.5){c=vec3(1.,.06+.31*fil,.025);opacity=.19+.64*pow(fil,3.)*bands;}
 gl_FragColor=vec4(c,alpha*opacity);
 }`})
 const m=new T.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=5-i;group.add(m);return m
 })
 return (a,b,r,t,alpha)=>{
 const v=b.clone().sub(a),length=v.length();v.normalize()
 layers.forEach((m,i)=>{
 m.visible=alpha>.001&&length>.00001&&r>.001
 if(!m.visible)return
 m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(Y,v)
 const w=r*[1,1.19,1.42][i]
 m.scale.set(w,length,w)
 m.material.uniforms.t.value=t+seed;m.material.uniforms.alpha.value=alpha
 })
 }
}
export function arsenal(mount,palms){
 const g=new T.Group();mount.add(g);g.visible=false
 const roots=palms.map((h,i)=>{
 const flame=fire(i?-1:1);g.add(flame)
 return {flame,charge:orb(g),branch:ray(g,i*.19),circles:[part(g,ring,gold,true),part(g,ring,red)]}
 })
 const beam=ray(g,.42),nose=orb(g),flare=orb(g),blast=orb(g)
 const waves=Array.from({length:8},(_,j)=>part(g,ring,j%2?gold:red,j%2))
 const shards=Array.from({length:46},(_,j)=>part(g,shard,[gold,red,hot][j%3],j%3!==1))
 const crest=Array.from({length:18},(_,j)=>part(g,shard,j%2?gold:red,true))
 const jets=Array.from({length:48},(_,j)=>part(g,shard,[gold,red,hot,red][j%4],j%4===2))
 const burst=Array.from({length:23},(_,j)=>part(g,shard,j%3?red:gold,j%3===0))
 const chargeRays=Array.from({length:32},(_,j)=>part(g,shard,j%3?gold:hot,true))
 const pulse=(t,a,b,c,d)=>S(a,b,t)*(1-S(c,d,t))
 return (t,target,on,clock,flameScale,cutoff)=>{
 g.visible=on
 if(!on)return
 const pre=pulse(t,1.15,2.2,release,2.58),start=S(release,release+.048,t),end=(1-S(cut,cut+.14,t))*cutoff
 const power=start*end,shock=pulse(t,impact,impact+.05,impact+.08,impact+.31)
 const contact=cutoff*pulse(t,impact,impact+.036,cut+.055,cut+.33)
 const mid=palms[0].p.clone().lerp(palms[1].p,.5)
 const axis=target.clone().sub(mid),distance=axis.length();axis.normalize()
 const right=Y.clone().cross(axis).normalize(),up=axis.clone().cross(right)
 const radial=a=>right.clone().multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a))
 const center=mid.clone().addScaledVector(axis,Math.min(2.35,distance*.32))
 const width=(1.55+.22*shock+.055*Math.sin(t*38))*Math.sqrt(power)
 const noseAt=center.clone().lerp(target,Math.min(1,Math.max(0,(t-release-.035)/(impact-release-.035))))
 roots.forEach(({flame,charge,branch,circles},i)=>{
 const h=palms[i],p=h.p,n=h.n.clone().applyQuaternion(h.q)
 flame.position.copy(p).addScaledVector(n,.006)
 flame.quaternion.copy(h.q);flame.scale.setScalar(1.08+.65*pre+.16*power)
 flame.tick(clock);flame.scale.multiplyScalar(flameScale)
 const energy=flameScale*(.14+.86*pre+.66*power)
 charge(p,.135+.52*pre+.25*power,energy)
 const to=center.clone().sub(p).normalize()
 branch(p,p.clone().lerp(center,S(release,release+.042,t)),(.49+.055*Math.sin(t*39+i))*Math.sqrt(power),t,power)
 circles.forEach((mesh,j)=>torus(mesh,p.clone().addScaledVector(n,.12),n,(.73+j*.23+.06*Math.sin(15*t+j))*Math.sqrt(pre),pre*(.88-j*.15)))
 })
 chargeRays.forEach((m,i)=>{
 const u=(t*1.68+i*.618)%1,a=i*2.4+t*2.3
 const v=V(Math.cos(a),Math.sin(a),Math.cos(a*3.1)).normalize()
 m.position.copy(palms[i%2].p).addScaledVector(v,(1-u)*1.68+.52)
 m.quaternion.setFromUnitVectors(Z,v);m.scale.set(.024,.024,.14*pre)
 m.material.opacity=pre*Math.sin(pi*u);m.renderOrder=8
 })
 const live=S(release+.035,release+.07,t)*end
 beam(center,noseAt,width,t,live)
 nose(center,width*.78,live)
 flare(noseAt,width*.92,live*(1-contact))
 blast(target,(1.25+1.10*shock+.12*Math.sin(75*t))*Math.sqrt(contact),contact)
 waves.forEach((m,i)=>{
 if(i<3){
 const u=(t-release)*2.7+i/3,age=u-Math.floor(u)
 torus(m,center.clone().lerp(target,.56*age),axis,width*(1.22+age*.66),live*(1-age)*.94)
 }else if(i<6){
 const age=Math.max(0,Math.min(1,(t-impact-.05*(i-3))/.42))
 torus(m,target,axis,1.1+age*3.5,cutoff*Math.sin(pi*age))
 }else{
 torus(m,center,axis,(i===6?2.02:2.29)*Math.sqrt(live),.95*live)
 }
 })
 crest.forEach((m,i)=>{
 const a=2*pi*i/crest.length-t*2,d=radial(a)
 m.position.copy(center).addScaledVector(d,2.15);m.quaternion.setFromUnitVectors(Z,d)
 m.scale.set(.054,.054,i%3?.13:.34);m.material.opacity=live;m.renderOrder=9
 })
 const len=noseAt.distanceTo(center)
 jets.forEach((m,i)=>{
 const age=(t*2.87+i*.618)%1
 const v=radial(i*2.41+t*.78)
 const r=width*(1.12+.52*age+.13*Math.sin(33*i))
 m.position.copy(center).lerp(noseAt,age).addScaledVector(v,r)
 m.quaternion.setFromUnitVectors(Z,axis.clone().addScaledVector(v,.09).normalize())
 m.scale.set(.04+.08*(i%3),.063,Math.min(len*.36,2.7)*Math.sin(pi*age))
 m.renderOrder=8;m.material.opacity=live*Math.sin(pi*age)*.92
 })
 burst.forEach((m,i)=>{
 const age=(t*3.75+i*.76)%1
 const v=radial(i*2.4).addScaledVector(axis,-.43+.72*Math.sin(i*17)).normalize()
 m.position.copy(target).addScaledVector(v,1.42+.6*age)
 m.scale.set(.20,.24,.72+1.14*(1-age))
 m.quaternion.setFromUnitVectors(Z,v);m.material.opacity=contact*(1-age);m.renderOrder=8
 })
 shards.forEach((m,i)=>{
 const age=(t-impact)*2.74-(i%5)*.025
 const u=Math.min(1,Math.max(0,age))
 const v=radial(i*2.4).addScaledVector(axis,.83*Math.sin(i*37)).normalize()
 m.position.copy(target).addScaledVector(v,1.14+u*(3.8+1.1*Math.sin(i*31)))
 m.scale.set(.12,.12,1.71*(1-u)+.07);m.quaternion.setFromUnitVectors(Z,v);m.renderOrder=8
 m.material.opacity=cutoff*Math.pow(Math.sin(pi*u),.6)
 })
 return {center,mid,width,noseAt,contact,roots:roots.map(r=>r.flame.position.clone())}
 }
}
