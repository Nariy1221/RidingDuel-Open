function state(v){
 return JSON.stringify([v.turn,v.phase,v.active,v.sides.map(s=>[s.lp,s.sp,s.hand_size,s.deck_size,s.extra_size,s.hand,s.extra,s.grave,s.banished,s.publicHand,s.field.map(c=>c&&[c.code,c.position,c.attack,c.defense,c.level,c.disabled,c.veiler])])])
}
function source(v,r){
 if(!r||r.enemy||![4,8].includes(r.zone))return
 const c=v.sides[v.actor].field[r.slot+(r.zone===8?5:0)]
 if(c?.code&&c.code===r.code&&(c.position&5))return c
}
function same(l,p,r){
 return l.p===p&&l.sourceP===p&&l.zone===r.zone&&l.slot===r.slot&&l.code===r.code
}
function key(r){return JSON.stringify([r.zone,r.slot,r.code,r.effect,r.label])}
export function guard(v,m,a,j,action){
 const q=v.prompt,p=v.actor
 if(!m.guard||!q)return a
 if(m.memo&&(m.memo.turn!==v.turn||m.memo.phase!==v.phase))m.memo=null
 if(m.memo&&v.closedChain?.length){
  const x=m.memo,l=v.closedChain[0],t=x.pending
  if(t&&v.closedChain.length===1&&l.done&&!l.left&&l.negated==='效果无效'&&same(l,p,t)&&x.state===state(v)){
   const k=key(t)
   x.fail.set(k,(x.fail.get(k)||0)+1)
   x.pending=null
  }else m.memo=null
 }
 const chain=q.kind==='SELECT_CHAIN'
 if(!chain&&!['SELECT_IDLECMD','SELECT_BATTLECMD'].includes(q.kind))return a
 if(v.links.length||q.trigger||a===q.pass||!source(v,q.rows[a])||!chain&&!q.rows[a].label.startsWith('发动 '))return a
 let s=state(v),r=q.rows[a],x=m.memo
 if(!x||x.state!==s)x=m.memo={turn:v.turn,phase:v.phase,state:s,fail:new Map()}
 const failed=row=>(x.fail.get(key(row))||0)>=(source(v,row)?.disabled?1:2)
 if(failed(r)){
  const indices=q.rows.map((_,i)=>i).filter(i=>i!==a&&!failed(q.rows[i]))
  if(!indices.length)return a
  const reduced={...q,rows:indices.map(i=>q.rows[i]),pass:indices.indexOf(q.pass)}
  const next=indices[action({...v,prompt:reduced},m.k,false)]
  if(!Number.isInteger(next)||next===q.pass&&q.forced)return a
  if(next!==a){
   ;(m.stops??=[]).push({j,p,turn:v.turn,phase:v.phase,kind:q.kind,forced:q.forced,from:r.label,zone:r.zone,slot:r.slot,disabled:!!source(v,r).disabled,failures:x.fail.get(key(r)),to:q.rows[next].label,pass:next===q.pass,legal:q.rows.map(r=>r.label)})
   a=next
  }
 }
 x.pending=source(v,q.rows[a])?q.rows[a]:null
 return a
}
