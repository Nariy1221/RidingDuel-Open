import {MathUtils as M,Vector3} from 'three'
import {layout} from './procession.js'
import {styles,ranged} from './profiles.js'

function torso(o,l){
 const bits=atob(l.mask),samples=[]
 let offset=0
 for(const mesh of o.children[0].children.slice(0,o.actor.parts.length)){
  const attr=mesh.geometry.attributes.position,ids=[]
  for(let i=0;i<attr.count;i++,offset++)if(bits.charCodeAt(offset>>3)>>(offset&7)&1)ids.push(i)
  if(ids.length)samples.push({mesh,attr,ids})
 }
 const point=new Vector3()
 return ()=>{
  const center=new Vector3()
  let count=0
  o.updateWorldMatrix(true,true)
  for(const {mesh,attr,ids} of samples)for(const i of ids){
   center.add(point.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld));count++
  }
  return count?center.divideScalar(count):o.position.clone()
 }
}

export function updateCrossing(s,course,lines,dt,aperture){
 s.ravine70=course?.courseNumber===6
 s.pipe70=s.ravine70||course?.courseNumber===2
 const d=s.strike
 s.duelWindow70=0
 if(d&&s.action>=0&&s.escort70&&lines){
  let from,to
  for(const [o] of lines){
   const key=o.userData.p*10+o.userData.i
   if(key===s.action)from=o
   if(key===s.target)to=o
  }
  const high=o=>!!o&&(lines.get(o).air||lines.get(o).big)
  const elevated=high(from)||high(to)
  const cover=elevated&&(s.wiiHeight>0&&s.wiiHeight<11.8||[from,to].some(o=>o?.slot70?.rise>.05))
  d.under=M.damp(d.under??Number(cover),Number(cover),7,dt)
  const age=s.attackTime-d.impact,end=d.returnTime??1
  const mix=M.smoothstep(s.attackTime,0,Math.min(.52,d.impact))*(1-M.smoothstep(age,Math.max(.08,end-.48),end))
  if(d.under>.005)s.duelWindow70=mix*d.under
  d.cross70=!!from&&high(from)!==high(to)&&!!s.duelWindow70
  if(d.cross70&&high(to)&&d.exchange?.shield&&!ranged.has(styles[from.actor.code])&&!d.guardAnchor70){
   const l=layout(to)
   d.guardRadius70=l.target*1.54
   if(typeof l.mask==='string'&&l.mask.length<=16384&&/^[A-Za-z0-9+/]+={0,2}$/.test(l.mask)&&l.mask.length%4===0)d.guardAnchor70=torso(to,l)
  }
 }
 aperture.set(course?.model70,s.duelWindow70)
}
