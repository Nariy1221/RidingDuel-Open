import {prepareEntry} from './entry-floor.js'
import {destructionMs} from '../racing/tempo.mjs'
import {poseBounds} from './pose-bounds.js'
import {rig983} from './rig983.js'
import {spec983} from './spec983.js'
import {doppel930,fist930} from './pair930.js'
import {rising932} from './rising932.js'
import {scar940} from './scar940.js'
import {speeder938} from './speeder938.js'
import {synchron936} from './synchron936.js'
import {pair934} from './pair934.js'
import {resonator928} from './resonator928.js'
import {formula925} from './formula925.js'
import {warrior} from './warrior923.js'
import {quasarRay,quasar921} from './quasar921.js'
import {inferno919,wings919} from './nova919.js'
import {redFlight} from './red918.js'
import {runner915} from './runner915.js'
import {rig913} from './shooting913.js'
import {skin909} from './skin909.js'
import {tuck70} from './escort70.js'
import {decodeWings,wingChain} from './wing-chain.js'
import {tailChain,checkChain} from './tail-chain.js'
import {wind} from './cruise.js'
import {decodeRig,articulate} from './appendages.js'
import {createAura} from './aura.js'
import {profile,sharedBase,beamStyles} from './profiles.js'
import {fieldActors} from './field-actor.js'
import {meteorFlight} from './meteor.js'
import {weapon,cannon} from './weapon.js'
import {styles} from './attack-paths.js'
import {shards} from './impact.js'
import {family,nativeFinish} from './material947.js'
import {finish944,surface} from './surface.js'
import {makeFlow,validFlow} from './flow.js'
import {validEmbers,palmFire} from './palm-fire.js'
import * as T from 'three'

const valid=(ok)=>{if(!ok)throw Error('模型增量数据无效')}
const finite=(v,max=100)=>Number.isFinite(v)&&Math.abs(v)<=max

function validRig(r,count,spec){
 const stride=spec?.unit32&&r.names?.length===44?6:4
 const {names,parents,center,j,w,anchors}=r
 const n=names.length
 valid(Array.isArray(names)&&n>0&&n<=100&&new Set(names).size===n&&names.every(x=>typeof x==='string'))
 valid(parents.length===n&&parents.every((v,i)=>Number.isInteger(v)&&v<i&&v>=-1))
 const vector=p=>Array.isArray(p)&&p.length===3&&p.every(x=>finite(x,30))
 valid(center.length===n&&center.every(vector)&&j.length===count&&w.length===count)
 for(let i=0;i<count;i++){
  valid(j[i].length===stride&&j[i].every(x=>Number.isInteger(x)&&x>=0&&x<n))
  valid(w[i].length===stride&&w[i].every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&Math.abs(w[i].reduce((a,b)=>a+b,0)-1)<.001)
 }
 for(const key of [spec.lead,spec.back].filter(Boolean)){
  const ids=anchors.indices[key],mark=anchors.points[key]
  valid(ids?.length?ids.every(x=>Number.isInteger(x)&&x>=0&&x<count):mark&&names.includes(mark.bone)&&vector(mark.p))
 }
}

