import {MathUtils as M} from 'three'
const S=(a,b,x)=>M.smoothstep(x,a,b)
const pulse=(a,b,c,d,u)=>S(a,b,u)*(1-S(c,d,u))
// All clocks advance inside existing animation beats. No callback or additional input delay.
export function gearbox(){
 let speed,rate,load,steer,bank,lag,phase,cue,clock
 function reset(i=0){
  speed=cue=undefined
  rate=load=steer=bank=lag=clock=0
  phase=i*.93
 }
 reset()
 function step(dt,input,event){
  const v=Math.max(0,input.speed),a=dt>0?M.clamp((v-(speed??v))/dt/85,-1,1):0
  if(event)cue=event
  speed=v
  rate=M.damp(rate,S(16,245,v),6,dt)
  load=M.damp(load,a,9,dt)
  steer=M.damp(steer,M.clamp(input.steer+Math.tanh(input.bend*135),-1,1),13,dt)
  bank=M.damp(bank,steer,7,dt)
  lag=M.damp(lag,bank,4,dt)
  phase=(phase+dt*(2.5+rate*3.9))%(2*Math.PI)
  clock+=dt
 }
 function read(u,clip,guard){
  const now=performance.now()/1000
  const age=now-(cue?.start??Infinity),end=now-(cue?.end??Infinity),draw=now-(cue?.draw??Infinity)
  const active=clip==null
  const lift=active?S(0,.22,age)*(1-S(0,.24,end)):0
  const quick=cue?.quick?lift:0
  const pulseDraw=active&&!cue?.denied?pulse(0,.19,.38,.86,draw):0
  const attacking=clip==='Attack',fall=clip==='Death',mat=clip==='Material'
  const summon=clip==='Summon'?M.clamp(u,0,1):1
  const spring=pulse(.39,.58,.62,.93,summon)
  const coil=attacking?pulse(.09,.37,.5,.66,u):0
  const drive=attacking?pulse(.49,.674,.69,.845,u):0
  const hit=clip==='Hit'?pulse(.11,.24,.27,.68,u):0
  const wreck=fall?S(0,.54,u):0
  const recoil=attacking?pulse(.68,.76,.8,.98,u):0
  const transfer=mat?S(0,.47,u):0
  const brace=guard*(1-drive)
  const cruise=(1-coil*.45-drive)*(1-guard*.65)*(1-wreck)*(1-hit)*S(.05,.95,summon)
  return {phase,clock,rate:rate*cruise,load:load*cruise,steer:steer*cruise,bank:bank*cruise,
   lag:lag*cruise,spin:Math.sin(phase),spring,summon,coil,drive,hit,wreck,recoil,transfer,brace,
   quick,pulseDraw,focus:lift-quick,flare:Math.max(pulseDraw,transfer,drive,quick*.5)}
 }
 return {step,reset,read}
}
