// Failed optional assets share their fallback briefly. A later request can
// recover; an old failure must never invalidate a replacement or start a fetch.
export function retryLater(cache,key,job){
 const timer=setTimeout(()=>{
  if(cache.get(key)===job)cache.delete(key)
 },30000)
 timer.unref?.()
}
