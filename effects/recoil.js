import {stagePoint} from '../client/viewport.js'
import * as T from 'three'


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
const vec=(...v)=>new T.Vector3(...v)
