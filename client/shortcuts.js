// IDs are the original game commands. The same map drives input and visible hints.
export const groups=[
 ['打牌与选卡',[
  ['KeyZ','驾驶舱','选卡时切换场上与决斗场'],
  ['Space','收起 / 展开手牌','大厅中准备或取消准备'],
  ['KeyE','额外卡组'],['KeyG','我方墓地'],['Shift+KeyG','对方墓地'],
  ['KeyX','我方除外区'],['Shift+KeyX','对方除外区']]],
 ['镜头与辅助',[
  ['KeyF','切换追车镜头','按顺序切换四种视角'],['KeyM','恢复自动驾驶'],['F3','性能监控']]],
 ['驾驶',[
  ['KeyW','加速','ArrowUp'],['KeyS','刹车','ArrowDown'],['KeyA','向左','ArrowLeft'],['KeyD','向右','ArrowRight']]],
 ['本地双人',[
  ['Digit1','放大左侧'],['Digit2','放大右侧'],['Digit0','双屏显示']]]
]
const names=new Map(),drive=new Set()
for(const [group,rows] of groups)for(const [id,name,alt] of rows){
 if(group==='驾驶'){
  drive.add(id);drive.add(alt)
  names.set(id,'P1 '+name);names.set(alt,'P2 '+name)
 }else names.set(id,name)
}
const key='riding.keys.v1'
const defaults=Object.fromEntries([...names.keys()].map(id=>[id,id]))
const allowed=/^(Shift\+)?(Key[A-Z]|Digit[0-9]|Arrow(Left|Right|Up|Down)|Space|F3)$/
function valid(map){
 return [...names.keys()].every(id=>typeof map[id]==='string'&&allowed.test(map[id])&&(!drive.has(id)||!map[id].startsWith('Shift+')))&&
  new Set(Object.values(map)).size===names.size
}
function load(){
 try{
  const map={...defaults,...JSON.parse(localStorage.getItem(key))}
  if(valid(map))return map
 }catch{}
 return defaults
}
let current=load()
const reverse=new Map()
function index(){
 reverse.clear()
 for(const id of names.keys())reverse.set(current[id],id)
}
index()
export function command(e){
 if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
 if(e.code==='Escape')return 'Escape'
 return reverse.get((e.shiftKey?'Shift+':'')+e.code)
}
export function releaseCode(e){return reverse.get(e.code)}
export function label(code){
 const arrows={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'空格'}
 return code.split('+').map(k=>arrows[k]||k.replace(/^(Key|Digit)/,'')).join(' + ')
}
export function shortcut(id){return label(current[id])}
// The driving action and its binding are independent, especially on the second seat.
export function pedalHint(action,id){
 const key=shortcut(id)
 if(action==='KeyA')return current[id].startsWith('Arrow')?'向左　'+key:'←　'+key
 if(action==='KeyD')return current[id].startsWith('Arrow')?'向右　'+key:key+'　→'
 return (action==='KeyW'?'加速':'减速')+'　'+key
}
export function keyHint(id){
 const el=document.createElement('kbd')
 el.dataset.command=id
 el.textContent=shortcut(id)
 return el
}
export function assignment(id,code){
 if(!names.has(id)||!allowed.test(code))return {error:'请用字母、数字、方向键、空格或 F3，可搭配 Shift'}
 const other=reverse.get(code),map={...current,[id]:code}
 if(other)map[other]=current[id]
 if(!valid(map))return {error:'驾驶需要持续按住，请为驾驶选用单键'}
 return {map,conflict:other&&other!==id?names.get(other):null}
}
function refresh(map){
 current=map
 index()
 window.dispatchEvent(new Event('ridingkeys'))
}
export function save(map=defaults){
 if(!valid(map))return false
 try{localStorage.setItem(key,JSON.stringify(map))}catch{return false}
 refresh(map)
 return true
}
export function listenKeys(){
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null)refresh(load())})
}
export function changed(id){return current[id]!==id}
