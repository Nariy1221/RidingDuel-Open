import {catalog as C} from '../engine/decks.mjs'

// Corrections to the normal score. Stay in the same units (800 ATK = 1).
const known=new Map()
function traits(id){
 if(known.has(id))return known.get(id)
 const card=C[id]||{},trap=!!(card.type&4)
 let stop=0,shield=0,cost=0,body=0
 for(const line of (card.desc||'').split(/[①②③④⑤\n]/)){
  if(!line)continue
  const response=trap||/对方回合|对方主要阶段|发动时|发动的场合|攻击宣言时/.test(line)
  const conditional=/战斗阶段|伤害步骤|攻击宣言|从墓地除外|解放|选择.{0,8}墓地/.test(line)
  if(response){
   const negate=/发动无效|效果.{0,12}无效|无效并/.test(line)&&!/效果无效.{0,3}特殊召唤/.test(line)
   const kill=/对方.{0,35}(回到|除外|破坏)|那只怪兽破坏|那张卡破坏/.test(line)
   const w=(negate?1.35:kill?1.15:/特殊召唤/.test(line)?.45:0)*(conditional?.55:1)
   if(w>stop){stop=w;cost=/从手卡丢弃|丢弃.{0,5}手卡|手卡.{0,6}丢弃/.test(line)?1:0}
  }
  if(/不会被.{0,12}破坏|不受.{0,8}效果|不能成为.{0,6}对象/.test(line)&&!/特殊召唤的怪兽/.test(line))shield=.62
  if(/这张卡.{0,10}从手卡特殊召唤|把这张卡从手卡特殊召唤/.test(line))body=.22
 }
 const t={stop,shield,cost,body,trap}
 known.set(id,t);return t
}
function core(c){
 return c?.code&&(c.position&5)&&!c.disabled&&((C[c.code]?.type&8192)||c.attack>=2400)
}
export function adjustment(start,s,o){
 const seen=new Set(),options=[],remaining=s.field.slice(0,5).filter(core).map(c=>c.code)
 let defense=0,carry=0
 for(const c of start.field.slice(0,5).filter(core)){
  const i=remaining.indexOf(c.code)
  if(i>=0){remaining.splice(i,1);carry+=.65}
 }
 for(const [i,c] of s.field.entries()){
  if(!c?.code||c.disabled||i<5&&!(c.position&5))continue
  const t=traits(c.code)
  if(i<5)defense+=t.shield
  if(seen.has(c.code)||i>=5&&!t.trap)continue
  seen.add(c.code)
  if(t.stop)options.push(t)
 }
 let budget=s.hand.length,interact=0,n=0
 for(const t of options.sort((a,b)=>b.stop-a.stop)){
  if(budget<t.cost)continue
  budget-=t.cost
  interact+=t.stop*(n++===0?1:.6)
 }
 const reserve=[...new Set(s.hand)].reduce((x,id)=>x+traits(id).body,0)
 const reach=s.field.slice(0,5).filter(Boolean).reduce((x,c)=>x+Math.max(c.attack||0,0),0)
 const damage=(s.lp-o.lp)/2400
 const thin=s.field.slice(0,5).filter(c=>c?.position===1&&c.attack<1300).length
 return carry+Math.min(1.1,defense)+Math.min(2,interact)+Math.min(.55,reserve)
    +.18*s.hand.length+.24*s.field.slice(5).filter(Boolean).length+damage-.28*thin+(reach>=o.lp&&o.lp>0?.28:0)
}
export function rerank(scores,delta,k,late){
 if(Math.abs(scores[k])>=999)return k
 let h=k
 const gate=late?.95:.55
 for(let i=0;i<scores.length;i++){
  if(scores[i]<scores[k]-1.35)continue
  if(scores[i]+delta[i]>scores[h]+delta[h]+(h===k?gate:0))h=i
 }
 return h
}