// Indexed, fixed-topology meshes. Quantization is per frame so a long
// approach does not reduce the precision of the idle or attack pose.
export function decodeActor(data,code){
 const {parts,images,clips,span,lift,period,height,low}=data
 valid(data.version===1&&data.code===code&&Number.isInteger(code))
 const cfg=profile(code)
 const fixed=fieldActors[code]
 valid(!!fixed===!!data.fixed&&(!fixed||span===fixed.size&&lift===fixed.lift))
 valid(finite(span,fixed?240:20)&&[lift,period,height,low].every(v=>finite(v,20))&&span>0&&period>.1&&height>0&&low<=0)
 if(data.entry){
  const {tail,floor,aim,path,size}=data.entry
  if(path)valid(finite(data.entry.span,30)&&data.entry.span>.1&&finite(size,150)&&size>0&&Array.isArray(path)&&path.length===181&&path.every(a=>Array.isArray(a)&&a.length===3&&a.every(x=>finite(x,600))))
  valid(finite(tail,2)&&tail>0&&finite(floor,40)&&Array.isArray(aim)&&aim.length===3&&aim.every(x=>finite(x,600)))
 }
 valid(Array.isArray(images)&&images.length<=32&&images.every(x=>/^data:image\/(?:png|webp);base64,/.test(x)))
 valid(Array.isArray(parts)&&parts.length>0&&parts.length<=64)
 if(data.wrists)valid(styles[code]===162&&Array.isArray(data.wrists)&&data.wrists.length===1001&&
  data.wrists.every(row=>Array.isArray(row)&&row.length===2&&row.every(v=>Array.isArray(v)&&v.length===3&&v.every(n=>finite(n,20)))))
 if(data.anchors){
  const n=({48:1,171:1,159:3,111:1,139:2,124:1})[styles[code]]
  valid(n&&Array.isArray(data.anchors)&&data.anchors.length===49&&data.anchors.every(row=>
   Array.isArray(row)&&row.length===n&&row.every(p=>Array.isArray(p)&&p.length===3&&p.every(v=>finite(v,20)))))
 }
 let count=0
 for(const [image,uv,index,ao,zone] of parts){
  if(ao!=null||zone!=null)for(const channel of [ao,zone])valid(Array.isArray(channel)&&channel.length*2===uv?.length&&channel.every(n=>finite(n,2)))
  valid(Number.isInteger(image)&&images[image]&&Array.isArray(uv)&&uv.length>0&&uv.length%2===0&&uv.every(v=>finite(v)))
  valid(Array.isArray(index)&&index.length>0&&index.length%3===0&&index.every(i=>Number.isInteger(i)&&i>=0&&i<uv.length/2))
  count+=uv.length/2
 }
 valid(count<=65535)
 if(data.wing63!=null){
  valid(parts.length===1&&!!data.smooth&&!fixed)
  data.wing63=decodeWings(data.wing63,count)
 }
 if(data.chain61!=null)valid(!!data.rig60&&checkChain(data.chain61,count))
 if(data.rig60!=null){
  valid(!!data.smooth&&parts.length===1)
  data.rig60=decodeRig(data.rig60,count)
 }
 if(data.smooth){
  let total=0
  valid(parts.length===1&&Array.isArray(data.smooth)&&data.smooth.every(a=>Array.isArray(a)&&(total+=a.length)<=count&&a.every(i=>Number.isInteger(i)&&i>=0&&i%3===0&&i<count*3)))
 }
 if(data.flow!=null)valid(!fixed&&validFlow(data.flow,parts))
 if(data.embers!=null)valid(!fixed&&data.palmVertices&&validEmbers(data.embers,count))
 if(data.palmVertices!=null)valid(data.anchors&&styles[code]===139&&parts.length===1&&
  Array.isArray(data.palmVertices)&&data.palmVertices.length===2&&data.palmVertices.every(ids=>
   Array.isArray(ids)&&ids.length>0&&ids.length<=128&&ids.every(i=>Number.isInteger(i)&&i>=0&&i<count)))
 if(data.reach)valid(Array.isArray(data.reach)&&data.reach.length===3&&data.reach.every(v=>finite(v,10)))
 if(data.mouth)valid(Array.isArray(data.mouth)&&data.mouth.length>0&&data.mouth.length<=count&&
  data.mouth.every(([j,k])=>Number.isInteger(j)&&parts[j]&&Number.isInteger(k)&&k>=0&&2*k<parts[j][1].length))
 if(clips.transition){
  const stride=data.transitionStride??20
  valid(!fixed&&[20,50].includes(stride)&&clips.transition.length>=2*stride&&clips.transition.length%stride===0)
 }
 if(data.rig983){
  valid(Object.hasOwn(spec983,code)&&parts.length===1)
  validRig(data.rig983,count,spec983[code])
  // Only decode the neutral mesh. Keep the old entry duration for the event scheduler.
  const neutral=clips.idle[0]
  if(data.rig983.wii60){
   valid(code===30983281||code===87451661||spec983[code].unit32)
   const all=data.rig983.wii60
   for(const key of ['enter','wait','attack','death']){
    const seq=all[key]
    valid(Array.isArray(seq)&&seq.length>=2&&seq.length<=(code===7391448&&key==="attack"?279:240)&&seq.every(frame=>Array.isArray(frame)&&frame.length===data.rig983.names.length*12&&frame.every(v=>finite(v,200))))
   }
   valid(all.enter.length===Math.round(spec983[code].intro*30)&&all.attack.length>spec983[code].key)
  }
  for(const k of ['idle','guard','attack','hit','enter']){
   if(k==='enter'&&spec983[code].native&&!data.rig983.wii60){valid(clips.enter.length===Math.round(spec983[code].intro*30));continue}
   clips[k]=Array.from({length:k==='enter'?3:2},()=>neutral.slice())
  }
 }
 for(const key of fixed?['idle']:['idle','guard','enter','attack','hit',...(data.junk930?['death']:[]),...(clips.guardHit?['guardHit']:[]),...(clips.transition?['transition']:[])]){
  const frames=clips[key]
  valid(Array.isArray(frames)&&frames.length>1&&frames.length<=(key==='transition'&&count<=4800?1200:600))
  for(const frame of frames){
   valid(Array.isArray(frame)&&frame.length===7&&frame.slice(0,6).every(n=>finite(n)))
   valid(typeof frame[6]==='string'&&frame[6].length===count*8)
   const bytes=atob(frame[6])
   valid(bytes.length===count*6)
   const values=new Uint16Array(count*3)
   for(let i=0;i<values.length;i++)values[i]=bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8)
   frame[6]=values
  }
 }
 if(!fixed){
  const style=styles[code]
  if(style===162)valid(data.wrists)
  if(style===170)valid(parts.length===1&&clips.enter.length>=49)
  if([48,171,159,111,139,124].includes(style))valid(data.anchors)
  if(cfg?.span!=null)data.span=cfg.span
  // A ground rig may carry a raised origin from its native entrance clip.
  if(data.rig983&&spec983[code]?.ground)data.lift=0
  if(cfg?.lift!=null)data.lift=cfg.lift
  if(cfg?.reach)data.reach=cfg.reach
  if(cfg?.entry)data.red=cfg.entry==='red'
 }
 return data
}

