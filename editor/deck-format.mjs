export const zones=['main','extra','side']
export const zoneNames=['主卡','额外','副卡']
export const blank=()=>({main:[],extra:[],side:[]})
export function parseYdk(raw){
 const d=blank()
 let zone
 if(raw.length>65536)throw Error('文件过大，请选择 YDK 文本')
 for(const [line,s] of raw.replace(/^\uFEFF/,'').split(/\r\n?|\n/).entries()){
  const v=s.trim()
  if(!v||v.startsWith('//'))continue
  if(/^#(main|extra)$|^!side$/i.test(v)){zone=v.slice(1).toLowerCase();continue}
  if(v.startsWith('#'))continue
  if(!zone||!/^\d{1,10}$/.test(v)||+v<1)throw Error('第 '+(line+1)+' 行格式异常，请检查分区和卡号')
  if(d[zone].length>=200)throw Error('牌表数量异常')
  d[zone].push(+v)
 }
 if(!d.main.length)throw Error('缺少 #main 或主卡为空')
 return d
}
export function serialize(d){
 return zones.flatMap(k=>[(k==='side'?'!':'#')+k,...d[k]]).join('\r\n')+'\r\n'
}
export function category(d){
 if(!d||d.type&(16384|0x80000)||d.world)return ''
 if(d.type&2)return d.speed?'高速魔法':''
 if(d.type&4)return '陷阱'
 if(d.type&1)return d.type&(64|8192)?d.type&8192?'同调':'融合':d.type&4096?'调整':'怪兽'
 return ''
}
export const section=d=>d?.type&(64|8192)?'extra':'main'
export function problems(d,db){
 if(!d||!zones.every(k=>Array.isArray(d[k])&&d[k].every(Number.isSafeInteger)))return ['牌表数据不完整']
 const issues=[],cnt=new Map()
 if(d.main.length<40||d.main.length>60)issues.push('主卡需要 40–60 张')
 if(d.extra.length>15)issues.push('额外最多 15 张')
 if(d.side.length>15)issues.push('副卡最多 15 张')
 for(const z of zones)for(const id of d[z]){
  const c=db[id]
  if(!c){issues.push('卡号 '+id+' 不在当前卡池');continue}
  if(c.type&0x80000)issues.push(c.name+" 是场地卡，高速世界占用场地区")
  else if(!category(c))issues.push(c.name+(c.type&2?' 不是可用高速魔法':' 不可加入卡组'))
  else if(z!=='side'&&section(c)!==z)issues.push(c.name+' 分区有误')
  const key=c.alias||id
  cnt.set(key,(cnt.get(key)||0)+1)
  if(cnt.get(key)>3)issues.push(c.name+' 合计超过 3 张')
 }
 return [...new Set(issues)]
}
export const storeKey='riding-decks-v1'
export function saved(){
 try{return JSON.parse(localStorage.getItem(storeKey)||'[]').filter(d=>d?.id&&d?.name&&zones.every(z=>Array.isArray(d[z])))}catch{return []}
}
