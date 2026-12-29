const styles={
 environment:['看车底投影和路面反光',
  ['基础光照','保留原有车身明暗，不叠加赛道环境光。'],
  ['加强投影','车身受赛道光线影响，车底和怪兽下方的投影加深。'],
  ['命中反光','攻击命中时路面和车身被照亮。可单独调整气流线与速度尾迹。']],
 artStyle:['对比车身反光与赛道色调',
  ['原色贴图','保留原始贴图的色彩与明暗。'],
  ['暖色 · 分层阴影','暖色更明显，车身亮面和暗面的分界更清楚。'],
  ['冷色 · 轮廓光','阴影偏蓝，人物和车身边缘带冷色亮边。'],
  ['车漆 · 金属反光','车漆高光更集中，金属和护具的反光更有层次。']],
 look:['星尘龙 · 同机位对比',
  ['贴图原色','保留模型本来的贴图颜色。'],
  ['明暗细节','加强表面明暗对比，让关节与甲片更清晰。'],
  ['彩色反光','表面带有彩色反光，翅膀与甲片的蓝紫色更明显。'],
  ['边缘彩光','保留翼面明暗，在轮廓上加入柔和彩光。'],
  ['分层阴影','用分层色块表现明暗，阴影边界更鲜明。'],
  ['透明扫描线','半透明的发光轮廓，带有横向扫描线。']],
 sync20:['下次同调召唤时生效',
  ['保持追车','保持追车镜头，在赛道上观看调星。'],
  ['近距离穿环','镜头切到调星环旁，近距离观看穿环，保留赛道背景。'],
  ['独立背景','切入蓝色空间，集中展示素材与调星环。']]
}
function node(tag,text=''){
 const el=document.createElement(tag)
 el.textContent=text
 return el
}
export function pictureChoices({select,name},choose,zoom){
 const root=select.parentElement,[hint,...copy]=styles[select.id]
 const title=node('h2',name),note=node('small',hint),more=node('button','放大对比')
 const cards=node('div'),desc=node('p')
 title.append(note,more)
 cards.className='styleCards'
 root.append(title,cards,desc)
 more.hidden=true
 const options=Array.from(select.options)
 const urls=options.map((_,i)=>LOBBY_MEDIA['settings-'+select.id+i])
 let loaded=0
 function fallback(){
  root.classList.add('textOnly')
  note.textContent=select.id==='sync20'?hint:''
  more.hidden=true
  if(zoom.open&&zoom.dataset.owner===select.id)zoom.close()
 }
 const radios=options.map((o,i)=>{
  const tile=node('label'),radio=node('input'),box=node('div'),cap=node('span',o.label)
  radio.type='radio';radio.name='style-'+select.id;radio.value=o.value
  radio.onchange=()=>choose(select,i)
  tile.append(radio,box,cap,node('em',copy[i][0]))
  cards.append(tile)
  if(urls.every(Boolean)){
   const img=node('img')
   img.alt='';img.loading='lazy'
   img.onload=()=>{if(++loaded===urls.length)more.hidden=false}
   img.onerror=fallback
   img.src=urls[i];box.append(img)
  }else fallback()
  return radio
 })
 more.onclick=()=>{
  // Comparing samples should not change a match until the player applies one.
  let at=select.selectedIndex
  const bar=zoom.querySelector('.zoomChoices'),img=zoom.querySelector('img')
  zoom.dataset.owner=select.id
  bar.replaceChildren()
  const show=i=>{
   at=(i+options.length)%options.length
   zoom.querySelector('strong').textContent=name+'　/　'+options[at].label
   img.src=urls[at];img.alt=options[at].label
   zoom.querySelector('p').textContent=copy[at][1]
   Array.from(bar.children).forEach((b,j)=>b.setAttribute('aria-pressed',j===at))
   apply.disabled=at===select.selectedIndex
   apply.textContent=apply.disabled?'当前设置':'使用此项'
  }
  options.forEach((o,i)=>{
   const b=node('button',o.label)
   b.onclick=()=>show(i)
   bar.append(b)
  })
  const apply=node('button')
  apply.className='useStyle'
  apply.onclick=()=>{choose(select,at);zoom.close()}
  bar.append(apply)
  zoom.querySelector('button').onclick=()=>zoom.close()
  zoom.onkeydown=e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();show(at+(e.key==='ArrowLeft'?-1:1))
   }
  }
  img.onerror=fallback
  show(at)
  zoom.showModal()
 }
 return ()=>{
  radios.forEach((r,i)=>r.checked=i===select.selectedIndex)
  desc.textContent=copy[select.selectedIndex][1]
 }
}
