import {action,rank} from './action.mjs'
import {candidates,target} from './intent.mjs'
import {guard} from './guard.mjs'
import {correct,remember} from './shared.mjs'

// The search and the live worker differ only in how they propose variations.
// Indices stay local to a single prompt until the final conversion below.
export function decision(v,m,j,{stall=false,vary,extend}={}){
 const w=candidates(v),q=w.prompt
 const base=rank(w,m.k,stall)
 const pre=vary?vary(w,base):base
 let a=guard(w,m,correct(w,m,pre,j),j,action)
 if(extend)a=extend(w,a,pre)

 // A target prompt is a fresh legal set, not a replay of a predicted slot.
 const best=target(v)
 if(best!==undefined)a=best
 if(!q.multi&&['SELECT_IDLECMD','SELECT_BATTLECMD','SELECT_CHAIN'].includes(q.kind)){
  const original=v.prompt.rows
  const allowed=candidates(v).prompt.rows
  let row=q.rows[a]
  if(!row||!allowed.includes(row))row=allowed.includes(q.rows[base])?q.rows[base]:allowed[0]
  a=original.indexOf(row)
  if(a<0)throw Error('AI response is outside the current prompt')
 }
 remember(v.prompt,m,a,j)
 return a
}
