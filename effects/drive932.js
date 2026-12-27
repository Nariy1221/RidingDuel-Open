import {MathUtils as M} from 'three'
const S=(a,b,t)=>M.smoothstep(t,a,b)
const arc=(a,b,c,d,t)=>S(a,b,t)*(1-S(c,d,t))
export function drive932(){
 let v,last,load,turn,roll,lag,phase,clock,cue,offset
 function reset(slot=0){
  v=load=turn=roll=lag=clock=0;cue=last=null
  offset=slot*2.399;phase=.24+offset
 }
 reset()
 function step(dt,input,event){
  if(event)cue=event
  const speed=input.speed??0
  const accel=dt>0?M.clamp((speed-(last??speed))/(95*dt),-1,1):0
  last=speed
  v=M.damp(v,S(18,241,speed),4.5,dt)
  load=M.damp(load,accel,8,dt)
  turn=M.damp(turn,M.clamp((input.steer||0)*.62+Math.tanh((input.bend||0)*127),-1,1),12,dt)
  roll=M.damp(roll,turn,6.2,dt)
  lag=M.damp(lag,roll,3.3,dt)
  phase+=dt*(3.63+.37*v+1.93*Math.max(0,load)+.31*Math.abs(roll))
  clock+=dt
 }
 function sample(u,clip,guard){
  const now=performance.now()/1000
  const act=clip==='Attack',enter=clip==='Summon'?M.clamp(u/.90,0,1):1
  const free=clip==null||clip==='Summon'
  const ready=free&&cue?S(0,.37,now-cue.start)*(1-S(0,.46,now-(cue.end??Infinity))):0
  const cast=free&&!cue?.denied?arc(0,.13,.22,.82,now-(cue?.fire??Infinity)):0
  const deny=free&&cue?.denied?arc(0,.08,.11,.48,now-(cue.end??Infinity)):0
  const fold=1-S(.06,.59,enter),spread=arc(.15,.56,.62,1,enter)
  const coil=act?arc(.02,.315,.415,.535,u):0
  const drive=act?arc(.412,.54,.566,.717,u):0
  const snap=act?arc(.553,.661,.716,.99,u):0
  const hit=clip==='Hit'?arc(.11,.251,.29,.75,u):deny*.53
  const fall=clip==='Death'?S(.01,.59,u):0
  const pay=clip==='Material'?S(0,.54,u):0
  const freeWing=(1-.91*guard)*(1-fold)*(1-.78*spread)*(1-.69*ready)*(1-.88*cast)*(1-.78*hit)*(1-fall)*(1-pay)*(1-.92*drive)*(1-.66*coil)
  const drift=freeWing*(1-.64*snap)
  const glide=S(.46,.95,v)*(1-S(.03,.51,Math.abs(load)))*(.5+.5*Math.sin(clock*1.8+offset))
  const beat=freeWing*(1-.81*glide)
  const wing=(d)=>beat*(Math.sin(phase-d)+.17*Math.sin(2*(phase-d)-.48))
  return {phase,v:v*drift,load:load*drift,turn:turn*drift,roll:roll*drift,lag:lag*drift,wing,glide:glide*drift,
   wave:d=>drift*Math.sin(phase*.63-d),breath:drift*Math.sin(clock*2.48+offset),
   fold,spread,coil,drive,snap,hit,fall,pay,guard,ready,cast,enter}
 }
 return {step,reset,sample}
}
