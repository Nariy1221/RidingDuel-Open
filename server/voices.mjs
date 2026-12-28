import {packWarning} from './startup-messages.mjs'
import {readFileSync,statSync} from 'node:fs'
import {legacyVoices} from './legacy-voices.mjs'

function profile(path,sounds){
 if(!path||statSync(path).size>1024*1024)throw Error('voice file')
 const data=JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''))
 const dict=v=>v&&typeof v==='object'&&!Array.isArray(v)
 const clip=k=>typeof k==='string'&&sounds.has(k)
 const missing=value=>[value].flat().find(k=>typeof k==='string'&&/^[A-Za-z0-9]{1,48}$/.test(k)&&!sounds.has(k))
 const list=v=>Array.isArray(v)&&v.length>0&&v.every(clip)
 const code=n=>/^[1-9]\d{0,9}$/.test(n)
 if(data?.version!==1||!dict(data.events)||!dict(data.cards))throw Error('voice version')
 for(const [key,value] of Object.entries(data.events)){
  if(!/^[a-z][a-zA-Z]*$/.test(key)||!(clip(value)||list(value))){
   const absent=missing(value)
   throw Error(absent?'missing:'+absent:key)
  }
  if(key==='bump'&&(!list(value)||value.length!==4))throw Error(key)
 }
 for(const [id,card] of Object.entries(data.cards)){
  if(!code(id)||!dict(card))throw Error('voice card')
  for(const [key,v] of Object.entries(card)){
   const ok=key==='materials'?Array.isArray(v)&&v.length>0&&v.every(n=>Number.isInteger(n)&&code(n)):
    key==='materialSlot'?v===null||Number.isInteger(v):
    key==='allowTune'||key==='quietArrival'?typeof v==='boolean':
    key==='fallbackTune'?clip(v)||list(v):clip(v)
   if(!ok)throw Error(key)
  }
 }
 for(const table of [data.chainMs??{},data.tuningMs??{}]){
  if(!dict(table)||Object.entries(table).some(([k,n])=>!clip(k)||!Number.isInteger(n)||n<0||n>30000))throw Error('voice time')
 }
 return data
}

export function voiceConfig(profiles){
 const lines=(...keys)=>profiles.flatMap(p=>keys.flatMap(k=>p.events[k]??[]))
 return {profiles,chainMs:Object.assign({},...profiles.map(p=>p.chainMs)),
  tuningMs:Object.assign({},...profiles.map(p=>p.tuningMs)),
  client:{routine:lines('attack','magic','trap','monster'),summon:lines('normal','special'),
   special:lines('special'),bump:lines('bump')}}
}

export function readVoices(ids,get,sounds,skipped){
 if(ids===undefined)return voiceConfig(legacyVoices(sounds))
 try{
  if(!Array.isArray(ids)||ids.length!==2||ids.some(s=>typeof s!=='string'||!/^[a-z0-9_-]{1,48}$/i.test(s)))throw Error('voice ids')
  const available=new Set(sounds)
  return voiceConfig(ids.map(id=>profile(get('local/voices/'+id+'.json'),available)))
 }catch(err){
  skipped.push('voices')
  packWarning(skipped,null,'跳过损坏的语音配置 '+err.message,err)
  const fallback=voiceConfig([0,1].map(()=>({events:{},cards:{}})))
  if(/^missing:[A-Za-z0-9]{1,48}$/.test(err.message))fallback.missing=err.message.slice(8)+'.wav'
  return fallback
 }
}