const shared=new Map()
export async function loadActor(code){
 const cfg=profile(code),base=cfg?.baseModel??code
 if(!sharedBase(base))return loadBase(base)
 if(!shared.has(base))shared.set(base,loadBase(base).catch(e=>{shared.delete(base);throw e}))
 const data=await shared.get(base)
 if(code===base)return data
 return {...data,code,baseModel:base,pitch:cfg.pitch,span:cfg.span??data.span,lift:cfg.lift??data.lift,
  reach:cfg.reach??data.reach,red:cfg.entry?cfg.entry==='red':data.red}
}
async function loadBase(code){
 const route='/actors/'
 const response=await fetch(route+code+'.json',{signal:AbortSignal.timeout(8000)})
 if(!response.ok)throw Error('缺少模型增量')
 const data=decodeActor(await response.json(),code)
 const prepared=prepareEntry(data,spec983[code])
 const loader=new T.TextureLoader()
 data.images=await Promise.all(data.images.map(async src=>{
  const map=await loader.loadAsync(src)
  map.flipY=false;map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
 }))
 await prepared
 return data
}

const white=new T.Color(0xffffff)
const sat=x=>T.MathUtils.clamp(x,0,1)
// Actor parts always have indexed triangles and tightly packed Float32
// positions. Accumulate the same area-weighted face normals in place.
export function updateActorNormals(geometry){
 const p=geometry.attributes.position.array,idx=geometry.index.array
 let attr=geometry.attributes.normal
 if(!attr){
  attr=new T.BufferAttribute(new Float32Array(p.length),3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('normal',attr)
 }
 const n=attr.array
 n.fill(0)
 for(let j=0;j<idx.length;j+=3){
  const a=3*idx[j],b=3*idx[j+1],c=3*idx[j+2]
  const x=p[c]-p[b],y=p[c+1]-p[b+1],z=p[c+2]-p[b+2]
  const u=p[a]-p[b],v=p[a+1]-p[b+1],w=p[a+2]-p[b+2]
  const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u
  n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz
  n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz
  n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz
 }
 for(let i=0;i<n.length;i+=3){
  const x=n[i],y=n[i+1],z=n[i+2]
  const inv=1/(Math.sqrt(x*x+y*y+z*z)||1)
  n[i]=x*inv;n[i+1]=y*inv;n[i+2]=z*inv
 }
 attr.needsUpdate=true
}


export function animatedActor(data,env={}){
 return buildActor(data,env,false)
}
// The size ledger measures the authored frame zero, before road-following
// offsets. Build a separate instance so measuring cannot reset a live pose.
export function calibrationActor(data){
 return buildActor(data,{},true)
}
function buildActor(data,env,calibration){
 const root=new T.Group(),body=new T.Group(),halo=new T.Group()
 const shield=new T.Mesh(new T.IcosahedronGeometry(.64,1),new T.MeshBasicMaterial({
  color:0x82dafa,wireframe:true,transparent:true,opacity:0,depthWrite:false
 }))
 root.add(body,halo,shield)
 shield.position.y=data.height*.5
 root.materialEnv947=env;root.actor=data;root.fixed=!!data.fixed
 root.span=1;root.height=data.height;root.entryTop=data.height
 const {clips}=data
 const guard={value:0},contact={guard15:guard,hit15:{value:0},fade15:{value:0}}
 let emit,effect,dragon,departurePose
 if(data.code===24696097&&data.parts.length===1&&clips.enter.length>=49){
  root.flight=(...args)=>{
   dragon??=meteorFlight(root)
   root.flightBodies=dragon.bodies
   dragon.draw(...args)
  }
 }
 const palms=root.palmPoints=data.palmVertices?.map(()=>new T.Vector3())
 if(data.quasar921)root.project=(goal,spread,u)=>{
  effect??=quasarRay(root)
  effect.draw(goal,u,root.quasar.lips(),root.quasar.ordinal)
 }
 else if(data.nova919)root.project=(goal,spread,u)=>{
  effect??=inferno919(root)
  const lip=new T.Vector3()
  for(const [j,k] of data.mouth)lip.add(new T.Vector3().fromBufferAttribute(tracks[j].pos,k))
  effect.draw(goal,spread,u,[lip.divideScalar(data.mouth.length)])
 }
 else if(data.anchors||data.wrists)root.project=(goal,spread,u)=>{
  effect??=data.wrists?cannon(root,data.wrists):weapon(root,styles[data.code],data.anchors,profile(data.code)?.color)
  root.weaponPhase=u
  if(palms){
   const xyz=tracks[0].pos.array
   data.palmVertices.forEach((ids,i)=>{
    const point=palms[i].set(0,0,0)
    for(const j of ids){point.x+=xyz[3*j];point.y+=xyz[3*j+1];point.z+=xyz[3*j+2]}
    point.multiplyScalar(1/ids.length)
   })
  }
  effect.draw(goal,spread,u,palms)
 }
 const tracks=data.parts.map(([image,uv,index,ao,zone])=>{
  const geometry=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(uv.length/2*3),3)
  pos.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',pos)
  poseBounds(geometry)
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(index)
  geometry.setAttribute('occlusion',new T.Float32BufferAttribute(ao??new Float32Array(uv.length/2).fill(1),1))
  geometry.setAttribute('zoneAttr',new T.Float32BufferAttribute(zone??new Float32Array(uv.length/2),1))
  const material=data.fixed?new T.MeshBasicMaterial({map:data.images[image],side:T.DoubleSide,fog:false,alphaTest:.2}):surface(data.images[image],data.code,env,{value:0},contact,(data.skin||data.shooting||data.scar940||data.refined||data.junk923||data.sync936||data.res934||data.res928||data.rise932||data.speed938||data.formula925||data.converter?1:-1)*(image+1))
  if(data.fixed)nativeFinish(material,family(data.code),env,finish944,guard)
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false;body.add(mesh)
  return {geometry,pos,material}
 })
 if(data.rig983)root.perform983=rig983(root,tracks[0],calibration)
 if(data.flow)updateActorNormals(tracks[0].geometry)
 if(root.perform983?.melee)root.punch=root.perform983
 if(data.rise932)root.rise=root.punch=rising932(root,tracks)
 if(data.dual930)root.dual=doppel930(root,tracks)
 if(data.junk930)root.punch=fist930(root,tracks)
 if(data.scar940)root.scar=root.punch=scar940(root,tracks)
 if(data.speed938)root.speeder=root.punch=speeder938(root,tracks)
 if(data.sync936)root.tuner936=root.punch=synchron936(root,tracks)
 if(data.res934)root.resonator=pair934(root,tracks)
 if(data.res928)root.resonator=resonator928(root,tracks)
 if(data.formula925)root.formula=formula925(root,tracks)
 if(data.junk923)root.junk=warrior(root,tracks)
 if(data.converter)root.runner=runner915(root,tracks)
 if(data.shooting)root.comet=rig913(root,tracks)
 if(data.quasar921)root.quasar=quasar921(root,tracks)
 if(data.nova919)root.redFlight=wings919(data.period)
 if(data.red918)root.redFlight=redFlight(data.period)
 const rig=data.junk923||data.refined||data.red918||data.nova919?skin909(tracks,data.skin,data.junk923?360:data.nova919?468:data.red918?492:undefined):null
 if(rig&&typeof RD_LAB!=='undefined'&&RD_LAB)root.labJoints=rig.world
 const flow=data.flow?makeFlow(body,tracks[0],data.flow):null
 if(data.embers)root.palmFire=palmFire(root,tracks[0],data.embers)
 const cfg=profile(data.code)
 if(beamStyles.has(styles[data.code])&&(cfg?.origin||!data.mouth)){
  const origin=new T.Vector3(...(cfg?.origin??[0,data.height*.65,.2]))
  root.muzzle=()=>root.localToWorld(origin.clone())
 }else if(!data.quasar921&&beamStyles.has(styles[data.code])&&data.mouth)root.muzzle=()=>{
  const p=new T.Vector3(),v=new T.Vector3()
  for(const [j,k] of data.mouth)p.add(v.fromBufferAttribute(tracks[j].pos,k))
  return root.localToWorld(p.divideScalar(data.mouth.length))
 }
 if(root.perform983&&!root.perform983.melee)root.muzzle=()=>root.localToWorld(root.perform983.point())
 function sample(frames,frame,blend=1){
  if(rig)return rig.sample(frames,frame,blend)
  const i=Math.floor(frame),a=frames[i],b=frames[Math.min(i+1,frames.length-1)],u=frame-i
  const src=a[6],dst=b[6],v=1-u
  const x=a[0]*v+b[0]*u,y=a[1]*v+b[1]*u,z=a[2]*v+b[2]*u
  const ax=a[3]*v,ay=a[4]*v,az=a[5]*v,bx=b[3]*u,by=b[4]*u,bz=b[5]*u
  let offset=0
  for(const {pos} of tracks){
   const out=pos.array
   for(let j=0;j<out.length;j+=3){
    const k=offset+j
    out[j]+=blend*(x+src[k]*ax+dst[k]*bx-out[j])
    out[j+1]+=blend*(y+src[k+1]*ay+dst[k+1]*by-out[j+1])
    out[j+2]+=blend*(z+src[k+2]*az+dst[k+2]*bz-out[j+2])
   }
   offset+=out.length;pos.needsUpdate=true
  }
 }
 root.status=(p,def,guard=+def)=>{root.guard=guard}
 root.fade=(amount,light=0)=>{
  root.localLight?.fade(amount)
  root.scar?.fade(amount)
  root.speeder?.fade(amount)
  root.tuner936?.fade(amount)
  guard.value=root.guard
  for(const {material:m} of tracks){
   if(data.fixed){
    m.opacity=amount;m.transparent=amount<1
    m.color.copy(white).lerp(new T.Color(0x80a5dc),root.guard)
    continue
   }
   const transparent=amount<1||env.style?.value===5
   if(m.transparent!==transparent){m.transparent=transparent;m.needsUpdate=true}
   m.uniforms.alpha.value=m.opacity=amount;m.depthWrite=amount>=.5&&env.style?.value!==5
   m.color.copy(white).multiplyScalar(1+light*.7)
  }
 }
 // Transition samples are captured after joint-space interpolation at
 // multiple idle phases. At each edge use the actual idle or attack clip.
 function transition(u,phase){
  const id=styles[data.code],frames=clips.transition
  const up=id===162?.098:[2,4,48].includes(id)?.125:[159,139,14].includes(id)?.215:.17
  const down=id===162?.87:[111,171,5,14].includes(id)?.745:.79
  if(!frames||u>=up&&u<=down)return false
  const start=u<up,stride=data.transitionStride??20,end=stride/2+1
  const f=(start?u/up:(1-u)/(1-down))*end
  const slot=Math.floor(f),phases=frames.length/stride,p=phase*phases,j=Math.floor(p)
  let total=0
  function add(list,index,w){
   if(w<=0)return
   total+=w
   sample(list,index,w/total)
  }
  function mix(i,w){
   if(i===0)add(clips.idle,phase*(clips.idle.length-1),w)
   else if(i===end)add(clips.attack,(start?up:down)*(clips.attack.length-1),w)
   else{
    const offset=start?i-1:stride-i
    add(frames,stride*j+offset,w*(1-(p-j)))
    add(frames,stride*((j+1)%phases)+offset,w*(p-j))
   }
  }
  mix(slot,1-(f-slot));mix(slot+1,f-slot)
  return true
 }
 function pose(t,u,clip,weight=1,tail=16/30){
  const phase=root.junk?.phase??root.redFlight?.phase??root.star?.phase??(t/data.period)%1
  if(data.fixed){sample(clips.idle,phase*(clips.idle.length-1));return}
  const idle=()=>{
   if(root.guard<1)sample(clips.idle,phase*(clips.idle.length-1))
   if(root.guard>0)sample(clips.guard,((t/data.period)%1)*(clips.guard.length-1),root.guard)
  }
  if(data.nova919&&(clip==='Away'||clip==='Return')){idle();return}
  if(clip==='Summon'){
   const f=u*30,fade=T.MathUtils.smoothstep(f,clips.enter.length,clips.enter.length+tail*30)
   if(fade>0)idle()
   sample(clips.enter,Math.min(f,clips.enter.length-1),1-fade)
   return fade
  }
  if(clip==='Hit'||clip==='Death'){
   const dying=clip==='Death'
   const elapsed=dying?u*destructionMs(0,true,root.guard>.5)/1000:Math.max(0,u*1.32-.15)
   // Preserve the actual contact pose. The captured recoil has several
   // rebounds, so use only its first displacement from neutral to peak.
   if(dying){if(!rig)departurePose??=tracks.map(({pos})=>pos.array.slice())}
   else idle()
   const frames=root.guard>.5&&clips.guardHit?clips.guardHit:clips.hit
   const at=n=>frames[Math.round((frames.length-1)*n/44)]
   const a=at(5),b=at(8)
   const rise=T.MathUtils.smoothstep(elapsed,0,dying?.115:.17)
   const relax=T.MathUtils.smoothstep(elapsed,.17,dying?.57:.82)
   const amount=weight*rise*(1-relax*(dying?.25:1))*(dying?.84:.68)
   if(rig){
    rig.hit(dying,a,b,amount)
    if(dying&&data.junk923)rig.sample(clips.death,u*40,T.MathUtils.smoothstep(u,.06,.37))
    if(dying&&data.red918)rig.sample(clips.death,u*150,T.MathUtils.smoothstep(u,.07,.4))
    return
   }
   let offset=0
   for(const [i,{pos}] of tracks.entries()){
    const out=pos.array
    if(dying)out.set(departurePose[i])
    for(let d=0;d<3;d++)for(let k=d;k<out.length;k+=3){
     out[k]+=amount*(b[d]-a[d]+b[6][k+offset]*b[d+3]-a[6][k+offset]*a[d+3])
    }
    offset+=out.length;pos.needsUpdate=true
   }
   if(dying&&root.punch&&!root.perform983)sample(clips.death,u*63,T.MathUtils.smoothstep(u,.1,.36))
   return
  }
  if(clip==='Attack'){
   if(root.punch&&!root.perform983)u=u<=.68?u/.68*52/77:(52+(u-.68)/.32*25)/77
   if(root.junk)u=root.junk.map(u)
   if(transition(sat(u),phase))return
   if(weight<1)idle()
   sample(clips.attack,sat(u)*(clips.attack.length-1),weight)
   return
  }
  if(u!=null)sample(clips.attack,sat(u)*(clips.attack.length-1))
  else idle()
 }
 root.pose=(t,u,clip,weight,tail)=>{
  root.comet?.clear()
  dragon?.clear()
  if(effect)effect.root.visible=false
  if(clip!=='Death')departurePose=null
  const hit=clip==='Hit'||clip==='Death',j=clip==='Death'?u*destructionMs(0,true,root.guard>.5)/1000:hit?u*1.32-.15:0
  contact.hit15.value=j>0?(root.guard>.5?.11:.31)*Math.exp(-15*j):0
  contact.fade15.value=clip==='Death'?T.MathUtils.smoothstep(u,.18,.93):0
  if(hit&&!emit){
   const counts=tracks.map(x=>x.geometry.index.count),total=counts.reduce((a,b)=>a+b)
   const points=Array.from({length:300},(_,i)=>{
    let j=Math.floor(i*total/300),k=0
    while(j>=counts[k])j-=counts[k++]
    const first=clips.idle[0]
    let index=tracks[k].geometry.index.getX(j)*3
    if(rig||root.scar||root.speeder||root.tuner936||root.rise||root.dual||root.resonator||root.formula||root.comet||root.runner||root.quasar)return new T.Vector3().fromArray(tracks[k].pos.array,index)
    for(let i=0;i<k;i++)index+=tracks[i].pos.array.length
    return new T.Vector3(...[0,1,2].map(d=>first[d]+first[6][index+d]*first[d+3]))
   })
   emit=shards(root,points)
  }
  emit?.(contact.fade15.value,j>0&&j<.42?j/.42:0)
  if(root.quasar){
   const fade=root.quasar.draw(t,u,clip)
   if(!root.perform983&&root.slot70&&u==null)tuck70(root,tracks)
   return fade
  }
  if(root.scar)return root.scar.pose(u,clip)
  if(root.speeder)return root.speeder.pose(u,clip)
  if(root.tuner936)return root.tuner936.pose(u,clip)
  if(root.rise)return root.rise.pose(u,clip)
  if(root.dual)return root.dual.pose(u,clip)
  if(root.resonator)return root.resonator.pose(u,clip)
  if(root.formula)return root.formula.pose(u,clip)
  if(root.runner)return root.runner.pose(u,clip,weight)
  if(root.comet){
   const mix=root.comet.pose(u,clip)
   if(!root.perform983&&root.slot70&&u==null)tuck70(root,tracks)
   return mix
  }
  const fade=root.perform983?root.perform983.pose(t,u,clip,tail):pose(t,u,clip,weight,tail)
  if(data.chain61){
   root.tailChain??=tailChain(root,tracks[0].pos.array,data.chain61)
   root.tailChain.update(t,u,clip)
  }
  if(data.rig60)articulate(root,tracks[0],t,u,clip)
  if(data.wing63){
   root.wingChain??=wingChain(root,tracks[0])
   root.wingChain.update(t,u,clip)
  }
  if(rig)rig.draw(root.star?.apply(null,root.guard,u,clip,fade),clip,root.junk??root.redFlight,root.guard,u,fade)
  else if(root.star)root.star.apply(tracks,root.guard,u,clip,fade)
  else if(!root.perform983&&u==null&&root.glide>0)for(const track of tracks)wind(root,data,track)
  if(!root.perform983&&root.slot70&&u==null)tuck70(root,tracks)
  for(const {geometry} of tracks){
   if(!rig)updateActorNormals(geometry)
   if(data.smooth){
    const n=geometry.attributes.normal.array
    for(const seam of data.smooth){
     let x=0,y=0,z=0
     for(const i of seam){x+=n[i];y+=n[i+1];z+=n[i+2]}
     const d=Math.hypot(x,y,z)
     if(d>.01)for(const i of seam){n[i]=x/d;n[i+1]=y/d;n[i+2]=z/d}
    }
   }
   // Picking uses a cached sphere, invalid after a long entry flight.
   geometry.boundingSphere=null
  }
  root.junk?.finish(clip)
  flow?.update(t)
  root.palmFire?.update(t,u,clip)
  root.aura?.update(clip??(u==null?null:'Attack'))
  return fade
 }
 // Current posed minimum after banking. Exclude particles, tags and shield.
 root.clearRoad=(margin=.025)=>{
  root.updateMatrix()
  const m=root.matrix.elements
  let floor=Infinity
  for(const {pos} of tracks){
   const a=pos.array
   for(let i=0;i<a.length;i+=3)floor=Math.min(floor,a[i]*m[1]+a[i+1]*m[5]+a[i+2]*m[9]+m[13])
  }
  if(floor<margin)root.position.y+=margin-floor
 }
 root.dispose=()=>{
  root.localLight?.dispose()
  root.scar?.dispose()
  root.speeder?.dispose()
  root.tuner936?.dispose()
  root.rise?.dispose()
  root.resonator?.dispose()
  root.formula?.dispose()
  root.junk?.dispose()
  root.quasar?.dispose()
  root.comet?.dispose()
  root.dust?.dispose()
  for(const {geometry,material} of tracks){geometry.dispose();material.dispose()}
  root.aura?.dispose()
  dragon?.dispose()
  flow?.dispose()
  root.palmFire?.dispose()
  effect?.dispose()
  emit?.dispose()
  shield.geometry.dispose();shield.material.dispose()
  root.tag?.dispose();root.removeFromParent()
 }
 root.guard=0;root.pose(0,null)
 const bounds=new T.Box3()
 for(const {geometry} of tracks){
  geometry.computeBoundingBox()
  bounds.union(geometry.boundingBox)
  geometry.boundingBox=null
 }
 root.overviewBounds=bounds.clone()
 root.dimensions=bounds.getSize(new T.Vector3())
 if(cfg?.aura&&!data.fixed){
  root.aura=createAura(halo,root,tracks,cfg)
  root.aura.update()
 }
 return root
}
