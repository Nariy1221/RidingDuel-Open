export const actions={syncRide:'同调骑行',syncClose:'同调特写',syncBlue:'同调专场',idle:'巡航',attack:'攻击',entry:'登场',exit:'破坏',draw:'抽卡',cast:'出牌',hurt:'受击',fall:'翻车'}
export const limits={syncRide:7000,syncClose:7000,syncBlue:7000,idle:30000,attack:5000,entry:6000,exit:4000,draw:2100,cast:1400,hurt:1600,fall:6000}
export const checks=['finite','target','bones','socket','actor','visible','impact','empty','noErrors','noFallback']
export const presets={
 road:{track:'classic',speed:220,meters:300,captureMs:[0,500,1000]},
 attack:{track:'earthbound-hummingbird',speed:220,camera:'side',monsters:[{code:44508094,slot:0},{code:99585850,slot:5}],action:'attack',captureMs:[0,500,1000,1500,2100,2300],checks:['impact','socket','bones','target','actor']},
 rig:{monsters:[{code:99585850,slot:5},{code:44508094,slot:0}],slot:5,action:'attack',camera:'front',captureMs:[0,1250,2490,2800],checks:['bones','socket','impact'],overlay:true},
 draw:{action:'draw',camera:'bike',captureMs:[0,920,1350,1850]},
 full:{slots:Array(10).fill(44508094),captureMs:[0,500],frames:60,checks:['actor']}
}
const groups={
 tiny:[50091196,9742784,36472900],rose:[44508094,9742784,73580471],
 mixed:[52687916,9742784,73580471,36472900],trio:[74860293,63977008,36472900,9365703,23571046],
 wings:[74892653,50091196,44508094],split:[44508094,63977008,56410040,9365703],
 dust:[44508094,63977008,60800381],junk:[60800381,63977008,9365703]
}
for(const [key,[result,...ids]] of Object.entries(groups))for(const mode of ['Ride','Close','Blue']){
 const blue=mode==='Blue'
 presets[key+mode]={action:'sync'+mode,result,slots:ids.concat(Array(10-ids.length).fill(0)),camera:'game',track:'classic',meters:0,speed:150,captureMs:blue?[0,2250,3070,3510,3900]:[0,1590,2000,2280,2550]}
}
for(const [key,source,slot] of [['beamDust','dustRide',0],['beamTiny','tinyRide',1],['beamWings','wingsRide',0],['beamClose','trioClose',2],['beamBlue','mixedBlue',0]]){
 presets[key]={...presets[source],slot,captureMs:key==='beamBlue'?[4600,4810,4970,5220,5410,5630,5890]:[2700,2920,3080,3240,3450,3640,3850,4100]}
}
// External-course side shot review. Resolve through the normal Dev scene path.
for(const [key,track,meters,source='wingsClose'] of [
 ['cityClose','wii-city',780],['topsClose','wii-tops',1750],
 ['satelliteClose','wii-satellite',860,'roseClose'],['bayClose','wrgp-anime',2050],
 ['tunnelClose','wrgp-circuit',4200],['prisonClose','wii-detention',1300],
 ['pipeClose','wii-pipeline',2600],['parkClose','wii-city',3150,'roseClose'],
 ['condorClose','earthbound-condor',1500]
])presets[key]={...presets[source],track,meters,captureMs:[1700,2100,2480,2800]}
for(const [name,track,meters] of [['Station','wii-satellite',793],['GP','wrgp-circuit',4140],['Pipe','wii-pipeline',2530],['In','wii-satellite',110],['Out','wii-satellite',1980],['GPIn','wrgp-circuit',3810],['GPOut','wrgp-circuit',5690],['Low','wii-pipeline',555],['PipeIn','wii-pipeline',405],['Ramp','wii-pipeline',675],['Descent','wii-satellite',172],['Climb','wii-satellite',1930],['Gate','wrgp-circuit',3875],['PipeOut','wii-pipeline',4560]]){
 for(const group of ['Solo','Both','Three']){
  const slots=Array(10).fill(0)
  slots[0]=44508094
  if(group!=='Solo')slots[5]=70902743
  if(group==='Three')slots[1]=73580471
  presets['escort'+name+group]={track,meters,slots,speed:150,camera:'game',action:'idle',captureMs:[0,1450,2450],checks:['finite','noErrors','actor']}
 }
}
for(const [id,track,meters] of [
 ['Tube','wii-pipeline',883],['Lift','wii-pipeline',4420],['Canal','wii-pipeline',490],['Slope','wii-pipeline',685],['Return','wii-pipeline-rev',1240],
 ['Metro','wii-satellite',205],['Exit','wii-satellite',1940],['Hill','wii-mountain',215],
 ['City','wii-city',1930],['Grand','wrgp-circuit',3850],['Bay','wrgp-anime',970],['Flat','classic',610],
 ['Reverse','wii-satellite-rev',3440],['Prison','wii-detention',3500],['Deep','wii-pipeline',2540]
]){
 for(const group of ['Solo','Both','Three']){
  presets['escortRoad'+id+group]={...presets['escortPipe'+group],track,meters,captureMs:[650,1750,2930,4120]}
 }
}
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const integer=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b
export function normalize(x,tracks,db){
 check(x&&typeof x==='object'&&!Array.isArray(x),'任务必须为对象')
 for(const k of Object.keys(x))check('version name result track meters speed rate slots monsters slot target action camera captureMs checks frames tools overlay rider maxP95 maxCalls'.split(' ').includes(k),'未知字段 '+k)
 const {name='scene',track='classic',meters=0,speed=165,rate=1,action='idle',captureMs=[0],frames=0,tools={},overlay=false}=x
 check((x.version??1)===1&&typeof name==='string'&&name.length<=80,'任务名称或版本错误')
 check(typeof action==='string'&&Object.hasOwn(actions,action),'未知动作 '+action)
 const t=tracks.find(t=>t.id===track)
 check(t,'缺少赛道 '+track)
 check(Number.isFinite(meters)&&meters>=0&&meters<=Math.ceil(t.route.length)&&Number.isFinite(speed)&&speed>=0&&speed<=400,'里程或车速越界')
 check([.25,.5,1,2].includes(rate)&&integer(frames,0,600)&&typeof overlay==='boolean','倍率、帧数或标记无效')
 check(Array.isArray(captureMs)&&captureMs.length>=1&&captureMs.length<=48&&captureMs.every((v,i)=>integer(v,0,limits[action])&&(!i||v>captureMs[i-1])),'采样须严格递增，范围 0–'+limits[action]+' 毫秒，最多 48 帧')
 check(tools&&typeof tools==='object'&&!Array.isArray(tools),'工具设置无效')
 const camera=x.camera??tools.view??'game',rider=x.rider??Number(tools.who??0)
 check(['game','object','side','front','bike','other','road'].includes(camera)&&integer(rider,0,1),'镜头或骑手无效')
 const slots=x.slots===undefined?Array(10).fill(0):x.slots
 check(Array.isArray(slots)&&slots.length===10&&!(x.slots&&x.monsters),'使用十格 slots 或 monsters 其一')
 if(x.monsters!==undefined){
  check(Array.isArray(x.monsters)&&x.monsters.length<=10,'怪兽列表无效')
  for(const m of x.monsters){
   check(m&&integer(m.slot,0,9)&&!slots[m.slot]&&Number.isSafeInteger(m.code)&&m.code>0&&[undefined,true,false].includes(m.defense),'槽位重复或卡号无效')
   slots[m.slot]=m.code*(m.defense?-1:1)
  }
 }
 slots.forEach(c=>check(Number.isSafeInteger(c)&&(c===0||(db[Math.abs(c)]?.type&1)),'非怪兽或缺少卡号 '+c))
 const slot=x.slot??Math.max(0,slots.findIndex(Boolean))
 if(action.startsWith('sync')){
  const row=slots.slice(slot<5?0:5,slot<5?5:10).filter(Boolean)
  check(slots[slot]&&Number.isSafeInteger(x.result)&&(db[x.result]?.type&8192)&&row.some(c=>db[Math.abs(c)].type&4096)&&row.some(c=>!(db[Math.abs(c)].type&4096)),'同调需要结果、调整及非调整素材')
 }
 const target=x.target??slots.findIndex((c,i)=>c&&(slot<5)!==(i<5))
 check(integer(slot,0,9)&&integer(target,-1,9)&&(target===-1||(slots[target]&&(slot<5)!==(target<5))),'攻击目标须为对方已占用槽位，直击用 -1')
 if(['attack','entry','exit'].includes(action)||['front','side','object'].includes(camera))check(slots[slot],'选中槽位为空')
 if(action==='attack')check(slots[slot]>0,'守备怪兽不能攻击')
 const tests=x.checks??[]
 check(Array.isArray(tests)&&tests.every(k=>checks.includes(k)),'未知检查项')
 check(!tests.includes('impact')||action==='attack','命中检查需要攻击动作')
 for(const k of ['maxP95','maxCalls'])if(x[k]!=null)check(Number.isFinite(x[k])&&x[k]>=0&&(k!=='maxP95'||frames>0),'性能阈值无效或未开启采样')
 const settings={yaw:'0',pitch:'12',dist:'11',height:'0',lens:'45',who:String(rider),syncAudio:false,rig:overlay,socket:overlay}
 if(camera==='front'||camera==='side')Object.assign(settings,{yaw:camera==='front'?'0':'-90',dist:camera==='front'?'38':'34',height:camera==='front'?'4':'2'})
 if(camera==='bike'||camera==='other')Object.assign(settings,{dist:'5',yaw:'135',pitch:'6',lens:'39'})
 for(const k of ['yaw','pitch','dist','lens','height'])if(tools[k]!=null){
  const [lo,hi]={yaw:[-180,180],pitch:[-40,89],dist:[1,60],lens:[15,95],height:[-10,12]}[k]
  check(+tools[k]>=lo&&+tools[k]<=hi,'镜头参数无效');settings[k]=String(+tools[k])
 }
 return {version:1,...(action.startsWith("sync")?{result:x.result}:{}),name,track,meters,speed,rate,slots:[...slots],slot,target,action,camera,rider,captureMs,frames,overlay,tools:settings,checks:[...new Set(['finite','noErrors',...tests])],maxCalls:x.maxCalls,maxP95:x.maxP95}
}

