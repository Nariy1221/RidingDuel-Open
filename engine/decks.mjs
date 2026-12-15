import {populate} from './card-data.mjs'
import {randomInt} from 'node:crypto'
const common=[
 [14778250,'诡术师',3,'丢弃一张手牌，从手牌特殊召唤。'],
 [70095154,'电子龙',2,'仅对方有怪兽时可特殊召唤。'],
 [74093656,'调整战士',3],[11091375,'蓝宝石龙',3],
 [13039848,'岩石巨兵',2],[56120475,'炸裂装甲',3,'对方攻击宣言时破坏攻击怪兽。'],
 [14315573,'攻击无力化',2,'无效攻击，结束对方战斗阶段。'],
 [44095762,'神圣防护罩',1,'攻击宣言时破坏对方所有攻击表示怪兽。'],
 [62279055,'魔法筒',1,'无效攻击，给予对方攻击力数值的伤害。'],
 [100100023,'高速魔法·成金哥布林',3,'至少 2 SPC。抽 1 张，对方回复 1000 LP。'],
 [100100019,'高速魔法·大锤',2,'支付 2 SPC，破坏场上攻击力最高的攻击表示怪兽之一。'],
 [76103675,'火粉',2,'普通魔法。自己先受 2000 伤害，对方受 200。']
]
const sets=[
 [[63977008,'废品同调士',3,'通常召唤时可从墓地守备特召一只 2 星以下怪兽，效果无效。'],[9365703,'高速战士',3,'通常召唤当回合的战斗阶段可使原攻击力翻倍。'],[36472900,'音速小鸡',2,'不会被战斗破坏。'],[75953262,'战士 戴·格雷法',3],[48305365,'巨斧袭击者',2]],
 [[97021916,'暗黑共鸣者',3,'每回合一次不会被战斗破坏。'],[54343893,'恶龙',3,'仅对方有怪兽时可特殊召唤，攻守减半。'],[49881766,'恶魔士兵',3],[14898066,'血腥魔兽人',2],[5053103,'牛头人',2]]
]
const extra=[
 [[44508094,'星尘龙',2,'解放自身，无效并破坏会破坏场上卡的效果，结束阶段可复活。'],[60800381,'废品战士',2,'废品同调士 ＋ 非调整。获得己方 2 星以下怪兽的攻击力总和。']],
 [[70902743,'红莲魔龙',2,'攻击守备怪兽后破坏对方守备怪兽。结束阶段破坏己方未攻击的其他怪兽。']]
]
for(const row of extra)row.push([97204936,'大地之骑士 盖亚骑士',2])
export const catalog=Object.fromEntries([...common,...sets.flat(),...extra.flat(),[511600373,'高速世界Ⅰ'],[511600374,'高速世界Ⅱ']].map(([id,name,n,desc])=>[id,{name,desc}]))
const expand=rows=>rows.flatMap(([id,,n])=>Array(n).fill(id))
export function deck(seat,fixed){
 const cards=expand([...common,...sets[seat]])
 if(cards.length!==40)throw Error('deck '+cards.length)
 const top=fixed?[14778250,sets[seat][0][0],seat?5053103:9365703,14315573,100100023,seat?49881766:75953262]:[]
 for(const id of top)cards.splice(cards.indexOf(id),1)
 for(let i=cards.length-1;i>0;i--){
  const j=randomInt(i+1);[cards[i],cards[j]]=[cards[j],cards[i]]
 }
 return {main:cards.concat(top.reverse()),extra:expand(extra[seat])}
}
import {readFileSync} from 'node:fs'
import {parseYdk,problems} from '../editor/deck-format.mjs'
const data=f=>readFileSync(new URL('./pool/'+f,import.meta.url),'utf8')
import {additions} from './model-cards.mjs'
for(const [id,d] of Object.entries(additions))catalog[id]??={...d}
const support=JSON.parse(data('support.json'))
const library={...JSON.parse(data('library.json')),...support}
for(const [key,name] of Object.entries(library)){
 catalog[key]??={name}
 if(support[key])catalog[key].support=true
 catalog[key].speed=name.startsWith('高速魔法')||(+key>=100100000&&+key<100102000)
}
for(const id of [511600373,511600374])catalog[id].world=true
import {tips} from './preset-tips.mjs'
const text={
 ...tips,
 11069680:'丢弃这张卡和一只调整，从牌组检索同调士。作为同调素材送墓后可守备表示复活墓地一只调整，该怪兽本回合不能发动效果。',
 77075360:'同调召唤成功时，可从牌组尽量以守备表示特召等级不同的同调士调整。发动的回合只能从额外卡组特召同调怪兽。',
 62991792:'召唤或特殊召唤成功时，可检索自身以外的 4 星以下恶魔族。发动后本回合从额外卡组只能特召暗属性同调怪兽。',
 25784595:'可将另一张手牌或场上的卡送墓，从手牌或墓地特召自身。还可送墓恶魔族调整，让场上一只怪兽等级升降 1。',
 66141736:'以恶魔族调整同调召唤成功时，可复活墓地一只共鸣者。发动的回合从额外卡组只能特召龙族暗属性同调怪兽。',

53855409:'墓地怪兽特殊召唤时可从手牌特召。作为同调素材送墓时，可召唤两只 1 星衍生物。',
41197012:'场上有龙族同调怪兽时，可从自己墓地特殊召唤最多两只共鸣者。',
97489701:'两只调整＋红莲魔龙。自己墓地每有一只调整，攻击力提升 500。可暂时除外自身无效对方攻击。',
5780210:'自己场上有 8 星以上同调怪兽时，可以从手牌特殊召唤。',
89127526:'可从手牌送墓，保护自己的调整免于战斗破坏，并避免该场战斗伤害。',
23571046:'自己场上有调整时，可从墓地特召。以此方式登场后离场时除外。',
57421866:'降低自己场上一只 5 星以上怪兽 1 星，从墓地特殊召唤自身。',
20932152:'可从手牌送墓一只怪兽来特召。能代替指定同调士的调整，只能用于对应的同调召唤。',
36643046:'通常召唤成功时，可将墓地一只同调士效果无效并特殊召唤。',
15341821:'送入墓地时，守备表示特殊召唤两只棉毛衍生物。',
100100084:'移除 3 SPC，从卡组把一只同调士调整加入手牌，再将卡组顶一张送墓。',
100100032:'移除 2 SPC，从卡组把一只怪兽送入墓地。',
100100102:'移除 4 SPC，抽两张牌，再从手牌将一张卡送入墓地。',
100100001:'移除 4 SPC，送墓一只手牌怪兽，从手牌或卡组特召一只 1 星怪兽。',
100100516:'移除 2 SPC，破坏一张魔法或陷阱卡。',
100100078:'至少 2 SPC，本回合可以进行两次通常召唤。',
97077563:'从自己墓地选择一只怪兽，攻击表示特殊召唤。此卡离场时破坏该怪兽。',
53582587:'怪兽召唤、反转召唤或特殊召唤成功时，破坏场上全部怪兽。',
35952884:'同调调整＋两只以上非调整同调怪兽。每回合一次可无效并破坏发动的卡或效果。',
24696097:'同调调整＋星尘龙。可翻开卡组顶五张，根据调整数量多次攻击。'}
for(const [id,desc] of Object.entries(text))if(catalog[id])catalog[id].desc=desc
function classic(p){
 const d=deck(p,false)
 return {main:d.main.sort((a,b)=>a-b),extra:d.extra,side:[]}
}
import {localize} from './chinese.mjs'
populate(catalog)
localize(catalog)
import {currentPack} from '../server/pack.mjs'
export const presets=[
 {id:'yusei',name:'青队 · 初始',...classic(0)},
 {id:'jack',name:'橙队 · 初始',...classic(1)},
 {id:'doppel',name:'青队 · 废二',...parseYdk(data('青队·废二.ydk'))},
 {id:'nova',name:'橙队 · 红莲魔',...parseYdk(data('橙队·红莲魔.ydk'))},
 {id:'junkplus',name:'青队 · 废二强化',...parseYdk(data('青队·废二强化.ydk'))},
 {id:'redplus',name:'橙队 · 红莲魔强化',...parseYdk(data('橙队·红莲魔强化.ydk'))}
].map((d,i)=>({...d,name:d.name.replace(/^(青队|橙队)/,currentPack.names[i%2])}))
export function resolveChoice(choice,p){
 if(choice==null)return presets[p]
 if(typeof choice==='string'){
  const d=presets.find(x=>x.id===choice)
  if(d)return d
  throw Error('没有这套预组')
 }
 const errors=problems(choice,catalog)
 if(errors.length)throw Error(errors[0])
 return {main:choice.main.slice(),extra:choice.extra.slice(),side:choice.side.slice()}
}
export function shuffled(d){
 const main=d.main.slice()
 for(let i=main.length-1;i>0;i--){const j=randomInt(i+1);[main[i],main[j]]=[main[j],main[i]]}
 return {main,extra:d.extra.slice()}
}
