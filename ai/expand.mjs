import {catalog as C} from '../engine/decks.mjs'
const verb=r=>r.label.split(' ')[0]
const sig=r=>[r.label,r.zone,r.zone===4?r.slot:null,r.code].join('/')
const creature=c=>c&&[c.code,c.level,c.position,c.disabled]
const type=id=>C[id]?.type||0
const level=id=>C[id]?.level||0
const tuner=id=>!!(type(id)&4096)
function access(v,m,a){
 const q=v.prompt,r=q.rows[a]
 if(!r||q.multi)return
 if(q.kind==='SELECT_IDLECMD'&&['召唤','发动','特召'].includes(verb(r))&&q.rows.some(x=>verb(x)==='召唤'))return 'normal'
 if(q.kind==='SELECT_UNSELECT_CARD'&&m.c.goal&&r.zone===4&&!r.enemy&&verb(r)==='选择')return 'material'
}
function key(v,m,kind){
 const s=v.sides[v.actor]
 return JSON.stringify([kind,kind==='material'?m.c.goal:null,s.field.slice(0,5).map(creature),s.hand.slice().sort(),v.prompt.rows.filter(r=>kind!=="normal"||r.label!=="战斗阶段").map(sig).sort()])
}
function potential(s,r){
 const id=r.code,c=C[id]||{},text=c.desc||''
 const pair=s.field.slice(0,5).some(x=>x?.code&&tuner(x.code)!==tuner(id)&&s.extra.some(z=>level(z)===(x.level||level(x.code))+level(id)))
 const extend=/召唤.{0,25}(时|场合).{0,70}(特殊召唤|加入手卡)/.test(text)
 return (pair?4:0)+(extend?3:0)+(tuner(id)?1:0)-(level(id)>=5?5:0)
}
function material(s,r,m){
 const rest=s.field.slice(0,5).filter((c,i)=>c&&r.slot!==i&&!m.c.materials?.includes(i))
 const next=rest.some(x=>tuner(x.code)!==tuner(m.c.goal)&&s.extra.some(z=>z!==m.c.goal&&level(z)===(x.level||level(x.code))+level(m.c.goal)))
 const trigger=/同调素材.{0,40}送去墓地/.test(C[r.code]?.desc||'')
 return (next?3:0)+(trigger?2:0)-(s.field[r.slot]?.attack||0)/1800
}
export function apply(v,m,a){
 if(v.turn!==m.last||!m.patch)return a
 const mode=access(v,m,a),item=mode&&m.patch[mode]
 if(!item||item.from!==sig(v.prompt.rows[a])||key(v,m,mode)!==item.id)return a
 const b=v.prompt.rows.findIndex(r=>sig(r)===item.to)
 if(b<0)return a
 delete m.patch[mode]
 return b
}

export function options(v,m,a){
 const mode=access(v,m,a)
 if(!mode)return []
 const s=v.sides[v.actor],rows=v.prompt.rows,cur=rows[a],norm=mode==='normal'
 return rows.flatMap((x,i)=>{
 if(x.code===cur.code||!x.code)return []
 if(norm?verb(x)!=='召唤'||level(x.code)>4:verb(x)!=='选择'||x.enemy||x.zone!==4)return []
 const score=norm?potential(s,x):material(s,x,m)+(tuner(x.code)===tuner(cur.code)?4:0)
 const item={id:key(v,m,mode),from:sig(cur),to:sig(x)}
 return [{mode,item,i,score}]
 })
}
