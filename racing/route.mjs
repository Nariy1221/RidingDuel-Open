import catalog from './map-data.mjs'
import * as core from './route-core.mjs'
export {zoneAt,sampleCurvature,integrateLookahead,sampleRoute,centerTarget} from './route-core.mjs'

export function buildClosedRoute(spec){return core.buildClosedRoute(spec,catalog)}
export function finishRoad(spec,pts,step){return core.finishRoad(spec,pts,step,catalog)}

export function parseCustomRoute(input){
 const data=typeof input==='string'?JSON.parse(input):input
 if(!data||typeof data!=='object')throw new Error('JSON 顶层必须是对象')
 const points=Array.isArray(data)?data:data.points
 return buildClosedRoute({
  id:'custom',
  name:data.name||catalog.name,
  theme:data.theme||catalog.defaultTheme,
  totem:data.totem||catalog.totems[0],
  accent:data.accent??0xc255ff,
  coreColor:data.coreColor??0xff2a7a,
  targetLength:data.targetLength??2400,
  cornerRadius:data.cornerRadius??26,
  zones:data.zones,
  points
 })
}
