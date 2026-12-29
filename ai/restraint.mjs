import {catalog as cards} from '../engine/decks.mjs'

// The position prompt identifies the incoming monster by its public title.
const byName=new Map(Object.values(cards).map(c=>[c.name,c]))
const tuner=c=>!!(c.type&4096)
export function response(c){
 return !!(c?.type&8192)&&/对方回合|双方回合|对方主要阶段|效果发动时|效果的发动时|发动无效|对方.{0,14}发动的场合/.test(c.desc||'')
}
function valuable(c){
 return c?.code&&!c.disabled&&(c.position&5)&&response(cards[c.code])
}
function gain(c,f){
 return !response(c)&&f.some(x=>valuable(x)&&x.level<c.level&&x.attack+800>c.attack)
}
export function restraint(v,m,a){
 const q=v.prompt,r=q.rows[a]
 if(!r||!['SELECT_POSITION','SELECT_IDLECMD'].includes(q.kind))return a
 const pos=q.kind==='SELECT_POSITION',normal=r.normalPosition===1
 const sync=r.label.startsWith('同调 ')
 if(!pos&&!normal&&!sync)return a
 const card=pos?byName.get(q.title.replace(/^选择表示形式 · /,'')):cards[r.code]
 if(!card||(!sync&&card.attack>=1500))return a
 const s=v.sides[v.actor],o=v.sides[1-v.actor]
 const f=s.field.slice(0,5).filter(x=>x?.code&&(x.position&5))
 const opp=o.field.slice(0,5).filter(Boolean)
 const bp=q.rows.findIndex(x=>x.label==='战斗阶段')
 const battle=pos?v.active===v.actor&&v.turn>1&&v.phase===4:bp>=0
 const swing=battle&&card.attack>0&&(!opp.length||opp.some(x=>x.code&&x.position===1&&card.attack>x.attack))
 const force=battle&&(opp.some(x=>x.code&&x.attack>=Math.max(1800,...f.map(c=>c.attack)))||card.attack>=o.lp)
 if(sync){
  if(force||!gain(card,f))return a
  // Do not trade the only live response for a small stat increase.
  const alt=q.rows.findIndex(x=>x.label.startsWith('同调 ')&&response(cards[x.code]))
  if(alt>=0)return alt
 }else{
  if(swing&&(!normal||!f.some(valuable)||card.attack+f.reduce((n,c)=>n+(c.position===1?c.attack:0),0)>=o.lp))return a
  const defend=q.rows.findIndex(x=>pos?x.label==='表侧守备':x.normalPosition===4&&x.hand===r.hand&&x.code===r.code)
  if(pos)return defend>=0?defend:a
  const pair=f.some(c=>tuner(cards[c.code]||{})!==tuner(card)&&s.extra.some(id=>{
   const x=cards[id]
   return x?.level===card.level+c.level&&!gain(x,[c])
  }))
  const starter=/(?:召唤|特殊召唤).{0,20}(?:的场合|成功时|时才能发动).{0,65}(?:加入手卡|特殊召唤|抽[1一])/.test(card.desc||'')
  if(!f.length||pair||starter||!f.some(c=>c.attack>=1800||valuable(c)))return defend>=0?defend:a
 }
 // Keep settable traps and battle available when declining further summons.
 const trap=q.rows.findIndex(x=>x.label.startsWith('盖放 ')&&(cards[x.code]?.type&4))
 const end=q.rows.findIndex(x=>x.label==='结束回合')
 return trap>=0?trap:bp>=0?bp:end>=0?end:a
}

