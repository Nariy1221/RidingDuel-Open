function control(cls,run){
 const b=document.createElement('button')
 b.className=cls
 b.onclick=e=>{if(e.detail<2)run()}
 return b
}
export function cardMeta(d,name,count=1){
 const meta=document.createElement('div'),title=document.createElement('strong')
 meta.className='pickMeta'
 title.textContent=name
 meta.append(title)
 if(count>1){
  const copies=document.createElement('small')
  copies.textContent='×'+count
  meta.append(copies)
 }
 if(d?.type&1){
  const stats=document.createElement('span')
  stats.className='stats'
  stats.textContent='★ '+d.level+'　攻 '+d.attack+'　守 '+d.defense
  meta.append(stats)
 }
 return meta
}
export function rememberList(grid,state){
 if(state.compact)state.top=grid.scrollTop
 else state.left=grid.scrollLeft
}
export function mountList(panel,grid,state,refresh){
 const many=grid.children.length>5
 if(!many)state.compact=false
 panel.classList.toggle('compact',state.compact)
 if(!many){panel.append(grid);return}
 const view=document.createElement('div')
 view.className='pickView'
 view.append(grid)
 const toggle=control('layoutToggle',()=>{
  rememberList(grid,state)
  state.compact=!state.compact
  refresh()
 })
 toggle.setAttribute('aria-expanded',String(state.compact))
 toggle.setAttribute('aria-label',state.compact?'收起列表':'展开列表')
 panel.append(view,toggle)
 if(state.compact){
  grid.scrollTop=state.top
  grid.onscroll=()=>{state.top=grid.scrollTop}
  return
 }
 if(grid.scrollWidth<=grid.clientWidth)return
 const stride=grid.children[1].offsetLeft-grid.children[0].offsetLeft
 const page=Math.floor(grid.clientWidth/stride)
 function move(steps){
  grid.scrollBy({left:steps*stride,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
 const prev=control('pileArrow prev',()=>move(-page)),next=control('pileArrow next',()=>move(page))
 prev.setAttribute('aria-label','上一页')
 next.setAttribute('aria-label','下一页')
 grid.parentNode.append(prev,next)
 function update(){
  state.left=grid.scrollLeft
  prev.hidden=grid.scrollLeft<=1
  next.hidden=grid.scrollLeft>=grid.scrollWidth-grid.clientWidth-1
  grid.classList.toggle('moreLeft',!prev.hidden)
  grid.classList.toggle('moreRight',!next.hidden)
 }
 grid.scrollLeft=state.left
 grid.onscroll=update
 grid.onwheel=e=>{
  if(e.ctrlKey||e.shiftKey||!e.deltaY||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return
  e.preventDefault()
  move(Math.sign(e.deltaY))
 }
 update()
}
