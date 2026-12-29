// No card identities in the evaluator. The bitsets cover at most five slots each.
const bits=m=>[0,1,2,3,4].filter(i=>m&(1<<i))
function mask(ids){return ids.reduce((m,i)=>i>=0?m|(1<<i):m,0)}
export function inspect(w,prev){
 const target=w.kind==='target',choices=w.choices.filter(c=>c[1]>=0)
 if(!choices.length||w.foe.some(c=>c&&!c[3]))return
 const avail=target?prev?.turn===w.turn?prev.choices:[]:choices
 const attackers=mask(avail.map(x=>x[1]))|(target?mask([w.slot]):0),foes=mask(w.foe.map((x,i)=>x?i:-1))
 
 if(target&&(!w.me[w.slot]||!(attackers&(1<<w.slot))))return
 const memo=new Map()
 const evalHit=(i,j)=>{
 const atk=w.me[i]?.[0]||0
 if(atk<=0)return
 if(j===-1)return {d:atk,v:0}
 const [a,b,pos]=w.foe[j],guard=!!(pos&12),pow=guard?b:a
 if(atk<pow||guard&&atk===pow)return
 return {d:guard?0:atk-pow,v:atk===pow?0:400+Math.max(a,b)*.25}
 }
 function search(am,em){
 const key=(am<<5)|em
 if(memo.has(key))return memo.get(key)
 let best={d:0,v:0,n:0,path:[]}
 for(let i of bits(am))for(let j of em?bits(em):[-1]){
 const r=evalHit(i,j)
 if(!r)continue
 const next=search(am&~(1<<i),em&~(1<<j)),d=r.d+next.d,v=r.v+next.v
 if(d>best.d||d===best.d&&v>best.v)best={d,v,n:next.n+1,path:[[i,j,r.d],...next.path]}
 }
 memo.set(key,best);return best
 }
 let opts=[]
 for(let [index,slot] of choices){
 const i=target?w.slot:slot
 for(let j of target?[slot]:foes?bits(foes):[-1]){
 if(j>=0&&!w.foe[j])continue;const h=evalHit(i,j)
 if(!h)continue
 const n=search(attackers&~(1<<i),foes&~(1<<j)),d=n.d+h.d,v=n.v+h.v
 opts.push({index,i,j,d,v,now:h.d,path:[[i,j,h.d],...n.path]})
 }
 }
 const cmp=(x,y)=>Number(y.now>=w.lp)-Number(x.now>=w.lp)||y.d-x.d||y.v-x.v||Number(y.index===w.a)-Number(x.index===w.a)||y.now-x.now
 opts.sort(cmp)
 const best=opts[0],old=opts.find(x=>x.index===w.a)
 if(!best)return
 const gap=best.d-(old?.d||0)
 const lethal=best.d>=w.lp
 return {a:best.index,d:best.d,old:old?.d||0,gap,lethal,immediate:best.now>=w.lp,forced:lethal&&(!old||old.d<w.lp),path:best.path,change:best.index!==w.a,why:!old?'无有效打击':gap>0?'伤害':best.now>=w.lp?'立即斩杀':'场面'}
}
export function decideBattle(v,k,a,z,b){
 const q=v.prompt
 if(q.kind!=='SELECT_BATTLECMD'&&!q.battle)return
 const snap=x=>x.field.slice(0,5).map(c=>c?[c.attack,c.defense,c.position,c.code]:null)
 const p=v.actor,s=v.sides[p],o=v.sides[1-p]
 const w={turn:v.turn,kind:q.battle?'target':'order',slot:q.battle?.slot,me:snap(s),foe:snap(o),lp:o.lp,own:s.lp,choices:q.rows.map((x,i)=>[i,x.label.startsWith('攻击 ')?x.slot:-1]),a}
 const plan=inspect(w,b.prev)
 if(!q.battle)b.prev=w
 if(plan?.change)return {a:plan.a,why:w.kind+'-'+plan.why}
}

