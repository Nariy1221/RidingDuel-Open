import {readdirSync,realpathSync,statSync} from 'node:fs'
import {join,relative,isAbsolute} from 'node:path'

// Optional, data-only overlay. Never resolve a path supplied by the HTTP request.
export function actorFiles(directory,finish=false){
 const files=new Map()
 if(!directory)return files
 try{
  const root=realpathSync(directory)
  const dir=realpathSync(join(root,'local','assets',finish?'finishes':'.'))
  const outside=path=>{const rel=relative(root,path);return rel.startsWith('..')||isAbsolute(rel)}
  if(outside(dir))return files
  for(const entry of readdirSync(dir,{withFileTypes:true})){
   const match=/^actor([1-9]\d{0,8})\.json\.gz$/.exec(entry.name)
   if(!match||!entry.isFile())continue
   const file=realpathSync(join(dir,entry.name))
   if(!outside(file)&&statSync(file).size<=16*1024*1024)files.set(+match[1],file)
  }
 }catch(error){
  if(error.code!=='ENOENT')console.warn('跳过模型增量目录',error.message)
 }
 return files
}
