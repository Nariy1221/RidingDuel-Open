export function speedBuild(src){
 const lens=src.match(/riderView\(cam,me,state(?:,(?:wii|null),curve)?\)/)?.[0]
 const start=src.indexOf(' const windFade='),end=src.indexOf(' if(scenery&&!state.closeup)theme.draw',start)
 if(!lens||start<0||end<start||!['scene.add(me,foe);','const f=state.fall',lens].every(s=>src.includes(s)))throw Error('Unexpected road source')
 const districtRead=src.includes('let district=null')?
  'if(wii.enabled)return {...v,model:wii.model70};if(district){const root=district.stageRoot??scene.children.find(o=>o.isGroup&&o.children.some(c=>c.material?.uniforms?.travel&&c.geometry?.attributes.tint));return {...v,root}}':''
 const sensor='export function roadsideView(){const v={track:activeTrack,m:dist,speed,x:offset};'+districtRead+'return {...v,classic:scenery?null:batches}};'
 const placement='if(wii.enabled)wii.place(b,x,z)'
 if(districtRead&&!src.includes(placement))throw Error('Unknown bike placement')
 return sensor+"import {visualLane} from '../effects/visual-rail.js'\nimport {wakeMotion} from '../effects/wake999.js'\nimport {inkRush} from '../effects/ink985.js'\nimport {speedInk} from '../effects/speed988.js'\n"+(src.slice(0,start)+src.slice(end))
 .replace(placement,'if(wii.enabled){wii.place(b,x,z,visualLane)}')
 .replace('scene.add(me,foe);','scene.add(me,foe);const wa=wakeMotion(),wb=wakeMotion();const inkA=inkRush(scene,me,seat,wa),inkB=inkRush(scene,foe,1-seat,wb);const ownLines=speedInk(scene,me,seat,wa),otherLines=speedInk(scene,foe,1-seat,wb);')
 .replace('const f=state.fall','const f=state.fall;if(f){wa.reset();wb.reset();inkA(0,dt);inkB(0,dt);ownLines(0,dt,cam);otherLines(0,dt,cam)}')
 .replace(lens,lens+';wa.update(motion?.x??offset,stand?0:speed,dt,motion?.own?.brake,sampleCurvature(route,dist));wb.update(motion?.otherX??foeLane,stand?0:(motion?.otherV??(race?r.enemySpeed:speed)),dt,motion?.other?.brake,sampleCurvature(route,dist-delta));inkA(stand?0:speed,dt,motion?.own?.inkGas,motion?.own?.brake,motion?.own?.inkTop);inkB(stand?0:(motion?.otherV??(race?r.enemySpeed:speed)),dt,motion?.other?.inkGas,motion?.other?.brake,motion?.other?.inkTop);ownLines(stand?0:speed,dt,cam);otherLines(stand?0:(motion?.otherV??(race?r.enemySpeed:speed)),dt,cam)')
}
