import {catalog} from '../engine/decks.mjs'
const attr=id=>{let {type=0,level=0,attack=0,defense=0}=catalog[id]||{};return {type,level,attack,defense}}
const tuner=c=>+(!!(c.type&4096)), monster=c=>+(!!(c.type&1))
function hash(s){let h=2166136261;for(let c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296}
export function choose(v,k,reverse=false){
 const {kind,rows,multi:m}=v.prompt, own=v.sides[v.actor], field=own.field.slice(0,5).filter(Boolean).map(x=>attr(x.code))
 const cards=rows.map((r,i)=>{
 const c=attr(r.code), {type,level:l,attack:a,defense:b}=c,t=tuner(c)
 const verb=r.label.split(' ')[0], z=r.zone, key=[verb.match(/^(同调|召唤|特召|发动|盖放|选择|撤回)$/)?.[0],z,type,l,a,b,z===4?r.slot:null].join('/')
 const noise=hash(k+'|'+kind+'|'+key)
 let score=0
 const role=[l+t*2,-l+t*2,a/500,-a/500,l-t*3,-l-t*3,0,0][k%8]
 const combo=field.some(f=>tuner(f)!==t&&own.extra.some(id=>attr(id).level===l+f.level))
 if(kind==='SELECT_IDLECMD'){
 if(verb==='同调')score=90+(k%3===1?-l:l)+a/1200
 else if(verb==='发动')score=60+(z===2?5:0)
 else if(verb==='特召')score=61+(combo?7:0)
 else if(verb==='召唤')score=52+role+(combo?8:0)+(k%4===3?14:0)
 else if(verb==='盖放'&&type&4)score=10
 else if(verb==='结束回合')score=0
 else score=-100
 }else if(kind==='SELECT_UNSELECT_CARD'){
 score=verb==='确认素材'?100:verb==='选择'?30+(k%2?role:-a/1000):verb==='取消'?0:-50
 }else if(kind==='SELECT_CHAIN')score=i===v.prompt.pass?-10:role
 else if(kind==='SELECT_EFFECTYN'||kind==='SELECT_YESNO')score=i===0?10:0
 else if(kind==='SELECT_OPTION')score=i===(k%rows.length)?10:0
 else if(kind==='SELECT_POSITION'||kind==='SELECT_PLACE')score=-i*100
 else score=r.label==='取消'?-100:role+(combo?2:0)+monster(c)
 if(!['SELECT_POSITION','SELECT_PLACE'].includes(kind))score+=noise*(k>=8?9:0.15)
 return {i,score,key,tie:r.code||0}
 })
 if(reverse)cards.reverse()
 cards.sort((a,b)=>b.score-a.score||a.key.localeCompare(b.key)||a.tie-b.tie||a.i-b.i)
 if(m)return m.pick??cards.filter(x=>x.i<m.count).slice(0,Math.min(m.count,k%4===3?m.min:m.max)).map(x=>x.i)
 return cards[0].i
}
export function value(s){
 const f=s.field.slice(0,5).filter(Boolean)
 return f.reduce((n,c)=>n+0.8+Math.max(0,c.attack||0)/800+Math.max(0,c.defense||0)/3000+(attr(c.code).type&8192?1.6:0),0)+s.hand.length*.48+s.field.slice(5).filter(Boolean).length*.5+s.lp/4000
}
