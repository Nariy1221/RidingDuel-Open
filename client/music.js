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
  let muted=false,scanId=0
  try{muted=owner.localStorage.musicMuted==='true'}catch{}
  audio.muted=muted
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
    if(!list.length)return
    ++token
    index=(index+1)%list.length
    if(++failed>=list.length)return stop()
    refresh()
    play()
  }
  audio.onended=()=>{
    if(!list.length)return
    failed=0
    index=(index+1)%list.length
    refresh();play()
  }
  // Before playback starts, play() rejects on failure. Handle mid-stream errors separately.
  audio.onerror=()=>{if(enabled && audio.currentTime>0)skip()}
  async function scan(){
    const id=++scanId
    const data=await owner.fetch('/music.json',{signal:AbortSignal.timeout(5000)}).then(r=>r.json())
    if(id!==scanId||!Array.isArray(data))return
    const current=list[index]
    list=data.filter(src=>typeof src==='string'&&src.startsWith('/music/'))
    index=Math.max(0,list.indexOf(current))
    failed=0
    if(!list.length&&current){++token;owner.clearTimeout(timer);audio.pause();audio.removeAttribute('src')}
    refresh()
    if(current!==list[index])play()
  }
  scan().catch(()=>{})
  function countdown(value){
    if(value===intro)return
    intro=value
    duck(low)
  }
  function start(quiet=false){
    countdown(quiet)
    if(!started){started=true;play();refresh()}
  }
  function toggle(){
    if(enabled&&started)stop()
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
  function jump(to){
    if(!list.length)return
    index=(to+list.length)%list.length
    audio.currentTime=0
    if(!started||!enabled)toggle()
    else{failed=0;play();refresh()}
  }
  return {start,countdown,toggle,volume,duck,scan,jump,step:d=>jump(index+d),
    mute(){
      audio.muted=muted=!muted
      try{owner.localStorage.musicMuted=String(muted)}catch{}
      refresh()
    },
    state:()=>({list,index,playing:enabled&&started,muted,value:Math.round(base*100)})
  }
}

function paint(slider,button,value,muted){
  slider.value=value
  slider.style.setProperty('--level',value+'%')
  slider.nextElementSibling.textContent=value+'%'
  button.setAttribute('aria-pressed',String(muted))
  button.title=muted?'恢复声音':'静音'
  button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6 M19 6q6 6 0 12"/>'+(muted||!value?'<path d="m3 3 18 18"/>':'')+'</svg>'
}

function channels($,apply,prefix){
  for(const key of ['speech','effect','road']){
    const slider=$(key+'Volume'),button=$(key+'Mute'),name=prefix+'.'+key
    let value=100,muted=false
    try{
      const data=JSON.parse(localStorage.getItem(name))
      if(Number.isInteger(data?.value)&&data.value>=0&&data.value<=100){value=data.value;muted=data.muted===true}
    }catch{}
    function update(save){
      apply(key,muted?0:value/100)
      paint(slider,button,value,muted)
      if(save)try{localStorage.setItem(name,JSON.stringify({value,muted}))}catch{}
    }
    slider.oninput=()=>{value=slider.valueAsNumber;muted=false;update(true)}
    button.onclick=()=>{muted=!muted;update(true)}
    update(false)
  }
}

function library($,music){
  const status=$('musicStatus'),drop=$('dropMusic'),input=$('files')
  const say=text=>status.textContent=text
  const post=(action,file)=>fetch('/music/'+action,{method:'POST',headers:{'X-Local-Music':'1',...(file?{'X-Music-Name':encodeURIComponent(file.name)}:{})},body:file})
  $('folder').onclick=async()=>{
    try{if((await post('open')).ok)return say('已请求打开 assets/music，放入文件后点击刷新。')}catch{}
    say('无法打开目录，请在本机游戏目录中查看 assets/music。')
  }
  $('rescan').onclick=()=>music.scan().then(()=>say('曲目已刷新。'),()=>say('刷新失败，请重试。'))
  async function add(files){
    if(drop.disabled||!files.length)return
    drop.disabled=true
    let added=0,exists=0,bad=0
    for(const file of files){
      if(!/\.mp3$/i.test(file.name)||file.size>64*1024*1024){bad++;continue}
      say('正在导入 '+file.name)
      try{
        const r=await post('import',file)
        if(r.ok)added++
        else if(r.status===409)exists++
        else bad++
      }catch{bad++}
    }
    drop.disabled=false
    try{await music.scan()}catch{return say('无法读取曲目，请刷新。')}
    say('新增 '+added+' 首'+(exists?' · 已保留 '+exists+' 首同名曲目':'')+(bad?' · '+bad+' 首失败，请检查 MP3 格式和大小（上限 64 MB）':''))
  }
  drop.onclick=()=>input.click()
  input.onchange=()=>{add([...input.files]);input.value=''}
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')}
  drop.ondragleave=()=>drop.classList.remove('over')
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');add([...e.dataTransfer.files])}
}

export function musicControl(button,apply,prefix){
  const owner=window.frameElement ? parent : window
  const music=owner.ridingMusic??=player(owner)
  if(!apply)return music.start
  const $=id=>document.getElementById(id),slider=$('musicVolume'),songs=$('songs')
  channels($,apply,prefix)
  library($,music)
  slider.oninput=()=>{if(music.state().muted)music.mute();music.volume(slider.valueAsNumber)}
  $('musicMute').onclick=music.mute
  $('previous').onclick=()=>music.step(-1)
  $('next').onclick=()=>music.step(1)
  songs.onchange=()=>music.jump(songs.selectedIndex)
  let previous
  function update(){
    const {list,index,playing,value,muted}=music.state()
    paint(slider,$('musicMute'),value,muted)
    $('transport').hidden=!list.length
    $('songCount').textContent=list.length+' 首'
    button.textContent=playing?'暂停':'播放'
    if(previous!==list){
      songs.replaceChildren(...list.map(src=>new Option(decodeURIComponent(src.slice(7)),src)))
      previous=list
    }
    songs.selectedIndex=index
  }
  owner.addEventListener('musicchange',update)
  window.addEventListener('pagehide',()=>owner.removeEventListener('musicchange',update))
  button.onclick=music.toggle
  update()
  return music.start
}
