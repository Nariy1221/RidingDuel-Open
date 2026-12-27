// Reconstruct only the public board. For a strike use the pre-damage field.
export function movieScene(data,seat,index){
 const frame=data.frames[index]
 if(!frame||![0,1].includes(seat))throw Error('录像步骤无效')
 if(frame.intro)throw Error('起跑和抢先请在录像中查看')
 const strike=frame.events.findIndex(e=>e.kind==='strike')
 const play=strike>=0?frame.events[strike]:frame.events.find(e=>e.kind==='arrival')
 const source=strike>=0&&index>0?data.frames[index-1]:frame
 const slots=[seat,1-seat].flatMap(p=>Array.from({length:5},(_,i)=>{
  const c=source.game.sides[p].field[i]
  return c?.position&5?c.code*(c.position&12?-1:1):0
 }))
 const pos=play&&(play.p^seat)*5+play.i
 const slot=slots[pos]?pos:Math.max(0,slots.findIndex(Boolean))
 const target=play?.j>=0?((play.p^seat)^1)*5+play.j:-1
 const action=slot!==pos||!slots[slot]?'idle':strike<0?'entry':slots[slot]>0&&(target<0||slots[target])?'attack':'idle'
 const {speed,meters}=frame.race[seat]
 return {version:1,track:data.track.id,meters:Math.max(0,Math.round(meters)),speed:Math.min(400,Math.max(0,Math.round(speed))),slots,slot,target:action==='attack'?target:-1,action,captureMs:[action==='attack'?Math.min(5000,Math.round(frame.lines?.timing?.[strike]||2000)):action==='entry'?1000:0]}
}
