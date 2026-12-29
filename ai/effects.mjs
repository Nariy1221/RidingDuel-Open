import {catalog} from '../engine/decks.mjs'
import {action} from './action.mjs'
const desc=id=>catalog[id]?.desc||''
const cost=s=>s.reduce((n,c)=>n+1+Math.max(0,c.attack||0)/1200+((catalog[c.code]?.type&8192)?1:0),0)
const power=s=>Math.max(0,...s.map(c=>c.attack||0))
export function adjust(v,k,a,z){
 const p=v.actor,q=v.prompt,{rows,kind}=q,s=v.sides[p],o=v.sides[1-p],top=v.links.at(-1)
 const mine=s.field.slice(0,5).filter(Boolean),enemy=o.field.slice(0,5).filter(Boolean),back=o.field.slice(5).filter(Boolean)
 const r=rows[a],text=desc(r?.code),opt=q.pass>=0&&!q.forced
 if(Array.isArray(a)||!r)return
 const pass=why=>({why,a:q.pass})
 if((kind==='SELECT_CHAIN'&&opt&&a!==q.pass)||(kind==='SELECT_EFFECTYN'&&a===0&&rows[1]?.label==='不发动')){
 if(/破坏场上全部怪兽|破坏全场/.test(text)){
 const all=text.includes('全场'),gain=cost(enemy)-cost(mine)+(all?back.length-s.field.slice(5).filter(Boolean).length:0)
 if(!enemy.length||gain<=0||(!z.own&&power(mine)>power(enemy)&&power(enemy)<1800&&enemy.length<3))return kind==='SELECT_EFFECTYN'?{a:1,why:'清场询问'}:pass('清场')
 }
 if(kind==='SELECT_EFFECTYN')return
 const payment=text.match(/支付\s*(\d+)\s*LP/)
 if(payment&&text.includes('无效')){
 const threat=catalog[q.summon?.code||top?.code]||{}
 if(!top&&!(threat.type&8192)&&(threat.attack||0)<1800&&(threat.level||0)<5&&power(enemy)<1800)return pass('支付')
 }
 if(/破坏一张魔法或陷阱/.test(text)&&!back.length)return pass('拆除')
 }
 if(kind==='SELECT_CARD'&&!q.multi){
 const t=desc(top?.code)
 if(top?.p===p&&top.zone===8&&/复活|特殊召唤/.test(t)&&/攻击表示/.test(t)){
 const pool=rows.map((x,i)=>({x,i,c:catalog[x.code]})).filter(t=>!t.x.enemy&&t.x.zone===16&&t.c)
 if(pool.length)return {a:pool.sort((x,y)=>y.c.attack-x.c.attack)[0].i,why:'苏生目标'}
 }
 if(top?.p===p&&/破坏一张魔法或陷阱/.test(t)){
 const i=rows.findIndex(x=>x.enemy&&x.zone===8);if(i>=0)return {a:i,why:'拆除'}
 }

 }
 if(kind==='SELECT_IDLECMD'&&r.label.startsWith('发动 ')){
 const bad=x=>{let t=desc(x.code)
 if(/破坏一张魔法或陷阱/.test(t)&&!back.length)return '拆除'
 if(/解放自己一只怪兽/.test(t)&&mine.length&&mine.every(c=>c.attack>=1800))return '解放'
 }
 const why=bad(r)
 if(why){
 const options=rows.map((x,i)=>({x,i})).filter(({x})=>!x.label.startsWith('发动 ')||!bad(x))
 if(options.length){let i=action({...v,prompt:{...q,rows:options.map(y=>y.x)}},k,false);return {a:options[i].i,why}}
 }
 }
}
