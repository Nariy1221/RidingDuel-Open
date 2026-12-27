import {reel} from './reel.js'
import {encodeRide,decodeRide} from './movie-motion.mjs'
// This module runs only inside a dedicated, read-only replay document.
export function movieClock(){
 let time=performance.now(),last=null,paused=true,speed=1,redraw=true
 let hook
 const timers=new Set()
 const now=()=>time
 // Scene effects and the presentation scheduler must see the same clock.
 performance.now=now
 function later(fn,ms){
  const t={at:time+ms,fn};timers.add(t);return t
 }
 const wait=ms=>new Promise(resolve=>later(resolve,ms))
 function frame(real,draw){
  const dt=last==null?0:Math.max(0,Math.min(70,real-last))
  last=real
  if(paused&&!redraw)return
  redraw=false
  if(!paused){
   time+=dt*speed
   for(const t of [...timers])if(time>=t.at){timers.delete(t);t.fn()}
  }
  hook?.()
  draw(time)
 }
 function set(stop,rate){
  speed=rate;paused=stop;last=null;redraw=true
  for(const a of document.getAnimations()){
   a.playbackRate=speed
   if(stop)a.pause()
   else if(a.playState==='paused')a.play()
  }
 }
 return {now,later,wait,frame,set,onFrame:fn=>hook=fn,get speed(){return speed},get paused(){return paused}}
}
export async function mountMovie(options){
 const {clock,stream,receive,seat,tracks,ensureModel,loadCards,diag,audioState}=options
 if(parent===window||!parent.openMovie)throw Error('请从录像库打开')
 const host=parent.openMovie(window)
 if(!host)return
 const {meta,track,frames,index}=host
 if(!tracks.apply(track,false))throw Error('当前素材包与原赛道不匹配，请换回录制时的素材')
 if(meta.schema===2)return reel(host,options)
 const prepare=async g=>{
  const ids=g.sides.flatMap(s=>s.field.filter(c=>c?.code).map(c=>c.code))
  await Promise.all([loadCards([...ids,...g.sides[seat].hand]),...ids.map(ensureModel)])
 }
 const before=Math.max(0,index-1)
 await prepare(frames[before].game)

 let step=index,start=clock.now(),playing=false,ended=false
 let target=host.offset
 const stopAtTarget=()=>{
  if(!target)return
  target=0
  clock.set(true,1)
  host.located()
 }
 function locate(){
  if(!target)return
  if(clock.now()-start>=target)return stopAtTarget()
  requestAnimationFrame(locate)
 }
 function show(i,still){
  const f=structuredClone(frames[i])
  const g=f.game
  g.history=host.history.slice(0,f.historyEnd);g.events=still?[]:f.events;g.lines=still?undefined:f.lines
  if(still)g.frames=[]
  return receive({type:'state',track,stage:g.winner==null?'duel':'end',seq:still?-2:f.seq,world:meta.world,leader:meta.first,stamp:clock.now(),origin:still?decodeRide(host.ride):undefined,ready:[true,true],reset:[false,false],online:[true,true],race:still?frames[index].race:f.race,game:g,still})
 }
 function mark(){
  diag.movie({id:meta.id,step,seat,ride:encodeRide(stream.origin()),turn:frames[step].game.turn,ms:Math.round(clock.now()-start)})
 }
 function control(stop,rate,sound){
  clock.set(stop,rate)
  audioState(stop,sound)
  if(!stop&&!playing&&!ended){playing=true;run().catch(e=>{diag.failure(e);host.fail('演出中断，请重新定位')})}
 }
 async function run(){
  for(;step<frames.length;){
   start=clock.now()
   const action=show(step,false)
   mark();host.progress(step,encodeRide(stream.origin()))
   await action
   await clock.wait(frames[step].events.length?500:200)
   if(target){stopAtTarget();await clock.wait(1)}
   if(step===frames.length-1)break
   step++
  }
  ended=true;clock.set(true,clock.speed);mark();host.end()
 }
 await show(before,true)
 start=clock.now();mark()
 clock.set(true,1)
 const update=()=>{mark();diag.download()}
 host.ready({control,update,now:()=>Math.round(clock.now()-start)})
 if(target){control(false,2,false);requestAnimationFrame(locate)}
}
