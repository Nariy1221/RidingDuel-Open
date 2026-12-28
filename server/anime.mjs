import {packWarning} from './startup-messages.mjs'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import files from './anime-files.mjs'

const types={jpg:'image/jpeg',png:'image/png',bin:'application/octet-stream',json:'application/json'}
const folder='maps/wrgp-anime'
const prefix='/wrgp-anime/'

// Admit the complete matching set or none of it. Keep verified bytes pinned
// so a change on disk cannot replace a module or desync the route mid-session.
export function readAnime(get,skipped){
 try{
  if(!get(folder))return
  const resources=new Map()
  let route,road
  for(const [name,digest] of Object.entries(files)){
   const bytes=readFileSync(get(folder+'/'+name))
   if(createHash('sha256').update(bytes).digest('hex')!==digest)throw Error(name)
   if(name==='route.json')route=JSON.parse(bytes)
   else if(name==='road.js')road=bytes
   else resources.set(prefix+name,{bytes,type:types[name.split('.').pop()],tag:'"'+digest+'"'})
  }
  const bytes=readFileSync(new URL('../racing/anime-scene.mjs',import.meta.url))
  resources.set(prefix+'scene.mjs',{bytes,type:'text/javascript',tag:'"'+createHash('sha256').update(bytes).digest('hex')+'"'})
  return {resources,route,road}
 }catch(error){
  skipped.push('wrgp-anime')
  packWarning(skipped,null,'动画赛道缺失或校验失败，保留原有地图',error)
 }
}

export function serveAnime(item,req,res){
 const headers={'Content-Type':item.type,'Cache-Control':'private, no-cache','ETag':item.tag}
 if(req.headers['if-none-match']===item.tag)return res.writeHead(304,headers).end()
 return res.writeHead(200,headers).end(item.bytes)
}
