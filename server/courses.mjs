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
