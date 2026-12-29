import {viewport} from '../client/viewport.js'
export function equation(host,toggle,dock){
 const el=document.createElement('div')
 el.className='equation'
 host.append(el)
 let key='',terms=[],latest,offset=0,range=0,layout
 el.hidden=true
 function measure(){
  // The safe band and the scaled Dev stage both use local CSS pixels.
  const box=dock?host.getBoundingClientRect():{width:host.clientWidth,height:host.clientHeight}
  const gap=dock&&!dock.hidden?Math.max(0,box.bottom-dock.getBoundingClientRect().top+7):0
  el.style.fontSize=Math.min(box.height*.08,box.width/Math.max(9,terms.length*2.42))+'px'
  el.hidden=false
  range=(viewport().width+el.offsetWidth)/2+12
  layout={height:box.height,base:Math.max(box.height*.068,gap),size:el.offsetHeight}
 }
 function place(safe){
  if(!layout)measure()
  const {height,base,size}=layout
  const top=Math.max(0,safe?.top??0),bottom=Math.min(height,safe?.bottom??height)
  // Round inward to keep fractional card edges clear, even with integer offsetHeight.
  const low=Math.ceil(height-bottom),high=Math.floor(height-top-size-.5)
  if(safe&&low>high)return false
  const y=safe?Math.min(high,Math.max(low,base)):base
  if(layout.y!==y){el.style.bottom=y+'px';layout.y=y}
  return true
 }
 function slide(){
  el.style.transform='translate3d(calc(-50% + '+(range*offset)+'px),0,0)'
 }
 const observer=new ResizeObserver(resize)
 observer.observe(host)
 if(dock)observer.observe(dock)
 window.addEventListener('resize',resize)
 const token=(value,operator)=>'<span>'+operator+'<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" stroke="#290e0c" stroke-width="2.4" fill="#dc3926"/><circle cx="24" cy="24" r="19.8" stroke="#ff7044" stroke-width="1.4" fill="none"/><path d="M24 5.9 28.6 18.3 42 18.4 31.3 26.8 35 40 24 32 13 40 16.7 26.8 6 18.4 19.4 18.3Z" fill="#ffde25" stroke="#64250e" stroke-linejoin="round" stroke-width="1.6"/></svg>'+value+'</span>'
 function resize(){
  layout=null
  if(latest)draw(...latest)
 }
 function visibleAt(time,start,end){return toggle.checked&&time>=start&&time<end}
 function draw(time,levels,start,end,safe){
  latest=[time,levels,start,end,safe]
  const requested=visibleAt(time,start,end)
  if(!requested)layout=null
  if(!requested||safe===false){
   if(!el.hidden)el.hidden=true
   return
  }
  const id=levels.join('+')
  if(id!==key){
   key=id
   const sum=levels.reduce((a,b)=>a+b,0)
   el.innerHTML=levels.map((v,i)=>token(v,i?'+':'')).join('')+token(sum,'=')
   el.setAttribute('aria-label',key+'='+sum)
   terms=[...el.children]
   layout=null
  }
  const hide=!place(safe)
  if(el.hidden!==hide)el.hidden=hide
  if(hide)return
  const u=(time-start)/(end-start)
  // Whole equation crosses right to left. Slow to a stop, then accelerate away.
  offset=u<.14?(1-u/.14)**1.65:u>.86?-(((u-.86)/.14)**1.65):0
  slide()
 }
 toggle.onchange=()=>latest&&draw(...latest)
 draw.visibleAt=visibleAt
 return draw
}
