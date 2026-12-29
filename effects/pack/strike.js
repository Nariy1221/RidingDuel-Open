import {stagePoint} from '../../client/viewport.js'
import {impactMs} from '../../racing/beats.mjs'
import * as T from 'three'
import joints from './joints.json'
import tiles from './attack-tiles.json'
const art={}
for(const [key,src] of Object.entries(tiles)){const img=new Image();img.src=src;art[key]=img}
const sat=t=>Math.min(1,Math.max(0,t))
const ease=t=>sat(t)**2*(3-2*sat(t))
const mix=(a,b,u)=>a+(b-a)*u
const tau=Math.PI*2
const rand=i=>Math.abs(Math.sin(i*431.733+12.17)*4573)%1
export function strike(id,blocked){
 const dragon=id===3||id===4
 const launch=dragon?1.16:.48
 return {id,dragon,blocked,launch,impact:impactMs(dragon)/1000,key:dragon?98/(joints[id].Jaw.length-1):.42}
}
export function poseTime(d,t){
 if(t<d.launch)return t/d.launch*d.key
 return mix(d.key,1,sat((t-d.launch)/(d.dragon?1.16:.98)))
}
function socket(o,id,k){
 if(o.actor)return o.localToWorld(new T.Vector3(0,o.height*.68,.21))
 const track=joints[id]?.Jaw??joints[id]?.RHand??joints[id]?.EFF_CNT
 const body=o.children[0]
 if(!track)return body.localToWorld(new T.Vector3(0,1.2,.45))
 const at=k*(track.length-1),i=Math.floor(at)
 const v=new T.Vector3(...track[i]).lerp(new T.Vector3(...track[Math.ceil(at)]),at-i)
 if(joints[id].Jaw)v.z+=3
 return body.localToWorld(v)
}
export function paintStrike(g,cam,s,cards,me,foe){
 const d=s.strike,t=s.attackTime
 if(!d||d.actorStrike||t>d.impact+.87)return
 const {dragon,id,impact,blocked,launch}=d
 const find=n=>cards.children.find(c=>10*c.userData.p+c.userData.i===n)
 const actor=find(s.action),victim=find(s.target)
 const k=poseTime(d,t)
 if(actor)d.src=socket(actor,id,k)
 if(!d.hit||!d.dest){
  const dst=victim??(s.action<10?foe:me)
  d.dest=dst.position.clone()
  d.dest.y+=victim?victim.height*victim.scale.x*.5:1.26
  if(blocked&&t>=launch&&d.src)d.dest.lerp(d.src,.22)
 }
 if(!d.src||!d.dest)return
 const screen=v=>{
  const n=v.clone().project(cam)
  const pt=stagePoint(n)
  return [pt.x,pt.y]
 }
 const [x,y]=screen(d.src),[tx,ty]=screen(d.dest)
 const dx=tx-x,dy=ty-y,L=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)
 const hot=id===4,code=hot?'RDD':'SDD'
 const color=['#ffcd46','#48ddff','#8e9bff','#44deff','#ff4d0b','#0cffe2','#ff7533'][id]??'#8ef6ee'
 const since=t-impact
 const advance=sat((t-launch)/(impact-launch))
 const power=ease((t-.07)/(launch-.07))*(1-ease((since+.02)/.34))
 const strength=ease((t-launch)/.09)*(1-ease((since-.08)/.32))
 const lift=L<170?70:0
 const along=u=>[mix(x,tx,u),mix(y,ty,u)-lift*Math.sin(Math.PI*u)]
 g.save();g.globalCompositeOperation='lighter';g.lineCap='round'
 function sprite(key,a,b,w,h=w,rot=0,alpha=1){
  const img=art[key]
  if(!img?.naturalWidth||alpha<=0||w<=0)return
  g.save();g.globalAlpha=sat(alpha);g.translate(a,b);g.rotate(rot)
  g.drawImage(img,-w/2,-h/2,w,h);g.restore()
 }
 function glow(a,b,r,c,opacity){
  if(r<=0||opacity<=0)return
  const grad=g.createRadialGradient(a,b,0,a,b,r)
  grad.addColorStop(0,c);grad.addColorStop(.35,c+'77');grad.addColorStop(1,c+'00')
  g.globalAlpha=sat(opacity);g.fillStyle=grad;g.fillRect(a-r,b-r,2*r,2*r);g.globalAlpha=1
 }
 function path(pts,c,width,alpha){
  if(alpha<=0||width<=0)return
  g.globalAlpha=sat(alpha);g.lineWidth=width;g.strokeStyle=c;g.beginPath()
  for(const p of pts)g.lineTo(...p)
  g.stroke();g.globalAlpha=1
 }
 function burst(a,b,progress,n,r,fire){
  for(let j=0;j<n;j++){
   const u=sat((progress-rand(j+3)*.18)*1.34),phi=j*2.4
   const len=(.33+rand(j)*.8)*r*(1-(1-u)**3)
   const px=a+Math.cos(phi)*len,py=b+Math.sin(phi)*len*.78+(fire?49*u*u:0)
   if(fire)sprite('fire'+((j+Math.floor(t*22))%4),px,py,52*(1-u),84*(1-u),phi+1.57,1-u)
   else sprite('cross',px,py,14+28*rand(j),23,phi,1-u)
   path([[px,py],[px-Math.cos(phi)*34*(1-u),py-Math.sin(phi)*29*(1-u)]],fire?'#ff7510':color,1+3*rand(j),1-u)
  }
 }
 if(dragon&&power>0){
  const r=power*(1+.06*Math.sin(52*t))
  glow(x,y,155*r,color,.89)
  sprite(code+'Ray',x,y,238*r,238*r,3*t)
  sprite(code+'Orb',x,y,78*r,78*r,-t,.9)
  for(let i=0;i<22;i++){
   const f=(rand(i)+t*1.75)%1,a=i*2.4+t*2,r=(1-f)*117+14
   const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.75
   sprite(hot?'fire'+((i+Math.floor(21*t))%4):'cross',px,py,hot?42:26,hot?65:26,a+1.57,Math.sin(f*Math.PI)*power)
  }
 }
 if(dragon&&strength>0){
  const tail=ease((since-.11)/.32)
  const trace=(shift=0,phase=0)=>Array.from({length:37},(_,i)=>{
   const u=mix(tail,advance,i/36),[a,b]=along(u)
   const off=shift*Math.sin(u*17-19*t+phase)*Math.sin(u*Math.PI)
   return [a-Math.sin(angle)*off,b+Math.cos(angle)*off]
  })
  if(hot){
   const pts=trace(7)
   g.globalCompositeOperation='source-over'
   for(let j=0;j<22;j++){
    const u=mix(tail,advance,j/21),[a,b]=along(u)
    glow(a,b,(24+u*55)*strength,'#8b0f13',.94)
   }
   for(let j=0;j<46;j++){
    const u=mix(tail,advance,(rand(j)+t*2.7)%1),[a,b]=along(u)
    const r=(.38+u)*strength*(91+rand(j)*62)
    sprite('fire'+((j+Math.floor(t*22))%4),a,b+Math.sin(j*4+t*18)*r*.22,r,r*1.35,angle-1.57+Math.cos(9*t+j)*.49,.95)
   }
   g.globalCompositeOperation='lighter'
   path(pts,'#ff3304',30*strength,.62);path(trace(9),'#ffae22',16*strength,1)
   path(trace(6,2),'#fff6b0',6*strength,1)
  }else{
   const pts=trace()
   for(const [w,alpha] of [[84,.11],[51,.23],[30,.62],[16,1]])path(pts,color,w*strength,alpha)
   for(let j=0;j<3;j++)path(trace(37,j*tau/3),['#2effde','#989dff','#c3fcff'][j],3.8*strength,1)
   path(pts,'#ffffff',12*strength,1)
   for(let j=0;j<22;j++){
    const u=mix(tail,advance,(rand(j)+t*1.7)%1),[a,b]=along(u)
    sprite('cross',a,b+Math.cos(j*5+t*11)*36,25,25,t+j,strength)
   }
  }
  const [a,b]=along(advance)
  glow(a,b,108*strength,color,1);sprite(code+'Orb',a,b,84*strength,84*strength,-t*5)
 }
 if(!dragon&&power>0){
  glow(x,y,68*power,color,1)
  if(advance>0&&since<.07){
   const slash=id===1||id===6,punch=id===2
   for(let j=0;j<(slash?3:1);j++){
    const trail=[]
    for(let n=0;n<=14;n++){
     const u=Math.max(0,advance-(14-n)*.027),[a,b]=along(u)
     trail.push([a,b-Math.sin(Math.PI*u)*(slash?(j-1)*52:0)])
    }
    const [a,b]=trail.at(-1)
    path(trail,color,slash?7:18,.52);path(trail,'#ffffff',slash?2:6,1)
    glow(a,b,slash?45:75,color,.94)
    sprite(punch?'punch':slash?'flash':'spark',a,b,punch?132:70,punch?132:55,t*5)
   }
  }
 }
 if(d.hit){
  const direct=s.target<0&&!blocked,q=sat(since/(direct?.58:.82)),pulse=(1-q)**(direct?3:2),size=direct?.93:dragon?1.4:1
  if(blocked){
   g.globalCompositeOperation='source-over'
   g.fillStyle='#6424ba66';g.strokeStyle='#ffaaff';g.lineWidth=3;g.globalAlpha=1-q
   for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    if(i*i+j*j>5)continue
    g.beginPath()
    for(let h=0;h<6;h++)g.lineTo(tx+35*i+23*Math.cos(h*tau/6),ty+40*j+(i%2?20:0)+23*Math.sin(h*tau/6))
    g.closePath();g.fill();g.stroke()
   }
   g.globalCompositeOperation='lighter';g.globalAlpha=1
   glow(tx,ty,156,'#cc55ff',pulse);sprite('ring',tx,ty,134+125*q,134+125*q,0,1-q)
  }else{
   if(hot){
    g.globalCompositeOperation='screen'
    for(let i=0;i<6;i++)sprite('smoke',tx+Math.cos(i*2.4)*q*126,ty-q*(77+rand(i)*99),95+q*112,120+q*104,t+i,(direct?.27:.65)*Math.sin(q*Math.PI))
    g.globalCompositeOperation='lighter'
   }
   glow(tx,ty,190*size,color,pulse)
   sprite(dragon?code+'Hit':'spark',tx,ty,164*size,164*size,t*3,pulse)
   sprite('ring',tx,ty,(68+q*264)*size,(68+q*264)*size,0,pulse*.83)
   sprite('flash',tx,ty,412*size,86,0,pulse)
   burst(tx,ty,q,dragon?42:18,140*size,hot||id===6)
  }
 }
 g.restore()
}
