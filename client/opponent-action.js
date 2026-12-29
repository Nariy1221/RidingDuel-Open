// The journal persists. A HUD notice belongs only to the current decision.
export function opponentAction(old,g,other,names,name,db){
 const ask=['SELECT_CHAIN','SELECT_EFFECTYN','SELECT_YESNO'].includes(g.prompt?.kind)
 if(g.winner!=null||(!ask&&g.actor!==other))return null
 const event=g.events.findLast(e=>e.kind==='declare'||e.kind==='chain')
 const link=g.links?.findLast(l=>!l.done)
 if(link)return link.p===other?{text:names[other]+' · 发动 '+name(link.code),detail:link.effect||db[link.code]?.desc}:null
 if(g.closedChain?.length||g.events.some(e=>e.kind==='resolve'||e.kind==='negate'))return null
 if(event?.p===other&&event.kind==='declare'){
  const attacker=(old||g).sides[other].field[event.i]
  const target=event.j<0?'直接攻击':'攻击 '+name((old||g).sides[1-other].field[event.j]?.code)
  return {text:names[other]+' · '+name(attacker?.code)+' '+target}
 }
 if(event?.p===other&&event.kind==='chain')return {text:names[other]+' · 发动 '+name(event.code),detail:event.effect||db[event.code]?.desc}
 if(!old||!g.events.length)return null
 const row=g.history.slice(old.history.length).findLast(r=>r.p===other&&!/^(LP|SPC)|作为素材|离场/.test(r.text))
 return row?{text:names[other]+' · '+row.text,detail:row.detail}:null
}
