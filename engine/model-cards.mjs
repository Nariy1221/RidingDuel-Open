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
 56838842:{name:'魔块石人',desc:'自己场上有恶魔族调整时可从手牌特殊召唤。特殊召唤后可降1或2星。作为红莲魔龙或记有该卡名的同调怪兽的同调素材送墓后，可守备表示特殊召唤墓地的1只4星以下恶魔族。各效果每回合一次。'},
 74644400:{name:'念动力反射者',desc:'召唤或特殊召唤后可检索爆裂模式或同名卡以外记有爆裂模式的卡。展示手牌爆裂模式，以墓地同名卡以外记有爆裂模式的怪兽为对象，特殊召唤并提升1至4星。各效果每回合一次。'},
 83445539:{name:'暗冥共鸣者',desc:'展示额外卡组红莲魔龙可从手牌特殊召唤，此后本回合从额外卡组只能同调召唤怪兽。特殊召唤后本回合可额外通常召唤一只共鸣者。可将自己场上任意数量的调整变为1星。各效果每回合一次。'},
 36857073:{name:'琰魔龙 红莲魔·葬',desc:'调整＋调整以外的暗属性龙族同调怪兽。可解放一只怪兽，复活墓地的红莲魔龙怪兽。造成战斗伤害后，可从卡组和墓地各守备表示特殊召唤一只同等级调整。各效果每回合一次。'},
 67809530:{name:'红莲王者',desc:'调整＋调整以外的暗属性怪兽一只以上。同调召唤后可检索记有红莲魔龙的卡。对方发动怪兽效果时，可除外自身，从额外卡组视为同调召唤特殊召唤红莲魔龙，使其攻击力翻倍且不被对方效果破坏。各效果每回合一次。'},
 19299793:{name:'红莲王 炎罪',desc:'主要阶段，自己有恶魔族调整或对方有特殊召唤的怪兽时，可从手牌特殊召唤。特召后可按自己场上不同名炎属性怪兽各造成400伤害。作为同调素材送墓后可从卡组送墓一张通常陷阱。各效果每回合一次。'},
 3294539:{name:'深红剑龙',desc:'共鸣者调整＋调整以外的怪兽一只以上。规则上也当作深红剑士。同调召唤后每回合一次，可从卡组或墓地选一只不能通常召唤的八星以上怪兽加入手牌或效果无效特殊召唤。与五星以上怪兽战斗的伤害步骤开始时，可破坏那只怪兽。'},
 8102334:{name:'门之防壁',desc:'让对方的场地魔法效果无效，阻止对方放置指示物，保护己方其他怪兽不成为对方效果的对象。'},
 72714226:{name:'突击枪犬',desc:'被战斗破坏送墓时，可以从卡组特殊召唤任意数量的同名卡。'},
 100000074:{name:'大牛鬼',desc:'可解放己方一只牛鬼从手牌特殊召唤。战斗破坏对方怪兽后可以继续攻击一次。'},
 100004001:{name:'假面骑士 LV3',desc:'准备阶段可送墓，从手牌或卡组特召假面骑士 LV5。每回合一次可给予对方 400 伤害，发动回合不能攻击。'},
 100004002:{name:'假面骑士 LV5',desc:'登场当回合以外的准备阶段可送墓，从手牌或卡组特召假面骑士 LV7。每回合一次可给予对方 1000 伤害，发动回合不能攻击。'},
 100004003:{name:'假面骑士 LV7',desc:'只能用假面骑士 LV5 的效果特殊召唤。每回合一次可给予对方 1500 伤害。'}
}
