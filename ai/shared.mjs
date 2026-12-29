import {adjust as previous} from './effects.mjs'
import {pick} from './resources.mjs'
import {adjust as effect} from './assist.mjs'

export function correct(v,m,a,j){
 const {prompt:q,actor:p,turn}=v,u=v.sides[p],o=v.sides[1-p]
 const row=q.rows[[a].flat()[0]],power=x=>x.field.slice(0,5).filter(Boolean).map(c=>c.attack??-1)
 const z={j,turn,own:v.active===p,kind:q.kind,label:row?.label||'',code:row?.code,me:power(u),opp:power(o),lp:u.lp,hand:u.hand.length,top:v.links.at(-1),summon:q.summon}
 a=previous(v,m.k,a,z)?.a??a
 a=pick(v,m.k,a,z,m.c,[])?.a??a
 let alt=effect(v,m.k,a,z,m.b,m.changes)
 if(alt&&JSON.stringify(alt.a)!==JSON.stringify(a)){a=alt.a;m.changes.push({...z,index:a,to:q.rows[[a].flat()[0]]?.label,why:alt.why})}

 return a
}
export function remember(q,m,a,j){
 const r=q.rows[[a].flat()[0]],label=r?.label||''
 if(q.kind==='SELECT_IDLECMD')m.c={goal:label.startsWith('同调 ')?r.code:null,origin:q.rows[a]?.code,start:j,action:label}
 if(q.kind==='SELECT_UNSELECT_CARD'&&m.c.goal&&label.startsWith('选择 '))(m.c.materials??=[]).push(r.slot)
}
