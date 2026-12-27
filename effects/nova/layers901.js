import * as T from 'three'
import {smooth as S} from './strike900.mjs'
const V=(...v)=>new T.Vector3(...v),Z=V(0,0,1),tau=Math.PI*2,H=(t,a,b,c,d)=>S(a,b,t)*(1-S(c,d,t))
const ring=new T.TorusGeometry(1,.012,7,108),ball=new T.SphereGeometry(1,22,16),pin=new T.OctahedronGeometry(1)
const red=0xff3722,amber=0xffaa28,cyan=0x51ffdb,white=0xfff8d2,purple=0xb469ff
function mesh(group,shape,color,add=true){
 const m=new T.Mesh(shape,new T.MeshBasicMaterial({color,transparent:true,blending:add?T.AdditiveBlending:T.NormalBlending,depthWrite:false}))
 m.frustumCulled=false;m.renderOrder=8;group.add(m);return m
}
function draw(o,p,s,a,n=Z){
 o.visible=s>.0001&&a>.001
 if(!o.visible)return
 o.position.copy(p);o.scale.setScalar(s);o.material.opacity=a;o.quaternion.setFromUnitVectors(Z,n)
}
const radial=(angle,r,z=0)=>V(r*Math.cos(angle),r*Math.sin(angle),z)
function sigil(parent){
 const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
 uniforms:{clock:{value:0},fade:{value:0},tint:{value:new T.Color(cyan)}},
 vertexShader:`varying vec2 p;void main(){p=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float clock,fade;uniform vec3 tint;varying vec2 p;
 float halo(float v,float k){return exp(-abs(v)*k);}
 void main(){
 float r=length(p),a=atan(p.y,p.x)+clock;
 float rim=halo(r-.746,146.)+.62*halo(r-.807,210.)+.34*halo(r-.685,133.);
 float marks=pow(max(0.,cos(a*48.)),17.)*smoothstep(.735,.749,r)*(1.-smoothstep(.80,.816,r));
 float arcs=step(.11,cos(a*8.))*halo(r-.65,134.);
 float glow=halo(r-.756,20.);
 float outA=clamp(rim+.53*glow+marks+arcs,0.,1.)*fade;
 gl_FragColor=vec4(tint*(.8+rim*.8)+vec3(.7*rim),outA);
 }`}))
 m.renderOrder=8;parent.add(m)
 return (p,r,a,t,col,n=Z)=>{
 m.visible=a>.001
 if(!m.visible)return
 m.position.copy(p);m.quaternion.setFromUnitVectors(Z,n);m.scale.setScalar(r/.746)
 const u=m.material.uniforms;u.clock.value=t;u.fade.value=a;u.tint.value.setHex(col)
 }
}
function gate(parent){
 const g=new T.Group();parent.add(g)
 const hoops=Array.from({length:3},()=>sigil(g))
 const stars=Array.from({length:9},()=>[mesh(g,pin,white),mesh(g,pin,amber),mesh(g,ball,amber)])
 const wave=Array.from({length:5},()=>mesh(g,ring,white))
 const tube=new T.Mesh(new T.CylinderGeometry(1,1,1,64,1,true),new T.ShaderMaterial({
 uniforms:{clock:{value:0},amount:{value:0},tone:{value:new T.Color(cyan)}},
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`varying vec2 tex; varying vec3 n;void main(){tex=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 tex;varying vec3 n;uniform float clock,amount;uniform vec3 tone;
 void main(){
 float a=tex.x*6.2831853,k=tex.y;
 float band=pow(abs(n.z),11.);
 float streak=pow(.5+.5*cos(36.*a+sin(7.*a+1.7*k-clock)),8.);
 float flow=.66+.34*cos(18.*k-34.*clock+sin(9.*a));
 float opacity=(.23+.48*band+.41*streak)*flow*(smoothstep(0.,.23,k)*(1.-smoothstep(.78,1.,k)));
 gl_FragColor=vec4(tone+band*.83,opacity*amount);
 }`}))
 g.add(tube);tube.rotation.x=Math.PI/2;tube.renderOrder=7
 const beam=new T.Mesh(new T.CylinderGeometry(1,1,1,48,1,true),new T.ShaderMaterial({
 uniforms:{pulse:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`varying float depth;varying vec3 n;void main(){depth=uv.y;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying float depth;varying vec3 n;uniform float pulse;void main(){float x=pow(abs(normalize(n).z),3.);float glow=(.38+.62*x)*pulse*smoothstep(0.,.23,depth)*(1.-smoothstep(.86,1.,depth));gl_FragColor=vec4(.48+x*.7,1.,1.,glow);}`}))
 beam.rotation.x=Math.PI/2;beam.renderOrder=7;g.add(beam)

 const trails=Array.from({length:84},(_,i)=>mesh(g,pin,i%4?cyan:white))
 return (x,re)=>{
 g.visible=x>=0&&x<2.97
 if(!g.visible)return
 const at=V(0,5.06,0),power=H(x,1.19,1.56,1.63,2.14)
 const tint=re?purple:cyan
 hoops.forEach((hoop,i)=>{
 const f=S(.11+.15*i,1.28+.08*i,x),a=H(x,.07+i*.13,.51+i*.11,1.85+i*.09,2.54+i*.08)
 const p=at.clone().add(V(0,0,-12+f*(8+i*3.75)+4*S(1.7,2.49,x)))
 const r=4.02*(.25+.75*S(0,.56,f))*(1+.32*S(1.73,2.36,x))
 hoop(p,r,re?(i===1? a:0):a,x*(i%2?-1:1)*.56,tint)
 })
 stars.forEach(([a,b,c],i)=>{
 const f=S(.06+i*.047,1.12+i*.035,x),p=at.clone().add(radial(i*2.4+x*3,(1-f)*7.9,-10+i*1.56))
 const opacity=re?0:H(x,.02+i*.05,.46+i*.055,1.31,1.61)
 draw(a,p,.5,opacity);draw(b,p,.57,opacity);draw(c,p,.33,opacity)
 a.scale.x*=.29;b.scale.y*=.29
 })
 const z=-12+20*S(1.23,1.66,x)
 tube.visible=power>.001
 tube.position.copy(at).add(V(0,0,(z-12)*.5))
 tube.scale.set(3.8,Math.max(.001,z+12),3.8)
 beam.visible=!re&&power>0;beam.position.copy(tube.position);beam.scale.set(1.9,tube.scale.y,1.9)
 beam.material.uniforms.pulse.value=1.82*H(x,1.25,1.52,1.62,1.92)
 tube.material.uniforms.amount.value=power*(re?.58:1.62)
 tube.material.uniforms.clock.value=x;tube.material.uniforms.tone.value.setHex(tint)
 trails.forEach((o,i)=>{
 const u=(i*.618+x*.86)%1,theta=i*2.399+x*.3
 const p=at.clone().add(radial(theta,(1.7+2.3*(i%7)/7)*(1+.63*S(1.73,2.54,x)),-12+u*22))
 o.material.color.setHex(i%4?tint:white)
 draw(o,p,.032+.027*(i%5)/5,H(x,.84,1.48,2.11,2.68)*Math.sin(u*Math.PI))
 o.scale.z*=22+16*(i%7)/7
 })
 wave.forEach((o,i)=>{
 const a=S(1.66+i*.052,2.44+i*.1,x)
 draw(o,at.clone().add(V(0,0,3+a*3)),1+a*(5+i*.45),Math.sin(Math.PI*a)*.8)
 })
 }
}
function collapse(meshes){
 const cut={value:0},color={value:new T.Color(amber)},style={value:0}
 for(const mat of new Set(meshes.map(m=>m.material))){
 mat.onBeforeCompile=s=>{
 Object.assign(s.uniforms,{cut901:cut,color901:color,mode901:style})
 s.vertexShader='varying vec3 rest901;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrest901=position;')
 s.fragmentShader='varying vec3 rest901; uniform float cut901,mode901; uniform vec3 color901;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 if(cut901>0.){
 vec3 v=rest901;
 vec3 cell=floor(v*3.+sin(v.yzx*4.));
 float noise=fract(sin(dot(cell,vec3(27.1,39.2,13.5)))*4375.3);
 float u=mode901<.5 ? .38*noise+.62*(1.-clamp(length((v-vec3(0.,5.4,0.))*vec3(.87,1.,.57))/9.,0.,1.)) :
 mode901<1.5 ? (v.y*.088+.12*noise) : (.85-.058*length(v-vec3(0.,6.,.45))+.13*noise);
 if(u<cut901)discard;
 outgoingLight=mix(outgoingLight,3.0*color901,(1.-smoothstep(.0,.073,u-cut901))*smoothstep(0.,.04,cut901));
 }
 #include <opaque_fragment>`)
 }
 mat.customProgramCacheKey=()=> '901v1'
 mat.needsUpdate=true
 }
 return (amount,kind)=>{cut.value=amount;style.value=kind;color.value.setHex(kind===0?amber:kind===1?purple:cyan)}
}
export function layers(mount,meshes,bones){
 const g=new T.Group();mount.add(g)
 const entry=gate(g),dissolve=collapse(meshes)
 const flare=sigil(g),halo=sigil(g),struck=sigil(g)
 const ribbons=Array.from({length:9},(_,i)=>mesh(g,ring,i%2?red:amber))
 const seal=Array.from({length:58},(_,i)=>mesh(g,pin,i%4?amber:purple))
 const core=Array.from({length:3},(_,i)=>mesh(g,ball,[white,amber,red][i]))
 const flash=Array.from({length:28},(_,i)=>mesh(g,pin,i%2?white:amber))
 const iris=Array.from({length:6},(_,i)=>mesh(g,ring,i%2?purple:0xeee0ff))
 const shards=new T.InstancedMesh(pin,new T.MeshBasicMaterial({vertexColors:false,transparent:true,depthWrite:false}),370)
 shards.frustumCulled=false;shards.renderOrder=6;g.add(shards)
 const pool=meshes.flatMap(m=>Array.from({length:Math.ceil(Math.sqrt(m.geometry.attributes.position.count))},()=>m))
 const bits=Array.from({length:shards.count},(_,i)=>{
 const m=pool[Math.floor((i*.61803399%1)*pool.length)]
 const id=Math.floor(m.geometry.attributes.position.count*(i*.41421%1))
 const p=V().fromBufferAttribute(m.geometry.attributes.position,id)
 const d=V(p.x,p.y-5.4,.57*p.z)
 const delay=.55*(1-Math.min(1,d.length()/9))+.15*(i*.661%1)
 const dir=d.normalize().add(V(Math.sin(i*14),Math.cos(i*13),Math.sin(i*8)).multiplyScalar(.53)).normalize()
 shards.setColorAt(i,new T.Color([red,0x9b202b,0x52132a,amber,0xffce60,0xff5546][i%6]))
 return {m,id,delay,dir}
 })
 const scratch=new T.Object3D()
 const local=(b)=>mount.worldToLocal(bones[b].getWorldPosition(V()))
 return (pose,on)=>{
 const {summon,skill,back,away,death,hit,side}=pose
 g.visible=on
 if(!on){dissolve(0,0);return}
 const returning=back>-.94&&back<1.8
 const x=returning?1.38+back*1.16:summon
 entry(x,returning)
 if(death>0)dissolve(S(1.39,2.41,death),0)
 else if(back>=0)dissolve(1-S(0,.46,back),1)
 else if(away>=0)dissolve(S(.03,.67,away),1)
 else if(summon>=0)dissolve(1-S(1.36,2.18,summon),2)
 else dissolve(0,0)
 const chest=local('Chest').lerp(local('Neck'),.51).add(V(0,0,.85))
 const build=H(skill,.13,1.2,1.25,1.64)
 chest.lerp(local('Socket.L').lerp(local('Socket.R'),.5),.94*build)
 flare(chest,1.4*build,build,skill*.8,amber)
 const nova=S(1.22,2.12,skill)
 halo(chest,1+6*nova,Math.sin(Math.PI*nova),-skill*.41,purple)

 core.forEach((o,i)=>draw(o,chest,(.31+.21*i+.22*Math.sin(4*skill)**2)*build,build*[1,.74,.49][i]))
 ribbons.forEach((o,i)=>{
 const u=S(1.23+.035*i,2.04+.064*i,skill)
 const n=V(Math.sin(i*2.4)*.45,Math.cos(i*2.4)*.45,1).normalize()
 draw(o,chest,.32+u*(6+i*.75),Math.sin(Math.PI*u)*(1-u*.76),n)
 })
 seal.forEach((o,i)=>{
 const theta=i*2.4+skill*.72,u=(skill*1.24+i*.618+150)%1
 const v=radial(theta,1,.43*Math.sin(i*4)).normalize()
 const r=S(1.24,2.24,skill)
 const p=chest.clone().addScaledVector(v,(1-u)*3.34+9*r+.4)
 draw(o,p,.046,build*Math.sin(u*Math.PI)+H(skill,1.28,1.51,1.71,2.24),v)
 o.scale.z*=4+11*r
 })
 const gateAge=back>=-.84?back+.76:away
 iris.forEach((o,i)=>{
 const u=S(i*.05,.78+i*.09,gateAge)
 draw(o,V(0,-.12+10.36*u,0),4.1*Math.sin(Math.PI*u),Math.sin(Math.PI*u)*(back<-.84?1:0.6),V(0,1,0))
 })
 const src=local('Arm'+(side>0?'.L':'.R')).add(V(side*.34,0,.5))
 const burst=S(0,.38,hit)
 struck(src, .37+burst*2.38, H(hit,0,.04,.09,.36),hit,amber,V(.63*side,.2,.85).normalize())
 flash.forEach((o,i)=>{
 const u=S(0,.38,hit),v=radial(i*2.4,1,Math.cos(i)).normalize()
 if(i===0){
 const d=V(side*.84,.31,.42).normalize()
 draw(o,src.clone().addScaledVector(d,7*(1-S(-.15,0,hit))),.16,H(hit,-.16,-.09,.012,.084),d)
 o.scale.z*=9
 }else{
 draw(o,src.clone().addScaledVector(v,2.8*u*(.51+(i%7)*.1)),.125*(1-u),H(hit,0,.027,.14,.39),v)
 o.scale.z*=5.7
 }
 })
 shards.visible=death>1.36&&death<2.98
 if(shards.visible){
 const inv=mount.matrixWorld.clone().invert(),tmp=V()
 bits.forEach(({m,id,delay,dir},i)=>{
 const t=death-1.36-delay,f=S(0,.11,t)*(1-S(.32,.95,t))
 const p=m.getVertexPosition(id,tmp).applyMatrix4(m.matrixWorld).applyMatrix4(inv)
 scratch.position.copy(p).addScaledVector(dir,Math.max(0,t)*(2.6+(i%11)*.29));scratch.position.y-=3.4*t*t
 scratch.rotation.set(i+4*t,2*i+t*7,5*i-t*5)
 scratch.scale.set(.095,.18,.32).multiplyScalar(f*(.6+(i%9)*.12))
 scratch.updateMatrix();shards.setMatrixAt(i,scratch.matrix)
 })
 shards.instanceMatrix.needsUpdate=true
 }
 return g.children.filter(x=>x.visible).length
 }
}
