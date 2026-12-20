import {lane,origin} from '../client/card-location.js'
import {catalog} from '../engine/decks.mjs'
const label=code=>catalog[code]?.name||'未知卡'
const publicName=c=>!c?'':c.position&5?label(c.code):'盖卡'
const position=c=>c.position&12?'守备':'攻击'
export function journal(){
 const rows=[],links=new Map()
 let last
 return g=>{
  const add=(p,text,code=0,detail='')=>rows.push({p,turn:g.turn,phase:g.phase,text,code,detail})
  if(last?.turn!==g.turn)add(g.active,'回合开始')
  const interim=new Map()
  for(const e of g.events){
   const {p,i,code}=e
   const field=last?.sides[p]?.field
   const key=p*10+i
   for(const lost of e.missedEffects||[]){
    const next=e.stack?.at(-1)
    const where=e.missedEffects.length>1&&lost.zone===4?' · '+lane(lost.i):''
    add(lost.p,'◷ '+label(lost.code)+where+' · 错过发动时点',lost.code,
     next?'触发后还需结算'+(' ①②③④⑤⑥⑦⑧⑨⑩'[e.link]||e.link)+label(next.code)+'，连锁结束时已错过发动时点。':'后续处理结束时，已错过该效果的发动时点。')
   }
   if(e.kind==='arrival'&&i<5&&!e.revived){
    const c=g.frames?.find(f=>f.at>=g.events.indexOf(e))?.sides[p].field[i]??g.sides[p].field[i]
    const auto=e.extra&&g.events.some(x=>x.onSummon&&x.p===p&&x.i===i)
    if(c?.code&&c.position&5&&(auto||catalog[c.code]?.type&0x4000)){
     interim.set(key,c)
     add(p,(auto?'同调召唤 ':'召唤 ')+label(c.code)+' · '+position(c),c.code)
    }
   }
   if(e.kind==='arrival'&&e.revived){
    const c=g.frames?.find(f=>f.at>=g.events.indexOf(e))?.sides[p].field[i]??g.sides[p].field[i]
    if(c?.code&&c.position&5){
     interim.set(key,c)
     if(!e.revivedTarget&&!g.events.some(x=>x.kind==='resolve'&&x.missing?.some(t=>t.code===c.code&&t.outcome==='已复活')))
      add(p,label(c.code)+'已复活 · '+position(c),c.code)
    }
   }
   if(e.kind==='arrival'&&e.extra&&!interim.has(key)&&(!g.sides[p].field[i]||g.events[g.events.indexOf(e)+1]?.kind==='solving')){
    const c=g.frames?.find(f=>f.at>=g.events.indexOf(e))?.sides[p].field[i]
    if(c?.code&&c.position&5){
     interim.set(key,c)
     add(p,'同调召唤 '+label(c.code)+' · '+position(c),c.code)
    }
   }
   if(e.kind==='leave'&&interim.has(key)&&!e.viaCall&&e.why==='destroy'){
    const c=interim.get(key)
    const cause=g.events.slice(0,g.events.indexOf(e)).findLast(x=>x.kind==='solving')?.stack.at(-1)
    add(p,label(c.code)+' 被'+(cause?label(cause.code):'')+'破坏',c.code,
     c.code===24696097&&cause?.code===53582587?'流星龙登场时，连锁已在结算。它必须直接连锁破坏效果发动，此时不能再响应激流葬。':'')
    interim.delete(key);continue
   }
   switch(e.kind){
    case 'phase':add(p,e.phase===8?'进入战斗阶段':'结束回合');break
    case 'draw':add(p,'抽卡');break
    case 'reveal':add(g.active,(e.adjust?'流星龙 · '+e.count+' 张调整 · '+(e.count?'可攻击 '+e.count+' 次':'无法攻击')+'　':'公开 ')+e.codes.map(label).join('、'));break
    case 'chain':
     links.set(e.link,e)
     add(p,'连锁 '+e.link+' · 发动 '+label(code)+(e.onSummon?' · 必发':''),code,e.effect||catalog[code]?.desc)
     break
    case 'target':{
     const source=links.get(e.link),d=e.dest
     if(source)add(source.p,'连锁 '+e.link+' · '+label(source.code)+' → '+origin({enemy:source.p!==d.p,zone:d.zone}).replace('我方','己方')+(e.publicCode?' '+label(e.publicCode):d.zone===8?' · '+lane(d.slot)+'盖卡':''),source.code)
     break
    }
    case 'negate':case 'resolve':{
     const source=links.get(e.link)
     if(source){
      const num=i=>' ①②③④⑤⑥⑦⑧⑨⑩'[i]||i
      const result=e.kind==='negate'?e.reason||'被无效':e.lostSource?(e.destroyedBy?'已被'+num(e.destroyedBy)+'破坏':'已离场')+'，未能复活':e.stopTune||'结算'
      const note=e.missing?.map(t=>(t.code?label(t.code):'原对象')+(t.destroyedBy?'已被'+num(t.destroyedBy)+'破坏':t.revivedBy&&t.revivedBy!==e.link?'已由'+(' ①②③④⑤⑥⑦⑧⑨⑩'[t.revivedBy]||t.revivedBy)+'复活':t.outcome||'已离场')).join('、')
      add(source.p,'连锁 '+e.link+' · '+label(source.code)+' · '+result+(note?' · '+note:''),source.code)
     }
     links.delete(e.link);break
    }
    case 'standDown':add(p,'卷回 · 放弃本次攻击');break
    case 'declare':add(p,(e.redirect?(e.same?'卷回 · 继续攻击 · ':'卷回 · 改选 · '):'')+(publicName(field?.[i])||'怪兽')+' → '+(e.j<0?'直接攻击':publicName(last?.sides[1-p].field[e.j])||'对方怪兽'));break
    case 'block':add(p,'攻击被无效');break
    case 'leave':if(e.viaCall){const c=g.frames?.find(f=>f.at===g.events.indexOf(e)-1)?.sides[p].field[i];add(p,'活死人的呼声离场 → '+(publicName(c)||'复活的怪兽')+' 随之破坏');break}if(field?.[i])add(p,publicName(field[i])+({destroy:' 被破坏',material:' 作为素材',resolved:' 离场'}[e.why]));break
   }
  }
  g.sides.forEach((side,p)=>{
   const before=last?.sides[p]
   for(const key of ['lp','sp']){
    const a=before?.[key]??(key==='lp'?4000:0),b=side[key]
    if(a!==b)add(p,(key==='lp'?'LP':'SPC')+'　'+a+' → '+b+'　'+(b>a?'+':'−')+Math.abs(b-a))
   }
   side.field.forEach((c,i)=>{
    if(interim.get(p*10+i)?.code===c?.code)return
    if(!c)return
    const old=before?.field[i]
    if(!(c.position&5)){
     if(!old||old.position&5)add(p,i<5?'盖放一只怪兽':'盖放一张魔陷')
     return
    }
    if(i>=5)return
    if(!old||old.code!==c.code||!(old.position&5)){
     const guard=c.position===4&&g.events.some(x=>x.kind==='arrival'&&x.p===p&&x.i===i&&!x.special&&!x.extra)
     add(p,(guard?'守备召唤 ':old&&!(old.position&5)?'翻开 ':catalog[c.code]?.type&8192?'同调召唤 ':'召唤 ')+label(c.code)+' · '+position(c),c.code)
    }else{
     if(old.position!==c.position)add(p,label(c.code)+' → '+position(c),c.code)
     for(const stat of ['attack','defense','level'])if(old[stat]!==c[stat])add(p,label(c.code)+' '+({attack:'ATK',defense:'DEF',level:'★'})[stat]+' '+old[stat]+' → '+c[stat],c.code)
    }
   })
  })
  if(g.winner!=null)add(g.winner===2?g.active:g.winner,g.winner===2?'平局':'决斗胜利')
  last=g
  return rows
 }
}
