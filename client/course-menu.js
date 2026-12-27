import {courseCover as cover} from '../racing/wii-ids.mjs'
import {listTracks} from '../racing/tracks.mjs'

const traits={
 'wrgp-anime':'水上主场 · 蓝金环 · 城市高架 · 跨海大桥',
 classic:'追逐落日，沿城市高架驶向第一道弯',
 'wii-stadium':'在体育场的灯光与看台之间争先',
 'wii-pipeline':'穿过封闭的输送管道，在长直道上加速',
 'wii-city':'沿海岸公路穿行，眺望远处的城市天际线',
 'wii-detention':'穿越收容所的钢铁闸门与狭长通道',
 'wii-satellite':'沿工业区的立体道路穿过卫星区',
 'wii-mountain':'夜幕下的山道，沿连续弯道疾驰',
 'wii-tops':'霓虹夜景，穿行于都市高楼之间',
 'wrgp-circuit':'昼夜交替，穿越新童实野市的环城赛道',
 custom:'在导入的自定义路线上展开骑乘决斗'
}
const base=id=>id.replace(/-rev$/,'')
const title=t=>t.name.split(' · ').slice(0,2).at(-1).replace(/\s*\([\d.]+km\)$/,'')
const group=t=>t.name.split(' · ')[0]
function picture(parent,track,image){
 if(!track.meta?.image)return image(parent,cover(track.id))
 const img=node('img')
 img.alt=''
 img.onerror=()=>{
  if(img.parentNode!==parent)return
  img.remove()
  console.warn('赛道预览图解码失败',track.id)
  image(parent,cover(track.id))
 }
 img.src=track.meta.image
 parent.append(img)
}
function node(tag,text=''){
 const el=document.createElement(tag);el.textContent=text;return el
}
function outline(t){
 const pts=t.route.minimap.map(([x,y])=>[x*180,y*180])
 const el=node('div')
 el.innerHTML='<svg viewBox="0 0 180 180" aria-hidden="true"><polygon points="'+pts.join(' ')+'" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><circle cx="'+pts[0][0]+'" cy="'+pts[0][1]+'" r="7" stroke="#082935" stroke-width="3" fill="#76ffe1"/></svg>'
 return el.firstChild
}
export function courseMenu($,image){
 const grid=$('courseGrid'),panel=$('courses'),select=$('track')
 let all=[],current,shown=[],filter='全部',offset=0,wide=false,stamp
 function choose(id){
  if(select.disabled||current.id===id)return
  select.value=id
  if(select.value===id)select.dispatchEvent(new Event('change'))
 }
 function button(text,action,on=false,locked=false){
  const b=node('button',text)
  b.onclick=action;b.disabled=locked
  b.setAttribute('aria-pressed',String(on))
  return b
 }
 function reveal(){
  const index=shown.findIndex(t=>t.id===base(current.id))
  offset=Math.min(Math.max(0,index-3),Math.max(0,shown.length-6))
 }
 function render(center=false){
  const locked=select.disabled
  const maps=all.filter(t=>!t.id.endsWith('-rev'))
  panel.hidden=maps.length<2
  const groups=['全部',...new Set(maps.map(group))]
  if(!groups.includes(filter))filter='全部'
  shown=maps.filter(t=>filter==='全部'||group(t)===filter)
  if(center)reveal()
  const tabs=$('families')
  tabs.replaceChildren(...groups.map(g=>button(g+(g==='全部'?'　'+maps.length:''),()=>{
   filter=g;offset=0;render()
  },g===filter)))
  if(locked)tabs.append(node('span','由房主选择'))
  else tabs.append(node('span',String(maps.findIndex(t=>t.id===base(current.id))+1).padStart(2,'0')+'　/　'+maps.length))
  const toggle=$('expandCourses')
  toggle.hidden=shown.length<=6
  if(toggle.hidden)wide=false
  panel.classList.toggle('expanded',wide)
  toggle.setAttribute('aria-label',wide?'收起赛道':'展开赛道')
  toggle.setAttribute('aria-expanded',String(wide))
  $('coursePrev').disabled=offset<=0
  $('courseNext').disabled=offset+6>=shown.length
  grid.replaceChildren()
  for(const t of wide?shown:shown.slice(offset,offset+6)){
   const active=t.id===base(current.id)
   const b=button('',()=>{
    if(wide){wide=false;reveal();render()}
    if(!active)choose(t.id)
   },active,locked)
   const pic=node('div')
   pic.append(outline(t))
   picture(pic,active?all.find(x=>x.id===current.id):t,image)
   b.append(pic,node('b',title(t)))
   grid.append(b)
  }
  grid.scrollTop=0
  if(wide){
   const b=grid.querySelector('[aria-pressed=true]')
   if(b)grid.scrollTop=Math.max(0,b.offsetTop-170)
  }
 }
 function page(delta){
  offset=Math.max(0,Math.min(shown.length-6,offset+delta))
  render()
 }
 $('coursePrev').onclick=()=>page(-6)
 $('courseNext').onclick=()=>page(6)
 grid.onwheel=e=>{
  if(wide||shown.length<=6)return
  e.preventDefault()
  page(Math.sign(e.deltaY||e.deltaX))
 }
 $('expandCourses').onclick=()=>{wide=!wide;reveal();render()}
 return {
  collapse(){if(!wide)return false;wide=false;reveal();render();return true},
  update(t){
   if(!t||stamp===t.hash+':'+select.disabled)return
   stamp=t.hash+':'+select.disabled
   all=listTracks();current=t
   const id=base(t.id),tr=all.find(item=>item.id===id)
   if(!tr)return
   if(filter!=='全部'&&filter!==group(tr))filter='全部'
   const label=title(tr)
   $('courseTitle').textContent=label
   $('courseGroup').textContent=group(tr)
   $('courseFeature').textContent=all.find(item=>item.id===t.id)?.meta?.description||traits[id]||'沿'+label+'的轮廓展开骑乘决斗'
   const {gateMeters,turnDir}=t.sprint
   $('courseStats').replaceChildren(node('span','单圈 '+(t.route.length/1000).toFixed(2)+' km'),node('span','先攻判定 '+gateMeters+' m'),node('b',turnDir<0?'↰　左弯争先':turnDir>0?'↱　右弯争先':'↑　直道冲刺'))
   $('courseRoute').replaceChildren(outline(t))
   const hero=$('courseCover')
   hero.replaceChildren();picture(hero,all.find(x=>x.id===t.id),image)
   const dirs=$('directions')
   dirs.replaceChildren()
   if(all.some(x=>x.id===id+'-rev'))for(const [key,text] of [[id,'正向'],[id+'-rev','反向']]){
    dirs.append(button(text,()=>choose(key),t.id===key,select.disabled))
   }
   wide=false;render(true)
  }
 }
}
