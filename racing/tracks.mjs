import {finishRoad,buildClosedRoute,parseCustomRoute} from './route.mjs'
import {wiiTracks} from './wii-routes.mjs'
import data from './map-data.mjs'

// Gentle classic sunset loop for smooth look-ahead curvature without changing classic visuals.
const CLASSIC_LOOP_POINTS=[
 [-140,80],[140,80],[190,30],[160,-60],[60,-100],[-70,-90],[-175,-40],[-185,35]
]

const CLASSIC_ROUTE=buildClosedRoute({
 id:'classic',
 name:'经典 · 逐光环道',
 theme:'classic',
 targetLength:4800,
 cornerRadius:95,
 points:CLASSIC_LOOP_POINTS,
 ...data.overlays?.classic
})

export const hasMaps=data.routes.length>0
export const BUILTIN_TRACKS=[
 {id:'classic',name:CLASSIC_ROUTE.name,theme:'classic',meta:data.overlays?.classic?.meta,route:CLASSIC_ROUTE},
 ...wiiTracks,
 ...data.routes.map(spec=>({id:spec.id,name:spec.name,theme:spec.theme,meta:spec.meta,route:buildClosedRoute(spec)}))
]

if(data.anime){
 const {points,step}=data.anime
 const spec={...data.anime.spec,name:'WRGP · 新童实野大奖赛·动画版 (5.70km)'}
 const route=finishRoad(spec,points,step)
 const index=BUILTIN_TRACKS.findIndex(t=>t.id==='wrgp-circuit')
 if(index!==-1)BUILTIN_TRACKS.splice(index+1,0,{...spec,route,meta:{image:'/wrgp-anime/cover.jpg'}})
}
let customTrack=null

export function setCustomTrack(input){
 if(!hasMaps)throw Error("未加载扩展地图")
 const route=parseCustomRoute(input)
 customTrack={id:'custom',name:'自定义 · '+route.name,theme:route.theme,route}
 return customTrack
}

export function clearCustomTrack(){
 customTrack=null
}

export function listTracks(){
 return customTrack?[...BUILTIN_TRACKS,customTrack]:BUILTIN_TRACKS.slice()
}

export function getTrack(id){
 if(id==='custom'&&customTrack)return customTrack
 return BUILTIN_TRACKS.find(t=>t.id===id)||BUILTIN_TRACKS[0]
}
