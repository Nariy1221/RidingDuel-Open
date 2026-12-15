import {existsSync,readFileSync,readdirSync,realpathSync} from 'node:fs'
import {join,relative,isAbsolute,basename,resolve} from 'node:path'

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
 scan('assets',/^(?:[a-zA-Z0-9]+\.wav|m\d+\.json|(?:card(?:Back|\d+)|dial)\.png)$/)
 scan('pics',/^(?:cover|\d+)\.(?:png|jpe?g|webp)$/i)
 scan('speed-art',/^\d+\.png$/)
 for(const [group,keys] of [
  [['rider','recoil'],['riders','rider-joints']],
  [['monster'],['monsters']], [['project'],['tiles']],
  [['strike'],['joints','attack-tiles']], [[],['portraits']], [[],['driving']]
 ]){
  const names=keys.map(k=>k+'.json'),paths=names.map(n=>get('sprint/'+n))
  if(!paths.some(Boolean))continue
  if(!paths.every(Boolean)){console.warn('跳过不完整的素材组',names);continue}
  for(const [i,p] of paths.entries()){
   const data=readFileSync(p,'utf8').replace(/^\uFEFF/,'')
   const value=JSON.parse(data)
   if(!value||typeof value!=='object'||!Object.keys(value).length)throw Error('无效素材 '+names[i])
   if(names[i]==='monsters.json'&&Array.isArray(value))embeddedCount=value.length
   json.set(names[i],data)
  }
  for(const name of group)modules.add(name+'.js')
 }
 if(!embeddedCount&&[...files.keys()].some(key=>/^assets\/m\d+\.json$/.test(key))){
  json.set('monsters.json','[]')
  modules.add('monster')
 }
 if(root&&!files.size&&!json.size&&!get('local/cache/cn.json'))throw Error('未找到可用素材，请选择包含 local 或 sprint 的目录')
 if(root)console.log('已启用本地素材',root,files.size,'个文件',json.size,'份模型和贴图数据')
 const manifest=get('pack.json')
 const names=manifest?JSON.parse(readFileSync(manifest,'utf8').replace(/^\uFEFF/,'')).names:null
 if(names!=null&&(!Array.isArray(names)||names.length!==2||names.some(n=>typeof n!=='string'||!/^[\p{L}\p{N} ·_-]{1,10}$/u.test(n))))throw Error('pack.json 需要两个简短的队名')
 const sounds=[...files.keys()].filter(n=>n.endsWith('.wav')).map(n=>basename(n,'.wav'))
 return {files,sounds,embeddedCount,cn:get('local/cache/cn.json'),names:names??['青队','橙队'],plugin:{name:'local-media',setup(build){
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

export const currentPack=openPack(process.env.RD_PACK)
