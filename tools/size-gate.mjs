import {inspect} from './priority.mjs'
import {catalog} from '../engine/decks.mjs'
import {actorFiles,readProfiles} from '../server/actor-files.mjs'
import {installProfiles,profile,validateProfile} from '../effects/profiles.js'
import {loadActor,calibrationActor} from '../effects/actor.js'
import {bodySize,layout,order58} from '../effects/procession.js'
import {align70} from '../effects/escort70.js'
import {readFileSync as read} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {TextureLoader,Texture} from 'three'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')
const hash=v=>sha(Buffer.from(JSON.stringify(v)))
const quant=(x,p)=>{const a=p*(x.length-1),i=Math.floor(a);return x[i]+(x[i+1]-x[i])*(a-i)}
export async function verify(dirs,folder,neg=false){
 const file=read(resolve(folder,'measure.json'))
 assert.equal(sha(file),'16ad653035717e0e2ca420d27f65949c3375b765ff956b3a285405a8e64aab0a','测量签入版本错误')
 const db=JSON.parse(file)
 const approved=read(resolve(folder,'approved.json'))
 assert.equal(sha(approved),'4d52d4bf2ae3da61e7e12db6925cc6b1bbfaff63a8ec65e8990621837d6702e5','批准表指纹不符')
 const {targets}=JSON.parse(approved)
 assert.deepEqual(Object.keys(db),Object.keys(targets))
 const files=new Map(dirs.flatMap(d=>[...actorFiles(d)])),ids=new Set([...files.keys()].filter(k=>catalog[k]?.type&1))
 const profiles=Object.assign({},...dirs.map(d=>readProfiles(d,ids,msg=>{throw Error(msg)})))
 for(const [id,p] of Object.entries(profiles)){
  if(!p.baseModel)continue
  assert.ok(!files.has(+id)&&catalog[id]?.type&1&&files.has(p.baseModel),id+' 冲突别名')
  const inherited={...profiles[p.baseModel],...p}
  assert.ok(validateProfile(inherited,+id))
  profiles[id]=inherited;ids.add(+id)
 }
 installProfiles(ids,profiles)
 const fetch0=global.fetch,tex=TextureLoader.prototype.loadAsync
 TextureLoader.prototype.loadAsync=async()=>new Texture()
 let raw,seen
 const sources=new Map()
 global.fetch=async url=>{
  seen=Number(/^\/actors\/(\d+)\.json$/.exec(url)[1])
  raw=JSON.parse(gunzipSync(read(files.get(seen)),{maxOutputLength:256*1024*1024}))
  sources.set(seen,raw)
  return {ok:true,json:async()=>structuredClone(raw)}
 }
 const client=read(new URL('../client/client.js',import.meta.url),'utf8').replaceAll('\r','')
 assert.equal(sha(client.slice(client.indexOf('  const model=+code'),client.indexOf('  const task=model.then'))),'c45014d8b37e95323ba08e4b8f3f296dd97dbb503d648c30d3565c80971da5ac','精修分派已变化，请核查优先路径')
 assert.equal(sha(read(resolve(dirs[0],'stardust905.json'))),'c80879748ff9c122cbf6908d6756c95cb4c41a5d991ed3af2b530014c38c9b67','星尘龙优先路径依赖')
 const results=[]
 try{
 for(const [k,r] of Object.entries(db)){
  const code=Number(k)
  assert.ok(ids.has(code),k+' 未注册')
  assert.equal(profile(code)?.baseModel??code,r.source,k+' 路由')
  const data=await loadActor(code),o=calibrationActor(data)
  seen=data.baseModel??data.code;raw=sources.get(seen)
  const v=new Float32Array(o.children[0].children.slice(0,data.parts.length).flatMap(x=>Array.from(x.geometry.attributes.position.array)))
  const topology=hash(raw.parts),pose=hash([raw.clips.idle[0],raw.rig983??null])
  const check=(route=seen,xyz=v,faces=topology,frame=pose)=>{
   assert.equal(route,r.source,k+' 错误变体')
   assert.equal(faces,r.topology,k+' 拓扑')
   assert.equal(frame,r.pose,k+' 姿态')
   assert.equal(sha(Buffer.from(xyz.buffer)),r.vertices,k+' 有序点')
   const l=layout(o)
   assert.ok(l,k+' 缺标或回退')
   assert.equal(l.target,targets[k],k+' 目标')
   assert.equal(l.count,xyz.length/3)
   assert.equal(l.count,r.count)
   const mask=Buffer.from(l.mask,'base64')
   assert.equal(mask.length,Math.ceil(l.count/8))
   assert.equal(sha(mask),r.mask,k+' 选区')
   const axis=r.end.map((t,i)=>t-r.start[i]),len=Math.hypot(...axis)
   assert.ok(len>0&&axis.every((t,i)=>Math.abs(t/len-r.axis[i])<1e-10))
   const q=[]
   for(let i=0;i<l.count;i++)if(mask[i>>3]&(1<<(i%8)))q.push(r.axis.reduce((t,x,j)=>t+x*(xyz[3*i+j]-r.start[j]),0))
   q.sort((a,b)=>a-b)
   const length=quant(q,.99)-quant(q,.01)
   assert.ok(length>0&&Math.abs(length-l.length)<1e-10&&Math.abs(length-r.length)<1e-10,k+' 复测')
   o.userData={p:0,i:0};o.slot70={tuck:0}
   const line=order58({children:[o]},bodySize).get(o)
   assert.ok(line&&Math.abs(align70(o,line)*length-targets[k])<1e-9,k+' 编队倍率')
   return [code,bodySize(o),q.length]
  }
  results.push(check())
  if(neg&&code===30983281){
   const mask=data.bodyLayouts[k],v2=v.slice()
   const first=v2.slice(0,3),last=v2.slice(-3);v2.set(last);v2.set(first,v2.length-3)
   assert.throws(()=>check(44508094),/错误变体/)
   assert.throws(()=>check(seen,v2),/有序点/)
   const dent=v.slice();dent[1]+=.001
   assert.throws(()=>check(seen,dent),/有序点/)
   assert.throws(()=>check(seen,v,'x'),/拓扑/)
   assert.throws(()=>check(seen,v,topology,'x'),/姿态/)
   for(const [val,why] of [[null,/缺标/],[{...mask,count:0},/回退/],[{...mask,mask:Buffer.alloc(Math.ceil(mask.count/8)).toString('base64')},/选区/],[{...mask,length:mask.target/27},/复测/],[{...mask,target:3.86},/目标/]]){
    data.bodyLayouts[k]=val;assert.throws(()=>check(),why)
   }
   data.bodyLayouts[k]=mask
   console.log('10 rejection cases OK')
  }
  o.dispose()
  const special=await inspect(dirs[0],k,r,targets[k])
  const checkPriority=value=>assert.deepEqual(value,r.priority??null,k+' 精修优先路径')
  checkPriority(special)
  if(neg&&special){
   const other=Object.values(db).find(row=>row.priority&&row.priority.file!==special.file)
   assert.throws(()=>checkPriority(other.priority),/精修优先路径/)
  }
  if(special)results.at(-1)[1]=special.scale
 }
 }finally{global.fetch=fetch0;TextureLoader.prototype.loadAsync=tex}
 console.log('verified',results.length,'approved only, unapproved excluded')
 return results
}
