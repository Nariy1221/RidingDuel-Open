// Material payment, placement and position can arrive in separate snapshots.
// A new action may immediately call the same monster again.
export function summonLines(){
 let version,placing=false
 const played=new Set()
 return {
  begin(next,summoning){
   if(next===version)return
   if(!placing)played.clear()
   version=next
   placing=!!summoning
  },
  claim(key){
   if(!key||played.has(key))return false
   played.add(key)
   return true
  },
  reset(){version=undefined;placing=false;played.clear()}
 }
}
