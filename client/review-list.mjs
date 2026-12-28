import {presets,reviewTask} from './agent-task.mjs'

export function reviewList(input,tracks,db){
 const string=(s,n)=>{
  if(typeof s!=='string'||!s.trim()||s.length>n||/[\x00-\x1f]/.test(s))throw Error('请检查标题、对象、模式与观察点')
  return s.trim()
 }
 if(input?.version!==1||!Array.isArray(input.items)||!input.items.length||input.items.length>32)throw Error('验收清单须为版本 1，含 1–32 项')
 const title=string(input.title,40),keys=new Set()
 const items=input.items.map((x,i)=>{
  try{
   const name=string(x.name,32),mode=string(x.mode,16),hint=string(x.hint,90)
   const key=JSON.stringify([name,mode])
   if(keys.has(key))throw Error('同一对象下模式重复')
   keys.add(key)
   const source=typeof x.scene==='string'&&Object.hasOwn(presets,x.scene)?presets[x.scene]:x.scene
   const scene=reviewTask(source,x.ms,tracks,db)
   return {name,mode,hint,scene,ms:scene.captureMs.at(-1)}
  }catch(e){throw Error('清单第 '+(i+1)+' 项 · '+e.message)}
 })
 return {version:1,title,items}
}
