// MOVE sequences shrink after each removal. Resolve the entire batch against
// the visible hand before touching the DOM. Never guess a duplicate on mismatch.
export function exitPlan(hand,moves){
 const keep=hand.map((_,i)=>i),exits=[]
 for(const move of moves){
  for(const {index,code,to} of move.items){
   const origin=keep[index]
   if(origin==null||hand[origin]!==code)return null
   keep.splice(index,1)
   // The field already owns the summon, set or activation. A transfer to
   // another hand has an incoming event of its own.
   if(to!==4&&to!==8&&to!==2)exits.push({origin,to})
  }
  if(keep.length!==move.hand.length||keep.some((j,i)=>hand[j]!==move.hand[i]))return null
 }
 return {keep,exits}
}

export function flyOut(app,face,dock,index,count){
 const r=face.getBoundingClientRect(),stage=app.getBoundingClientRect()
 const clip=face.closest('.handStrip')?.getBoundingClientRect()
 if(!r.width||!stage.width||clip&&(r.right<=clip.left||r.left>=clip.right))return
 const scale=stage.width/1600,w=r.width/scale,h=r.height/scale
 const x=(r.left-stage.left)/scale,y=(r.top-stage.top)/scale
 const target=dock?.getBoundingClientRect()
 const dx=target?.width?(target.left+target.width/2-stage.left)/scale-x-w/2:0
 const dy=target?.width?(target.top+target.height/2-stage.top)/scale-y-h/2:-175
 const spread=index-(count-1)/2
 const ghost=face.cloneNode(false)
 if(face.tagName==='CANVAS')ghost.getContext('2d').drawImage(face,0,0)
 ghost.className='handExit'
 ghost.setAttribute('aria-hidden','true')
 Object.assign(ghost.style,{position:'absolute',pointerEvents:'none',zIndex:8,
  left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
 app.append(ghost)
 const motion=ghost.animate([
  {transform:'none',opacity:1},
  {transform:'translate('+spread*16+'px,-44px) rotate('+spread*6+'deg)',opacity:1,offset:.27},
  {transform:'translate('+dx*.73+'px,'+(dy*.73-Math.max(15,91+Math.min(0,dy)*.32))+'px) scale(.72)',opacity:.94,offset:.76},
  {transform:'translate('+dx+'px,'+dy+'px) scale(.38)',opacity:0}
 ],{duration:345,easing:'cubic-bezier(.28,.1,.26,1)',fill:'forwards'})
 return motion.finished.then(()=>ghost.remove(),()=>ghost.remove())
}
