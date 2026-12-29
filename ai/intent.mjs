import {catalog} from '../engine/decks.mjs'

// Compile individual effect clauses, never combine unrelated effects of a card.
// Unknown or ambiguous prompts stay with the ordinary policy.
const cache=new Map()
export function profile(code){
 if(cache.has(code))return cache.get(code)
 const card=catalog[code],text=card?.desc||''
 const parts=text.split(/[①②③④⑤⑥⑦⑧⑨⑩\n]/)
 const heal=parts.some(x=>/场上.{0,16}怪兽.{0,10}对象/.test(x)&&/(?:自己|我方).{0,8}(?:回复|恢复).{0,18}攻击力/.test(x))
 const disable=parts.find(x=>/对方场上.{0,18}对象/.test(x)&&/效果.{0,16}无效/.test(x)&&!/发动无效|攻击无效|特殊召唤|破坏|抽卡|加入手卡|除外|回到/.test(x)&&/直到回合结束|回合结束前/.test(x))
 const continuous=parts.some(x=>/只要.{0,20}(?:存在|表侧)|在怪兽区域存在期间|在场上存在期间|不能(?:攻击|特殊召唤)|不会被.{0,8}破坏/.test(x)&&!/发动后|这个回合|墓地存在/.test(x))
 const reaction=parts.some(x=>/自己·对方回合|对方回合|双方回合|对方.{0,15}效果发动时|对方把卡的效果发动时/.test(x)&&/无效|破坏|除外|回到持有者手卡/.test(x))
 const battle=parts.some(x=>/成为攻击对象|攻击宣言/.test(x)&&/攻击无效|攻击.{0,5}无效|破坏/.test(x))
 const loss=parts.some(x=>/这张卡的攻击力下降|这张卡的攻击力降低/.test(x))
 const p={heal,reaction,battle,loss,disable:disable?(/效果怪兽|只怪兽/.test(disable)?'monster':'field'):null,continuous}
 cache.set(code,p)
 return p
}
function publicCard(v,p,zone,slot){
 if(![4,8].includes(zone)||!Number.isInteger(slot))return
 const c=v.sides[p].field[slot+(zone===8?5:0)]
 if(c?.code&&(c.position&5))return c
}
// Compare a public source with the actual link, not just the printed name.
function threat(v,kind,zone,slot,links){
 const p=1-v.actor,c=publicCard(v,p,zone,slot)
 if(!c||c.disabled||kind==='monster'&&(zone!==4||!(catalog[c.code]?.type&32)))return 0
 for(let i=links.length-1;i>=0;i--){
  const l=links[i]
  if(l.p===p&&l.sourceP===p&&l.zone===zone&&l.slot===slot&&l.code===c.code&&!l.left&&!l.done&&!l.negated)return 10+i
 }
 const t=profile(c.code)
 // Removing the opponent's own penalty can make the opposing board stronger.
 if(t.loss&&c.attack<catalog[c.code]?.attack)return -1
 if(t.continuous)return 3
 if(v.active===v.actor&&v.phase===4){
  if(t.reaction)return 2
  if(t.battle&&v.sides[v.actor].field.slice(0,5).some(x=>x?.position===1&&x.attack>0))return 1
 }
 return 0
}
function worthwhile(v,r){
 const q=v.prompt
 if(!r.code||r.enemy||!r.label.startsWith('发动 ')||!(catalog[r.code]?.type&1))return true
 const {disable}=profile(r.code)
 if(!disable||r.effect&&!r.effect.includes('无效'))return true
 const source=publicCard(v,v.actor,r.zone,r.slot)
 if(source?.code===r.code&&source.disabled)return false
 return v.sides[1-v.actor].field.some((c,i)=>c&&threat(v,disable,i<5?4:8,i<5?i:i-5,v.links)>0)
}

// Only prune optional activations. Retain row identity, never renumber engine
// responses. All ranking, branch selection and subsequent revisions share this view.
export function candidates(v){
 const q=v.prompt
 if(q.forced||q.trigger||q.multi)return v
 if(q.kind==='SELECT_CHAIN'){
  if(!Number.isInteger(q.pass)||q.pass<0)return v
 }else if(!['SELECT_IDLECMD','SELECT_BATTLECMD'].includes(q.kind))return v
 const rows=q.rows.filter(r=>worthwhile(v,r))
 if(!rows.length||rows.length===q.rows.length)return v
 const prompt={...q,rows}
 if(q.pass>=0)prompt.pass=rows.indexOf(q.rows[q.pass])
 return {...v,prompt}
}

export function target(v){
 const q=v.prompt,top=v.links.at(-1)
 if(q.kind!=='SELECT_CARD'||q.multi||q.battle||!top||top.p!==v.actor||top.done||top.targets?.length)return
 const {heal,disable}=profile(top.code)
 if(!heal&&!disable||heal&&disable)return
 const links=v.links.slice(0,-1)
 let best=-1,score=-Infinity
 for(const [i,r] of q.rows.entries()){
  const p=r.enemy?1-v.actor:v.actor,c=publicCard(v,p,r.zone,r.slot)
  if(!c||c.code!==r.code)continue
  if(heal?(r.zone!==4||!(c.attack>0)):!r.enemy)continue
  const value=heal?c.attack:threat(v,disable,r.zone,r.slot,links)
  if(value>score){best=i;score=value}
 }
 if(best>=0&&score>0)return best
}
