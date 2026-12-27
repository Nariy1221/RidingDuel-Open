import {parseCustomRoute,sampleCurvature} from './route.mjs'
import catalog from './map-data.mjs'
import {BUILTIN_TRACKS,getTrack,hasMaps} from './tracks.mjs'

// Shared track physics & room-sync specification used by both server and client.
// Coordinate contract:
//   x in [-6.7, +6.7]: -X = left lane, +X = right lane
//   curvature > 0: right bend (+X is inside)
//   curvature < 0: left bend  (-X is inside)
//   |curvature| <= STRAIGHT_DEADZONE: straight (zero inside-lane bonus on either side)
export const TRACK_VERSION=1
export const DEFAULT_GATE_METERS=230
export const STRAIGHT_DEADZONE=0.0012
const FULL_BEND_CURVATURE=0.0062
const SPRINT_CURV_THRESHOLD=0.0020
const MAX_CUSTOM_JSON_BYTES=65536
const MAX_CUSTOM_POINTS=2000

const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))

// Deterministic 64-bit hex fingerprint (dual FNV-1a) working identically in Node and browsers.
export function hashString(text){
 let h1=0x811c9dc5,h2=0x01000193
 for(let i=0;i<text.length;i++){
  const c=text.charCodeAt(i)
  h1=Math.imul(h1^c,0x01000193)>>>0
  h2=Math.imul(h2^(c+i),0x85ebca6b)>>>0
 }
 return h1.toString(16).padStart(8,'0')+h2.toString(16).padStart(8,'0')
}

// Signed normalized bend strength in [-1, +1] at a bike's own distance (wraps across laps).
// Returns 0 on straights; > 0 for right bends; < 0 for left bends.
export function bendStrength(route,meters){
 if(!route)return 0
 const c=sampleCurvature(route,meters)
 const mag=Math.abs(c)
 if(mag<=STRAIGHT_DEADZONE)return 0
 const norm=clamp((mag-STRAIGHT_DEADZONE)/(FULL_BEND_CURVATURE-STRAIGHT_DEADZONE),0,1)
 return Math.sign(c)*norm
}

const gateStations=Object.freeze({
 'earthbound-condor':230,
 'earthbound-giant':260,
 'earthbound-lizard':310,
 'earthbound-monkey':320,
 'earthbound-spider':310,
 'wii-mountain-rev':182,
 'wii-city-rev':250
})

// Deterministic first-bend / sprint gate specification derived purely from route geometry.
// Avoids instant finish (< 180m) and overly long waits (> 320m), with clean straight fallback.
export function computeSprintSpec(route){
 if(!route){
  return {
   gateMeters:DEFAULT_GATE_METERS,
   bonusStart:85,
   turnDir:0,
   mode:'straight',
   hint:'直道冲刺决胜 · 全速抢先过线'
  }
 }
 let entry=null,exitM=null,peakM=null,peakC=0,inRun=false
 for(let m=150;m<=360;m+=4){
  const c=sampleCurvature(route,m)
  if(Math.abs(c)>=SPRINT_CURV_THRESHOLD){
   if(!inRun){
    inRun=true
    entry=m
    exitM=m
    peakM=m
    peakC=c
   }else if(Math.sign(c)===Math.sign(peakC)){
    exitM=m
    if(Math.abs(c)>Math.abs(peakC)){peakC=c;peakM=m}
   }else{
    break
   }
  }else if(inRun){
   if(exitM-entry>=24)break
   // Too short / residual tail of starting corner -> keep scanning for a real bend
   inRun=false;entry=null;exitM=null;peakM=null;peakC=0
  }
 }
 if(entry==null||(exitM-entry)<24){
  return {
   gateMeters:DEFAULT_GATE_METERS,
   bonusStart:DEFAULT_GATE_METERS,
   turnDir:0,
   mode:'straight',
   hint:'直道冲刺决胜 · 全速抢先过线'
  }
 }
 const turnDir=peakC>0?1:-1
 // Keep a usable inside-lane run. On long tightening bends place the line
 // before the apex, on opening bends move it toward the exit.
 const tuned=BUILTIN_TRACKS.some(tr=>tr.route===route)?gateStations[route.id]:null
 const gateMeters=tuned??Math.round(clamp(Math.max(peakM+24,entry+56),180,320)/2)*2
 const bonusStart=Math.max(85,Math.min(gateMeters-50,entry-20))
 return {
  gateMeters,
  bonusStart,
  turnDir,
  mode:'bend',
  hint:turnDir>0?'争夺先攻 · 右弯贴右侧加速':'争夺先攻 · 左弯贴左侧加速'
 }
}

// Opening-sprint inside-lane speed bonus (+0..+17 km/h) aligned with actual curve direction.
export function openingInsideBonus(route,meters,x,sprint){
 if(!route||!sprint||sprint.turnDir===0||meters<sprint.bonusStart)return 0
 const b=bendStrength(route,meters)
 if(b===0)return 0
 const dir=Math.sign(b)
 const align=Math.max(0,1-Math.abs(x-dir*4)/3)
 return align*Math.abs(b)*17
}

// Duel-phase cruise inside-lane speed adjustment (-4.5..+4.5 km/h) sampled at each bike's own meters.
export function cruiseInsideBonus(route,meters,x){
 if(!route)return 0
 const b=bendStrength(route,meters)
 if(b===0)return 0
 return clamp(x/2,-1,1)*b*4.5
}

