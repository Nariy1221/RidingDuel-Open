import {inkTarget} from './ink-target.mjs'
import {openingInsideBonus} from './track-physics.mjs'
export const firstBend=230
export function raceStep(s,dt,gas,brake,steer,trackCtx=null){
 s.x=Math.max(-6.7,Math.min(6.7,s.x+steer*dt*6.8))
 const bonus=trackCtx?.route
  ?openingInsideBonus(trackCtx.route,s.meters,s.x,trackCtx.sprint)
  :(s.meters>85?Math.max(0,1-Math.abs(s.x+4)/3)*17:0)
 const gate=trackCtx?.sprint?.gateMeters??firstBend
 const top=(gas?221:163)+bonus-(Math.abs(s.x)>6.1?62:0)
  inkTarget.set(s,gas&&!brake?Math.min(240,top):0)
 s.speed=Math.max(0,s.speed+Math.max(-100*dt,Math.min((brake?65:top)-s.speed,dt*(gas?70:48))))
 s.speed=Math.max(0,Math.min(s.speed,240))
 s.enemySpeed=Math.min(185,s.enemySpeed+dt*53)
 s.meters+=dt*s.speed/3.6;s.enemyMeters+=dt*s.enemySpeed/3.6
 if(Math.max(s.meters,s.enemyMeters)>=gate)return s.meters>s.enemyMeters?0:1
 return -1
}
