import {catalog} from '../engine/decks.mjs'
const label=code=>catalog[code]?.name||'未知卡'
const publicName=c=>!c?'':c.position&5?label(c.code):'盖卡'
const position=c=>c.position&12?'守备':'攻击'
export function journal(){
 const rows=[],links=new Map()
 let last
 return g=>{
  const add=(p,text,code=0,detail='')=>rows.push({p,turn:g.turn,text,code,detail})
  if(last?.turn!==g.turn)add(g.active,'回合开始')
  for(const e of g.events){
   const {p,i,code}=e
   const field=last?.sides[p]?.field
   switch(e.kind){
    case 'phase':add(p,e.phase===8?'进入战斗阶段':'结束回合');break
    case 'draw':add(p,'抽卡');break
    case 'reveal':add(g.active,'公开 '+e.codes.map(label).join('、'));break
    case 'chain':
     links.set(e.link,e)
     add(p,'连锁 '+e.link+' · 发动 '+label(code),code,e.effect||catalog[code]?.desc)
     break
    case 'negate':case 'resolve':{
     const source=links.get(e.link)
     if(source)add(source.p,label(source.code)+(e.kind==='negate'?' · 被无效':' · 结算'),source.code)
     links.delete(e.link);break
    }
    case 'declare':add(p,(publicName(field?.[i])||'怪兽')+' → '+(e.j<0?'直接攻击':publicName(last?.sides[1-p].field[e.j])||'对方怪兽'));break
    case 'block':add(p,'攻击被无效');break
    case 'leave':if(field?.[i])add(p,publicName(field[i])+({destroy:' 被破坏',material:' 作为素材',resolved:' 离场'}[e.why]));break
   }
  }
  g.sides.forEach((side,p)=>{
   const before=last?.sides[p]
   for(const key of ['lp','sp']){
    const a=before?.[key]??(key==='lp'?4000:0),b=side[key]
    if(a!==b)add(p,(key==='lp'?'LP':'SPC')+'　'+a+' → '+b+'　'+(b>a?'+':'−')+Math.abs(b-a))
   }
   side.field.forEach((c,i)=>{
    if(!c)return
    const old=before?.field[i]
    if(!(c.position&5)){
     if(!old||old.position&5)add(p,i<5?'盖放一只怪兽':'盖放一张魔陷')
     return
    }
    if(i>=5)return
    if(!old||old.code!==c.code||!(old.position&5)){
     add(p,(old&&!(old.position&5)?'翻开 ':catalog[c.code]?.type&8192?'同调召唤 ':'召唤 ')+label(c.code)+' · '+position(c),c.code)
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
