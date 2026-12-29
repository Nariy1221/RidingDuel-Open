import {catalog} from '../engine/decks.mjs'
import {action} from './action.mjs'
import {decideBattle} from './battle.mjs'

// Use the actor's view only. Do not conflate upkeep or mandatory prompts with an optional cost.
export function traits(r){
 const text=r.effect||catalog[r.code]?.desc||''
 const clauses=text.split(/[。.!！]/).filter(s=>/(?:支付|pay)\s*[\d,]+\s*LP/i.test(s)&&!/维持|maintenance|during (?:your|each).*phase/i.test(s))
 if(clauses.length!==1)return {}
 const clause=clauses[0],fee=Number(clause.match(/(?:支付|pay)\s*([\d,]+)\s*LP/i)[1].replaceAll(',',''))
 return {fee,wipe:/destroy all (?:other )?cards on the field|破坏(?:场上(?:的)?(?:其他)?全部卡|全场)/i.test(clause),except:/all other|其他/i.test(clause)}
}
function slots(s){return s.field.slice(0,10)}
function visible(s){return [slots(s).map(c=>c&&[c.code,c.position,c.level,c.attack,c.defense]),s.hand_size,s.grave.length,s.banished.length,s.sp]}
export function guard(v,k,a,z,b){
 const {actor:p,prompt:q}=v,{kind,rows}=q,r=rows[a],s=v.sides[p],o=v.sides[1-p]
 if(!r||q.multi||q.forced)return
 const idle=kind==='SELECT_IDLECMD',chain=kind==='SELECT_CHAIN'&&q.pass>=0&&a!==q.pass,ask=kind==='SELECT_EFFECTYN'&&a===0&&rows[1]?.label==='不发动'
 if(!(idle&&r.label.startsWith('发动 ')||chain||ask))return
 if(b.round!==v.turn){b.round=v.turn;b.paid=new Map()}
 function check(row){
 const {fee,wipe,except}=traits(row)
 if(!fee){
 const txt=row.effect||catalog[row.code]?.desc||''
 if(!idle||!/(?:discard|丢弃|舍弃|支付\s*\d+\s*SPC|remove \d+ speed counters)/i.test(txt))return {}
 const key=JSON.stringify([row.code,row.zone,row.slot,row.effect,v.phase,visible(s)[0],s.lp,visible(o),o.lp])
 const before=b.paid.get(key)
 if(before&&(s.hand.length<before.hand||s.sp<before.sp)&&s.grave.length===before.grave&&s.banished.length===before.out)return {reason:'repeat'}
 return {key,mark:{hand:s.hand.length,sp:s.sp,grave:s.grave.length,out:s.banished.length}}
 }
 if(s.lp<=fee)return {reason:'fatal'}

 const key=JSON.stringify([row.code,row.zone,row.slot,row.effect,v.phase,visible(s),visible(o),o.lp])
 if(b.paid.has(key)&&b.paid.get(key)>s.lp)return {reason:'repeat'}
 if(wipe){
 let foe=slots(o).some(Boolean)
 if(!foe)return {reason:'empty'}
 }
 return {key}
 }
 const {reason,key,mark}=check(r)
 if(key)b.paid.set(key,mark??s.lp)
 if(!reason)return
 let why='guard-'+reason
 if(!idle)return {why,a:chain?q.pass:1}
 let options=rows.map((row,i)=>({row,i})).filter(({row})=>!row.label.startsWith('发动 ')||!check(row).reason)
 if(!options.length)return
 let y=options[action({...v,prompt:{...q,rows:options.map(x=>x.row)}},k,false)]
 if(!y)return
 if(y.row.label.startsWith('发动 ')){let next=check(y.row);if(next.key)b.paid.set(next.key,next.mark??s.lp)}
 return {why,a:y.i}
}
export function adjust(...args){return guard(...args)||decideBattle(...args)}

