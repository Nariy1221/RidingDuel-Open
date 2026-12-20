import {DatabaseSync} from 'node:sqlite'
const base=new URL('../.runtime/',import.meta.url)
const dbs=['cards','cards-unofficial'].map(x=>new DatabaseSync(new URL(x+'.cdb',base),{readOnly:true}).prepare('select id,alias,type,level,cast(race as text) as race,attribute,atk,def,cast(setcode as text) as wide from datas where id=?'))
export const read=code=>{
 const d=dbs[0].get(code)??dbs[1].get(code)
 if(!d)return null
 let sets=BigInt.asUintN(64,BigInt(d.wide)),setcodes=[]
 while(sets){setcodes.push(Number(sets&65535n));sets>>=16n}
 return {code,alias:[511600373,511600374].includes(code)?0:d.alias,type:d.type,level:d.level&255,race:BigInt(d.race),attribute:d.attribute,attack:d.atk,defense:d.def,lscale:0,rscale:0,link_marker:0,setcodes}
}
const labels=['cards','cards-unofficial'].map(x=>new DatabaseSync(new URL(x+'.cdb',base),{readOnly:true}).prepare('select name,desc from texts where id=?'))
// OCG/TCG spells only. Speed World reserves the field zone.
const official=new DatabaseSync(new URL('cards.cdb',base),{readOnly:true})
const spells=official.prepare(
 'SELECT id,name FROM datas JOIN texts USING(id) WHERE (ot & 3) != 0 AND type IN (2,130,65538,131074,262146)')
export function populate(catalog){
 for(const {id,name} of spells.iterate())catalog[id]??={name,speed:false}
for(const id in catalog){
 const {type,level,attack,defense,alias}=read(+id)
 const row=labels[0].get(+id)??labels[1].get(+id)
 Object.assign(catalog[id],{type,level,attack,defense,alias,en:row?.name})
 if(!catalog[id].desc&&!(type&16))catalog[id].desc=row?.desc?.slice(0,1300)
}
}
