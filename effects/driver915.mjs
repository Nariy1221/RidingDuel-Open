// Normalized phase is caller-owned. Preserve it across speed changes.
export const hooks={body:'Chest',head:'Head',left:'Left Hand',right:'Right Hand',footL:'Left Foot',footR:'Right Foot'}
export function seconds(clip,kph=150){
 const u=Math.min(1,Math.max(0,(kph-40)/220))
 return clip==='Run'?1.04-.52*u*u*(3-2*u):clip==='Idle'?3.25:2
}
export function sample(clip,phase){
 const loop=['Idle','Run'].includes(clip)
 const frame=clip==='Rest'?0:loop?((phase%1+1)%1)*60:Math.max(0,Math.min(1,phase))*59
 const i=Math.floor(frame)
 return [i,clip==='Rest'?0:loop?(i+1)%60:Math.min(59,i+1),frame-i]
}
