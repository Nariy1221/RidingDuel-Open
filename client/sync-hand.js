// The stage owns time. Only mask the current hand, never change its contents,
// the player's fold preference or the camera's handOpen flag.
export function syncHandLayout(app,controls,hand){
 let masked=false,cache
 function invalidate(){cache=null}
 function update(frame,locked=true){
  const hide=!!(locked&&frame&&(frame.view==='blue'||
   frame.mode==='close'&&(frame.view==='close'||frame.formulaVisible)))
  if(masked!==hide){
   masked=hide
   app.toggleAttribute('data-sync-hand',hide)
   invalidate()
  }
  if(!frame||!locked||!frame.formulaVisible){
   invalidate()
   return frame&&!locked?false:undefined
  }
  const visible=!hide&&!controls.hidden&&!hand.hidden
  if(cache&&cache.id===frame.id&&cache.visible===visible)return cache.bounds
  // Only measure on entry or layout changes. The whole app is scaled in split screen.
  const board=app.querySelector('.duelTable:not([hidden]) .boards:not(.foe)')
  let bounds
  if(board||visible){
   const box=app.getBoundingClientRect(),height=app.clientHeight
   if(!box.height||!height)return false
   const local=y=>(y-box.top)*height/box.height
   const top=board?Math.ceil(local(board.getBoundingClientRect().bottom))+7:0
   const bottom=visible?Math.floor(local(hand.getBoundingClientRect().top))-7:height
   bounds=bottom>top?{top,bottom}:false
  }
  cache={id:frame.id,visible,bounds}
  return bounds
 }
 return {update,invalidate}
}