// Public visual inputs only. Never include trial hands, sound keys or free text.
export function reviewTask(input,ms,tracks,db){
 const t=normalize(input,tracks,db)
 const at=ms??t.captureMs.at(-1)
 check(Number.isInteger(at)&&at>=0&&at<=(t.action==='idle'?5000:limits[t.action]),'验收定位超出动作范围')
 const captureMs=[...t.captureMs.filter(x=>x<at),at]
 return normalize({...t,name:'review',captureMs,frames:0,checks:[],maxCalls:undefined,maxP95:undefined},tracks,db)
}
const sizeTeams={
 Twin:[24696097,0,97489701],Swap:[97489701,0,24696097],
 Wing:[97489701,73580471,24696097],
 Mixed:[35952884,60800381,73580471]
}
for(const [group,[lead,second,rival]] of Object.entries(sizeTeams)){
 for(const road of ['Grand','Slope','Tube','Lift','Metro','Exit','Hill']){
  presets['escortSize'+group+road]={...presets['escortRoad'+road+'Three'],
   slots:[lead,second,0,0,0,rival,0,0,0,0],
   checks:['finite','noErrors','actor','visible','noFallback']}
 }
}
for(const group of Object.keys(sizeTeams)){
 presets['escortSize'+group+'Out']={...presets['escortSize'+group+'Grand'],meters:5680}
}
