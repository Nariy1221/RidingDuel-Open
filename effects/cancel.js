import * as T from 'three'
const V=(...a)=>new T.Vector3(...a),S=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
export function cancelPaint({offset,ray,draw,curve,ring,tri,star,hash,tau},actor,type,age){
 const time=age+(type==='rayStop'?1.22:type==='brake'?.94:type==='unlock'?3.73:type==='lock'?.86:.52)
 const p=actor.point,R=Math.max(1.15,actor.d.y*.5,actor.d.x*.28),cold=0x87d9ff,white=0xf3faff
 const polar=(q,r,b,scale=1)=>offset(q,r*Math.cos(b),r*Math.sin(b)*scale)
 function fragments(origin,rad,d,col,n=46,flat=1){
  if(d<0||d>1)return
  for(let j=0;j<n;j++){
   const angle=2.4*j,spin=angle+6*d*hash(j),u=S(0,.72,d)
   const q=polar(origin,rad*(.28+.58*hash(j+7)+u*(.3+hash(j+1))),angle,flat)
   q.y-=d*d*1.67
   const w=rad*(.038+hash(j+3)*.112)*(1-.61*u),a=S(0,.12,d)*(1-S(.25,.97,d))
   tri(q,polar(q,w,spin+1.2),polar(q,w*2,spin),j%5?col:white,a,.65*a,.12*a)
   if(j%4===0)star(q,w,white,a*.61)
  }
 }
 function sigil(o,r,col,d,fade,style){
  const crack=S(-.03,.24,d),u=S(.14,.71,d),a=fade*(1-S(.17,.69,d))
  if(a>.001)for(let j=0;j<12;j++){
   const b=j*tau/12,rot=b+Math.min(0,d)*.55,split=u*hash(j)*r*.44
   const q=polar(o,split,b)
   for(const z of [1,.88,.57])ring(q,r*z,col,a*(z===1?1:.66),1,rot,.078,.014*r)
   const v=polar(q,r*.73,rot+.235)
   if(style==='glyph'){
    for(const side of [-1,1])draw(v,polar(q,r*.84,rot+.235+side*.095),r*.012,col,a)
    draw(polar(q,r*.54,rot),polar(q,r*.54,rot+tau/4),r*.009,col,a*.65)
   }
   if(j%2===0&&crack>0)curve(x=>polar(q,r*x*crack,rot+.23*hash(j+Math.floor(x*7))),10,r*.009,white,a)
  }
  fragments(o,r,d-.11,col,68)
 }
 if(type==='no'||type==='lock'||type==='unlock'){
  const lock=type!=='no',strength=lock?S(.86,1.26,time)*(1-S(3.73,4.22,time)):0
  if(type!=='unlock'){
   const v=1-S(.04,.47,age)
   for(let i=0;i<4;i++)ring(p,R*(.52+v*.55),cold,v,.72,i*tau/4-age*3,.178,.048)
   fragments(p,R,age,cold)
  }
  if(lock){
   const o=offset(p,0,-Math.min(1.45,actor.d.y*.32),1)
   ring(o,.31,0xcacde9,strength,.98,0,1,.028)
   draw(offset(o,-.18,0),offset(o,.18,0),.037,white,strength)
  }
 }
 if(['magic','trap','spellOff','trapOff'].includes(type)){
  const spell=type==='magic'||type==='spellOff',d=type.endsWith('Off')?age:-1
  const off=0
  const o=offset(p,off,0,.86)
  sigil(o,(1.32)*(.44+.56*S(0,.56,time)),spell?0x37ffac:0xff489e,d,d===-1?S(0,.3,age)*(1-S(.8,1.05,age)):S(0,.3,time),'glyph')
 }
 if(type==='rayStart'||type==='rayStop'){
  const start=offset(p,1.1,.28,1),end=actor.end.clone().lerp(start,.36),u=S(.42,1.22,time),d=time-1.22
  star(start,1.12*S(0,.5,time)*(1-S(0,.27,d)),cold,1)
  for(let i=0;i<36;i++){
   const x=i/36,y=(i+1)/36,fade=S(0,.35,d+hash(i)*.13),q=start.clone().lerp(end,x*u)
   q.y+=fade*(hash(i+3)-.5)*2
   const b=q.clone().addScaledVector(end.clone().sub(start),(y-x)*u*(1-.64*fade))
   draw(q,b,.13,cold,1-fade);ray(q,b,.047,white,1-fade)
  }
  fragments(end,1.24,d,cold)
 }
 if(type==='rush'||type==='brake'){
  const u=S(.28,.94,time)*(1-S(1.16,1.49,time))
  for(let j=0;j<9;j++){
   const q=offset(p,-.39,hash(j+3)*1.52-.76)
   ray(q,offset(q,-2.93*hash(j+1)*u,0),.033,0xffd173,u,0)
  }
  if(type==='brake')fragments(p,1.65,age,0xffca69)
 }
 if(['gate','gateOff','column','columnOff'].includes(type)){
  const d=age,v=S(0,.42,time),col=type.startsWith('gate')?0xffce68:0x89ffec
  sigil(offset(p,0,0,-.7),R*1.24*v,col,d,type.startsWith('column')?v*.48:v,'gate')
  if(type.startsWith('column')){
   for(let j=0;j<26;j++){
    const b=j*tau/26,q=polar(p,R*.79*v,b)
    const gap=S(.05,.67,d)*(1+hash(j)*12)
    for(const z of [1,-1])ray(q.clone().add(V(0,0,z*gap)),q.clone().add(V(0,0,z*(z>0?48:85))),.19,col,.205*v*(1-S(.1,.61,d)),0)
   }
  }
 }
}