// Normalize and strictly validate a custom track payload before hashing/parsing.
export function normalizeCustomPayload(input){
 let raw=input
 if(typeof raw==='string'){
  if(raw.length>MAX_CUSTOM_JSON_BYTES)throw new Error('自定义路线文件过大（上限 64KB）')
  raw=JSON.parse(raw)
 }
 if(!raw||typeof raw!=='object')throw new Error('自定义路线必须是 JSON 对象或点数组')
 const ptsSrc=Array.isArray(raw)?raw:raw.points
 if(!Array.isArray(ptsSrc)||ptsSrc.length<4)throw new Error('自定义路线至少需要 4 个控制点')
 if(ptsSrc.length>MAX_CUSTOM_POINTS)throw new Error('自定义路线控制点过多（上限 2000）')
 const points=ptsSrc.map(p=>{
  const x=Array.isArray(p)?Number(p[0]):Number(p?.x)
  const z=Array.isArray(p)?Number(p[1]):Number(p?.z)
  if(!Number.isFinite(x)||!Number.isFinite(z))throw new Error('自定义路线存在无效坐标')
  return [Math.round(x*1000)/1000,Math.round(z*1000)/1000]
 })
 const obj={
  name:String(raw.name||catalog.name).slice(0,40),
  theme:BUILTIN_TRACKS.some(t=>t.theme===raw.theme)?raw.theme:catalog.defaultTheme,
  totem:catalog.totems.includes(raw.totem)?raw.totem:catalog.totems[0],
  accent:Number.isFinite(Number(raw.accent))?Number(raw.accent):0xc255ff,
  coreColor:Number.isFinite(Number(raw.coreColor))?Number(raw.coreColor):0xff2a7a,
  targetLength:clamp(Number(raw.targetLength)||2400,800,20000),
  cornerRadius:clamp(Number(raw.cornerRadius)||26,8,160),
  zones:Array.isArray(raw.zones)?raw.zones.slice(0,12).map(z=>({
   from:clamp(Number(z?.from)||0,0,1),
   to:clamp(Number(z?.to)||1,0,1),
   id:String(z?.id||catalog.zones[0].id).slice(0,24),
   label:String(z?.label||z?.id||'区域').slice(0,24)
  })):undefined,
  points
 }
 const canonical=JSON.stringify(obj)
 if(canonical.length>MAX_CUSTOM_JSON_BYTES)throw new Error('自定义路线内容超出 64KB 限制')
 return {payload:obj,canonical,hash:hashString(`v${TRACK_VERSION}:custom:${canonical}`)}
}

const builtinCache=new Map()
for(const tr of BUILTIN_TRACKS){
 const sprint=computeSprintSpec(tr.route)
 const geometry=tr.route.points.map(([x,z])=>[Math.round(x*1000),Math.round(z*1000)])
 const hash=hashString((tr.meta?tr.meta.digest+':':'')+`v${TRACK_VERSION}:builtin:${tr.id}:${Math.round(tr.route.length)}:${sprint.gateMeters}:${sprint.turnDir}:${JSON.stringify(geometry)}`)
 builtinCache.set(tr.id,{
  id:tr.id,
  name:tr.name,
  theme:tr.theme,
  revision:tr.meta?.revision,
  version:TRACK_VERSION,
  hash,
  custom:null,
  route:tr.route,
  sprint
 })
}

export function resolveTrackSpec(spec){
 if(!spec)return builtinCache.get('classic')
 if(typeof spec==='string'){
  if(builtinCache.has(spec))return builtinCache.get(spec)
  throw new Error('未知赛道：'+spec)
 }
 if(typeof spec==='object'){
  if('version' in spec&&spec.version!==TRACK_VERSION)throw new Error('赛道版本不兼容')
  if(spec.id==='custom'||(spec.id==null&&spec.custom!=null)){
   if(!hasMaps)throw Error("未加载扩展地图")
   const src=spec.custom??spec
   const {payload,hash}=normalizeCustomPayload(src)
   const route=parseCustomRoute(payload)
   const sprint=computeSprintSpec(route)
   return {
    id:'custom',
    name:'自定义 · '+route.name,
    theme:route.theme,
    version:TRACK_VERSION,
    hash,
    custom:payload,
    route,
    sprint
   }
  }
  if(typeof spec.id==='string'&&builtinCache.has(spec.id)){
   return builtinCache.get(spec.id)
  }
  throw new Error('未知赛道：'+String(spec.id))
 }
 throw new Error('无效的赛道配置')
}

export function verifyRoomTrack(spec,previous=null){
 if(spec?.version!==TRACK_VERSION)throw new Error('赛道版本不兼容')
 if(!spec.id||Boolean(spec.custom)!==(spec.id==='custom'))throw new Error('房间赛道配置无效')
 if(spec.id==='custom'&&previous?.id==='custom'&&previous.version===spec.version&&previous.hash===spec.hash){
  const {canonical}=normalizeCustomPayload(spec.custom)
  if(canonical===JSON.stringify(previous.custom))return previous
 }
 const local=resolveTrackSpec(spec)
 if(local.revision!==spec.revision)throw new Error('地图数据版本不一致，请刷新游戏')
 if(local.hash!==spec.hash)throw new Error('本地赛道与房间赛道标识不一致')
 return local
}

export function wireTrackSpec(resolved){
 return {
  id:resolved.id,
  name:resolved.name,
  theme:resolved.theme,
  revision:resolved.revision,
  version:resolved.version,
  hash:resolved.hash,
  sprint:resolved.sprint,
  custom:resolved.custom
 }
}

export function getBuiltinTrackSpecs(){
 return BUILTIN_TRACKS.map(t=>builtinCache.get(t.id))
}
