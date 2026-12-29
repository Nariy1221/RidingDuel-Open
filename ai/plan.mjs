import {decision} from './decision.mjs'
import {projectedDuel} from '../engine/engine.mjs'
import {catalog} from '../engine/decks.mjs'

import {choose,value} from './policy.mjs'
const now=()=>performance.now()
function random(s){return ()=>s=(Math.imul(s,1664525)+1013904223)>>>0}
function shuffle(list,spin){let a=list.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(spin()/4294967296*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const isCard=id=>id&&catalog[id]&&!(catalog[id].type&16384)
const valid=a=>a.filter(isCard)
export function project(v,list){
 const p=v.actor,s=v.sides[p],o=v.sides[1-p],r=random(678901)
 let main=list.main.slice().sort((a,b)=>a-b)
 for(const c of [...s.hand,...s.grave,...s.banished,...s.field.map(c=>c?.code)]){let i=main.indexOf(c);if(i>=0)main.splice(i,1)}
 main=shuffle(main,r)
 const other=shuffle(list.main,r)
 const side=(s,own)=>({lp:s.lp,hand:own?valid(s.hand):[],grave:valid(s.grave),removed:valid(s.banished),back:[],field:s.field.slice(0,5).map(c=>isCard(c?.code)?(c.position&12?-c.code:c.code):0)})
 const opening=v.turn===1&&s.hand.length===6&&!s.grave.length&&!s.field.some(Boolean)
 if(opening)main.push(...s.hand.slice().reverse())
 return {decks:[{main,extra:s.extra},{main:other,extra:list.extra}],seed:[r(),r(),r(),r()],training:opening?undefined:[side(s,true),side(o,false)]}
}
function menu(q){
 return q.rows.map((r,i)=>({i,key:r.label,verb:r.label.split(' ')[0]})).filter(x=>/^(同调|召唤|特召|发动)$/.test(x.verb))
}
export function branch(v,a,k,seen,route){
 if(v.actor||v.prompt.kind!=='SELECT_IDLECMD'||route.change)return a
 const all=menu(v.prompt),cur=all.find(x=>x.i===a)
 if(!cur||all.length<2)return a
 const sig=JSON.stringify(all.map(x=>x.key).sort())
 let used=seen.get(sig)
 if(!used)seen.set(sig,used=new Set())
 if(k>=4&&used.has(cur.key)&&(k>=6||cur.verb==='同调')){
 let next=all.filter(x=>!used.has(x.key)&&(k>=6||x.verb===cur.verb))
 .sort((a,b)=>Number(b.verb===cur.verb)-Number(a.verb===cur.verb))[0]
 if(next){
 route.change={sig,from:cur.key,to:next.key}
 used.add(next.key)
 return next.i
 }
 }
 used.add(cur.key)
 return a
}
export function replay(v,a,m){
 if(!m.change||v.prompt.kind!=='SELECT_IDLECMD'||v.turn!==m.last||v.prompt.rows[a]?.label!==m.change.from)return a
 let all=menu(v.prompt)
 if(JSON.stringify(all.map(x=>x.key).sort())!==m.change.sig)return a
 const r=all.find(x=>x.key===m.change.to)
 if(!r)return a
 m.change=null;m.used=true
 return r.i
}

export function plan(v,list){
 const seen=new Map(),routes=[]
 const start=now(),env=project(v,list),scores=[],errors=[]
 let init=0,steps=0
 for(let k=0;k<8;k++){
 let route={},d,t=now();routes.push(route);let score=-1e6
 const mem={guard:true,k,c:{},b:{},changes:[]}
 try{
 d=projectedDuel(v.world,env);init+=now()-t
 for(let j=0;j<90&&d.turn===1&&d.winner==null;j++){
 const w=d.view(d.actor),q=w.prompt
 let a=d.actor===1&&q.pass>=0?q.pass:d.actor?choose(w,k):null
 if(!w.actor){
 if(j===0&&env.training&&JSON.stringify(w.sides[0].hand)!==JSON.stringify(env.training[0].hand))throw Error('unmatched-hand')
 a=decision(w,mem,j,{vary:(v,i)=>branch(v,i,k,seen,route)})
 }
 steps++
 if(!d.answer(d.actor,a))throw Error('reject')
 }
 if(d.winner!=null)score=d.winner===0?1000:-1000
 else if(d.turn===2){let [s,o]=d.view(0).sides;score=value(s)-value(o)}
 else errors.push('limit')
 }catch(e){if(String(e).includes('unmatched-hand'))throw e;errors.push(String(e).slice(0,90))}finally{d?.destroy()}
 route.stops=mem.stops?.length||0;scores.push(score)
 }
 let k=scores.indexOf(Math.max(...scores));return {hits:routes.reduce((s,r)=>s+r.stops,0),k,change:routes[k].change,ms:now()-start,init,steps,errors,turn:v.turn}
}
