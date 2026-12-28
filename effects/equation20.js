export function equation(host,toggle,dock){
 const el=document.createElement('div')
 el.className='equation'
 host.style.overflow='hidden'
 host.append(el)
 let key='',terms=[],latest,offset=0,range=0
 function place(){
  // Dev scales the entire stage after layout. Animate in local CSS pixels.
  const box=host.hasAttribute('data-lab-close')&&!dock
   ?{width:host.clientWidth,height:host.clientHeight}:host.getBoundingClientRect()
  const gap=dock&&!dock.hidden?Math.max(0,box.bottom-dock.getBoundingClientRect().top+7):0
  el.style.bottom=Math.max(box.height*.068,gap)+'px'
  el.style.fontSize=Math.min(box.height*.08,box.width/Math.max(9,terms.length*2.42))+'px'
  range=(box.width+el.offsetWidth)/2+12
  slide()
 }
 function slide(){
  el.style.transform='translate3d(calc(-50% + '+(range*offset)+'px),0,0)'
 }
 const observer=new ResizeObserver(place)
 observer.observe(host)
 if(dock)observer.observe(dock)
 window.addEventListener('resize',place)
 const token=(value,operator)=>'<span>'+operator+'<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" stroke="#290e0c" stroke-width="2.4" fill="#dc3926"/><circle cx="24" cy="24" r="19.8" stroke="#ff7044" stroke-width="1.4" fill="none"/><path d="M24 5.9 28.6 18.3 42 18.4 31.3 26.8 35 40 24 32 13 40 16.7 26.8 6 18.4 19.4 18.3Z" fill="#ffde25" stroke="#64250e" stroke-linejoin="round" stroke-width="1.6"/></svg>'+value+'</span>'
 function draw(time,levels,start,end){
  latest=[time,levels,start,end]
  const wasHidden=el.hidden
  el.hidden=!toggle.checked||time<start||time>=end
  if(el.hidden)return
  if(wasHidden)place()
  const id=levels.join('+')
  if(id!==key){
   key=id
   const sum=levels.reduce((a,b)=>a+b,0)
   el.innerHTML=levels.map((v,i)=>token(v,i?'+':'')).join('')+token(sum,'=')
   el.setAttribute('aria-label',key+'='+sum)
   terms=[...el.children]
   place()
  }
  const u=(time-start)/(end-start)
  // Whole equation crosses right to left. Slow to a stop, then accelerate away.
  offset=u<.14?(1-u/.14)**1.65:u>.86?-(((u-.86)/.14)**1.65):0
  slide()
 }
 toggle.onchange=()=>latest&&draw(...latest)
 return draw
}
