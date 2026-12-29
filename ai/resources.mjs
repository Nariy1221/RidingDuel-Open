import {catalog} from '../engine/decks.mjs'
const C=i=>catalog[i]||{},txt=i=>C(i).desc||'',tuner=i=>!!(C(i).type&4096),monster=i=>!!(C(i).type&1)
function live(id,s){
 const t=txt(id),f=s.field.slice(0,5).filter(Boolean)
 if(/墓地.*复活自身|复活自身|堆墓复活|从墓地特召|墓地特召/.test(t)){
 if(/场上有调整/.test(t)&&!f.some(c=>tuner(c.code)))return 2
 if(/以上怪兽|以上同调/.test(t)&&!f.some(c=>C(c.code).level>=5))return 1
 return 4
 }
 return 0
}
function starter(id,s){
 const t=txt(id),m=t.match(/通常召唤时.*墓地.*?(\d+)\s*星以下/)
 if(m&&s.grave.some(x=>monster(x)&&C(x).level<=+m[1]&&tuner(x)!==tuner(id)))return 5
 if(/召唤.*检索/.test(t))return 2
 return 0
}
export function pick(v,k,a,z,c){
 if(Array.isArray(a))return
 const q=v.prompt,{kind,rows}=q,p=v.actor,s=v.sides[p],f=s.field.slice(0,5).filter(Boolean),foe=v.sides[1-p].field.slice(0,5).filter(Boolean),r=rows[a]
 if(!r||q.multi||r.enemy||!r.code)return
 const cards=rows.map((x,i)=>({...x,i})).filter(x=>x.code&&!x.enemy&&x.zone===r.zone)
 function rank(why,pool,score,min=1){
 const current=score(r),best=pool.map(x=>({...x,val:score(x)})).sort((x,y)=>y.val-x.val||x.code-y.code)[0]
 if(best&&best.val-current>=min)return {why,a:best.i}
 }
 if(kind==='SELECT_IDLECMD'){
 if(r.label.startsWith('召唤 ')&&f.length===0)return rank('通召',cards.filter(x=>x.label.startsWith('召唤 ')),x=>starter(x.code,s),3)
 if(r.label.startsWith('同调 ')&&f.length>=2){
 const atk=f.filter(x=>x.position===1).reduce((a,x)=>a+x.attack,0),power=Math.max(0,...foe.map(x=>x.attack||0))
 const b=rows.findIndex(x=>x.label==='战斗阶段')
 if(b>=0&&!foe.length&&atk>=v.sides[1-p].lp&&atk>C(r.code).attack)return {why:'保留斩杀',a:b}
 if(f.length===2&&f.some(x=>(C(x.code).type&8192)&&x.attack>=2300&&x.attack>power&&x.attack>C(r.code).attack)&&!foe.some(x=>!x.code)){
 const i=b>=0?b:rows.findIndex(x=>x.label==='结束回合')
 if(i>=0)return {why:'保留场面',a:i}
 }
 }
 }
 if(kind==='SELECT_UNSELECT_CARD'&&r.label.startsWith('选择 ')&&r.zone===4){
 const material=c.goal&&z.j-c.start<=7,tribute=/解放自己/.test(txt(c.origin))
 if(!material&&!tribute)return
 const pool=cards.filter(x=>x.label.startsWith('选择 '))
 const score=x=>{
 let id=x.code,card=s.field[x.slot],d=txt(id)
 const bonus=material&&/同调素材.*(特召|复活|检索|衍生物|召唤)/.test(d)?3:0
 const leftover=f.filter(y=>y!==card&&!c.materials?.includes(s.field.indexOf(y)))
 const follow=material&&leftover.some(y=>tuner(y.code)!==tuner(c.goal)&&s.extra.some(u=>u!==c.goal&&C(u).level===C(y.code).level+C(c.goal).level))
 return bonus+(follow?1:0)+live(id,s)*.25-(card?.attack||0)/1000-((C(id).type&8192)?1:0)
 }
 return rank(material?'同调素材':'解放素材',pool,score,1)
 }
 if(kind!=='SELECT_CARD'||cards.length<2)return
 const src=z.top?.code??c.origin,d=txt(src)
 if(r.zone===2&&/丢弃|送墓一张手牌|手牌送墓|送墓一只手牌|一张卡送入墓地|手牌.*送墓/.test(d)&&!cards.some(x=>x.label.startsWith('攻击 '))){
 return rank('手牌费用',cards,x=>live(x.code,s)+(s.hand.filter(y=>y===x.code).length>1?1:0)-starter(x.code,s)-(/从手牌送墓.*无效/.test(txt(x.code))?2:0),2)
 }
 if(r.zone===1){
 if(/从卡组.*送入墓地/.test(d)&&!/加入手牌/.test(d))return rank('堆墓',cards,x=>live(x.code,s),2)
 if(/检索|加入手牌/.test(d)&&!f.length)return rank('检索',cards,x=>starter(x.code,s)-(s.hand.includes(x.code)?1:0),3)
 }
}
