import {validateTemplate} from '../editor/card-source.js'
import {packWarning} from './startup-messages.mjs'
import {identifyRelease} from './startup-version.mjs'
import {speedBuild} from './speed988.mjs'
import {courseCover} from '../racing/wii-ids.mjs'
import {extendCatalog} from './track-folders.mjs'
import {readVoices} from './voices.mjs'
import {loadArt} from './art.mjs'
import {loadCourses} from './courses.mjs'
import {readMaps,baseCatalog} from './map-pack.mjs'
import {existsSync,statSync,readFileSync,readdirSync,realpathSync} from 'node:fs'
import {join,relative,isAbsolute,basename,resolve} from 'node:path'

// Parse optional pack data independently so a bad address never disables the pack.
export function readCardSource(get,skipped){
 try{
  const file=get('card-source.json')
  if(!file)return ''
  if(statSync(file).size>8192)throw Error('配置文件超过 8 KB')
  let config
  try{config=JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))}
  catch{throw Error('JSON 格式无效')}
  if(typeof config?.url!=='string')throw Error('url 需要填写字符串')
  const url=config.url.trim()
  if(!url)return ''
  if(url.length>2048||!/^https:\/\//i.test(url))throw Error('需要 HTTPS 网址，长度不超过 2048 字符')
  return validateTemplate(url)
 }catch(error){
  packWarning(skipped,null,'【卡图来源】已忽略素材包中的 card-source.json。对局不受影响，仍可在组卡页配置图源或本地导入。',error.message)
  return ''
 }
}

const array=a=>Array.isArray(a)&&a.length>0
const image=s=>typeof s==='string'&&s.startsWith('data:image/')
const fields=(d,keys)=>keys.every(k=>array(d?.[k]))
function validGroup(key,data){
 if(!data||typeof data!=='object'||!Object.keys(data).length)return false
 if(key==='tiles'||key==='attack-tiles'){
  return !Array.isArray(data)&&Object.values(data).every(image)&&
   (key!=='tiles'||['normal','seal','flare','column','break'].every(k=>image(data[k])))
 }
 if(!array(data))return false
 if(key==='portraits')return data.every(image)
 if(key==='joints')return data.length>=5&&data.every((d,i)=>fields(d,[i===3||i===4?'Jaw':'EFF_CNT']))
 if(key!=='monsters'&&data.length!==2)return false
 if(key==='rider-joints')return data.every(d=>fields(d,['Head','Neck','RHand','LHand']))
 if(key==='driving')return data.every(d=>fields(d,['parents','bind','Stop','Move','Right','Left','Start']))
 return data.every(d=>fields(d,key==='riders'?['parts','anim','card']:['parts','center','size','Wait','Attack','Summon','Death'])&&
  d.parts.every(array)&&d.tex&&Object.values(d.tex).every(image))
}

