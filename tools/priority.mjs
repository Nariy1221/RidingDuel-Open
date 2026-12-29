import {load940} from '../effects/scar940.js'
import {load938} from '../effects/speeder938.js'
import {load936} from '../effects/synchron936.js'
import {load934} from '../effects/pair934.js'
import {load932} from '../effects/rising932.js'
import {load930} from '../effects/pair930.js'
import {decodeActor as decode930} from '../effects/actor.js'
import {load928} from '../effects/resonator928.js'
import {load925} from '../effects/formula925.js'
import {load915} from '../effects/runner915.js'
import {shooting913} from '../effects/shooting913.js'
import {refined} from '../effects/skin909.js'
import {readFileSync as read} from 'node:fs'
import {resolve} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {calibrationActor} from '../effects/actor.js'
import {bodySize,layout} from '../effects/procession.js'
import assert from 'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')
export function priority(code){
 const star909=true,loadActor=()=>null
  const model=+code===80666118?
   load940(+code).catch(e=>{throw e}):+code===77075360?
   load938(+code).catch(e=>{throw e}):[9742784,37799519].includes(+code)?
   load936(+code).catch(e=>{throw e}):[13764881,89127526].includes(+code)?
   load934(+code).catch(e=>{throw e}):+code===66141736?
   load932().catch(e=>{throw e}):[63977008,53855409].includes(+code)?
   load930(+code,decode930).catch(e=>{throw e}):[62991792,34761841].includes(+code)?
   load928(+code).catch(e=>{throw e}):+code===50091196?
   load925().catch(e=>{throw e}):+code===60800381?
   refined(923).catch(e=>{throw e}):+code===35952884?
   refined(921).catch(e=>{throw e}):+code===97489701?
   refined(919).catch(e=>{throw e}):+code===70902743?
   refined(true).catch(e=>{throw e}):+code===11069680?
   load915().catch(e=>{throw e}):+code===24696097?
   shooting913().catch(e=>{throw e}):star909&&+code===44508094?refined().catch(e=>{throw e}):loadActor(code)

 return model
}
export async function inspect(dir,k,r,target,save){
 const prev=global.fetch
 let file,bytes,src
 global.fetch=async url=>{
  file=url.slice(1)+'.gz'
  assert.match(file,/^[a-z0-9-]+\.json\.gz$/)
  bytes=read(resolve(dir,file))
  src=JSON.parse(gunzipSync(bytes))
  return {ok:true,json:async()=>structuredClone(src)}
 }
 try{
  const a=await priority(+k)
  if(!a)return null
  assert.equal(a.code,+k)
  const o=calibrationActor(a),l=layout(o)
  assert.equal(l.target,target)
  const v=new Float32Array(o.children[0].children.slice(0,a.parts.length).flatMap(x=>Array.from(x.geometry.attributes.position.array)))
  const mask=Buffer.from(l.mask,'base64')
  assert.equal(v.length,3*l.count);assert.equal(mask.length,Math.ceil(l.count/8))
  let t=[]
  for(let i=0;i<l.count;i++)if(mask[i>>3]&(1<<(i%8)))t.push(r.axis.reduce((s,x,j)=>s+x*v[3*i+j],0))
  t.sort((a,b)=>a-b)
  const q=p=>{let x=p*(t.length-1),i=Math.floor(x);return t[i]+(t[i+1]-t[i])*(x-i)}
  const scale=bodySize(o),projection=q(.99)-q(.01)
  assert.ok(projection>0&&Math.abs(scale*l.length-target)<1e-9)
  const parts=a.parts.map(([i,u,f])=>[i,Array.from(u),Array.from(f)])
  if(save)save({pos:Buffer.from(v.buffer).toString('base64'),mask:l.mask,images:src.images,parts})
  o.dispose()
  return {file,sha:sha(bytes),vertices:sha(Buffer.from(v.buffer)),topology:sha(JSON.stringify(parts)),mask:sha(mask),length:l.length,projection,scale}
 }finally{global.fetch=prev}
}
