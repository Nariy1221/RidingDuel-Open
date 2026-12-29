import {cardImport} from './card-import.js'
import {deckModels,coverage,zones,zoneNames,category,section,blank,problems,library,writeLibrary,parseLibrary,storeKey,parseYdk,serialize} from './deck-format.mjs'
const $=id=>document.getElementById(id)
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e}
function btn(label,action,off=false){const b=el('button',label);b.onclick=action;b.disabled=off;return b}
const data=await fetch('/pool.json').then(r=>r.json()).catch(e=>{$('status').textContent='卡池加载失败，请刷新';throw e})
const {catalog:db,presets,images}=data
const modeled=deckModels(data)
const only=$('onlyModels'),missingOnly=$('onlyMissing')
const single=btn('补这张卡图',()=>{})
single.id='singleArt'
const localArt=btn('从本地选择图片',()=>{})
localArt.id='localArt'
missingOnly.onchange=search
only.parentElement.hidden=!modeled.size
only.onchange=search
const colors={怪兽:'#eda669',调整:'#7ac7fc',同调:'#f1f4fa',融合:'#bd97fe',高速魔法:'#66debd',普通魔法:'#56cbaa',永续魔法:'#56cbaa',速攻魔法:'#56cbaa',装备魔法:'#56cbaa',仪式魔法:'#56cbaa',陷阱:'#f988ba'}
const pool=[...new Set([...presets.slice(4),...presets.slice(2,4),...presets.slice(0,2)].flatMap(d=>d.main.concat(d.extra)).concat(Object.keys(db).map(Number)))].filter(id=>category(db[id]))
let deck,current='',dirty=false,focus=0,filter='全部',history=[],rows=[]
const cat=id=>category(db[id])||'不可用'
const name=id=>db[id]?.name||'未知卡 '+id
const meta=id=>{const c=db[id];return cat(id)+(c?.type&1?'　★'+c.level+'　'+(c.attack<0?'?':c.attack)+' / '+(c.defense<0?'?':c.defense):'')}
function paint(e,id,...fallback){
 e.dataset.picture=id
 if(modeled.has(id)){
  e.classList.add('modeled')
  if(!e.title)e.title='有模型'
 }
 e.style.setProperty('--t',colors[cat(id)]||'#e88574')
 const urls=images[id]?.slice()
 if(!urls?.length){e.append(...fallback);return}
 const img=el('img');img.alt=name(id);img.loading='lazy'
 img.onerror=()=>{if(urls.length)img.src=urls.shift();else e.replaceChildren(...fallback)}
 img.src=urls.shift();e.append(img)
}
function select(id){
 focus=id
 for(const e of document.querySelectorAll('[data-id]'))e.classList.toggle(e.classList.contains('row')?'active':'focus',+e.dataset.id===id)
 const c=db[id],preview=el('div');preview.id='preview'
 paint(preview,id,el('small',cat(id)),el('b',name(id)),el('span',meta(id)))
 $('details').replaceChildren(preview,el('h2',name(id)),el('small',meta(id)+(modeled.has(id)?' · 有模型':'')+'　#'+id),el('p',c?.desc))
 single.hidden=!category(c)||!!images[id]?.length
 single.setAttribute('aria-label','补图 · '+name(id))
 $('details').querySelector('p').before(single,localArt)
 if(c?.type&2&&!c.speed&&!c.world)$('details').append(el('p','高速世界下发动此卡受到 2000 点伤害。盖放或仅发动效果不受此伤害。'))
 if(c?.source)$('details').append(el('small','资料来源 · '+c.source))
 if(c&&!c.speed){
  const ref=el('a','百鸽 · 查看卡片 ↗');ref.href='https://ygocdb.com/card/'+id;ref.target='_blank';ref.rel='noopener noreferrer';ref.style.color='var(--ice)';$('details').append(ref)
 }
 const a=$('adjust');a.replaceChildren()
 for(const z of [...new Set([section(c),'side',...zones.filter(k=>deck[k].includes(id))])]){
  const n=zoneNames[zones.indexOf(z)],num=deck[z].filter(v=>v===id).length
  a.append(btn('＋ '+n,()=>modify(id,z,1),!category(c)||z!=='side'&&z!==section(c)),btn('− '+n+' ('+num+')',()=>modify(id,z,-1),!num))
 }
}
function search(){
 const q=$('search').value.trim().toLowerCase(),star=+$('level').value
 rows=pool.filter(id=>{
  const c=db[id]
  return (!missingOnly.checked||!images[id]?.length)&&(!only.checked||modeled.has(id))&&(!star||c.level===star)&&(filter==='全部'||filter==='新支援'&&c.support||filter===cat(id)||filter==='怪兽'&&c.type&1)&&[id,c.name,c.en,...(c.aliases||[])].join(' ').toLowerCase().includes(q)
 })
 const cmp=[null,(a,b)=>db[b].attack-db[a].attack,(a,b)=>db[a].level-db[b].level,(a,b)=>a-b][$('sort').selectedIndex]
 if(cmp)rows.sort(cmp)
 $('total').textContent=rows.length+' / '+pool.length
 $('list').replaceChildren();$('list').scrollTop=0
 if(!rows.length){
  $('list').append(el('p',missingOnly.checked?'当前条件下没有缺图的卡。':only.checked?'当前条件下没有可用的怪兽模型。':'没有匹配项，试试其他关键词或星级。'))
  if(missingOnly.checked)$('list').append(btn('取消缺图筛选',()=>{missingOnly.checked=false;search()}))
  else if(only.checked)$('list').append(btn('取消模型筛选',()=>{only.checked=false;search()}))
 }
 more(0)
}
function more(start){
 $('more')?.remove()
 for(const id of rows.slice(start,start+48)){
  const row=el('div',null,'row'+(id===focus?' active':'')),icon=el('span',null,'thumb'),t=el('div')
  row.dataset.id=id;row.onclick=()=>select(id)
  paint(icon,id,cat(id).slice(0,2))
  t.append(el('strong',name(id)),el('small',meta(id)))
  row.append(icon,t,btn('＋',()=>modify(id,section(db[id]),1)));$('list').append(row)
 }
 if(rows.length>start+48){const b=btn('显示更多',()=>more(start+48));b.id='more';$('list').append(b)}
}
for(const k of ['全部','新支援',...Object.keys(colors)]){
 const b=btn(k,()=>{filter=k;$('filters').querySelector('.on').classList.remove('on');b.className='on';search()})
 if(filter===k)b.className='on';$('filters').append(b)
}
for(let i=1;i<=12;i++)$('level').add(new Option('★ '+i,i))
for(const key of ['search','sort','level'])$(key).oninput=search
const note=t=>$('toast').textContent=t
const preset=()=>presets.find(x=>x.id===current)
function render(){
 $('stack').replaceChildren();$('stats').replaceChildren()
 for(const [i,z] of zones.entries()){
  const a=deck[z],tiles=el('div',null,'tiles'),h=el('h3',zoneNames[i]+'　'+a.length+' / '+(i?15:60))
  if(!i)for(const [k,f] of [['怪兽',1],['魔法',2],['陷阱',4]])$('stats').append(el('span',k+' '+a.filter(id=>db[id]?.type&f).length))
  h.append(el('small',new Set(a).size+' 种'))
  if(modeled.size){
   const {covered,total}=coverage(a,db,modeled)
   if(total){
    const stat=el('small','模型覆盖 '+covered+' / '+total,'coverage')
    stat.title='本区有模型的怪兽张数 / 本区怪兽总张数，含重复卡'
    h.append(stat)
   }
  }
  for(const id of new Set(a)){
   const tile=btn('',()=>select(id)),count=a.filter(x=>x===id).length
   tile.dataset.id=id;tile.className='tile'+(!category(db[id])?' unknown':'');tile.title=name(id)+' · '+meta(id)+(modeled.has(id)?' · 有模型':'')
   paint(tile,id,el('small',cat(id)),el('b',name(id)),el('div',db[id]?.level?'★'+db[id].level:'','mini'))
   tile.append(el('em','×'+count))
   tile.oncontextmenu=e=>{e.preventDefault();modify(id,z,-1)}
   tiles.append(tile)
  }
  $('stack').append(h,tiles)
 }
 const issues=problems(deck,db)
 $('status').className=!issues.length?'valid':''
 $('status').textContent=issues.join(' · ')||'牌表有效，可直接试玩'
 $('undo').disabled=!history.length;$('delete').disabled=!current||!!preset()
 $('save').textContent=preset()?'保存副本':'保存'
 select(focus)
}
function checkpoint(){history.push(structuredClone(deck));if(history.length>80)history.shift();dirty=true;note('')}
function modify(id,z,delta){
 const c=db[id],a=deck[z]
 if(delta>0){
  if(a.length>=(z==='main'?60:15))return note('这个分区已满')
  if(zones.flatMap(k=>deck[k]).filter(x=>(db[x]?.alias||x)===(c.alias||id)).length>=3)return note('同名卡最多 3 张，含副卡')
 }
 checkpoint();if(delta>0)a.push(id);else a.splice(a.lastIndexOf(id),1)
 focus=id;render()
}
let state=library()
function options(){
 const sel=$('library');sel.replaceChildren()
 if(!current)sel.add(new Option('未保存牌组',''))
 for(const x of [...presets,...state.list])sel.add(new Option(x.name,x.id))
 sel.value=current
}
function load(d){
 current=d.id||'';dirty=!current;history=[]
 deck=Object.fromEntries(zones.map(z=>[z,d[z].slice()]))
 $('deckName').value=d.name;focus=deck.main[0]||pool[0];options();render();note('');$('stack').scrollTop=0
}
const discard=()=>!dirty||confirm('放弃尚未保存的修改？')
$('library').onchange=e=>{
 const x=[...presets,...state.list].find(d=>d.id===e.target.value)
 if(x&&discard())load(x);else options()
}
$('deckName').oninput=()=>dirty=true
$('undo').onclick=()=>{deck=history.pop();render()}
$('clear').onclick=()=>{if(confirm('清空所有分区？可以撤销。')){checkpoint();deck=blank();render()}}
$('new').onclick=()=>{if(discard())load({...blank(),name:'我的牌组'})}
function persist(list){
 try{state=writeLibrary(state,list);return true}catch(e){note(e.message);return false}
}
function save(copy=false){
 const errors=problems(deck,db)
 if(errors.length){note('无法保存 · '+errors[0]);return}
 const list=state.list,id=current&&!copy&&!preset()?current:crypto.randomUUID()
 let name=$('deckName').value.trim()||'我的牌组',n=2,base=name
 const taken=v=>[...presets,...list].some(x=>x.id!==id&&x.name===v)
 while(taken(name))name=base+' ('+(n++)+')'
 const d={id,name,...deck}
 if(!persist([...list.filter(x=>x.id!==id),d]))return
 load(d);note('已保存到此浏览器');return id
}
$('save').onclick=()=>save();$('copy').onclick=()=>save(true)
$('delete').onclick=()=>{if(confirm('删除当前存档？')&&persist(state.list.filter(x=>x.id!==current)))load(presets[2])}
$('play').onclick=e=>{
 e.preventDefault()
 const id=dirty||!current?save():current
 if(!id)return
 const jack=['nova','jack','redplus'].includes(id)
 location.href='/play?seat='+(jack?1:0)+'&solo'+(['junkplus','redplus'].includes(id)?'':'&trial='+encodeURIComponent(id))
}
$('import').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
  if(file.size>65536)throw Error('文件过大')
  const x=parseYdk(await file.text())
  if(!discard())return
  const legacy=presets.slice(0,2).find(d=>zones.every(z=>d[z].slice().sort().join()===x[z].slice().sort().join()))
  if(legacy){load(legacy);note('已识别初始牌表，可直接试玩');return}
  load({...x,name:file.name.replace(/\.[^.]+$/,'')})
 }catch(err){note('导入失败 · '+err.message)}
}
$('export').onclick=()=>{
 const a=el('a');a.href=URL.createObjectURL(new Blob([serialize(deck)],{type:'text/plain'}))
 a.download=($('deckName').value.trim()||'deck').replace(/[\\/:*?"<>|]/g,'_')+'.ydk'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
window.addEventListener('storage',e=>{if(!e.key||e.key===storeKey)note('其他页面已修改存档，请先导出 YDK 再刷新')})
load(presets[4]||presets[2]);search()
if(state.error)note('存档异常或不可读，已保护原数据，请先备份')
$('backup').onclick=()=>{
 try{
  const raw=localStorage.getItem(storeKey)??'[]'
  const a=el('a')
  a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
  a.download='riding-decks-v1.json'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }catch{note('存档不可读取，请导出当前 YDK')}
}
$('restore').onclick=()=>$('archive').click()
$('archive').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
  if(file.size>10485760)throw Error('文件过大')
  const list=parseLibrary(await file.text())
  if(!list.length)throw Error('备份为空')
  const names=new Set([...presets,...state.list].map(d=>d.name))
  const added=list.map(d=>{
   let name=d.name,i=2
   while(names.has(name))name=d.name+' ('+(i++)+')'
   names.add(name)
   return {...d,id:crypto.randomUUID(),name}
  })
  if(persist([...state.list,...added])){options();note('已新增 '+added.length+' 副牌组，原牌组未修改')}
 }catch(err){note('导入失败 · '+err.message)}
}

cardImport({$,pool,modeled,images,name,source:data.pictureSource,single,focus:()=>focus,finished(){
 single.hidden=!category(db[focus])||!!images[focus]?.length
 if(!missingOnly.checked)return
 const scroll=$('list').scrollTop,count=$('list').querySelectorAll('.row').length
 search()
 for(let i=48;i<count&&i<rows.length;i+=48)more(i)
 $('list').scrollTop=scroll
},deck:()=>zones.flatMap(z=>deck[z]),refresh(id){
 for(const el of document.querySelectorAll('[data-picture="'+id+'"]')){
  if(el.querySelector('img'))continue
  const fallback=[...el.childNodes].filter(n=>n.nodeName!=='EM')
  const img=document.createElement('img')
  img.alt=name(id)
  img.onload=()=>{for(const n of fallback)n.remove();el.prepend(img)}
  img.src=images[id][0]
 }
}})
