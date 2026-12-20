import {OcgMessageType as M} from 'ocgcore-wasm'
import {read} from './card-data.mjs'
const tuner=code=>!!(read(code)?.type&4096)
const twice=new Set([22609617,21015833,12296376,23274061,28355718])
const each=new Set([2134346,10526791,15894048,85605684,96938777])

// Field instances, not passcodes or zones, own both ends of an attack.
export class AttackHistory{
 board=[[],[]]
 used=new Map()
 hits=new Map()
 materials=[]
 observe(d,m){
  const side=c=>this.board[c.controller^d.first]
  switch(m.type){
   case M.NEW_TURN:
    for(const row of this.board)for(const c of row)if(c)delete c.star
    break
   case M.NEW_PHASE:
    if(m.phase===8){this.used.clear();this.hits.clear()}
    break
   case M.MOVE:{
    const from=side(m.from),to=side(m.to)
    const old=m.from.location===4&&from[m.from.sequence]
    if(old){
     if(m.reason&8)this.materials.push(old.code)
     delete from[m.from.sequence]
    }
    if(m.to.location===4)to[m.to.sequence]=old||{code:m.code}
    break
   }
   case M.SPSUMMONING:case M.SUMMONING:{
    const c=side(m)[m.sequence]??={}
    c.code=m.code;c.special=m.type===M.SPSUMMONING
    if(m.code===35952884&&d.syncTarget===m.code&&this.materials.length)
     c.quasar=this.materials.filter(x=>!tuner(x)).length
    this.materials=[]
    break
   }
   case M.CONFIRM_DECKTOP:{
    const link=d.links[d.resolvingLink-1]
    if(link?.code!==24696097||link.negated||m.cards.length!==5)break
    const codes=m.cards.map(x=>x.code),adjust=codes.map(tuner),count=adjust.filter(Boolean).length
    const c=this.board[link.sourceP][link.slot]
    if(c?.code===link.code&&!link.left)c.star=count
    d.events.push({kind:'reveal',p:link.p,codes,adjust,count})
    break
   }
   case M.ATTACK:{
    const a=side(m.card)[m.card.sequence]
    if(a&&!(d.retargeting&&d.attack))this.used.set(a,(this.used.get(a)||0)+1)
    break
   }
   case M.BATTLE:{
    const at=d.attack
    if(!at||at.j<0)break
    const a=this.board[at.p][at.i],b=this.board[1-at.p][at.j]
    if(!a||!b)break
    if(!this.hits.has(a))this.hits.set(a,new Map())
    const h=this.hits.get(a)
    h.set(b,(h.get(b)||0)+1)
    break
   }
  }
 }
 info(g,p,slot){
  const a=this.board[p][slot],card=g.sides[p].field[slot]
  if(!a||!card?.code||a.code!==card.code)return
  const used=this.used.get(a)||0
  const total=a.star??(card.disabled?undefined:a.quasar??(twice.has(a.code)?2:undefined))
  const mode=card.disabled?'':each.has(a.code)?'all':a.code===64880894?'special':''
  if(!mode&&total==null&&!used)return
  const targets=g.sides[1-p].field.slice(0,5).map((c,i)=>{
   const b=this.board[1-p][i]
   return c&&b?{hits:this.hits.get(a)?.get(b)||0,special:c.code?b.special:undefined}:null
  })
  return {used,total,mode,targets}
 }
}
