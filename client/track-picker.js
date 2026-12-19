import {hasMaps,listTracks,setCustomTrack} from '../racing/tracks.mjs'
import {resolveTrackSpec,verifyRoomTrack} from '../racing/track-physics.mjs'

export function trackPicker({$,seat,solo,setTrack,send,say,getStage}){
 function preference(){try{return localStorage.ridingTrack}catch{}}
 function remember(id){
  try{localStorage.ridingTrack=id;return true}catch{say('赛道仅本次生效');return false}
 }
 const trackSel=$('track'),importTrackBtn=$('importTrack')
 let roomTrack=null,localTrackHash=null,localCustomPayload=null
 function pendingTrackPayload(){
  const cur=trackSel?.value||preference()||'classic'
  if(cur==='custom'&&localCustomPayload)return {id:'custom',custom:localCustomPayload}
  return cur
 }
 function refreshTracks(selectedId,sprintSpec=null){
  if(!trackSel)return
  trackSel.innerHTML=''
  for(const tr of listTracks()){
   const opt=document.createElement('option')
   opt.value=tr.id;opt.textContent=tr.name
   trackSel.append(opt)
  }
  trackSel.value=setTrack(selectedId,sprintSpec)
 }
 function applyRoomTrack(t,force){
  try{
   const local=verifyRoomTrack(t,roomTrack)
   const changed=roomTrack?.hash!==local.hash
   const differed=localTrackHash!==local.hash
   if(force||differed){
    if(local.custom){
     setCustomTrack(local.custom)
     localCustomPayload=local.custom
    }
    refreshTracks(local.id,local.sprint)
    if(trackSel.value!==local.id)throw new Error('无法加载房间赛道')
   }
   if(!roomTrack)$('go').disabled=false
   roomTrack=local
   localTrackHash=local.hash
   if(force||changed||differed)send('trackAck',{hash:local.hash})
   if(differed&&!force)say('房间赛道已同步为 · '+local.name)
   return true
  }catch(e){
   roomTrack=null
   localTrackHash=null
   $('go').disabled=true
   send('trackAck',{hash:null})
   say('同步房间赛道失败 · '+(e.message||e))
   return false
  }
 }
 function locked(stage=getStage()){
  return !hasMaps||(stage!=null&&stage!=='wait')||(!solo&&seat!==0)
 }
 function updateTrackControls(stage){
  if(trackSel)trackSel.disabled=locked(stage)
  if(importTrackBtn)importTrackBtn.disabled=locked(stage)
 }
 let original,unreadable=false
 try{
  if(hasMaps)original=localStorage.ridingCustomTrack
  if(original!=null){
   const spec=resolveTrackSpec({id:'custom',custom:original})
   setCustomTrack(spec.custom)
   localCustomPayload=spec.custom
  }
 }catch{unreadable=true;say('自定义路线不可读取，已保留原存档')}
 const exportRoute=$('exportTrack')
 if(importTrackBtn?.parentElement)importTrackBtn.parentElement.hidden=!hasMaps
 if(hasMaps&&exportRoute)exportRoute.onclick=()=>{
  const raw=localCustomPayload?JSON.stringify(localCustomPayload):original
  if(raw==null)return say('暂无本地自定义路线')
  const link=document.createElement('a')
  link.download=localCustomPayload?'route.json':'route-original.json'
  link.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
 const initialTrack=new URLSearchParams(location.search).get('track')||preference()||'classic'
 refreshTracks(initialTrack)
 try{localTrackHash=resolveTrackSpec(pendingTrackPayload()).hash}catch{}
 updateTrackControls()
 if(trackSel)trackSel.onchange=()=>{
  if(locked()){trackSel.value=roomTrack?.id||trackSel.value;return}
  const payload=pendingTrackPayload()
  try{
   const spec=resolveTrackSpec(payload)
   remember(spec.id)
   localTrackHash=spec.hash
   setTrack(spec.id,spec.sprint)
   send('configure',{track:payload})
  }catch(e){
   say('赛道切换失败 · '+(e.message||e))
  }
 }
 if(importTrackBtn)importTrackBtn.onclick=()=>{
  if(locked())return
  const input=document.createElement('input')
  input.type='file';input.accept='.json,application/json'
  input.onchange=async()=>{
   const file=input.files?.[0]
   if(!file)return
   try{
    const text=await file.text()
    if(locked())return
    const spec=resolveTrackSpec({id:'custom',custom:text})
    setCustomTrack(spec.custom)
    localCustomPayload=spec.custom
    let stored=false
    try{
     if(!unreadable&&localStorage.ridingCustomTrack===original){
      const raw=JSON.stringify(spec.custom)
      localStorage.ridingCustomTrack=raw
      original=raw
      stored=remember('custom')
     }
    }catch{}
    localTrackHash=spec.hash
    refreshTracks('custom',spec.sprint)
    send('configure',{track:{id:'custom',custom:spec.custom}})
    say((stored?'已加载自定义路线 · ':'仅本次加载，未覆盖旧路线 · ')+spec.name)
   }catch(e){
    say('自定义路线解析失败 · '+(e.message||e))
   }
  }
  input.click()
 }
 return {
  payload:pendingTrackPayload,apply:applyRoomTrack,update:updateTrackControls,
  get hash(){return localTrackHash},
  get room(){return roomTrack}
 }
}
