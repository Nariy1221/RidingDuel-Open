import {packWarning} from './startup-messages.mjs'
import {buildClosedRoute,centerTarget} from '../racing/route-core.mjs'
import {wiiIdentity} from '../racing/wii-ids.mjs'
import {createHash} from 'node:crypto'
import {lstatSync,readdirSync,readFileSync,realpathSync} from 'node:fs'
import {join} from 'node:path'

function check(ok){if(!ok)throw Error('无效的地图数据')}
const bounded=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max
const label=(s,max)=>typeof s==='string'&&s.length<=max&&s.trim()===s&&s.length>0&&!/[\p{C}<>]/u.test(s)
const fields=(o,names)=>check(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>names.includes(k)))

// Each component is a fixed filename or a validated directory ID. No redirects,
// linked files, arbitrary URLs, scripts or secondary resource resolution.
function entry(dir,name,max){
 const path=join(dir,name),s=lstatSync(path)
 check(!s.isSymbolicLink()&&realpathSync(path)===path)
 if(!max){check(s.isDirectory());return path}
 check(s.isFile()&&s.nlink===1&&s.size>0&&s.size<=max)
 const bytes=readFileSync(path)
 check(bytes.length===s.size)
 return bytes
}
function preview(dir,wii){
 const b=entry(dir,'preview.jpg',(wii?288:256)*1024)
 check(b.readUInt16BE(0)===0xffd8&&b.readUInt16BE(b.length-2)===0xffd9)
 let frame=false
 for(let i=2;i<b.length-4;){
  check(b[i++]===255)
  const marker=b[i++],len=b.readUInt16BE(i)
  check(len>=2&&i+len<b.length)
  if(marker===0xda){
   check(frame)
   return 'data:image/jpeg;base64,'+b.toString('base64')
  }
  if(marker===0xc0||marker===0xc2){
   check(!frame&&len>=8&&bounded(b.readUInt16BE(i+3),1,2048)&&bounded(b.readUInt16BE(i+5),1,2048))
   frame=true
  }else check(marker===0xdb||marker===0xc4||marker===0xdd||marker>=0xe0&&marker<=0xef)
  i+=len
 }
 throw Error('无效的缩略图')
}
function sceneData(scene,old){
 const preset=old?.theme==='earthbound'?(old.id==='earthbound-hummingbird'?'plateau-glass':'earth-district'):
  old?.id==='wrgp-circuit'?'grand-prix':old?.id==='classic'?'classic-city':old?.theme==='wii'?'wii-course':null
 check(preset)

 fields(scene,['preset','seed','palette','sky','props'])
 check(scene.preset===preset&&Number.isInteger(scene.seed)&&bounded(scene.seed,1,2147483647))
 for(const [obj,keys] of [[scene.palette,['ink','rose','ivory','blue']],[scene.sky,['top','bottom']]]){
  fields(obj,keys)
  for(const k of keys)check(Number.isInteger(obj[k])&&bounded(obj[k],0,0xffffff))
 }
 fields(scene.props,['density'])
 check(bounded(scene.props.density,0.5,1.25))
 return scene
}

// Same rounded, resampled loop as the game. Include both verges and the closing segment.
export function checkCenter(route){
 const pts=route.points,[x,z]=route.centroid
 let inside=false
 for(let i=0;i<pts.length;i++){
  const [a,b]=pts[i],[c,d]=pts[(i+1)%pts.length]
  if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))inside=!inside
  const dx=c-a,dz=d-b
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
  check(Math.hypot(a+t*dx-x,b+t*dz-z)>100+68/1.85)
 }
 check(inside)
 for(const lane of [-6.7/1.85,6.7/1.85]){
  let prev=centerTarget(route,0,lane)
  for(let m=1;m<=route.length;m++){
   const q=centerTarget(route,m,lane)
   check(Math.hypot(q.forwardX-prev.forwardX,q.forwardZ-prev.forwardZ)<0.02)
   prev=q
  }
 }
}

