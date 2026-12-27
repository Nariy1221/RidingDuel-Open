import {catalog,deck} from '../engine/decks.mjs'
import {resolveTrackSpec} from '../racing/track-physics.mjs'
const check=b=>{if(!b)throw Error('练习配置无效')}
export function practice(input){
 check(input&&typeof input.track==='string'&&[0,1].includes(input.first))
 const track=resolveTrackSpec(input.track)
 check(Number.isFinite(input.meters)&&input.meters>=0&&input.meters<=track.route.length+1)
 check(Array.isArray(input.slots)&&input.slots.length===10&&Array.isArray(input.players)&&input.players.length===2)
 const decks=[],sides=[]
 for(const p of [0,1]){
  const player=input.players[p]
  check(Number.isInteger(player?.lp)&&player.lp>=1&&player.lp<=99999)
  function cards(list,max,type){
   check(Array.isArray(list)&&list.length<=max)
   return list.map(id=>{
    const c=catalog[Math.abs(id)]
    check(Number.isInteger(id)&&c&&!(c.type&(0x4000|0x80000))&&!c.world)
    check(type==='field'?c.type&1:id>0)
    if(type==='back')check(c.type&6)
    if(type==='hand'||type==='top')check(!(c.type&(64|8192|8388608|67108864)))
    return id
   })
  }
  const field=input.slots.slice(5*p,5*p+5).map(id=>id===0?0:cards([id],1,'field')[0])
  const side={field,lp:player.lp}
  for(const k of ['hand','back','grave','removed','top'])side[k]=cards(player[k],k==='back'?5:8,k)
  const d=deck(p,true)
  if(player.extra?.length){
   d.extra=cards(player.extra,8,'extra')
   check(d.extra.every(id=>catalog[id].type&0x4802040))
  }
  // The engine draws from the end. Stable order for identical trial inputs.
  d.main.sort((a,b)=>a-b)
  d.main.splice(40-side.top.length,side.top.length,...side.top.slice().reverse())
  decks.push(d);sides.push(side)
 }
 return {track,meters:input.meters,first:input.first,setup:{seed:['11','22','33','44'],decks,training:sides}}
}
