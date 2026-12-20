// Both local seats use the same player, even when the second rider readies first.
function player(owner){
  const audio=new owner.Audio()
  audio.volume=.30
  try{
    const value=owner.localStorage.getItem('musicVolume')
    if(value!==null&&Number(value)>=0&&Number(value)<=100)audio.volume=Number(value)/100
  }catch{}
  let enabled=true, started=false, list=[], index=0, failed=0, token=0
  try{enabled=owner.localStorage.getItem('music')!=='off'}catch{}
  const refresh=()=>owner.dispatchEvent(new owner.Event('musicchange'))
  let base=audio.volume,low=false,ramp,intro=false
  function duck(value){
    low=value;owner.clearInterval(ramp)
    if(intro){audio.volume=0;return}
    const goal=base*(low?.48:1)
    ramp=owner.setInterval(()=>{
      const delta=goal-audio.volume
      if(Math.abs(delta)<.005){audio.volume=goal;owner.clearInterval(ramp)}
      else audio.volume+=delta*.29
    },30)
  }
  let timer
  function play(){
    if(!enabled || !started || !list.length)return
    const id=++token
    if(audio.getAttribute('src')!==list[index])audio.src=list[index]
    owner.clearTimeout(timer)
    timer=owner.setTimeout(()=>{if(id===token)skip()},10000)
    audio.play().then(()=>{if(id===token)owner.clearTimeout(timer)}).catch(error=>{
      if(id!==token)return
      if(error.name==='NotAllowedError')return stop()
      skip()
    })
  }
  function stop(){
    ++token
    owner.clearTimeout(timer)
    enabled=false
    audio.pause()
    refresh()
  }
  function skip(){
    ++token
    index=(index+1)%list.length
    if(++failed>=list.length)return stop()
    play()
  }
  audio.onended=()=>{
    failed=0
    index=(index+1)%list.length
    play()
  }
  // Before playback starts, play() rejects on failure. Handle mid-stream errors separately.
  audio.onerror=()=>{if(enabled && audio.currentTime>0)skip()}
  owner.fetch('/music.json',{signal:AbortSignal.timeout(5000)}).then(r=>r.json()).then(data=>{
    if(!Array.isArray(data))return
    list=data.filter(src=>typeof src==='string'&&src.startsWith('/music/'))
    refresh()
    play()
  }).catch(()=>{})
  function countdown(value){
    if(value===intro)return
    intro=value
    duck(low)
  }
  function start(quiet=false){
    countdown(quiet)
    if(!started){started=true;play()}
  }
  function toggle(){
    if(enabled)stop()
    else{
      enabled=started=true
      failed=0
      if(audio.error)audio.removeAttribute('src')
      play()
      refresh()
    }
    try{owner.localStorage.setItem('music',enabled?'on':'off')}catch{}
  }
  function volume(percent){
    base=percent/100;duck(low)
    try{owner.localStorage.setItem('musicVolume',String(percent))}catch{}
    refresh()
  }
  return {start,countdown,toggle,volume,duck,update(button,slider){
    slider.parentElement.hidden=!list.length
    slider.value=Math.round(base*100)
    slider.nextElementSibling.textContent=slider.value+'%'
    button.hidden=!list.length
    button.textContent=enabled?'开':'关'
    button.setAttribute('aria-label','背景音乐')
    button.setAttribute('aria-checked',String(enabled))
    button.ownerDocument.getElementById('noMusic').hidden=!!list.length
  }}
}

export function musicControl(button){
  const owner=window.frameElement ? parent : window
  const music=owner.ridingMusic??=player(owner)
  const slider=document.getElementById('musicVolume')
  slider.oninput=()=>music.volume(slider.valueAsNumber)
  slider.onkeydown=e=>{if(e.key.startsWith('Arrow'))e.stopPropagation()}
  slider.onkeyup=slider.onkeydown
  const update=()=>music.update(button,slider)
  owner.addEventListener('musicchange',update)
  window.addEventListener('pagehide',()=>owner.removeEventListener('musicchange',update))
  button.onclick=music.toggle
  update()
  return music.start
}
