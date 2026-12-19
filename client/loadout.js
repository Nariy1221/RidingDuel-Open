import {saved,problems,zones} from '../editor/deck-format.mjs'
export function loadout(seat,solo){
 const params=new URLSearchParams(location.search)
 const ids=['junkplus','redplus'],names=PACK_NAMES,labels=['废二强化','红莲魔强化']
 const start=document.getElementById('start'),box=document.createElement('div')
 box.id='picks';start.prepend(box)
 const fromEditor=solo&&params.has('trial')
 let choice,world=2
 const buttons=[]
 function init({presets,catalog}){
  if(fromEditor){
   const id=params.get('trial'),d=presets.find(x=>x.id===id)||saved().find(x=>x.id===id)
   if(d&&!problems(d,catalog).length||d&&presets.includes(d)){
    choice=presets.includes(d)?id:Object.fromEntries(zones.map(z=>[z,d[z]]))
   }
   const text=document.createElement('strong')
   text.textContent=choice?names[seat]+' · 试组 '+d.name:'牌组不可用，请返回组卡'
   box.append(text)
  }else{
   for(const p of [0,1]){
    if(!solo&&p!==seat)continue
    const b=document.createElement('button')
    b.type='button';b.className='riderPick';b.dataset.rider=p
    b.setAttribute('aria-pressed',String(seat===p))
    b.innerHTML=names[p]+'<small>'+labels[p]+'</small>'
    b.onclick=()=>{
     if(!solo||seat===p)return
     const url=new URL(location.href)
     url.searchParams.set('seat',p)
     url.searchParams.set('world',world)
     window.stageCurtain.switchTo(url)
    }
    buttons.push(b);box.append(b)
   }
  }
  const link=document.createElement('a')
  link.href='/decks';link.target='_blank';link.rel='noopener';link.textContent='组卡 ↗';box.append(link)
 }
 return {init,lock(value,w){world=w;for(const b of buttons)b.disabled=value||!solo},
 options(){
  if(fromEditor&&!choice)throw Error('请返回组卡页重新选择牌组')
  return {choice:choice||ids[seat],opponent:solo?ids[1-seat]:undefined}
 }}
}
