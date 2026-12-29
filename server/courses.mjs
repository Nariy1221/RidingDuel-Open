import {packWarning} from './startup-messages.mjs'
import {speedBuild} from './speed988.mjs'
import {readAnime} from './anime.mjs'
import {supportsArt} from './art.mjs'
import {readFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import allTracks from './course-v3.mjs'
import update from './course-update.mjs'
import manifest from './course-files.mjs'

// Accept reviewed renderers only as a coherent set. Mixing district
// generations would silently drop clearance or scene-specific props.
const earlier={
 "racing/road.js": [
  21439,
  "4abd8933e1ea27f72c81d67af38ec859cff0950a2d232ba9ca3357a2a878339c"
 ],
 "racing/duel-district.js": [
  2652,
  "2bae5967cd01902408d81630d4f1473971eeb4e2e5734cfb86e5638180e45b41"
 ],
 "racing/earth-art.js": [
  24779,
  "793681c9b4e269e8df86a7fc822286b9bf5fc5947e382d3c4b0c5cfd3a841c6a"
 ],
 "racing/condor-sky.js": [
  4103,
  "8f259e03f3f8bff54c3e6b39c5672a477fcabf55d75296dcf357ef6a99487442"
 ]
}
const previousClassic=[21889, "1d51c6b4c1339cf8dc8bd4f996fe176b2a5d7f2617b0a01afab6400cdd9427ca"]
const base=fileURLToPath(new URL('../',import.meta.url))
// Only exact reviewed browser modules, never resolve imports relative to the pack.
export function loadCourses(get,skipped,art=new Map()){
 try{
  if(!get('maps/enhanced'))return
  const scenes=new Map(),modules=new Map(),data={}
  // Keep only generations whose entire prefix matches. Shared files
  // can belong to several generations, but mixed updates cannot pass.
  let candidates=[manifest,{...manifest,...earlier},{...manifest,...earlier,'racing/road.js':previousClassic}]
  if(Object.keys(update).length)candidates.push({...manifest,...update})
  if(Object.keys(allTracks).length)candidates.push({...manifest,...allTracks})
  for(const file of Object.keys(manifest)){
   const path=get('maps/enhanced/'+file)
   if(!path)throw Error(file)
   const stat=statSync(path)
   candidates=candidates.filter(g=>g[file][0]===stat.size)
   if(!stat.isFile()||!candidates.length)throw Error(file)
   const bytes=readFileSync(path)
   const digest=createHash('sha256').update(bytes).digest('hex')
   candidates=candidates.filter(g=>g[file][0]===bytes.length&&g[file][1]===digest)
   if(!candidates.length)throw Error(file)
   if(file.endsWith('.glb'))scenes.set('/wii/'+file.replace('-','/'),bytes)
   else if(file.endsWith('.json'))data[file.slice(4,-5)]=JSON.parse(bytes.toString('utf8'))
   else if(file==='racing/scene-pipeline.js'){
    modules.set(resolve(base,file),partialIndices(bytes.toString('utf8')))
   }
   else if(file==='racing/earth-art.js'){
    modules.set(resolve(base,file),earlyRidge(bytes.toString('utf8')))
   }
   // Formation handles roof clearance and shares the actor registry across tracks.
   else if(file==='racing/wii-scene.js'){
    const course=bytes.toString('utf8')
    modules.set(resolve(base,file),course.replace('return {ready,select,update,place,widthAt:', 'return {ready,select,update,place,surface,heightAt:z=>active.path.clearance(dist-z,true),widthAt:'))
   }
   else if(file==='racing/road.js'){
    // Adapt only the already verified road, keeping both camera clocks identical.
    const line='state.duelMix=step(state.duelMix??0,state.focusDuel?1:0,dt*6)'
    const road=bytes.toString('utf8')
    if(!road.includes(line))throw Error(file)
    const adapted=road.replace(line,'state.trackMeters=dist;state.duelMix=focusMix(state,dt)')
     .replace('if(f.base==null){','if(f.base==null){crash.enter(f,state.motion);')
     .replace('tmp.multiplyMatrices(s.matrix,m)','roadInstance(state,s,m,tmp)')
     .replace('crash.render(f)','crash.render(f);cards.fallFrame(state,me,foe,t,dt)')
     .replace('ride(me,foe,t,state,dt)','crash.hurt(state.hits);ride(me,foe,t,state,dt,{xAt:curve,yawAt,turn:T.MathUtils.clamp(la.leanBend/.0019,-1,1),course:wii.enabled?wii:null})')
     .replace('=formation(scene)','=formation(scene)\nconst pass=mapPass(renderer,scene,()=>scenery?.root??batches)')
     .replaceAll('scenery.renderSky(renderer,cam)','scenery.renderSky(pass.sky,cam)')
     .replaceAll('district.sky(renderer,cam)','district.sky(pass.sky,cam)')
     .replace('const track=getTrack(id)','const track=getTrack(id);setChaseTrack(track.id)')
     .replace('wii.camera(cam,state)','followChase(cam,state,me,dt,seat);wii.camera(cam,state);riderView(cam,me,state,wii,curve)')
     .replaceAll('renderer.render(scene,cam)','pass.draw(scene,cam)')
     .replace('export function road(dt,state){','export function road(dt,state){\n pass.stats.removed=0')
    modules.set(resolve(base,file),"import {riderView,followChase,setChaseTrack} from './rider-view.js'\nimport {startArt} from './art-style.js'\nstartArt()\nimport {focusMix,roadInstance} from '../effects/escort.js'\nimport {mapPass} from './visibility.js'\n"+adapted)
   }
   else if(file!=='effects/formation.js')modules.set(resolve(base,file),bytes)
  }
  let anime
  const useArt=supportsArt(get,art)
  if(useArt){
   if(art.has("duel-district.js"))anime=readAnime(get,skipped)
   for(const [name,bytes] of art)if(name.endsWith('.js'))modules.set(resolve(base,'racing',name),bytes)
  }
  // Verify the whole generation first. The app sizes the canvas; the
  // verified scene pipeline still supplies its antialias and width budget.
  modules.delete(resolve(base,'racing/quality.js'))
  // Both verified variants must expose the same tunnel and visibility hooks.
  const roadKey=resolve(base,'racing/road.js'),sceneKey=resolve(base,'racing/wii-scene.js')
  // Use the district's own section boundaries and station units for escorts.
  // Camera and vehicle clearance retain the original short lookahead.
  const district=resolve(base,'racing/duel-district.js'),earth=resolve(base,'racing/earth-art.js')
  if(modules.has(district)&&modules.has(earth)){
   const art=modules.get(earth).toString(),source=modules.get(district).toString()
   if(art.includes('station:()=>uni.travel.value/factor')&&source.includes('function cover(a,b,h,strength){')){
    modules.set(earth,art.replace('station:()=>uni.travel.value/factor','stationScale:scale/factor,station:()=>uni.travel.value/factor'))
    modules.set(district,source.replace('function cover(a,b,h,strength){',`function cover(a,b,h,strength){
     if(strength>.54){
      const ahead=(a-s)/art.stationScale,behind=(s-b)/art.stationScale
      if(!state.escortPortal||Math.max(ahead,behind)<Math.max(state.escortPortal.ahead,state.escortPortal.behind))
       state.escortPortal={ahead,behind,height:h}
     }`))
   }
  }
  // Adapt the existing digest-verified course in memory. No new pack required.
  if(anime)modules.set(roadKey,anime.road.toString()
   .replace('riderView(cam,me,state)','riderView(cam,me,state,wii,curve)')
   .replace('*(anime?state.duelMix:1)','*state.duelMix')
   .replace('*(anime?Math.max(panelMix,state.duelMix):1)','*Math.max(panelMix,state.duelMix)'))
  // Only transform the two digest-verified road variants, before bundling.
  if(modules.has(roadKey)){
   const road=adaptRide(modules.get(roadKey).toString())
   const start=road.indexOf('const arch=group(scene)')
   const end=road.indexOf('const step=',start)
   const update=road.indexOf('const z=(dist-gateMeters)*visScale',end)
   const gate='if(wii.enabled)wii.gate(arch,z)'
   const finish=road.indexOf(gate,update)
   if(start<0||end<0||update<0||finish<0)throw Error('Unknown sprint gate layout')
   modules.set(roadKey,road.slice(0,start)+
    "import {sprintGate} from './sprint-gate.js'\nconst {arch,place:placeGate}=sprintGate(scene,cube,part)\n"+
    road.slice(end,update)+
    "placeGate(dist-gateMeters,visScale,curve,typeof district!=='undefined'&&district,wii,"+
    (anime?'anime&&world':'null')+",dist)"+road.slice(finish+gate.length))
  }
  if(modules.has(sceneKey))modules.set(sceneKey,shareChaseRail(modules.get(sceneKey).toString().replace(
   'place,surface,heightAt:z','place,surface,coverAt:(m,span)=>active?.cover?.(m,span)??0,escortRoof:(m,top,span)=>active?.cover?.drop?.(m,top,span)??0,escortFrame(z,local){return stable&&rail?mat().multiplyMatrices(inverse,chaseFrame(dist-z,mat().multiplyMatrices(frame,local))):null},flightSurface(z){return stable&&rail?mat().multiplyMatrices(inverse,rail.frame(dist-z)):surface(z)},get model70(){return active?.model},get courseNumber(){return active?.path.number},heightAt:z')))
  if(modules.has(roadKey))modules.set(roadKey,speedBuild(modules.get(roadKey).toString()
   .replace('state.wiiRoof=wii.enabled?', 'state.escortPortal=null;state.wiiRoof=wii.enabled?')
   .replace('course:wii.enabled?wii:null','course:wii.enabled?wii:null,pavement:typeof anime!=="undefined"&&anime&&world?world.pavement:null')
   .replace('mapPass(renderer,scene,()=>scenery?.root??batches)','mapPass(renderer,scene,()=>scenery?.root??batches,roadsideView)'),anime?'anime':useArt?'art':'enhanced'))
  return {scenes,data,anime,install(build){
   build.onResolve({filter:/[.]m?js$/},args=>{
    if(!args.path.startsWith('.'))return
    const path=resolve(args.resolveDir,args.path)
    if(modules.has(path))return {path,namespace:'verified-course'}
   })
   build.onLoad({filter:/.*/,namespace:'verified-course'},({path})=>({
    contents:path===roadKey?modules.get(path).toString()
     // Keep the approved external road's field, rider and aiming points in
     // the same stage coordinates as the built-in road, after verification.
     .replace('export function aimPoints()', "import {stagePoint,beginOverlay} from '../client/viewport.js'\nexport function aimPoints()")
     .replaceAll('wind.clearRect(0,0,1600,900)','beginOverlay(wind)')
     .replace('p,i,x:(v.x+1)*800,y:(1-v.y)*450','p,i,...stagePoint(v)')
     .replaceAll('{x:(1+v.x)*800,y:(1-v.y)*450}','stagePoint(v)')
     // Verified course bundles carry their own older copy of the field raycast.
     .replace(/export function pickField\(x,y\)\{[\s\S]*?\n\}/,
      "import {fieldHit} from './field-hit.js'\nexport function pickField(x,y){return fieldHit(pointerRay,cam,cards,_projVec,x,y)}")
     .replace("export function road(dt,state){","import {expandCamera} from './expand-camera.js'\nexport function road(dt,state){\n expandCamera(cam)")
     .replace('cards,stats:formationStats','cards,theatre,stats:formationStats')
     .replace('=formation(scene)','=formation(scene,renderer)')
     .replace(/finishPass\(cam,me,foe,cards,dist,curve,wii,state\)\r?\n/,'finishPass(cam,me,foe,cards,dist,curve,wii,state)\n theatre.tick(state,curve,cam,me,foe)\n')
     .replace('  timing.submitted()', '  theatre.overlay(renderer);timing.submitted()'):modules.get(path),loader:'js',resolveDir:dirname(path)
   }))
  }}
 }catch(error){
  skipped.push('enhanced')
  packWarning(skipped,null,'增强地图不完整或版本不匹配，保留原有赛道',error)
 }
}

// A district with a solid ridge replaces everything below its silhouette.
// Reuse the verified pack's own expression, including the basin exceptions.
export function earlyRidge(src){
 // This noise texture has one level with linear filtering. Explicit
 // LOD also avoids implicit derivatives across the ridge branch.
 src=src.replace('texture2D(noiseMap,uv/256.)','textureLod(noiseMap,uv/256.,0.)')
 const begin=src.indexOf('  float ridge=fb(vec2(sin(u)')
 const end=src.indexOf('  gl_FragColor=vec4(col,1.);',begin)
 const start=src.indexOf('  vec2 uv=vec2(sin(u)*4.')
 if(start<0||begin<start||end<begin)return src
 const ridge=src.slice(begin,end).trimEnd()
 if(!ridge.includes('&&p.y<ridge)col=')||!ridge.endsWith(';'))return src
 // fb is a weighted sum of normalized noise. The maximum ridge is .132.
 const test=ridge.replace('&&p.y<ridge)col=','&&p.y<ridge){gl_FragColor=vec4(').slice(0,-1)+',1.);return;}'
 return src.slice(0,start)+'  if(p.y<=.133){\n'+test+'\n  }\n'+src.slice(start,begin)+src.slice(end)
}

// When the visible set changes, the leading unchanged cells are already in
// the GPU index buffer. Keep the original draw order and upload only the tail.
export function partialIndices(src){
 const edits=[
  ['let dirty=batch.fresh','let dirty=batch.fresh,prefix=0'],
  ['if(shown!==c.shown)', 'if(!dirty&&shown&&c.shown)prefix+=c.values.length; if(shown!==c.shown)'],
  ['const g=mesh.geometry,attr=g.index','const g=mesh.geometry,attr=g.index; if(attr.updateRanges.length)prefix=Math.min(prefix,attr.updateRanges[0].start)'],
  ['attr.array.set(c.values,size);','if(size>=prefix)attr.array.set(c.values,size);'],
  ['if(size){attr.clearUpdateRanges();attr.addUpdateRange(0,size);','if(size>prefix){attr.clearUpdateRanges();attr.addUpdateRange(prefix,size-prefix);']
 ]
 if(!edits.every(([key])=>src.includes(key)))return src
 for(const [key,value] of edits)src=src.replace(key,value)
 return src
}

export function shareChaseRail(src){
 const start=src.indexOf('  if(stable&&!rail){'),end=src.indexOf('  const rig=stable?',start)
 const place='function place(b,x,z){',pos='const pos=V(b.roadX,b.position.y+.012,0)'
 if(start<0||end<start||!src.includes(place)||!src.includes(pos))throw Error('Unknown chase renderer')
 const init=src.slice(start,end)
 return "import {safeFrame} from '../effects/visual-rail.js'\nimport {surveyRoad} from '../effects/road-cover.js'\nimport {adaptiveGuide} from '../effects/adaptive-guide.js'\n"+src.replace(init,'  ensureRail()\n')
  .replace('const pipe=managed?compileScene', 'const cover=surveyRoad(path,model,guide)\n  const pipe=managed?compileScene')
  .replace('groups.set(id,{model,background,path,pipe,lab,rings','groups.set(id,{model,background,path,pipe,cover,lab,rings')
  .replace(place,'function ensureRail(){\n  const {path}=active\n'+init+' }\n function place(b,x,z,visualLane){')
  .replace('rail=chaseRail(path.length,at)','rail=chaseRail(path.length,adaptiveGuide(path,at,laneWidth))')
  .replace('const rig=stable?rail.frame(dist,state.closeup&&path.number===1?.82:.14):null',
   'const rig=stable?chaseFrame(dist,frame,state.closeup&&path.number===1?.82:.14):null')
  .replace('function ensureRail(){',`function chaseFrame(m,road,bank){
   const p=active.path
   const width=Math.min(laneWidth(p,m),laneWidth(p,m-1.6),laneWidth(p,m+1.6))
   return safeFrame(road,rail.frame(m,bank),width)
  }
  function ensureRail(){`)
  .replace(pos,'if(stable&&visualLane)ensureRail()\n  const road=mat().multiplyMatrices(frame,local),lane=stable&&visualLane?visualLane(b,max,road,chaseFrame(dist-z,road)):{x:b.roadX,z:0}\n  const pos=V(lane.x,b.position.y+.012,lane.z)')
}

// Applied only after the pack generation has passed digest checks. Old roads
// coupled the rider, its cards and the chase camera in one tracking block.
function adaptRide(source){
 const start=source.indexOf(' const freeGap=')
 const end=source.indexOf(' const cruiseGap=',start)
 const hide=source.lastIndexOf(' if(tracking){',source.indexOf('const farBehind='))
 const close=source.indexOf(' if(state.closeup){',hide)
 if(start<0||end<=start||hide<=end||close<=hide||!source.slice(hide,close).includes('foe.visible=!farBehind'))
  throw Error('Unknown rider layout')
 const road=source.slice(0,start)+' const separation=tracking?delta:T.MathUtils.clamp(delta,-27,3.5)\n'
  +source.slice(end,hide)+source.slice(close)
 return "import {roadSpan,kickLane} from './road-span.js'\n"+road
  .replace('f.base=wii.enabled?(rider.roadMeter??dist):dist','f.base=wii.enabled?(rider.roadMeter??dist):dist-(f.p?state.motion?.gap??0:0)')
  .replace(/b\.position\.x=T\.MathUtils\.clamp\(b\.position\.x\+hit\.dx,-7\.1,7\.1\)\s+b\.position\.z\+=hit\.dz/,'kickLane(b.position,hit,wii.enabled?null:curve)')
  .replace(' const la=integrateLookahead',' const view=roadSpan(state)\n const la=integrateLookahead')
  .replace(/firstBend,6,6,([^,]+),visScale\)/,'firstBend,6,view.back,Math.max($1,view.ahead),visScale)')
  .replace('const z=32-((i*6+360-dist%360)%360)','const z=view.section(i,dist)')
}
