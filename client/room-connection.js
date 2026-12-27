export function roomConnection({seat,solo,track,state,receive,offline,occupied,say,record=()=>{}},env=globalThis){
 const key=(solo?'solo-':'riding-')+seat
 let token
 try{token=env.sessionStorage.getItem(key)}catch{}
 let socket,pending=null,soloLost=false,rejected=false,serial=0
 function clearAnswer(){
  if(pending)env.clearTimeout?.(pending.timer)
  pending=null
 }
 function send(type,args={}){
  if(socket?.readyState!==1)return false
  try{socket.send(JSON.stringify({type,...args}));return true}
  catch{socket.close();return false}
 }
 function connect(){
  const ws=socket=new env.WebSocket('ws://'+env.location.host+(solo?'/?cpu='+(1-seat):''))
  let blocked=false
  ws.onopen=()=>{
   if(socket!==ws)return
   record('join',seat,Number(solo))
   let training
   if(typeof RD_LAB!=='undefined'&&RD_LAB&&solo&&new URLSearchParams(env.location.search).has('training')){
    training=JSON.parse(env.sessionStorage.getItem('rd.training')||'null')
   }
   send('join',{seat,token,...(training?{training}:{}),...(solo||seat===0?{track:track()}:{})})
  }
  ws.onmessage=e=>{
   if(socket!==ws||blocked)return
   const a=JSON.parse(e.data)
   if(a.type==='busy'){
    blocked=true
    occupied()
    say('此座位已占用，请返回原窗口或从另一侧重开')
    return
   }
   if(a.type==='welcome'){
    token=a.token
    try{env.sessionStorage.setItem(key,token)}catch{}
    if(solo&&new URLSearchParams(env.location.search).get('world')==='1')send('configure',{world:1})
    return
   }
   receive(a)
  }
  ws.onclose=e=>{
   if(socket!==ws)return
   record('disconnected',e?.code)
   socket=null
   clearAnswer()
   if(blocked)return
   const msg=state()
   if(solo&&msg&&msg.stage!=='wait')soloLost=true
   if(msg)offline()
   say(disconnectHint())
   env.setTimeout(connect,1200)
  }
 }
 function disconnectHint(){
  return soloLost?'单人对局已中断，正在返回准备页…':'本机连接中断，正在重连…'
 }
 function lobbyHint({online,ready}){
  if(solo)return soloLost?'单人对局已中断，进度未保留 · 请重新准备':'电脑已就绪 · 按住 W 加速，抢先通过先攻线'
  if(!online[1-seat])return '等待另一位骑手加入'
  if(ready[seat])return '已准备，等待对手'
  return ready[1-seat]?'对手已准备 · 点击准备起跑':'本地双人 · 率先通过先攻线的一方先攻'
 }
 // Only accept state after the room's track has been verified.
 function sync(a,change){
  record('state',a.seq,['wait','count','race','duel','end','error'].indexOf(a.stage),a.game?.turn,a.game?.phase)
  if(a.reply)record('answer-result',a.reply.id,['accepted','rejected','stale','unconfirmed'].indexOf(a.reply.status))
  if(change||a.stage!=='duel'||!a.online.every(Boolean)){
   clearAnswer();rejected=false
  }else if(pending&&a.reply?.id===pending.id){
   rejected=a.reply.status!=='accepted'
   clearAnswer()
  }
  if(a.stage!=='wait'||a.ready[seat])soloLost=false
 }
 function submit(seq,index){
  if(pending)return false
  const id=++serial
  if(!send('answer',{seq,index,id})){
   say('回答未发送，请在重连后重新选择')
   return false
  }
  rejected=false
  record('answer-sent',seq,id)
  pending={id}
  pending.timer=env.setTimeout(()=>{
   if(pending?.id!==id)return
   say('正在核对回答，请稍候…')
   record('answer-check',seq,id)
   send('answerCheck',{seq,id})
   if(pending?.id===id)pending.timer=env.setTimeout(()=>{
    if(pending?.id===id)say('房间暂未响应，可等待恢复或点击重开')
   },5000)
  },4000)
  return true
 }
 return {connect,send,submit,sync,disconnectHint,lobbyHint,get pending(){return !!pending},get rejected(){return rejected}}
}
