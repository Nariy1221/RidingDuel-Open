import {MathUtils as M} from 'three'
const S=(a,b,t)=>M.smoothstep(t,a,b)
const pulse=(a,b,c,d,t)=>S(a,b,t)*(1-S(c,d,t))
// Each instance owns its rhythm. No timers, audio triggers or global clip state.
export function rhythm(soul){
 let cue,phase,rate,load,steer,lean,drag,previous,tempo
 function reset(slot=0){
  cue=null;previous=null
  phase=slot*2.399+(soul?.43:1.64)
  tempo=(soul?2.7:3.54)*(1+.038*Math.sin(slot*4.13))
  rate=load=steer=lean=drag=0
 }
 reset()
 function step(dt,input,event){
  if(event)cue=event
  const v=input.speed
  const a=dt>0?M.clamp((v-(previous??v))/dt/85,-1,1):0
  previous=v
  rate=M.damp(rate,S(24,246,v),5.6,dt)
  load=M.damp(load,a,7,dt)
  steer=M.damp(steer,M.clamp(input.steer+Math.tanh(input.bend*128),-1,1),12,dt)
  lean=M.damp(lean,steer,6.5,dt)
  drag=M.damp(drag,lean,4,dt)
  phase+=dt*tempo*(1+.42*rate)
 }
 function read(u,clip,guard){
  const now=performance.now()/1000,age=now-(cue?.start??Infinity),fire=now-(cue?.fire??Infinity),stop=now-(cue?.end??Infinity)
  const attack=clip==='Attack',hit=clip==='Hit',die=clip==='Death',pay=clip==='Material'
  const free=clip==null,enter=clip==='Summon'?u:1
  const open=pulse(.11,.51,.55,1,enter),close=1-S(0,.49,enter)
  const charge=free?S(0,soul?.34:.22,age)*(1-S(0,.36,stop)):0
  const release=free&&!cue?.denied?pulse(0,.105,.19,.71,fire):0
  const deny=free&&cue?.denied?pulse(0,.08,.13,.49,stop):0
  const coil=attack?pulse(.055,.37,.49,.675,u):0
  const strike=attack?pulse(soul?.54:.49,.678,.697,.88,u):0
  const snap=attack?pulse(.69,.75,.77,.97,u):0
  const recoil=hit?pulse(.11,.242,.29,.71,u):0
  const fall=die?S(.01,.52,u):0,transfer=pay?S(0,.51,u):0
  const w=(1-strike)*(1-.65*coil)*(1-.69*guard)*(1-fall)*(1-transfer)*(1-recoil)*(1-close)
  return {rate:rate*w,load:load*w,steer:steer*w,lean:lean*w,drag:drag*w,phase,
   breath:w*Math.sin(phase),sway:w*Math.sin(.51*phase+.8),lag:w*Math.sin(phase-1.18),
   charge,release,deny,coil,strike,snap,recoil,fall,transfer,open,close,enter,guard,
   echo:cue?.count===2?-1:1,energy:Math.max(open,release,transfer,strike*.64)}
 }
 return {reset,step,read}
}
