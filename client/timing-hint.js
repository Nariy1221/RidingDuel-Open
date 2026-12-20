// Update a mounted choice in place, including while hovered or dragged.
export function timingHint(button,key,risk,name,head){
 button.dataset.timing=key
 if(!risk||button.querySelector('.missBadge'))return
 const badge=document.createElement('span')
 badge.className='missBadge'
 badge.textContent='◷ 预计错过时点'
 button.append(badge)
 const text='按当前连锁，召唤后还要结算'+(' ①②③④⑤⑥⑦⑧⑨⑩'[risk.link]||risk.link)+name(risk.code)+'，会错过效果发动时点'
 button.setAttribute('aria-description',text)
 const hint=head?.querySelector('small')
 if(!hint){
  button.title=text
  if(button.classList.contains('pickArt')){
   const reason=document.createElement('span')
   reason.className='missDetail'
   reason.textContent=text
   button.append(reason)
   button.removeAttribute('title')
  }
  return
 }
 hint.dataset.base??=hint.textContent
 const show=()=>{hint.textContent=text;hint.classList.add('missReason')}
 const hide=()=>{hint.textContent=hint.dataset.base;hint.classList.remove('missReason')}
 for(const type of ['mouseenter','focus'])button.addEventListener(type,show)
 for(const type of ['mouseleave','blur'])button.addEventListener(type,hide)
 if(button.matches(':hover,:focus'))show()
}
