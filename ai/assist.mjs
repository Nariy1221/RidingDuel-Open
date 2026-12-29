import {catalog as C} from '../engine/decks.mjs'
import {read} from '../engine/card-data.mjs'
import {adjust as base,traits} from './payment.mjs'
const txt=c=>C[c?.code]?.desc||'',mon=s=>s.field.slice(0,5),bits=n=>[0,1,2,3,4].filter(i=>n>>i&1)
const mask=a=>a.reduce((n,x,i)=>x?n|1<<i:n,0)
const attr={EARTH:1,WATER:2,FIRE:4,WIND:8,LIGHT:16,DARK:32,DIVINE:64}
const boostCache=new Map()
function boosts(hand){
 return hand.flatMap(id=>{
 if(!boostCache.has(id)){
 const d=C[id]?.desc||'',m=d.match(/during the damage step, when (?:your "([^"]+)" monster|an? (\w+) monster you control) battles.*?from your hand.*?that monster gains (\d+ ATK|ATK equal to the ATK of the opponent's monster)/i)
 boostCache.set(id,m?{family:m[1],att:attr[m[2]],value:parseInt(m[3])||0}:null)
 }
 return boostCache.get(id)||[]
 }).slice(0,3)
}
export function damage(me,foe,hand,available,force=-1,target=-1){
 if(foe.some(c=>c&&!c.code))return {d:0}
 const buffs=boosts(hand),avail=available??mask(me.map(c=>c&&c.position===1)),memo=new Map()
 let best={d:0}
 const effects=me.map(c=>{let t=txt(c);return {pierce:/piercing battle damage/i.test(t),gain:+(t.match(/if this card attacks (?:an opponent's|a Defense Position) monster, it gains (\d+) ATK during the Damage Step/i)?.[1]||0),guard:/attacks a Defense Position monster/i.test(t),valid:buffs.map(b=>c&&(b.family?C[c.code]?.en?.includes(b.family):b.att&&b.att===read(c.code)?.attribute))}})
 function scan(am,em,bm,first){
 const key=(am<<8)|(em<<3)|bm
 if(memo.has(key))return memo.get(key)
 let max=0
 for(let i of first&&force>=0?[force]:bits(am)){
 let a=me[i],e=effects[i];if(!a||!(am>>i&1)||a.attack<=0)continue
 for(let j of em?(first&&target>=0?[target]:bits(em)):[-1]){
 let f=foe[j],def=!!(f?.position&12),power=def?f.defense:f?.attack||0
 if(j>=0&&!f)continue
 for(let k of f?[-1,...bits(bm)]:[-1]){
 if(k>=0&&!e.valid[k])continue
 const atk=a.attack+(f&&(!e.guard||def)?e.gain:0)+(k>=0?(buffs[k].value||f.attack):0)
 if(atk<power||def&&atk===power)continue
 const hit=def&&!e.pierce?0:atk-power
 const d=hit+scan(am&~(1<<i),j<0?em:em&~(1<<j),k<0?bm:bm&~(1<<k),false)
 if(first&&(d>best.d||d===best.d&&hit>(best.hit||0)))best={d,i,j,hit}
 max=Math.max(max,d)
 }
 }
 }
 memo.set(key,max);return max
 }
 scan(avail,mask(foe),mask(buffs),true);return best
}
function burn(r,v,s,o){
 let d=txt(r)
 if(/^4 点/.test(r.label))return s.hand.filter(id=>C[id]?.speed).length*800
 let m=d.match(/inflict (\d+) damage to your opponent for each (monster they control|card in their hand and for each card they control|Effect Monster on the field)/i)
 if(m)return +m[1]*(m[2].startsWith('monster')?mon(o).filter(Boolean).length:m[2].startsWith('card')?o.hand_size+o.field.filter(Boolean).length:[...mon(s),...mon(o)].filter(c=>C[c?.code]?.type&32).length)
 if(/给予对方连锁序号/.test(d))return (v.links.length+1)*400
 return 0
}
export function adjust(v,k,a,z,b,c){
 const prev=base(v,k,a,z,b,c),q=v.prompt,{kind,rows}=q,p=v.actor,s=v.sides[p],o=v.sides[1-p],u=mon(s),f=mon(o),sel=prev?.a??a
 if(p!==v.active||v.phase>128||!Number.isInteger(sel)||!rows[sel]||q.multi)return prev
 const move=(i,why)=>{if(i<0||i===sel)return prev; (b.edits??=[]).push({j:z.j,turn:v.turn,from:rows[sel].label,to:rows[i].label,why,lp:o.lp});return {a:i,why:'assist-'+why}}
 const idle=kind==='SELECT_IDLECMD',battle=kind==='SELECT_BATTLECMD',bp=rows.findIndex(r=>r.label==='战斗阶段')
 if(idle||kind==='SELECT_CHAIN'||battle){
 let fire=rows.map((r,i)=>({i,n:/^(发动 |4 点)/.test(r.label)?burn(r,v,s,o):0})).sort((x,y)=>y.n-x.n)[0]
 if(fire.n>=o.lp)return move(fire.i,'burn')
 if(idle&&bp>=0){
 const raw=damage(u,f,s.hand).d
 if(fire.n>0&&fire.n<o.lp&&raw<o.lp&&raw+fire.n>=o.lp)return move(fire.i,'burn-combo')
 if(raw>=o.lp&&(/^(同调 |转表示 )/.test(rows[sel].label)||/^发动 /.test(rows[sel].label)&&/destroy all other cards|破坏全场|return this face-up card from the field|gains ATK equal to the total/i.test(txt(rows[sel]))))return move(bp,'keep')
 for(let [i,r] of rows.entries()){
 if(!/^(发动 |10 点)/.test(r.label))continue
 const t=traits(r)
 if(t.wipe&&t.except&&r.zone===4&&s.lp>t.fee&&f.some(Boolean)&&u[r.slot]?.position===1&&u[r.slot].attack>=o.lp)return move(i,'wipe')
 if(raw>=o.lp)continue
 let h=txt(r),half=/ATK and DEF become half|攻击力.*减半/i.test(h),loss=+(h.match(/攻击力下降(\d+)/)?.[1]||0)
 if(half||loss||/^10 点/.test(r.label)){
 for(let [j,x] of f.entries()){
 if(!x?.code)continue
 const temp=f.slice()
 temp[j]=/^10 点/.test(r.label)?null:{...x,attack:half?Math.floor(x.attack/2):Math.max(0,x.attack-loss),defense:/DEF become half/i.test(h)?Math.floor(x.defense/2):x.defense}
 if(damage(u,temp,s.hand).d>=o.lp){b.aim={j,step:z.j+1,turn:v.turn};return move(i,/^10 点/.test(r.label)?'remove':'weaken')}
 }
 }
 }
 }
 }
 if(kind==='SELECT_CARD'&&!q.battle&&b.aim?.step===z.j&&b.aim.turn===v.turn)return move(rows.findIndex(r=>r.enemy&&r.zone===4&&r.slot===b.aim.j),'aim')
 if(!battle&&!q.battle)return prev
 let opts=rows.flatMap((r,i)=>r.label.startsWith('攻击 ')?[[i,r.slot]]:[])
 if(battle)b.atkMask=opts.reduce((n,x)=>n|1<<x[1],0)
 if(!opts.length||!b.atkMask||!boosts(s.hand).length&&!u.some(x=>/piercing battle damage|ATK during the Damage Step/i.test(txt(x))))return prev
 const atk=q.battle?.slot
 let best,orig=0
 for(let [i,j] of opts){
 let x=damage(u,f,s.hand,b.atkMask,q.battle?atk:j,q.battle?j:-1)
 if(i===sel)orig=x.d
 if(!best||x.d>best.d)best={...x,index:i}
 }
 if(best?.d>=o.lp&&orig<o.lp)return move(best.index,q.battle?'target':'boost')
 return prev
}

