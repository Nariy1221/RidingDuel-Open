import {catalog} from '../engine/decks.mjs'
// Only the acting seat's public projection is passed to the policy.
export function decide(view){
 const {prompt:{kind,rows,multi},sides,actor}=view
 const own=sides[actor],enemy=sides[1-actor]
 if(kind==='SELECT_CARD'){
  for(const id of [63977008,11069680,25784595,52589809]){
   const idx=rows.findIndex(r=>r.code===id&&!r.enemy&&[1,16].includes(r.zone))
   if(idx>=0&&!multi)return idx
  }
 }
 const pick=re=>rows.findIndex(r=>re.test(r.label))
 const best=score=>rows.reduce((a,r,i)=>score(r)>score(rows[a])?i:a,0)
 if(multi)return multi.pick??Array.from({length:multi.min},(_,i)=>i)
 if(kind==='SELECT_PLACE'){
  for(const n of [1,2,5,3,4]){
   const i=rows.findIndex(r=>r.place===n-1)
   if(i>=0)return i
  }
 }
 if(kind==='SELECT_CARD'&&rows.some(r=>r.zone===4&&r.enemy)){
  return best(r=>{
   if(!r.enemy)return -10000
   const c=enemy.field[r.slot]
   return c?5000-((c.position&12?c.defense:c.attack)??1300):0
  })
 }
 if(kind==='SELECT_UNSELECT_CARD'){
  const confirm=pick(/^确认素材/)
  if(confirm>=0)return confirm
  const discard=rows.findIndex(r=>[9365703,5053103].includes(r.code)&&r.hand!=null)
  if(discard>=0)return discard
  return Math.max(0,pick(/^选择 /))
 }
 if(kind==='SELECT_CHAIN'){
  const {pass,forced,trigger,free}=view.prompt
  // A disabled monster can still legally activate. Starting a fresh chain
  // with it can reopen the same window even after a phase change request.
  const opening=free&&pass>=0&&!forced&&!trigger&&!view.links?.length
  const available=(r,i)=>{
   if(i===pass)return false
   const source=opening&&!r.enemy&&r.zone===4&&own.field[r.slot]
   return !(source?.disabled&&source.code===r.code)
  }
  const negate=rows.findIndex((r,i)=>available(r,i)&&/魔法筒|神圣防护罩|炸裂装甲|攻击无力化/.test(r.label))
  if(negate>=0)return negate
  const first=rows.findIndex(available)
  return first>=0?first:pass
 }
 if(kind==='SELECT_BATTLECMD'){
  const threats=enemy.field.slice(0,5).filter(Boolean)
  const attacks=rows.map((r,i)=>({i,r,power:own.field[r.slot]?.attack||0})).filter(x=>x.r.label.startsWith('攻击 ')).sort((a,b)=>b.power-a.power)
  for(const {i,power} of attacks)if(!threats.length||threats.some(c=>!c.code||power>=(c.position&12?c.defense:c.attack)))return i
  return Math.max(0,pick(/主要阶段|结束回合/))
 }
 if(kind==='SELECT_IDLECMD'){
  const strongest=row=>Math.max(0,...row.field.slice(0,5).map(c=>c?.position===1?c.attack:0))
  const choose=[/^发动 废品转换者/,/^同调 (真红莲超新星龙|真红莲新星龙|琰魔龙 红莲魔·渊|废品增速者|红莲升龙|星尘龙|红莲魔龙)/,/^特召 风来王 野风/,/^召唤 (灵魂共鸣者|红莲共鸣者)/,/^4 点/,/^特召 (恶龙|电子龙)/]
  if(enemy.field.some(Boolean))choose.push(/^10 点/)
  if(strongest(enemy)>strongest(own))choose.push(/^发动 高速魔法·大锤/)
  if(own.hand.some(c=>catalog[c].type&4096)&&!own.field.slice(0,5).some(c=>catalog[c?.code]?.level===5))choose.push(/^特召 诡术师/)
  if(own.field.slice(0,5).some(c=>c&&!(catalog[c.code]?.type&4096)))choose.push(/^召唤 (废品同调士|暗黑共鸣者|调整战士)/)
  choose.push(/^同调 /,/^发动 高速魔法·成金/,/^7 点/,/^召唤 (蓝宝石龙|恶魔士兵|血腥|战士|巨斧|牛头)/,/^召唤 /,/^盖放 (攻击|神圣|魔法筒|炸裂)/,/^战斗阶段/,/^结束回合/)
  for(const re of choose){const i=pick(re);if(i>=0)return i}
 }
 return 0
}
