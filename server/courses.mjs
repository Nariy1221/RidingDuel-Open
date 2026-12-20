import {readFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import manifest from './course-files.mjs'

const base=fileURLToPath(new URL('../',import.meta.url))
// Only exact reviewed browser modules, never resolve imports relative to the pack.
export function loadCourses(get,skipped){
 try{
  if(!get('maps/enhanced'))return
  const scenes=new Map(),modules=new Map(),data={}
  for(const [file,[length,hash]] of Object.entries(manifest)){
   const path=get('maps/enhanced/'+file)
   if(!path||statSync(path).size!==length)throw Error(file)
   const bytes=readFileSync(path)
   if(createHash('sha256').update(bytes).digest('hex')!==hash)throw Error(file)
   if(file.endsWith('.glb'))scenes.set('/wii/'+file.replace('-','/'),bytes)
   else if(file.endsWith('.json'))data[file.slice(4,-5)]=JSON.parse(bytes.toString('utf8'))
   // Still verify the entire published manifest. Formation now handles roof
   // clearance in the client and must share its actor registry across tracks.
   else if(file==='racing/road.js'){
    // Adapt only the already verified road, keeping both camera clocks identical.
    const line='state.duelMix=step(state.duelMix??0,state.focusDuel?1:0,dt*6)'
    const road=bytes.toString('utf8')
    if(!road.includes(line))throw Error(file)
    const adapted=road.replace(line,'state.trackMeters=dist;state.duelMix=focusMix(state,dt)')
     .replace('tmp.multiplyMatrices(s.matrix,m)','roadInstance(state,s,m,tmp)')
     .replace('crash.render(f)','crash.render(f);cards.fallFrame(state,me,foe,t,dt)')
     .replace('ride(me,foe,t,state,dt)','crash.hurt(state.hits);ride(me,foe,t,state,dt,{xAt:curve,yawAt,turn:T.MathUtils.clamp(la.leanBend/.0019,-1,1)})')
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
