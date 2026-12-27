import {socket} from './socket.js'
import {MathUtils as M} from 'three'
import {attach,loadNova} from './nova/runtime.js'
import {readWeights,stardust} from './stardust.js'

// Models are shared by code. Pose state belongs to one visible instance only.
export async function loadMotion(actor,capabilities){
 try{
  if(actor.code===99585850&&capabilities.nova902)actor.nova=await loadNova()
  if(actor.code===44508094&&capabilities.star905)actor.star=await readWeights(actor)
 }catch(error){console.warn('使用原生模型动作',actor.code,error.message)}
 return actor
}
export function bindMotion(o,actor){
 if(actor?.nova)attach(o,actor.nova)
 if(actor?.star){
  o.star=stardust(actor.star)
  if(o.muzzle)o.muzzle=socket(actor.star.lips.map(([part,id])=>({mesh:o.children[0].children[part],id,weight:.5})))
 }
 o.motion=o.scar??o.speeder??o.tuner936??o.nova??o.star??o.comet??o.runner??o.redFlight??o.quasar??o.junk??o.formula??o.resonator??o.dual??o.rise
}
export function flightInput(s,p,road,dynamics,o){
 const m=s.motion
 return {
  speed:(p?m?.otherV:m?.v)??(p?s.race?.enemySpeed:s.race?.speed)??0,
  bend:(road.turn||0)*.009,
  steer:M.clamp(dynamics.drift*.18+dynamics.turn*.32,-1,1),
  tight:o.slot70?.tight||0
 }
}
