// WII model number -> canonical deck password. Numeric order follows m00..m31.
// The five embedded models are stored in a different order in monsters.json.
export const modelCards=[
 44508094,60800381,36472900,63977008,9365703,70902743,25247218,94664694,
 97021916,7391448,72714226,60410769,59797187,8102334,73580471,30069398,
 28002611,93542102,47432275,10321588,16898077,89493368,99899504,26293219,
 62782218,19974580,80769747,100000074,48649353,100004003,100004001,89631139
]
const embedded=[3,4,1,0,5]
export const baseCodes=embedded.map(n=>modelCards[n])
export function modelIndex(pack,catalog){
 const result={}
 const ids=new Map()
 for(const [n,code] of modelCards.entries()){
  const slot=embedded.indexOf(n)
  const available=slot>=0?slot<pack.embeddedCount:pack.files.has('assets/m'+String(n).padStart(2,'0')+'.json')
  if(available)ids.set(code,n)
 }
 for(const [code,c] of Object.entries(catalog)){
  if(!(c.type&1))continue
  const n=ids.get(+code)??ids.get(c.alias)
  if(n!=null)result[code]=n
 }
 return result
}

// Also include the intermediate LV5 so the LV3 -> LV7 line is playable.
export const additions={
 8102334:{name:'门之防壁',desc:'让对方的场地魔法效果无效，阻止对方放置指示物，保护己方其他怪兽不成为对方效果的对象。'},
 72714226:{name:'突击枪犬',desc:'被战斗破坏送墓时，可以从卡组特殊召唤任意数量的同名卡。'},
 100000074:{name:'大牛鬼',desc:'可解放己方一只牛鬼从手牌特殊召唤。战斗破坏对方怪兽后可以继续攻击一次。'},
 100004001:{name:'假面骑士 LV3',desc:'准备阶段可送墓，从手牌或卡组特召假面骑士 LV5。每回合一次可给予对方 400 伤害，发动回合不能攻击。'},
 100004002:{name:'假面骑士 LV5',desc:'登场当回合以外的准备阶段可送墓，从手牌或卡组特召假面骑士 LV7。每回合一次可给予对方 1000 伤害，发动回合不能攻击。'},
 100004003:{name:'假面骑士 LV7',desc:'只能用假面骑士 LV5 的效果特殊召唤。每回合一次可给予对方 1500 伤害。'}
}
