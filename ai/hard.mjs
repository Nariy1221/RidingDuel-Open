import {restraint} from './restraint.mjs'
import {deckOptions} from './search.mjs'
import {project,branch} from './plan.mjs'
import {adjustment,rerank} from './route.mjs'
import {options} from './expand.mjs'
import {decision} from './decision.mjs'
import {projectedDuel} from '../engine/engine.mjs'
import {choose,value} from './policy.mjs'

// Based on B: reuse identical action prefixes. Only a new suffix needs a duel.
export function plan(v,list){
 const start=performance.now(),env=project(v,list),seen=new Map(),root={}
 let opened=0
 function run(k,fork){
  const r={k,trace:[],steps:[],score:-1e6},mem={guard:true,k,b:{},c:{},changes:[]}
  let node=root,d
  try{
   for(let j=0;j<90;j++){
    if(node.finished){Object.assign(r,node.finished);r.dup=true;return r}
    if(!node.view){
     if(!d){
      d=projectedDuel(v.world,env);opened++
      for(const x of r.trace)if(!d.answer(d.actor,x))throw Error('prefix')
     }
     if(d.winner!=null||d.turn!==1)break
     node.view=d.view(d.actor);node.edges=new Map()
    }
    const w=node.view,q=w.prompt
    let a=w.actor===1&&q.pass>=0?q.pass:w.actor?choose(w,k):null
    if(!w.actor){
     if(!j&&env.training&&JSON.stringify(w.sides[0].hand)!==JSON.stringify(env.training[0].hand))throw Error('unmatched-hand')
     a=decision(w,mem,j,{
      vary(view,i){
       if(!fork){
        const old=r.change,next=branch(view,i,k,seen,r)
        if(!old&&r.change)r.at=j
        return next
       }
       if(fork.base.at===j&&j<=fork.j){
        r.change=fork.base.change;r.at=j
        return fork.base.steps[j].pre
       }
       return i
      },
      extend(view,i,pre){
       r.steps[j]={node,view,a:i,pre,c:{...mem.c,materials:mem.c.materials?.slice()}}
       if(fork&&j===fork.j){r[fork.mode]=fork.item;i=fork.i}
       return restraint(view,mem,i)
      }
     })
    }
    const id=JSON.stringify(a)
    if(fork&&j<fork.j&&id!==JSON.stringify(fork.base.trace[j]))throw Error('prefix mismatch')
    if(!node.edges.has(id))node.edges.set(id,{})
    node=node.edges.get(id);r.trace.push(a)
    if(d&&!d.answer(d.actor,a))throw Error('reject')
   }
   if(node.finished){Object.assign(r,node.finished);r.dup=true;return r}
   if(!d){d=projectedDuel(v.world,env);opened++;for(const x of r.trace)if(!d.answer(d.actor,x))throw Error('prefix')}
   const end={score:-1e6}
   if(d.winner!=null)end.score=d.winner===0?1000:-1000
   else if(d.turn===2){
    let [s,o]=d.view(0).sides;end.score=value(s)-value(o);end.delta=adjustment(v.sides[v.actor],s,o)
   }
   node.finished=end;return Object.assign(r,end)
  }finally{d?.destroy()}
 }
 // Keep every original policy and its tie order before filling spare slots.
 const base=Array.from({length:8},(_,k)=>run(k))
 const scores=base.map(r=>r.score),k=scores.indexOf(Math.max(...scores))
 const h=rerank(scores,base.map(r=>r.delta??0),k,v.turn!==1)
 let best=base[h]
 const quality=r=>r.score+(r.delta??0)
 function supplement(deck){
  const pool=[],used=new Set()
  for(const route of base){
   if(deck&&route.dup)continue
   route.steps.forEach(({node,view:w,a,c},j)=>{
    for(const x of deck?deckOptions(w,c,a):options(w,{c},a)){
     const original=node.view===w?x.i:node.view.prompt.rows.indexOf(w.prompt.rows[x.i])
     if(node.edges.has(String(original))||x.i===a)continue
     const key=deck?JSON.stringify([w.sides[0].hand.slice().sort(),w.sides[0].field.slice(0,5).map(v=>v?.code),x.id,c.goal]):x.item.id+x.item.to
     if(used.has(key))continue
     used.add(key)
     const rank=deck?x.score+2-j*.038+Math.min(0,route.score-base[h].score)*.22:x.score
     pool.push({...x,j,base:route,rank,original})
    }
   })
  }
  pool.sort((x,y)=>y.rank-x.rank||x.j-y.j)
  for(const x of pool){
   if(opened>=8)break
   if(x.base.steps[x.j].node.edges.has(String(x.original)))continue
   const z=run(x.base.k,x)
   if(best.score<999&&z.score>=scores[k]-1.35&&quality(z)>quality(best)+(v.turn===1?.55:.95))best=z
  }
 }
 if(opened<8)supplement(false)
 if(opened<8)supplement(true)
 if(opened>8)throw Error('AI simulation budget')
 return {k:best.k,neutral:k,change:best.change,patch:{normal:best.normal,material:best.material,deck:best.deck},opened,ms:performance.now()-start}
}
