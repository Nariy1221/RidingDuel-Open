import {packWarning} from './startup-messages.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,statSync} from 'node:fs'

export const baseCatalog={
 routes:[],defaultTheme:'classic',name:'自定义路线',totems:['default'],
 zones:[{from:0,to:1,id:'loop',label:'逐光环道'}]
}

// Only reviewed, byte-identical client modules are eligible. Never import from pack paths.
export function readMaps(get,skipped){
 try{
  const routes=get('maps/routes.json'),themes=get('maps/themes.js')
  if(!routes&&!themes)return
  function checked(path,digest){
   const stat=statSync(path)
   if(!stat.isFile()||stat.size>256*1024)throw Error('invalid map file')
   const bytes=readFileSync(path)
   if(createHash('sha256').update(bytes).digest('hex')!==digest)throw Error('unknown map version')
   return bytes.toString('utf8')
  }
  const catalog=JSON.parse(checked(routes,'811f1afe1e90ecd23b69f8b374826da63147e738d87ee90ae4d0e906d3edfe34'))
  const source=checked(themes,'027a56aad6cf617d244d7fdc951d21a891c1230a3a9e2b4833a49e7e14434973')
  // Both approved map painters use the same design rectangle. Position only
  // that rectangle, never the shared hit/lighting overlay or the map geometry.
  const origin='const x0=992,y0=14,w=138,h=130'
  if(source.split(origin).length!==3)throw Error('unexpected minimap layout')
  const adapted="import {mapOrigin} from '../client/map-origin.js'\n"+
   source.replaceAll(origin,'const {x:x0,y:y0}=mapOrigin(),w=138,h=130')
  return {catalog,source:adapted}
 }catch(error){
  skipped.push('maps')
  packWarning(skipped,null,'地图包未通过版本校验，使用初始赛道',error)
 }
}