// Only this repository supplies code. Pack authors supply data files.
export function openPack(path){
 const root=path?realpathSync(path):null
 function get(name){
  if(!root)return
  const file=join(root,name)
  if(!existsSync(file))return
  const real=realpathSync(file),rel=relative(root,real)
  if(rel.startsWith('..')||isAbsolute(rel))throw Error('素材路径越界 '+name)
  return real
 }
 const skipped=[]
 let embeddedCount=0
 const files=new Map(),json=new Map(),modules=new Set()
 function scan(dir,pattern){
  const folder=get('local/'+dir)
  if(folder)for(const entry of readdirSync(folder,{withFileTypes:true})){
   if(entry.isFile()&&pattern.test(entry.name)){
    const name=dir+'/'+entry.name
    files.set(name,get('local/'+name))
   }
  }
 }
 scan('assets',/^(?:[a-zA-Z0-9]+\.wav|m\d+\.json|(?:card(?:Back|\d+)|dial|turn[01](?:Body|Face))\.png)$/)
 scan('pics',/^(?:cover|\d+)\.(?:png|jpe?g|webp)$/i)
 scan('speed-art',/^\d+\.(?:png|webp)$/)
 for(const [group,keys] of [
  [['rider','recoil'],['riders','rider-joints']],
  [['monster'],['monsters']], [['project'],['tiles']],
  [['strike'],['joints','attack-tiles']], [[],['portraits']], [[],['driving']]
 ]){
  const names=keys.map(k=>k+'.json'),paths=names.map(n=>get('sprint/'+n))
  if(!paths.some(Boolean))continue
  if(!paths.every(Boolean)){
   skipped.push(keys[0])
   const missing='缺少 '+names.filter((_,i)=>!paths[i]).join(', ')
   packWarning(skipped,missing,'跳过不完整的素材组 '+names.join(', '),missing)
   continue
  }
  const staged=new Map()
  try{
   for(const [i,p] of paths.entries()){
    const data=readFileSync(p,'utf8').replace(/^\uFEFF/,'')
    const value=JSON.parse(data)
    if(!validGroup(keys[i],value))throw Error('无效素材 '+names[i])
    if(names[i]==='monsters.json'&&Array.isArray(value))embeddedCount=value.length
    staged.set(names[i],data)
   }
  }catch(error){
   skipped.push(keys[0]);packWarning(skipped,names.join('、'),'跳过损坏的素材组 '+names.join(', '),error);continue
  }
  for(const [name,data] of staged)json.set(name,data)
  for(const name of group)modules.add(name+'.js')
 }
 if(!embeddedCount&&[...files.keys()].some(key=>/^assets\/m\d+\.json$/.test(key))){
  json.set('monsters.json','[]')
  modules.add('monster.js')
 }
 scan('lobby',/^(?:settings-(?:artStyle[0-3]|look[0-5]|sync20[0-2]|environment[0-2])|Stage0[1-7](?:rev)?|GrandPrix|Condor|classic|earthbound-[a-z]+|rider[01])\.(?:jpg|webp|png)$/)
 const lobbyMedia=Object.fromEntries([...files.keys()]
 .filter(key=>key.startsWith('lobby/')||/^speed-art\/51160037[34]\.webp$/.test(key))
 .map(key=>[key.split('/')[1].split('.')[0],'/'+key]))
 const maps=readMaps(get,skipped)
 const art=loadArt(root&&(process.env.RD_ART||get('art')),skipped)
 const courses=maps&&loadCourses(get,skipped,art)
 const legacy=courses?{...maps.catalog,courses:courses.data}:maps?.catalog??baseCatalog
 const extended=extendCatalog(root,legacy,skipped)
 const catalog=courses?.anime?{...extended,anime:courses.anime.route}:extended
 if(root&&!catalog.overlays?.classic&&!catalog.routes.length&&!files.size&&!json.size&&!get('local/cache/cn.json'))throw Error('未找到可用素材，请选择包含 local 或 sprint 的目录')
 const manifest=get('pack.json')
 const settings=manifest?JSON.parse(readFileSync(manifest,'utf8').replace(/^\uFEFF/,'')):null
 const names=settings?.names
 if(names!=null&&(!Array.isArray(names)||names.length!==2||names.some(n=>typeof n!=='string'||!/^[\p{L}\p{N} ·_-]{1,10}$/u.test(n))))throw Error('pack.json 需要两个简短的队名')
 const turnBoard=[0,1].map(p=>{
  const row=settings?.turnBoard?.[p]
  if(!row||typeof row.name!=='string'||!/^[\p{L}\p{N} ·_-]{1,12}$/u.test(row.name))return null
  const portrait=['Body','Face'].every(part=>files.has('assets/turn'+p+part+'.png'))
  return {name:row.name,portrait,scale:Math.max(80,Math.min(180,Number(row.scale)||130)),
   top:Math.max(-100,Math.min(0,Number(row.top)||0))}
 })
 const sounds=[...files.keys()].filter(n=>n.endsWith('.wav')).map(n=>basename(n,'.wav'))
 const voices=readVoices(settings?.voices,get,sounds,skipped)
 // Keep the original digest and server image. Only omit identical client bytes
 // when the menu can fetch this direction's exact cover through the lobby.
 function clientTrack(track){
  const image=track.meta?.image
  if(!image||track.id.startsWith('local-'))return track
  const url=lobbyMedia[courseCover(track.id)]
  if(!url)return track
  try{
   const file=files.get(url.slice(1))
   const bytes=Buffer.from(image.slice(image.indexOf(',')+1),'base64')
   if(statSync(file).size===bytes.length&&readFileSync(file).equals(bytes))
    return {...track,meta:{...track.meta,image:null}}
  }catch{} // Keep the validated preview if the lobby file is unavailable.
  return track
 }
 function clientCatalog(){
  const overlays=Object.fromEntries(Object.entries(catalog.overlays??{}).map(([id,t])=>[id,clientTrack(t)]))
  return {...catalog,routes:catalog.routes.map(clientTrack),overlays}
 }
 return {turnBoard,get cardSource(){return readCardSource(get,skipped)},get release(){return identifyRelease(settings,root,get)},anime:courses?.anime?.resources,art,catalog,lobbyMedia,scenes:courses?.scenes,files,sounds,voices,skipped,embeddedCount,cn:get('local/cache/cn.json'),names:names??['青队','橙队'],plugin:{name:'local-media',setup(build){
  courses?.install(build)
  build.onLoad({filter:/[\\/]racing[\\/]road\.js$/,namespace:"file"},({path})=>({contents:speedBuild(readFileSync(path,"utf8")),loader:"js"}))
  build.onLoad({filter:/[\\/]racing[\\/]map-data\.mjs$/},()=>({contents:JSON.stringify(clientCatalog()),loader:'json'}))
  if(maps)build.onLoad({filter:/[\\/]racing[\\/]map-themes\.js$/},args=>({
   contents:maps.source,loader:'js',resolveDir:resolve(args.path,'..')
  }))
  build.onLoad({filter:/[\\/](?:racing|effects)[\\/][a-z]+\.js$/},args=>{
   const name=basename(args.path)
   if(modules.has(name))return {contents:readFileSync(resolve('../effects/pack',name),'utf8'),resolveDir:resolve('../effects/pack'),loader:'js'}
  })
  build.onResolve({filter:/\.json$/},args=>{
   if(json.has(basename(args.path))||args.path==='./portraits.json'||args.path==='./driving.json')return {path:basename(args.path),namespace:'pack'}
  })
  build.onLoad({filter:/.*/,namespace:'pack'},args=>({loader:'json',contents:json.get(args.path)??'[]'}))
 }}}
}

export function loadPack(path){
 try{return openPack(path)}catch(error){
  const fallback=openPack()
  fallback.packIssue=!existsSync(path)?'找不到素材包目录':existsSync(join(path,'Pack'))?'素材包多套了一层 Pack 文件夹':
   error instanceof SyntaxError||error.message.startsWith('pack.json')?'素材包配置 pack.json 格式错误':
   ['EACCES','EPERM'].includes(error.code)?'没有权限读取素材包':'目录中没有可用素材，或文件无法读取'
  packWarning(fallback.skipped,null,'无法读取素材包，使用内置资源',error)
  fallback.skipped.push('pack')
  return fallback
 }
}
export const currentPack=loadPack(process.env.RD_PACK)