function parse(dir,id,old,catalog,skipped){
 const files=readdirSync(dir)
 check(files.every(f=>['map.json','preview.jpg'].includes(f)))
 const raw=entry(dir,'map.json',64*1024)
 const m=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw))
 fields(m,['schema','id','revision','name','group','description','direction','route','preview','scene'])
 check(m.schema===1&&m.id===id&&Number.isSafeInteger(m.revision)&&m.revision>0)
 check(label(m.name,32)&&label(m.group,12)&&m.group!=='全部'&&!m.group.includes('·')&&(!m.name.includes('·')||old?.theme==='wii'&&old.name===m.group+' · '+m.name))
 check(m.description===undefined||label(m.description,60))
 check(m.direction==='forward'||(!old&&m.direction==='both'))
 check(m.preview===undefined||m.preview==='preview.jpg')
 let image=null
 if(m.preview)try{image=preview(dir,old?.theme==='wii')}catch(error){
  skipped.push('preview:'+id)
  packWarning(skipped,null,'赛道预览图缺失或损坏，使用原图或路线轮廓 '+id,error)
 }
 const r=m.route
 if(old?.theme==='wii')check(r===undefined)
 else if(r===undefined)check(old)
 else validateRoute(r)
 const digest=createHash('sha256').update(raw).update(image??'').digest('hex')
 const meta={revision:m.revision,digest,description:m.description,image}
 const name=old?.theme==='wii'||id==='classic'?old.name:m.group+' · '+m.name
 const forward={...old,...r,id,name,theme:old?.theme??'classic',meta}
 if(m.scene!==undefined){
  forward.scene=sceneData(m.scene,old)
 }
 if(old?.theme==='earthbound')checkCenter(buildClosedRoute(forward,catalog))
 const routes=[forward]
 if(m.direction==='both'){
  const zones=r.zones?.map(z=>({...z,from:1-z.to,to:1-z.from})).reverse()
  routes.push({...forward,id:id+'-rev',reverse:true,zones})
 }
 return routes
}

function validateRoute(r){
 fields(r,['targetLength','cornerRadius','points','zones','accent','coreColor'])
 for(const color of [r.accent,r.coreColor])if(color!==undefined)check(Number.isInteger(color)&&bounded(color,0,0xffffff))
 if(r.zones!==undefined){
  check(Array.isArray(r.zones)&&bounded(r.zones.length,1,16))
  let edge=0
  for(const z of r.zones){
   fields(z,['from','to','id','label'])
   check(z.from===edge&&bounded(z.to,0,1)&&z.to>edge&&label(z.label,24))
   check(typeof z.id==='string'&&/^[a-z][a-z0-9-]{0,23}$/.test(z.id))
   edge=z.to
  }
  check(edge===1)
 }
 check(Number.isInteger(r.targetLength)&&bounded(r.targetLength,600,18000)&&r.targetLength%6===0)
 check(bounded(r.cornerRadius,1,300))
 check(Array.isArray(r.points)&&bounded(r.points.length,4,512))
 const pts=r.points
 for(const pt of pts)check(Array.isArray(pt)&&pt.length===2&&pt.every(x=>bounded(x,-100000,100000)))
 for(let i=0;i<pts.length;i++){
  const [x,z]=pts[i],[a,b]=pts[(i+1)%pts.length]
  check(Math.hypot(a-x,b-z)>=0.01)
 }
 const [[x,z],[a,b]]=pts
 check(pts.some(([c,d])=>Math.abs((a-x)*(d-z)-(b-z)*(c-x))>0.01))
}

export function extendCatalog(root,catalog,skipped){
 if(!root)return catalog
 let dir,ids
 try{
  dir=entry(entry(root,'maps'),'tracks')
  ids=readdirSync(dir).sort()
 }catch(e){
  if(e.code!=='ENOENT'){skipped.push('tracks');packWarning(skipped,null,'maps/tracks',e)}
  return catalog
 }
 const routes=catalog.routes.slice()
 const fixed=new Map([['classic',{id:'classic',theme:'classic',name:'经典 · 逐光环道'}]])
 for(const i of (catalog.courses?.packed??[]).keys()){
  const t=wiiIdentity(i)
  fixed.set(t.id,{id:t.id,name:t.name,theme:'wii'})
 }
 const overlays={}
 // Budget directory reads independently of the fixed IDs, including malformed local inputs.
 let localReads=0
 for(const id of ids){
  try{
   check(/^[a-z][a-z0-9-]{1,39}$/.test(id)&&(!id.endsWith('-rev')||fixed.has(id)))
   const i=routes.findIndex(t=>t.id===id)
   check(fixed.has(id)||i>=0||/^local-[a-z0-9]/.test(id))
   const addition=i<0&&!fixed.has(id)
   if(addition&&localReads++>=24){
    if(!skipped.includes('tracks-limit')){skipped.push('tracks-limit');packWarning(skipped,null,'maps/tracks > 24')}
    continue
   }
   const pair=parse(entry(dir,id),id,fixed.get(id)??routes[i],catalog,skipped)
   if(fixed.has(id))overlays[id]=pair[0]
   else if(i<0)routes.push(...pair)
   else routes.splice(i,1,...pair)
  }catch(error){
   const name=/^[a-z0-9-]{1,40}$/.test(id)?id:'invalid'
   skipped.push('track:'+name)
   packWarning(skipped,null,'maps/tracks/'+name,error)
  }
 }
 return {...catalog,routes,overlays}
}
