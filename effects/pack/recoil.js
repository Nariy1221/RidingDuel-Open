import {stagePoint} from '../../client/viewport.js'
import * as T from 'three'
import rig from './rider-joints.json'

const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const wave=(t,a,b,c)=>smooth(t,a,b)*(1-smooth(t,b,c))

export function reaction(h){
 if(!h)return null
 const t=h.age,force=h.force,dir=h.side
 if(t>=1.48)return null
 // Ordinary damage leans once. Keep the loss-of-control sequence for falls.
 if(h.kind){
  const hit=force*wave(t,0,.15,.84)
  return {force,dir,dx:dir*force*.52*wave(t,.02,.27,1.04),dz:force*.94*wave(t,.025,.31,1.09),
   roll:-dir*.28*hit,yaw:dir*.15*hit,pitch:.036*hit,back:.76*hit,
   tuck:force*.64*wave(t,.13,.32,.84),bend:dir*hit*.61,neck:hit*.56}
 }
 const kick=wave(t,0,.14,.44),returning=wave(t,.14,.46,.91),settle=wave(t,.52,.79,1.19)
 const lean=kick-.63*returning+.23*settle
 const slide=wave(t,.02,.36,1.32)
 return {
  force,dir,
  dx:dir*force*(1.02*slide-.11*settle),dz:force*wave(t,.025,.41,1.32)*1.46,
  roll:-dir*force*lean*.51,yaw:dir*force*(.34*kick-.24*returning+.07*settle),
  pitch:force*(.043*kick-.024*returning),
  back:force*wave(t,.025,.19,.43),
  tuck:force*(wave(t,.17,.37,.78)+.19*wave(t,.6,.76,1.1)),
  bend:dir*force*(wave(t,.045,.24,.52)-.56*wave(t,.24,.51,.96)),
  neck:force*(wave(t,.06,.235,.52)-.68*wave(t,.24,.48,.87))
 }
}
const vec=(...v)=>new T.Vector3(...v)
const rot=(x,y,z)=>new T.Matrix4().makeRotationFromEuler(new T.Euler(x,y,z))
function around(center,r,to=center){
 return new T.Matrix4().makeTranslation(...to.toArray()).multiply(r).multiply(new T.Matrix4().makeTranslation(...center.clone().negate().toArray()))
}
function align(a,b,d,e){
 const q=new T.Quaternion().setFromUnitVectors(b.clone().sub(a).normalize(),e.clone().sub(d).normalize())
 return around(a,new T.Matrix4().makeRotationFromQuaternion(q),d)
}
// The rig positions and frame-zero matrices share model space (+Z forward).
// Keep both grips fixed, solve elbows at the original segment lengths.
export function recoilRig(index){
 const raw=rig[index],p={}
 for(const [name,[,x,y,z]] of Object.entries(raw))p[name]=vec(x,y,z)
 return (mats,r)=>{
  if(!r||!(r.back||r.tuck||r.bend||r.neck))return mats
  const result=mats.slice()
  const set=(key,m)=>{
   const j=raw[key][0],base=new T.Matrix4().set(...mats[j].flat(),0,0,0,1)
   const e=base.premultiply(m).elements
   result[j]=[0,1,2].map(i=>[e[i],e[4+i],e[8+i],e[12+i]])
  }
  const pitch=index ? .435*r.back-.065*r.tuck : -.14*r.back+.32*r.tuck
  const sides=['L','R']
  function torso(f){
   const low=around(p.Lumbar1,rot(pitch*.62*f,-.1*r.bend*f,.245*r.bend*f))
   const chest=low.clone().multiply(around(p.Lumbar2,rot(pitch*.38*f,-.14*r.bend*f,.20*r.bend*f)))
   return [low,chest]
  }
  function reachable(m){
   return sides.every(s=>{
    const a=p[s+'Bicep'],b=p[s+'Forearm'],c=p[s+'Hand']
    return a.clone().applyMatrix4(m).distanceTo(c)<a.distanceTo(b)+b.distanceTo(c)-.002
   })
  }
  let [low,chest]=torso(1)
  if(!reachable(chest)){
   let lo=0,hi=1
   for(let i=0;i<10;i++){
    const mid=(lo+hi)/2
    if(reachable(torso(mid)[1]))lo=mid;else hi=mid
   }
   ;[low,chest]=torso(lo)
  }
  set('Lumbar1',low);set('Lumbar2',chest)
  const head=chest.clone().multiply(around(p.Neck,rot((index ? .24 : -.22)*r.neck,-.15*r.bend,.16*r.bend)))
  for(const k of ['Head','Neck','Visor'])set(k,head)
  for(const s of sides){
   set(s+'Shoulder',chest)
   const a=p[s+'Bicep'],b=p[s+'Forearm'],c=p[s+'Hand'],start=a.clone().applyMatrix4(chest)
   const ab=a.distanceTo(b),bc=b.distanceTo(c),len=start.distanceTo(c)
   const axis=c.clone().sub(start).normalize(),along=(ab*ab-bc*bc+len*len)/(2*len)
   const pole=b.clone().sub(start)
   pole.addScaledVector(axis,-axis.dot(pole)).normalize()
   const elbow=start.clone().addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,ab*ab-along*along)))
   set(s+'Bicep',align(a,b,start,elbow));set(s+'Forearm',align(b,c,elbow,c))
  }
  return result
 }
}
const seed=n=>Math.abs(Math.sin(n*72.03+5.83)*1471)%1
export function damageOverlay(g,cam,b,h,index){
 if(!h)return
 const t=h.age,f=h.force
 if(t>1.45)return
 const screen=(x,y,z)=>{
  const p=vec(x,y,z).applyMatrix4(b.matrixWorld).project(cam)
  const pt=stagePoint(p)
  return [pt.x,pt.y]
 }
 const [cx,cy]=screen(0,1.25,0)
 g.save()
 g.globalCompositeOperation='lighter'
 if(h.kind==='direct'){
  const flash=1-smooth(t,.01,.36)
  const grad=g.createRadialGradient(cx,cy,0,cx,cy,185*f)
  grad.addColorStop(0,'#fffcc6');grad.addColorStop(.26,'#ff754277');grad.addColorStop(1,'#ff300000')
  g.fillStyle=grad;g.globalAlpha=.65*flash;g.fillRect(cx-240,cy-240,480,480)
 }
 if(h.kind!=='effect'){
  // Short, road-relative tyre sparks with gravity and independent ignition times.
  for(let j=0;j<72*f;j++){
   const a=t-.065-.49*seed(j)
   if(a<=0||a>.37)continue
   const sx=h.side*(seed(j+33)-.63)*5,sz=7+seed(j+15)*6
   const sample=u=>screen(sx*u,Math.max(.06,.13+u*(1.2+seed(j+7)*3.3)-11*u*u),.77+sz*u)
   g.globalAlpha=(1-a/.37)*Math.min(1,f*1.6)
   g.strokeStyle=j%3?'#ff8b2d':'#fff9bc';g.lineWidth=1.5+seed(j+1)*2
   g.beginPath();g.moveTo(...sample(a));g.lineTo(...sample(Math.max(0,a-.031)));g.stroke()
  }
 }
 const fade=smooth(t,.02,.17)*(1-smooth(t,.93,1.39))
 g.globalCompositeOperation='source-over'
 g.globalAlpha=fade
 const [u,v]=screen(0,2.14,0)
 g.translate(T.MathUtils.clamp(u+(index?1:-1)*(cam.fov<40?192:95),142,1458),T.MathUtils.clamp(v-50*smooth(t,.1,1.34),223,828))
 const k=.85+.34*wave(t,.01,.17,.35)+.17*f
 g.scale(k,k);g.transform(1,0,-.13,1,0,0)
 g.textAlign='center';g.font='900 46px Arial';g.lineJoin='round'
 const text='−'+h.amount
 g.lineWidth=9;g.strokeStyle='#271223';g.strokeText(text,0,0)
 g.fillStyle=h.kind==='effect'?'#e3b2ff':'#ffce85';g.fillText(text,0,0)
 g.font='bold 17px Microsoft YaHei'
 const name={direct:'直接攻击',battle:'战斗伤害',effect:'效果伤害'}[h.kind]
 g.lineWidth=5;g.strokeText(name,0,25);g.fillStyle='white';g.fillText(name,0,25)
 g.restore()
}
