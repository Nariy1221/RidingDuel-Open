// Pure presentation data shared by the game server and the browser.
// Older packs predate profiles. Keep their existing route and timing choices.
export const fieldActors={
 10875327:{size:184,lift:4,x:-57,z:172},
 93483212:{size:131,lift:0,x:-48,z:165}
}
const legacy={
 44508094:0,24696097:170,97489701:171,52687916:159,70902743:5,73580471:14,
 50321796:111,25862681:139,70780151:124,74860293:162,60800381:1,7391448:9,
 14898066:48,9365703:4,11069680:189,63977008:3,97021916:8,36472900:2
}

export const attacks={
 beam:0,flare:5,petals:14,bolt:8,strike:1,slash:9,rush:4,jab:3,leap:2,glide:189,
 meteor:170,blast:171,trident:159,lance:111,orbs:139,pulse:124,barrage:162,axe:48
}
const materials={...attacks,ivory:31,metal:145,plain:-1}
const options=new Set(['attack','material','span','lift','entry','contact','origin','color','tint','reach','range','baseModel','pitch','aura','auraColor','trailColor'])
const number=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max
const color=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)
export const styles=Object.assign(Object.create(null),legacy)
const active=new Map()
export function sharedBase(code){
 for(const p of active.values())if(p.baseModel===code)return true
 return false
}
export function profile(code){return active.get(Number(code))}
export function materialFor(code){
 const name=profile(code)?.material
 return name?materials[name]:code===89631139?31:code===46263076?145:styles[code]
}
export const beamStyles=new Set([0,5,8,14])
export const ranged=new Set([...beamStyles,162,111,124,139,159,171])
export function validateProfile(p,code){
 if(!p||typeof p!=='object'||Array.isArray(p))return false
 if(p.attack!==undefined&&(typeof p.attack!=='string'||!Object.hasOwn(attacks,p.attack)))return false
 if(fieldActors[code]||p.attack==='meteor'&&+code!==24696097||+code===24696097&&p.attack&&p.attack!=='meteor')return false
 const id=attacks[p.attack]??legacy[code]??3
 for(const [key,v] of Object.entries(p)){
  if(!options.has(key))return false
  switch(key){
   case 'attack':break
   case 'material':if(typeof v!=='string'||!Object.hasOwn(materials,v))return false;break
   case 'span':if(!number(v,.1,20))return false;break
   case 'lift':if(!number(v,0,20))return false;break
   case 'contact':if(!number(v,.1,.9)||id===162||id===170)return false;break
   case 'entry':if(!['auto','red'].includes(v))return false;break
   case 'baseModel':if(!Number.isInteger(v)||!number(v,1,999999999)||fieldActors[v]||v===+code)return false;break
   case 'pitch':if(!number(v,-.45,.45))return false;break
   case 'aura':if(!['accel_cone','radiant_glow','dark_aura','flame_cloak'].includes(v))return false;break
   case 'auraColor':case 'trailColor':case 'color':case 'tint':if(!color(v))return false;break
   case 'range':if(!ranged.has(id)||!number(v,3,18))return false;break
   case 'origin':case 'reach':
    if(key==='origin'?!beamStyles.has(id):ranged.has(id))return false
    if(!Array.isArray(v)||v.length!==3||!v.every(n=>number(n,-10,10)))return false
    break
  }
 }
 return true
}
export function installProfiles(ids,config={}){
 active.clear()
 for(const key of Object.keys(styles))delete styles[key]
 Object.assign(styles,legacy)
 for(const code of ids){
  if(fieldActors[code])continue
  const p=config?.[code]
  if(p&&validateProfile(p,code))active.set(+code,p)
  const name=profile(code)?.attack
  styles[code]=name?attacks[name]:legacy[code]??3
 }
}
export function accent(code,fallback){
 const color=profile(code)?.color
 return color?parseInt(color.slice(1),16):fallback
}
