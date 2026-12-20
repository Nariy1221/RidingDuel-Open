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
export function loadCourses(get,skipped){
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
   // Still verify the entire published manifest. Formation now handles roof
   // clearance in the client and must share its actor registry across tracks.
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
     .replace('tmp.multiplyMatrices(s.matrix,m)','roadInstance(state,s,m,tmp)')
     .replace('crash.render(f)','crash.render(f);cards.fallFrame(state,me,foe,t,dt)')
     .replace('ride(me,foe,t,state,dt)','crash.hurt(state.hits);ride(me,foe,t,state,dt,{xAt:curve,yawAt,turn:T.MathUtils.clamp(la.leanBend/.0019,-1,1),course:wii.enabled?wii:null})')
     .replace('=formation(scene)','=formation(scene)\nconst pass=mapPass(renderer,scene,()=>scenery?.root??batches)')
     .replaceAll('scenery.renderSky(renderer,cam)','scenery.renderSky(pass.sky,cam)')
     .replaceAll('district.sky(renderer,cam)','district.sky(pass.sky,cam)')
     .replaceAll('renderer.render(scene,cam)','pass.draw(scene,cam)')
     .replace('export function road(dt,state){','export function road(dt,state){\n pass.stats.removed=0')
    modules.set(resolve(base,file),"import {focusMix,roadInstance} from '../effects/escort.js'\nimport {mapPass} from './visibility.js'\n"+adapted)
   }
   else if(file!=='effects/formation.js')modules.set(resolve(base,file),bytes)
  }
  return {scenes,data,install(build){
   build.onResolve({filter:/[.]m?js$/},args=>{
    if(!args.path.startsWith('.'))return
    const path=resolve(args.resolveDir,args.path)
    if(modules.has(path))return {path,namespace:'verified-course'}
   })
   build.onLoad({filter:/.*/,namespace:'verified-course'},({path})=>({
    contents:modules.get(path),loader:'js',resolveDir:dirname(path)
   }))
  }}
 }catch{
  skipped.push('enhanced')
  console.warn('增强地图不完整或版本不匹配，保留原有赛道')
 }
}
