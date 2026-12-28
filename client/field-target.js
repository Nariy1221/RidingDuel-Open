const same=(a,b)=>a.p===b.p&&a.i===b.i
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

// Coordinates use the game's 1600 x 900 viewport. Keep the pointer free:
// the grace period follows only camera motion, never an intentional move.
export function fieldTarget(list,mouse,hit,allowed,marker,prior,now){
 const direct=hit&&list.find(t=>same(t,hit))
 if(direct)return allowed(direct)?{target:direct}:null
 let pin=null,near=null,runner=Infinity,gap=Infinity,pinGap=Infinity
 for(const t of list){
  const d=distance(t,mouse)
  if(allowed(t)&&marker(t)){
   const offset=Math.hypot(t.x-mouse.x,t.y-52-mouse.y)
   if(offset<pinGap){pin=t;pinGap=offset}
  }
  if(t.i<0&&!allowed(t))continue
  if(d<gap){runner=gap;near=t;gap=d}
  else runner=Math.min(runner,d)
 }
 if(pin)return {target:pin}
 if(!near||!allowed(near))return null
 const old=prior&&list.find(t=>same(t,prior.target))
 if(old&&allowed(old)&&now-prior.at<=200&&distance(mouse,prior.mouse)<=9&&
    distance(old,prior.target)<=78&&(same(old,near)||gap>22)){
  if(!same(old,near)||gap>=(old.i<0?54:old.i<5?39:32)||runner-gap<6)return {target:old,held:true}
 }
 // Don't snap through a non-target or guess between two adjacent cards.
 if(runner-gap<6)return null
 if(gap>(near.i<0?54:near.i<5?51:42))return null
 return {target:near}
}
