// The caller has already verified the entire external generation. Match only
// its known insertion sites, before removing any old speed-line code.
function anchor(src,token,count=1){
 if(src.split(token).length!==count+1)throw Error('Unexpected road anchor: '+token)
 return src.indexOf(token)
}

export function speedBuild(src,variant='builtin'){
 const enhanced=variant!=='builtin'
 const plain=variant==='enhanced'
 const add='scene.add(me,foe)'
 const placement='if(wii.enabled)wii.place(b,x,z)'
 const lens=variant==='art'?'riderView(cam,me,state)':enhanced?'riderView(cam,me,state,wii,curve)':'riderView(cam,me,state,null,curve)'
 if(!['builtin','enhanced','art','anime'].includes(variant))throw Error('Unknown road generation')
 const init=plain?add:add+';'
 const registration=plain?/^scene\.add\(me,foe\)\r?$/m:/^scene\.add\(me,foe\);startArt\(\)/m
 if(!registration.test(src))throw Error('Unknown road initialization')
 anchor(src,'wakeMotion()',0)
 anchor(src,'let district=null',enhanced?1:0)
 anchor(src,placement,enhanced?1:0)
 anchor(src,'riderView(cam,me,state')
 anchor(src,'state.mid*.92',2)
 const start=anchor(src,' const windFade=')
 const end=anchor(src,' if(scenery&&!state.closeup)theme.draw')
 const sites=[anchor(src,add),anchor(src,'const f=state.fall'),anchor(src,'bikePose(me.pose')]
 if(enhanced)sites.push(src.indexOf(placement))
 sites.push(src.indexOf('state.mid*.92'),src.lastIndexOf('state.mid*.92'),anchor(src,lens),start,end)
 if(sites.some((at,i)=>i&&at<=sites[i-1]))throw Error('Unexpected road order')
 // The approved art-only generation has the three-argument call.
 const chase='riderView(cam,me,state,'+(enhanced?'wii':'null')+',curve,foe,cards,dt)'
 const body=src.slice(0,start)+src.slice(end)
 const districtRead=enhanced?
  'if(wii.enabled)return {...v,model:wii.model70};if(district){const root=district.stageRoot??scene.children.find(o=>o.isGroup&&o.children.some(c=>c.material?.uniforms?.travel&&c.geometry?.attributes.tint));return {...v,root}}':''
 const sensor='export function roadsideView(){const v={track:activeTrack,m:dist,speed,x:offset};'+districtRead+'return {...v,classic:scenery?null:batches}};'
 return sensor+"import {visualLane,chaseMid} from '../effects/visual-rail.js'\nimport {wakeMotion} from '../effects/wake999.js'\nimport {inkRush} from '../effects/ink985.js'\nimport {speedInk} from '../effects/speed988.js'\n"+body
 .replaceAll('state.mid*.92',enhanced?'chaseMid(state,me,foe)*.92':'state.mid*.92')
 .replace('bikePose(me.pose',enhanced?`if(wii.enabled){
   me.chasePeer=foe.position.x;foe.chasePeer=me.position.x
   me.chaseContact=foe.chaseContact=1-T.MathUtils.smoothstep(Math.abs(rearGap),4.05,5.5)
  }
  bikePose(me.pose`:'bikePose(me.pose')
 .replace(placement,'b.chaseX=b.chaseYaw=undefined;if(wii.enabled){wii.place(b,x,z,visualLane)}')
 .replace(init,'scene.add(me,foe);const wa=wakeMotion(),wb=wakeMotion();const inkA=inkRush(scene,me,seat,wa),inkB=inkRush(scene,foe,1-seat,wb);const ownLines=speedInk(scene,me,seat,wa),otherLines=speedInk(scene,foe,1-seat,wb);')
 .replace('const f=state.fall','const f=state.fall;if(f){wa.reset();wb.reset();inkA(0,dt);inkB(0,dt);ownLines(0,dt,cam);otherLines(0,dt,cam)}')
 .replace(lens,chase+';wa.update(motion?.x??offset,stand?0:speed,dt,motion?.own?.brake,sampleCurvature(route,dist));wb.update(motion?.otherX??foeLane,stand?0:(motion?.otherV??(race?r.enemySpeed:speed)),dt,motion?.other?.brake,sampleCurvature(route,dist-delta));inkA(stand?0:speed,dt,motion?.own?.inkGas,motion?.own?.brake,motion?.own?.inkTop);inkB(stand?0:(motion?.otherV??(race?r.enemySpeed:speed)),dt,motion?.other?.inkGas,motion?.other?.brake,motion?.other?.inkTop);ownLines(stand?0:speed,dt,cam);otherLines(stand?0:(motion?.otherV??(race?r.enemySpeed:speed)),dt,cam)')
}
