import {recordedRide} from './recorded-ride.mjs'

// Presentation follows original decision times, including quiet intervals.
// A later state supersedes an unfinished effect exactly as it does in live play.
export async function reel(host,{clock,stream,receive,seat,tracks,ensureModel,loadCards,diag,initSound,pass}){
 const {meta,track,frames,index,path,passes=[]}=host
 const ride=recordedRide(path,seat)
 const audio=initSound(host.voices||[])
 const first=frames.findIndex(f=>!f.intro)
 const initial=frames[index].at
 let step=index,start=clock.now(),time=initial,playing=false,started=false,finished=false
 let seekTo=host.offset?Math.min(initial+host.offset,(frames[index+1]?.at??(initial+60000))-0.01):null
 let passIndex=passes.findIndex(v=>v[0]>=initial)
 const before=frames[Math.max(first,index-1)].game
 const ids=before.sides.flatMap(s=>s.field.filter(c=>c?.code).map(c=>c.code))
 await Promise.all([loadCards([...ids,...before.sides[seat].hand]),...ids.map(ensureModel)])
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
  const action=board(step,false)
  if(step===frames.length-1)Promise.resolve(action).then(()=>clock.wait(500)).then(()=>{
   if(finished)return
   finished=true;playing=false;clock.set(true,clock.speed);mark();host.end()
  }).catch(fail)
 }
 function fail(e){
  playing=false;diag.failure(e);host.fail('演出中断，请检查诊断包')
 }
 function frame(){
  if(playing){
   time=initial+clock.now()-start
   if(seekTo!=null){
    // Once a long idle interval is reached the sampled path can be read directly.
    time=time-initial>15000?seekTo:Math.min(time,seekTo)
   }
   if(!started){started=true;enter()}
   while(step+1<frames.length&&frames[step+1].at<=time){step++;enter()}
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
  playing=!stop&&!finished
  clock.set(!playing,rate);audio.set(!playing,rate,sound)
 }
 if(index<=first){
  receive({...packet(),seq:-21,stage:index===0?'count':'race',still:true})
  drive()
 }else await board(index-1,true)
 clock.set(true,1);mark()
 clock.onFrame(()=>{try{frame()}catch(e){fail(e)}})
 frame()
 host.ready({control,update(){mark();diag.download()},now:()=>Math.max(0,Math.round(time-frames[step].at))})
 if(seekTo!=null)control(false,2,false)
}
