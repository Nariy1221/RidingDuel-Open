import {profile} from './scene-pipeline.js'
import {fitViewport} from '../client/viewport.js'
// The WebGL context is created once. Changing quality only resizes the 3D buffer.
const widths=[640,720,800,960,1152,1280,1440,1600,1920,2240,2560,3200,3840]
const modes=new Map([['auto',0],['low',960],['medium',1280],['high',1600],['fullhd',1920],['ultra',2560],['max',3840]])
const requested=new URLSearchParams(globalThis.location?.search).get('pipeline')
const budget=requested?profile(requested):null
const storageKey='riding.graphics.v1'
export function graphicsContext(canvas){
 const attrs={alpha:true,powerPreference:'high-performance',antialias:budget?.aa??true}
 let gl=canvas.getContext('webgl2',attrs)
 if(!gl)throw Error('需要支持 WebGL 2 的浏览器')
 const info=gl.getExtension('WEBGL_debug_renderer_info')
 const software=/swiftshader|llvmpipe|software|basic render|softpipe/i.test(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER))
 // MSAA can be very costly on software rasterizers. Fall back before any game resources exist.
 if(software&&gl.getContextAttributes()?.antialias){
  const replacement=canvas.cloneNode(false)
  const fallback=replacement.getContext('webgl2',{...attrs,antialias:false})
  if(fallback){
   gl.getExtension('WEBGL_lose_context')?.loseContext()
   canvas.replaceWith(replacement)
   canvas=replacement;gl=fallback
  }
 }
 return {canvas,gl,software}
}

export function adapt(renderer,software){
 const canvas=renderer.domElement
 const gl=renderer.getContext()
 const limit=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),...gl.getParameter(gl.MAX_VIEWPORT_DIMS),budget?.maxWidth??Infinity)
 const maxTier=widths.findLastIndex(w=>w<=limit)
 const select=document.getElementById('quality')
 const url=new URL(location.href)
 let saved
 try{saved=localStorage.getItem(storageKey)}catch{}
 let mode=url.searchParams.get('quality')||saved
 if(!modes.has(mode)||modes.get(mode)>limit)mode='auto'
 for(const option of select.options)option.disabled=modes.get(option.value)>limit
 select.value=mode
 let view,width,height
 let tier=-1,ceiling,elapsed=0,frames=0,fast=0,peak=0,opening=false
 function set(n){
  elapsed=frames=fast=0
  n=Math.min(n,maxTier)
  tier=n
  // Retain the selected 16:9 tier's pixel budget across aspect ratios.
  const pixels=widths[n]**2*9/16
  const w=Math.min(limit,Math.sqrt(pixels*view.aspect),limit*view.aspect)
  const x=Math.max(1,Math.round(w)),y=Math.max(1,Math.round(w/view.aspect))
  if(x!==width||y!==height){
   width=x;height=y
   renderer.setSize(width,height,false)
  }
  canvas.dataset.quality=mode
  select.title='3D 渲染 '+width+' × '+height
  select.options[0].textContent=mode==='auto'?'自动 · '+height+'p':'自动'
 }
 function resize(){
  view=fitViewport()
  const target=Math.sqrt(view.width*view.height*16/9)*view.scale*(devicePixelRatio||1)
  const native=widths.findIndex(w=>w>=target)
  const base=Math.max(2,native<0?maxTier:native)
  // Measure the moving scene before allowing higher resolutions.
  ceiling=Math.min(maxTier,software?5:base)
  peak=0
  const initial=software?2:3
  set(mode==='auto'?Math.min(ceiling,tier<0||canvas.dataset.quality!=='auto'?initial:tier):widths.indexOf(modes.get(mode)))
 }
 select.onchange=()=>{
  mode=select.value
  try{localStorage.setItem(storageKey,mode)}catch{}
  const current=new URL(location.href)
  current.searchParams.delete('quality')
  history.replaceState(history.state,'',current)
  resize()
  select.blur()
 }
 resize()
 window.addEventListener('resize',resize)
 return (dt,grid=false)=>{
  if(mode!=='auto'||document.hidden||dt<=0)return
  if(opening!==grid){
   opening=grid
   set(grid?Math.min(tier,software?2:3):tier)
   peak=0
  }
  elapsed+=dt;frames++
  if(elapsed<(opening ? 0.65 : 1.5))return
  const fps=frames/elapsed
  frames=elapsed=0
  // Forget a faster display or a lighter scene after sustained load.
  peak=Math.max(peak*.92,Math.min(fps,120))
  const slow=tier<=2?30:tier<=5?43:Math.max(48,peak*.76)
  const quick=tier<2?44:Math.max(57,peak*.95)
  if(fps<slow&&tier>0)set(tier-1)
  else if(!opening&&fps>quick&&tier<ceiling){
   if(++fast>=3)set(tier+1)
  }else fast=0
 }
}
