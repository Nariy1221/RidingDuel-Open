import {catalog as C} from '../engine/decks.mjs'
const lv=id=>C[id]?.level||0,tune=id=>!!(C[id]?.type&4096)
const memo=new Map()
function traits(id){
 if(!memo.has(id)){
 const t=C[id]?.desc||''
 memo.set(id,{free:/手卡.{0,28}特殊召唤/.test(t),extend:/召唤.{0,32}(时|场合).{0,90}(特殊召唤|加入手卡)/.test(t)})
 }
 return memo.get(id)
}
const sig=x=>[x.label,x.code,x.zone,x.enemy,x.zone===4?x.slot:null].join('/')
function window(v,c){
 const s=v.sides[v.actor],q=v.prompt
 return JSON.stringify([q.kind,c.goal,s.hand.slice().sort(),s.field.slice(0,5).map(x=>x&&[x.code,x.level,x.position,x.disabled]),q.rows.filter(x=>x.label!=='战斗阶段').map(sig).sort()])
}
// Only one own-deck monster selection, never a chain or field target.
export function deckOptions(v,c,a){
 const q=v.prompt,s=v.sides[v.actor],cur=q.rows[a]
 if(q.kind!=='SELECT_CARD'||q.multi||!cur||cur.zone!==1||cur.enemy)return []
 const pairs=(id,cards)=>cards.some(x=>x&&tune(x.code)!==tune(id)&&s.extra.some(z=>lv(z)===lv(id)+(x.level||lv(x.code))))
 const seen=new Set(),choices=[]
 for(let i=0;i<q.rows.length;i++){
  const r=q.rows[i],id=r.code
  if(!id||r.enemy||r.zone!==1||!(C[id]?.type&1))continue
  const tr=traits(id)
  const score=5+3*tr.free+3*tr.extend+4*pairs(id,s.field.slice(0,5))+2*pairs(id,s.hand.map(code=>({code})))-(lv(id)>4&&!tr.free?6:0)
  if(!seen.has(id)||i===a)choices.push({i,score,id,mode:'deck',item:{id:window(v,c),from:sig(cur),to:sig(r)}})
  seen.add(id)
 }
 return choices.sort((x,y)=>y.score-x.score)
}
export function selectDeck(v,m,a){
 const x=m.patch?.deck,q=v.prompt
 if(!x||v.turn!==m.last||q.multi||!q.rows[a]||x.from!==sig(q.rows[a])||x.id!==window(v,m.c))return a
 const b=q.rows.findIndex(r=>sig(r)===x.to)
 if(b<0)return a
 delete m.patch.deck
 return b
}
