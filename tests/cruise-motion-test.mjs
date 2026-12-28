import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {bodyAnchor} from '../effects/body-anchor.js'
import {Mesh,Group,BufferAttribute,BufferGeometry,ShaderMaterial} from 'three'
import {rig983} from '../effects/rig983.js'

const span=a=>Math.max(...a)-Math.min(...a)
const failures=[]
function check(actor,managed,synthetic=false){
 const o=new Group()
 o.add(new Group())
 o.actor=actor
 const pos=new BufferAttribute(new Float32Array(actor.clips.idle[0][6].length),3)
 const geometry=new BufferGeometry()
 geometry.setAttribute('position',pos)
 o.children[0].add(new Mesh(geometry))
 const rig=o.perform983=rig983(o,{pos,geometry,material:new ShaderMaterial()})
 rig.step(10,{speed:145,steer:0,bend:0},null)
 const local=[],body=[]
 function sample(t){
  rig.pose(t,null)
  body.push(synthetic?pos.getY(0):bodyAnchor(o).y)
  local.push(pos.getY(1)-pos.getY(0))
 }
 for(let j=0;j<360;j++)sample(j/30)
 const id=synthetic?(managed?'moving':'static'):actor.code
 console.log('cruise',id,'body',span(body),'relative',span(local))
 if(managed&&!synthetic){
  // Measure the rendered torso, allowing residual motion from local joints.
  const r=actor.rig983,wait=r.rose?.wait??r.wii60.wait
  const y=r.names.indexOf('GlobalSRT')*12+7
  const travel=span(wait.map(row=>row[y]))
  if(!(span(body)<travel*.2))failures.push(id+' excessive torso travel '+span(body))
 }
 if(!!rig.cruiseManaged!==managed)failures.push(id+' cruise ownership')
 if(!synthetic)assert(span(local)>1e-6,id+' lost local motion')
 if(synthetic){
  assert(span(local)>.07)
  if(managed){
   if(span(body)>1e-5||Math.abs(body[0]-.08)>1e-5)failures.push('body must stay at its neutral height')
   for(let j=0;j<local.length;j++)assert(Math.abs(local[j]-.04*Math.cos(j*Math.PI/24))<1e-5)
  }else assert(span(body)>.01,'procedural flight must remain active')
  rig.pose(12,0,'Summon')
  assert.equal(pos.getY(0),2)
  rig.pose(13,null)
  rig.pose(14,.59,'Attack')
  assert(pos.getY(0)>1)
  rig.pose(15,1,'Attack')
  rig.pose(16,null)
  assert(Math.abs(pos.getY(0))<.2)
  rig.pose(17,.45,'Hit')
  assert(Number.isFinite(pos.getY(0)))
  rig.pose(18,null)
  assert(Math.abs(pos.getY(0))<.2)
 }
}

// A stationary parent, a moving body and a separately moving tip.
// Pose through the same skinning and transition code used in a duel.
const matrix=y=>[1,0,0,0,0,1,0,y,0,0,1,0]
const frame=y=>[0,y,0,1,1,1,new Uint16Array(6)]
const wait=Array.from({length:96},(_,j)=>{
 const y=.08+.02*Math.sin(j*Math.PI/48)
 return [...matrix(0),...matrix(y),...matrix(y+.04*Math.cos(j*Math.PI/24))]
})
const fixture={code:73580471,clips:{idle:[frame(0)],enter:[frame(2)]},rig983:{
 names:['root','GlobalSRT','tip'],parents:[-1,0,1],center:Array.from({length:3},()=>[0,0,0]),
 j:[[1,0,0,0],[2,0,0,0]],w:[[1,0,0,0],[1,0,0,0]],anchors:{points:{},indices:{}},
 rose:{wait,attack:Array.from({length:193},()=>[...matrix(0),...matrix(1.5),...matrix(1.6)])}
}}
const control=structuredClone(fixture)
for(const row of control.rig983.rose.wait){
 row[31]-=row[19]-.08
 row[19]=.08
}
const original=structuredClone(wait)
check(fixture,true,true)
assert.deepEqual(wait,original)
check(control,false,true)

if(process.env.RD_PACK){
 for(const code of [73580471,30983281,87451661,7391448,9365703,36472900,97021916]){
  const file=join(process.env.RD_PACK,'local','assets','actor'+code+'.json.gz')
  if(!existsSync(file))continue
  const actor=JSON.parse(gunzipSync(readFileSync(file)))
  if(!actor.rig983?.rose&&!actor.rig983?.wii60)continue
  const f=actor.clips.idle[0],bytes=Buffer.from(f[6],'base64')
  f[6]=new Uint16Array(bytes.buffer,bytes.byteOffset,bytes.length/2)
  check(actor,[73580471,30983281,87451661].includes(code))
 }
}
assert.deepEqual(failures,[])
