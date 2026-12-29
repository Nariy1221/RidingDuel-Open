import {recordedRide} from './recorded-ride.mjs'
import {hasMovement} from './live-delivery.js'

// Archive events live beside the view, whereas live packets put them inside it.
const moving=f=>!f.intro&&hasMovement({...f.game,events:f.events})

// The ride and captured voices use recording time. Only the board depends on
// presentation completion: the next unread frame is the head of the queue.
export async function reel(host,{clock,stream,receive,seat,tracks,ensureModel,loadCards,diag,initSound,pass}){
 const {meta,track,frames,index,path,passes=[]}=host
 const ride=recordedRide(path,seat)
 const audio=initSound(host.voices||[])
 const first=frames.findIndex(f=>!f.intro)
 const initial=frames[index].at
 let step=index,start=clock.now(),time=initial,playing=false,started=false,finished=false
 let seekTo=host.offset?initial+host.offset:null
 let pending=false,queuedThrough=index
 const stale=()=>finished||host.current?.()===false
 let passIndex=passes.findIndex(v=>v[0]>=initial)
 const before=frames[Math.max(first,index-1)].game
 const ids=before.sides.flatMap(s=>s.field.filter(c=>c?.code).map(c=>c.code))
 await Promise.all([loadCards([...ids,...before.sides[seat].hand]),...ids.map(ensureModel)])
 if(stale())return
 // Prewarm the next visible models without delaying a prompt or a voice.
 function warm(i){
  for(const f of frames.slice(i,i+3))if(!f.intro){
   for(const side of f.game.sides)for(const c of side.field.slice(0,5))if(c?.position&5)Promise.resolve(ensureModel(c.code)).catch(()=>{})
  }
 }
 warm(index)
 stream.read=()=>ride.read(time)
 stream.add=()=>{}
 const packet=()=>({type:'state',track,world:meta.world,leader:meta.first,ready:[true,true],reset:[false,false],online:[true,true],race:ride.pair(time),stamp:time})
 function drive(){
  const stage=time<meta.launch?'count':'race'
  receive({type:'race',stage,stamp:time,race:ride.pair(time),left:Math.max(0,Math.ceil((meta.launch-time)/50)),sprint:track.sprint})
 }
 function board(i,still){
  const f=frames[i],game=structuredClone(f.game)
  game.events=still?[]:structuredClone(f.events);game.lines=still?undefined:structuredClone(f.lines);game.history=host.history.slice(0,f.historyEnd)
  if(still)game.frames=[]
  return receive({...packet(),stage:game.winner==null?'duel':'end',game,seq:still?-20:f.seq,still})
 }
 function mark(){
  const row=frames[step]
  diag.movie({id:meta.id,seat,step,turn:row.game.turn,ms:Math.max(0,Math.round(time-row.at)),at:Math.round(time),meters:ride.pair(time).map(r=>Math.round(r.meters*1000)/1000)})
 }
 function enter(){
  const f=frames[step]
  host.progress(step)
  diag.record('movie-step',step,f.at,Math.round(time))
  mark()
  if(f.intro){
   if(f.intro==='count'&&!audio.hasVoices)pass('start'+meta.world,false)
   return
  }
  warm(step+1)
  const owner=step,action=board(step,false)
  pending=!!action?.then
  Promise.resolve(action).then(async()=>{
   if(stale()||step!==owner)return
   pending=false
   if(owner!==frames.length-1){
    if(playing)advance()
    return
   }
   await clock.wait(500)
   if(stale())return
   if(seekTo!=null){seekTo=null;host.located()}
   control(true,clock.speed,false)
   finished=true;mark();host.end()
  }).catch(e=>{if(step===owner)fail(e)})
 }
 function advance(){
  // An offset belongs to this step, including time spent waiting past the
  // next recorded timestamp. Seeking replaces the document, not its queue.
  while(seekTo==null&&step+1<frames.length&&frames[step+1].at<=time){
   if(pending&&(step<queuedThrough||moving(frames[step])||moving(frames[step+1]))){
    // As with liveDelivery, everything arriving behind a blocked movement
    // is ordered, even when two queued prompts have no movement themselves.
    queuedThrough=Math.max(queuedThrough,step+1)
    while(queuedThrough+1<frames.length&&frames[queuedThrough+1].at<=time)queuedThrough++
    return
   }
   step++;enter()
  }
 }
 function dispose(){
  finished=true;playing=false
  clock.onFrame(null)
  clock.set(true,clock.speed);audio.set(true,clock.speed,false)
 }
 function fail(e){
  if(stale())return
  dispose();diag.failure(e);host.fail('演出中断，请检查诊断包')
 }
 function frame(){
  if(stale())return
  if(playing){
   time=initial+clock.now()-start
   if(seekTo!=null){
    // Once a long idle interval is reached the sampled path can be read directly.
    time=time-initial>15000?seekTo:Math.min(time,seekTo)
   }
   if(!started){started=true;enter()}
   advance()
   while(passIndex>=0&&passIndex<passes.length&&passes[passIndex][0]<=time){
    if(!audio.hasVoices)pass(passes[passIndex][1],true)
    passIndex++
   }
  }
  if(frames[step].intro)drive()
  audio.tick(time)
  host.time(time)
  if(seekTo!=null&&time>=seekTo){
   start=clock.now()-(time-initial);seekTo=null;host.located()
  }
 }
 function control(stop,rate,sound){
  if(stale())return
  playing=!stop&&!finished
  clock.set(!playing,rate);audio.set(!playing,rate,sound)
 }
 if(index<=first){
  receive({...packet(),seq:-21,stage:index===0?'count':'race',still:true})
  drive()
 }else await board(index-1,true)
 if(stale())return
 clock.set(true,1);mark()
 clock.onFrame(()=>{try{frame()}catch(e){fail(e)}})
 frame()
 host.ready({control,dispose,update(){mark();diag.download()},now:()=>Math.max(0,Math.round(time-frames[step].at))})
 if(seekTo!=null)control(false,2,false)
}
