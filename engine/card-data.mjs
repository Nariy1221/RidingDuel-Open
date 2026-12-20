import {DatabaseSync} from 'node:sqlite'
const base=new URL('../.runtime/',import.meta.url)
const dbs=['cards','cards-unofficial'].map(x=>new DatabaseSync(new URL(x+'.cdb',base),{readOnly:true}).prepare('select id,alias,type,level,cast(race as text) as race,attribute,atk,def,cast(setcode as text) as wide from datas where id=?'))
export const read=code=>{
 const d=dbs[0].get(code)??dbs[1].get(code)
 if(!d)return null
 let sets=BigInt.asUintN(64,BigInt(d.wide)),setcodes=[]
 while(sets){setcodes.push(Number(sets&65535n));sets>>=16n}
 // In the CDB a Link monster uses the DEF column for arrows. Scales share the level word.
 const link=!!(d.type&0x4000000)
 return {code,alias:[511600373,511600374].includes(code)?0:d.alias,type:d.type,level:d.level&255,race:BigInt(d.race),attribute:d.attribute,attack:d.atk,defense:link?0:d.def,lscale:(d.level>>>24)&255,rscale:(d.level>>>16)&255,link_marker:link?d.def:0,setcodes}
}
// OCG/TCG spells only. Speed World reserves the field zone.
const official=new DatabaseSync(new URL('cards.cdb',base),{readOnly:true})
const spells=official.prepare(
 'SELECT id,name FROM datas JOIN texts USING(id) WHERE (ot & 3) != 0 AND type IN (2,130,65538,131074,262146)')
// ANNOUNCE_CARD uses postfix predicates, including cards outside the deck editor.
export function declarationPool(opcodes){
 const stack=[]
 for(const op of opcodes){
  if(op>=0n&&op<=0xffffffffn){stack.push(Number(op));continue}
  const b=stack.pop()
  if(op===0x4000010000000000n)stack.push(c=>c.id===b)
  else if(op===0x4000010200000000n)stack.push(c=>!!(c.type&b))
  else if(op===0x4000000700000000n)stack.push(c=>!b(c))
  else if(op===0x4000000400000000n||op===0x4000000500000000n){
   const a=stack.pop()
   stack.push(op===0x4000000400000000n?c=>a(c)&&b(c):c=>a(c)||b(c))
  }else throw Error('未知卡名条件 '+op)
 }
 if(stack.length!==1||typeof stack[0]!=='function')throw Error('无效的卡名条件')
 const test=stack[0]
 return official.prepare('SELECT id,name,type FROM datas JOIN texts USING(id) WHERE (ot&3)!=0 AND (type&16384)=0 AND alias=0 ORDER BY id').all().filter(test)
}
const labels=['cards','cards-unofficial'].map(x=>new DatabaseSync(new URL(x+'.cdb',base),{readOnly:true}).prepare('select name,desc from texts where id=?'))
export function populate(catalog){
 for(const {id,name} of spells.iterate())catalog[id]??={name,speed:false}
for(const id in catalog){
 const {type,level,attack,defense,alias}=read(+id)
 const row=labels[0].get(+id)??labels[1].get(+id)
 Object.assign(catalog[id],{type,level,attack,defense,alias,en:row?.name})
 if(!catalog[id].desc&&!(type&16))catalog[id].desc=row?.desc?.slice(0,1300)
}
}
