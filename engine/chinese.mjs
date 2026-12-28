import {packWarning} from '../server/startup-messages.mjs'
import {currentPack} from '../server/pack.mjs'
import {readFileSync} from 'node:fs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const tokenNames=JSON.parse(read('pool/token-cn.json'))
const speed=new Map(read('pool/speed-cn.txt').trim().split(/\r?\n/).map(line=>{
 const [key,value,desc,name]=line.split(' '),sp=Number(value)
 const cost=sp<0?'移除 '+(-sp)+' SPC。':sp?'至少 '+sp+' SPC。':''
 return [+key,{desc:cost+desc+'。',name}]
}))
const clean=s=>String(s).replaceAll('<','＜').replaceAll('>','＞').replaceAll('&','＆')
// Schema 1 hashed visible labels. Retain only names actually replaced by
// optional translations, without mutating the live catalog during verification.
const originals=new WeakMap()
export const builtinName=card=>originals.get(card)??card?.name
export function localize(catalog){
 let cards={}
 try{cards=JSON.parse(read('cache/cn.json')).cards||{}}catch(error){
  if(error.code!=='ENOENT'){currentPack.skipped.push('cn');packWarning(currentPack.skipped,'engine/cache/cn.json','跳过本地中文缓存 engine/cache/cn.json',error)}
 }
 if(currentPack.cn)try{
  const packed=JSON.parse(readFileSync(currentPack.cn,'utf8').replace(/^\uFEFF/,'')).cards
  if(Array.isArray(packed)||!packed||typeof packed!=='object')throw Error('无效的中文卡片数据')
  cards={...cards,...packed}
 }catch(error){currentPack.skipped.push('cn');packWarning(currentPack.skipped,'local/cache/cn.json','跳过损坏的中文卡片数据',error)}
 for(const [id,c] of Object.entries(catalog)){
  if(c.world){
   c.desc='仅发动非高速魔法卡时受到2000点伤害，盖放无伤害。从第2回合起，每次准备阶段双方各加1点SPC，上限12点。\n'+(id==='511600373'?'每次受到伤害时，每满1000点伤害移除自己1点SPC。':'移除自己的SPC发动以下效果。\n● 4点：展示手牌中全部高速魔法，每张给予对方800点伤害。\n● 7点：抽1张卡。\n● 10点：破坏场上1张卡。')
   continue
  }
  if(c.type&16384){
   const name=tokenNames[id]
   if(name&&name!==c.name){
    originals.set(c,c.name)
    c.aliases=[...new Set([...(c.aliases||[]),c.name])]
    c.name=name
   }
   c.desc='衍生物，离开场上时消失。'
   continue
  }
  if(c.speed){
   const row=speed.get(+id%10000)
   if(!c.original)c.original=c.desc
   if(row){
    if(row.name)c.name='高速魔法·'+row.name
    c.desc=row.desc
   }
   c.source='骑乘规则摘要'
   continue
  }
  const row=cards[id]
  if(!row||!Array.isArray(row[0])||!row[0][0]||!row[1])continue
  const [names,desc]=row
  c.aliases=[...new Set([...(c.aliases||[]),c.name,...names].map(clean))]
  originals.set(c,c.name)
  c.name=clean(names[0]);c.desc=clean(desc);c.source='百鸽'
 }
}
