import {join} from 'node:path'
import {readdirSync,existsSync,statSync} from 'node:fs'
// Only advertise catalog entries, never the contents of a hand, deck or set slot.
export function cardFiles(catalog,pack=new Map(),dir='../assets/pics'){
 const files=new Map(),sources={}
 const file=name=>pack.get(name)??(name.startsWith('pics/')?join(dir,name.slice(5)):null)??'../assets/'+name.replace(/^assets\//,'media/')
 const pics=existsSync(dir)?readdirSync(dir,{withFileTypes:true}).filter(f=>f.isFile()).map(f=>f.name):[]
 const index=new Map(),customPics=new Map()
 for(const name of pack.keys())if(name.startsWith('pics/'))customPics.set(name.slice(5).split('.')[0].toLowerCase(),name)
 for(const f of pics)if(/^(cover|\d+)\.(jpe?g|png|webp)$/i.test(f))index.set(f.split('.')[0].toLowerCase(),f)
 for(const key of ['back',...Object.keys(catalog)]){
  const wii='assets/card'+(key==='back'?'Back':key)+'.png'
  const paths=[]
  if(!pack.has(wii)&&existsSync(file(wii)))paths.push(wii)
  for(const name of ['assets/card'+(key==='back'?'Back':key)+'.png','speed-art/'+key+'.png'])if(pack.has(name))paths.unshift(name)
  const base=key==='back'?'cover':key
  const custom=customPics.get(base)
  if(custom)paths.unshift(custom)
  // A prior install may still have the same speed card in local/pics.
  const webp='speed-art/'+key+'.webp'
  if((catalog[key]?.speed||catalog[key]?.world)&&pack.has(webp))paths.unshift(webp)
  const user=index.get(base)
  if(user)paths.push('pics/'+user)
  const speed='speed-art/'+key+'.png'
  if(!pack.has(speed)&&catalog[key]?.speed&&existsSync(file(speed)))paths.push(speed)
  if(paths.length){
   sources[key]=paths.map(path=>'/'+path+'?v='+statSync(file(path)).mtimeMs)
   for(const path of paths)files.set('/'+path,file(path))
  }
 }
 return {files,sources}
}
