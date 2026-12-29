import {candidates,target} from './intent.mjs'
import {choose} from './policy.mjs'
const def=c=>c?.position&12?c.defense:c?.attack
export function action(v,k,stall){
 const view=candidates(v)
 const a=rank(view,k,stall)
 return view===v?a:v.prompt.rows.indexOf(view.prompt.rows[a])
}

export function rank(v,k,stall){
 const {actor:p,prompt:q}=v,{rows,kind}=q,s=v.sides[p],o=v.sides[1-p]
 const find=re=>rows.findIndex(r=>re.test(r.label))
 if(kind==='SELECT_IDLECMD'){
 const b=find(/^战斗阶段/),e=find(/^结束回合/)
 if(stall&&e>=0)return e
 let a=choose(v,k)
 if(b>=0&&rows[a].label==='结束回合')return b
 return a
 }
 if(kind==='SELECT_BATTLECMD'){
 const stop=find(/^主要阶段|^结束回合/),targets=o.field.slice(0,5).filter(Boolean)
 let a=rows.map((r,i)=>({i,r,power:s.field[r.slot]?.attack||0})).filter(x=>x.r.label.startsWith('攻击 ')&&x.power>0&&(!targets.length||targets.some(c=>!c.code||x.power>=def(c)))).sort((a,b)=>b.power-a.power)
 return !stall&&a.length?a[0].i:Math.max(0,stop)
 }
 if(kind==='SELECT_CARD'){
 const i=target(v)
 if(i!==undefined)return i
 }
 if(kind==='SELECT_CARD'&&!q.multi&&rows.some(r=>r.enemy&&r.zone===4)){
 const atk=rows.some(r=>r.label.startsWith('攻击 ')),power=s.field[v.attack?.i]?.attack||0
 return rows.map((r,i)=>{let c=o.field[r.slot],x=c?.attack||0
 return {i,u:!r.enemy||r.zone!==4?-1e6:!atk?x:!c?.code?0:power<def(c)?-5000:c.position&12?1:power-x+2}
 }).sort((a,b)=>b.u-a.u)[0].i
 }
 if(kind==='SELECT_CHAIN'&&q.pass>=0&&(stall||q.self&&!q.trigger))return q.pass
 if(stall&&['SELECT_YESNO','SELECT_EFFECTYN'].includes(kind))return 1
 return choose(v,k)
}
