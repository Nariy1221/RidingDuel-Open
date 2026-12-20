// In the engine's RACE_* bit order. An unknown race never hides the type line.
const races='战士 魔法师 天使 恶魔 不死 机械 水 炎 岩石 鸟兽 植物 昆虫 雷 龙 兽 兽战士 恐龙 鱼 海龙 爬虫 念动力 幻神兽 创造神 幻龙 电子界 幻想魔'.split(' ')
const raceNames=new Map(races.map((s,i)=>[String(2**i),s+'族']))
raceNames.set('4611686018427387904','妖怪族')
const types=[
 [0x40,'融合'],[0x80,'仪式'],[0x2000,'同调'],[0x800000,'超量'],[0x1000000,'灵摆'],[0x4000000,'连接'],
 [0x2000000,'特殊召唤'],[0x200,'灵魂'],[0x400,'同盟'],[0x800,'二重'],[0x200000,'反转'],[0x400000,'卡通'],
 [0x1000,'调整'],[0x4000,'衍生物'],[0x10,'通常'],[0x20,'效果']
]
export function monsterTraits(d){
 if(!(d.type&1))return ''
 const traits=[raceNames.get(String(d.race))]
 for(const [bit,label] of types)if(d.type&bit)traits.push(label)
 return traits.filter(Boolean).join(' / ')
}
