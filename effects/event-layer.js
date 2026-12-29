import {ranged} from './profiles.js'
import {styles} from './attack-paths.js'
import * as T from 'three'
import {cancelPaint} from './cancel.js'
import {brush} from './brush34.js'
import {castRelease} from '../racing/beats.mjs'
import {tempo} from '../racing/tempo.mjs'
const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const vector=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

function enqueue(s,kind,key,code,extra={}){
 const cues=s.cues??=[]
 const pace=tempo(s.tempo)
 cues.push({kind,key,code,age:0,len:(kind==='on'?.8:1.05)*pace.chain,...extra})
 if(cues.length>36)cues.shift()
}
export function cueEvent(s,e,seat,previous,current){
 // Payment, zone selection and the successful summon can be three separate states.
 if(e.kind==='leave'&&e.why==='material'&&previous?.sides[e.p].field[e.i]?.code===13708425)
  s.ember20={owner:e.p,turn:current?.turn}
 if(s.ember20&&['phase','negate','chain','declare','arrival','draw'].includes(e.kind)){
  const src=s.ember20
  s.ember20=null
  if(e.kind==='arrival'&&e.extra&&src.owner===e.p&&current?.turn===src.turn){
   const dest=current?.sides[e.p].field[e.i]
   if(dest&&!dest.disabled)enqueue(s,'ember20',10*(e.p^seat)+e.i,dest.code)
  }
 }
 for(const mark of e.visual?.chainCall??[]){
  const key=10*(mark.p^seat)+mark.i
  if(s.layers?.[mark.link]?.code===13764881)enqueue(s,'chainCall',key,13764881,{target:10*(e.p^seat)+e.i,len:1.16*tempo(s.tempo).ring})
 }
 for(const mark of e.visual?.barrierOn??[]){
  const owner=mark.p^seat
  enqueue(s,'barrierOn',owner*10+mark.i,89127526,{target:20+2*owner,len:1.02*tempo(s.tempo).chain})
 }
 for(const mark of e.visual?.soulGuard??[]){
  const owner=mark.p^seat
  enqueue(s,'soulWard',20+owner*2,62991792,{target:21+owner*2,owner,len:1.17*tempo(s.tempo).chain})
 }
 if(e.kind!=='strike')for(const pos of e.visual?.protected??[]){
  enqueue(s,'safe',(pos.p^seat)*10+pos.i,0,{len:1.16*tempo(s.tempo).chain})
 }
 for(const move of e.visual?.swaps??[]){
  const owner=move.p^seat
  enqueue(s,'control',owner*10+move.i,0,{target:(1-owner)*10+move.to})
 }
 const key=((e.sourceP??e.p)^seat)*10+(e.i??-1)
 if(e.kind==='chain'){
  if(e.link===1||!s.layers){s.layers={};s.resolving=null}
  const ash=e.code===66141736&&e.zone===16
  const handBarrier=e.code===89127526&&e.zone===2
  if(handBarrier)enqueue(s,'barrierCost',24+(e.p^seat),e.code,{target:20+2*(e.p^seat),len:.74*tempo(s.tempo).chain})
  const tuner=[9742784,37799519].includes(e.code)
  const source=e.code===19299793&&e.zone===16?20+2*(e.p^seat):e.code===19299793&&e.zone===2?24+(e.p^seat):tuner&&e.zone===16?20+2*(e.p^seat):tuner&&e.zone===2?24+(e.p^seat):handBarrier?20+2*(e.p^seat):ash?21+2*(e.p^seat):[4,8].includes(e.zone)&&e.i>=0&&e.i<10?key:(e.p^seat)*10+9
  const type=e.monster?'on':e.trap?'trap':'spell'
  const layer=s.layers[e.link]={key:source,code:e.code,type}
  if([36857073,67809530,19299793,3294539].includes(e.code))layer.slot98=e.descriptionSlot
  if(e.code===80666118&&e.zone===4){
   layer.scar={start:performance.now()/1000}
   ;(s.scarCues??=new Map()).set(key,layer.scar)
  }
  if(e.code===77075360&&e.zone===4){
   layer.speed={start:performance.now()/1000,battle:e.slot===1,code:e.code}
   ;(s.speedCues??=new Map()).set(key,layer.speed)
  }
  if(e.code===37799519&&e.zone===4){
   layer.tuner={start:performance.now()/1000}
   ;(s.tunerCues??=new Map()).set(key,layer.tuner)
  }
  if(ash)enqueue(s,'riseCost',source-1,e.code,{target:source,len:.62*tempo(s.tempo).chain})
  if(e.code===66141736&&e.zone===4){
   layer.rise={start:performance.now()/1000}
   ;(s.riseCues??=new Map()).set(source,layer.rise)
  }
  const stance67=e.zone===4&&[7391448,9365703,52687916,50321796,70780151,74860293,14943837,36643046,56838842,74644400,83445539,36857073,67809530,19299793,3294539,3429238,26593852,97792247,8487449,42810973,37993923,59771339,80321197].includes(e.code)?layer:null
  const extra=stance67?{link:e.link,stance67}:{link:e.link}
  if(!e.monster&&e.zone===8&&e.i>=5&&e.i<10){
   // Card motion runs on its own clock. Even fast chains must reach hand release.
   const before=previous?.sides?.[e.sourceP??e.p]?.field?.[e.i]
   extra.edgeStart=!before?castRelease:(before.position&5)?0:.24
   extra.len=Math.max(1.05*tempo(s.tempo).chain,extra.edgeStart+.53)
  }
  enqueue(s,type,source,e.code,extra)
 }
 for(const mark of e.visual?.speedWave??[]){
  const l=s.layers?.[mark.link],key=10*(mark.p^seat)+mark.i
  if(l?.speed&&!l.denied&&key===l.key){
   l.speed.fire=performance.now()/1000
   enqueue(s,'wave938',key,77075360,{target:10*(e.p^seat)+e.i,len:1.16*tempo(s.tempo).ring})
  }
 }
 if(e.kind==='leave'&&e.i<5){
  const line=s.layers?.[s.resolving]
  if(line?.code===3294539&&line.slot98===1&&!line.denied&&e.why==='destroy')enqueue(s,'cross98',key,line.code,{from:line.key})
  if(line?.code===26593852&&!line.denied&&e.why==='destroy')enqueue(s,'cut84',key,line.code,{from:line.key})
  if(line?.code===8487449&&!line.denied&&e.visual?.kind==='return')(line.home76??=new Set()).add(key)
  if(line&&!line.denied&&(line.code===42810973&&e.visual?.kind==='banish'||line.code===59771339&&e.why==='destroy'))enqueue(s,'seal67',key,line.code,{from:line.key})
 }
 if(e.kind==='leave'&&e.visual?.kind==='grave'){
  const dark=s.layers?.[s.resolving]
  if(dark?.code===88643579&&!dark.denied)enqueue(s,'bond60',key,dark.code,{target:dark.key})
 }
 if(e.kind==='arrival'){
  const link=s.layers?.[s.resolving]
  if(link&&!link.denied){
   if([14943837,36643046].includes(link.code)&&e.revived)enqueue(s,'call98',key,link.code,{from:link.key})
   if(link.code===11747708&&e.revived)enqueue(s,'seed13',key,link.code)
   if(link.code===15341821&&e.special)enqueue(s,'seed13',key,link.code)
   if(link.code===36857073&&(link.slot98===0?e.revived:e.special))enqueue(s,'call98',key,link.code,{from:link.key})
   if(link.code===67809530&&link.slot98===1&&e.extra)enqueue(s,'inherit98',key,link.code)
   if(link.code===3294539&&link.slot98===0&&e.special)enqueue(s,'call98',key,link.code,{from:link.key})
  }
  if(link?.code===23693634&&!link.denied&&e.revived)enqueue(s,'bond60',link.key,link.code,{target:key})
  if(link?.code===97792247&&!link.denied)enqueue(s,'bond60',link.key,link.code,{target:key})
  if(link?.code===291414&&!link.denied){
   if(link.willKey!=null)enqueue(s,'bond60',link.willKey,link.code,{target:key})
   else link.willKey=key
  }
  if(link?.code===87451661&&!link.denied)link.redKey=key
  const l=s.layers?.[s.resolving]
  if(l&&!l.denied&&[9742784,37799519].includes(l.code)&&l.key>=20&&e.visual?.self936)
   enqueue(s,'self936',l.key,l.code,{target:key,len:1.23*tempo(s.tempo).ring})
 }
 if(e.kind==='arrival'&&e.revived&&e.revivedTarget){
  const l=s.layers?.[e.revivedTarget.link]
  if(l?.code===66141736&&!l.denied){
   if(l.rise)l.rise.fire=performance.now()/1000
   enqueue(s,'riseEcho',20+2*(e.p^seat),l.code,{target:key,len:1.1*tempo(s.tempo).ring})
  }
 }
 if(e.kind==='target'&&[4,8,16,32].includes(e.dest?.zone)){
  const {zone,slot}=e.dest,owner=e.dest.p^seat
  const dst=zone>=16?20+owner*2+(zone===32?1:0):owner*10+slot+(zone===8?5:0)
  if(s.layers?.[e.link])s.layers[e.link].steelTarget=dst
  enqueue(s,'target',dst,0,{from:s.layers?.[e.link]?.key,zone})
 }
 if(e.kind==='negate'){
  const scar=s.layers?.[e.link]?.scar
  if(scar){scar.denied=true;scar.end=performance.now()/1000}
  const speed=s.layers?.[e.link]?.speed
  if(speed){speed.denied=true;speed.end=performance.now()/1000}
  const t=s.layers?.[e.link]?.tuner
  if(t){t.denied=true;t.end=performance.now()/1000}
  const l=s.layers?.[e.link]
  if(l){
   l.denied=true
   if(l.rise){l.rise.denied=true;l.rise.end=performance.now()/1000}
   enqueue(s,l.type==='trap'?'trapOff':l.type==='spell'?'spellOff':'no',l.key,l.code,{reason:e.reason})
  }
 }
 if(e.kind==='reveal'&&Array.isArray(e.adjust)){
  const source=Object.values(s.layers??{}).find(x=>x.code===24696097&&!x.denied)
  if(source)source.revealed=e.count
  if(source)enqueue(s,'flip',source.key,source.code,{marks:e.adjust.slice(0,5),len:2.45})
 }
 if(e.kind==='block'){
  const id=s.fields?.[e.p^seat]?.[e.i]
  const style=styles[previous?.sides?.[e.p]?.field?.[e.i]?.code??s.actors?.[id]?.code]
  const beam=style==null?id===3||id===4:ranged.has(style)
  enqueue(s,beam?'rayStop':'brake',key,0,{len:(beam?2.12:2.89)*tempo(s.tempo).chain,target:(1-(e.p^seat))*10+(e.j<0?9:e.j)})
 }
 if(e.kind==='solving'){
  s.resolving=e.link??e.stack.at(-1)?.link
  const l=e.stack.at(-1)
  if((l?.negated||l?.lostSource)&&s.layers?.[s.resolving])s.layers[s.resolving].sweepDenied=true
  if(l&&!l.negated&&!l.lostSource){
   const k=s.layers?.[l.link]?.key??((l.sourceP??l.p)^seat)*10+l.slot+(l.zone===8?5:0)
   if(s.layers?.[l.link])s.layers[l.link].protect=!!e.denials?.length
   enqueue(s,'resolve',k,l.code)
  }
 }
 if(e.kind==='resolve'){
  s.resolving=null
  const l=s.layers?.[e.link]
  if(l?.scar)l.scar.end=performance.now()/1000
  if(l?.speed){
   l.speed.end=performance.now()/1000
   if(!l.denied&&e.visual?.speedBattle?.length){
    l.speed.fire=l.speed.end
    l.speed.power=e.visual.speedBattle[0].attack
    enqueue(s,'boost938',l.key,77075360,{len:.82*tempo(s.tempo).chain})
   }
  }
  if(l?.tuner){l.tuner.end=performance.now()/1000;if(!l.denied&&!e.lostSource)l.tuner.fire=l.tuner.end;else l.tuner.denied=true}
  if(l?.rise)l.rise.end??=performance.now()/1000
  if(l&&!l.denied&&!e.lostSource){
   // One wave per successful resolving link. Existing signature wipes
   // retain their own presentation, including a protected source.
   if(l.destroyed?.size>1&&!l.clear&&!l.flash&&!l.sweepDenied)
    enqueue(s,'sweep',l.key,l.code,{started:performance.now(),slots:l.destroyed,trap:l.type==='trap',len:.88*tempo(s.tempo).chain})
   if(l.code===40583194&&l.steelTarget!=null&&!e.missing?.length)enqueue(s,'arc20',l.steelTarget,l.code,{from:l.key})
   if(e.code===8487449&&l.home76?.size===2)for(const seat of l.home76)enqueue(s,'smoke76',seat,e.code)
   if(e.code===80321197)enqueue(s,'seal67',l.key<10?19:9,e.code)
   if(e.code===37993923&&l.steelTarget!=null)enqueue(s,'seal67',l.steelTarget,e.code)
   if(e.code===44508094&&l.protect)enqueue(s,'protect',l.key,e.code,{len:2.53*tempo(s.tempo).chain})
   if(e.code===77336644&&l.clear)enqueue(s,'crimson1052',l.key,e.code,{len:.94*tempo(s.tempo).chain})
   if(e.code===73580471&&l.clear)enqueue(s,'rose',l.key,e.code,{len:2.27*tempo(s.tempo).chain})
   if(e.code===52687916&&e.visual?.zones?.length)enqueue(s,'ice',l.key,e.code,{zones:e.visual.zones})
   if(e.code===24696097&&l.revealed>1)enqueue(s,'copies',l.key,e.code,{count:l.revealed})
  }
  if(s.layers)delete s.layers[e.link]
 }
 if(e.kind==='leave'&&e.visual?.scarStrike){
  const l=s.layers?.[e.visual.scarStrike]
  if(l?.scar&&!l.denied){
   l.scar.fire??=performance.now()/1000
   enqueue(s,'scarStrike',l.key,80666118,{target:key,len:.77*tempo(s.tempo).chain})
  }
 }
 if(e.kind==='leave'&&e.why==='destroy'){
  const red=s.layers?.[s.resolving]
  if(red?.code===87451661&&!red.denied&&red.redKey!=null&&!red.flash){
   red.flash=true;enqueue(s,'crimson1052',red.redKey,red.code)
  }
  // A protected source can survive its own wipe. Only the resolving
  // link can claim cards destroyed during this resolution.
  const layer=s.layers?.[s.resolving]
  if(layer&&!layer.denied&&!e.viaCall&&e.i>=0&&e.i<10&&(!e.visual?.kind||e.visual.kind==='destroy')){
   layer.destroyed??=new Map()
   layer.destroyed.set((e.p^seat)*10+e.i,null)
  }
  if((layer?.code===73580471||layer?.code===77336644)&&!layer.denied)layer.clear=true
 }
 if(e.kind==='leave'&&e.visual?.kind?.startsWith('stop'))enqueue(s,e.visual.kind==='stopSync'?'columnOff':'gateOff',key)
 if(e.kind==='leave'&&e.visual?.kind==='tribute'){
  const cost=Object.values(s.layers??{}).find(l=>l.code===44508094&&l.key===key)
  const source=s.layers?.[1]
  if(cost&&source&&cost!==source)enqueue(s,'cost',key,44508094,{target:source.key})
 }
 if(e.kind==='protect')enqueue(s,'safe',key,e.code)
 const active98=s.layers?.[s.resolving]
 if(active98&&!active98.denied){
  if(e.kind==='reveal'&&e.codes?.length&&[67809530,3294539].includes(active98.code)&&active98.slot98===0)enqueue(s,'call98',24+(active98.key>=10?1:0),active98.code,{from:active98.key})
  if(e.kind==='damage'&&e.hit==='effect'&&e.n>0&&active98.code===19299793&&active98.slot98===1)enqueue(s,'surge98',(e.p^seat)*10+9,active98.code,{from:active98.key})
 }
 if(e.kind==='damage'&&e.n>0&&e.hit==='effect')enqueue(s,'hurt',(e.p^seat)*10+9,0,{from:s.layers?.[s.resolving]?.key})
 if(e.kind==='leave'&&e.i<5&&e.visual&&['return','banish','control','destroy'].includes(e.visual.kind))enqueue(s,e.visual.kind,key,0,{target:e.visual.kind==='control'?(e.visual.p^seat)*10+e.visual.i:null})
}
export function cueChanges(s,old,g,seat){
 if(!old)return
 for(let p=0;p<2;p++){
  const before=old.sides[p],after=g.sides[p]
  if(!before||!after)continue
  const base=(p^seat)*10
  if(after.hand_size<before.hand_size&&after.grave?.length>before.grave?.length&&old.links?.some(l=>l.code===9742784&&l.zone===16&&l.p===p)&&old.prompt?.kind==='SELECT_CARD'&&old.prompt.rows.some(r=>r.zone===2))
   enqueue(s,'jetCost',24+(p^seat),9742784,{target:20+2*(p^seat),len:.61*tempo(s.tempo).chain})
  if(after.lp>before.lp)enqueue(s,'heal',base+9)
  after.field.slice(0,5).forEach((c,i)=>{
   const prev=before.field[i]
   if(!prev||!c||prev.code!==c.code||!(prev.position&5)||!(c.position&5))return
   if(!!prev.disabled!==!!c.disabled)enqueue(s,c.disabled?'lock':'unlock',base+i,c.code)
   const diff=c.attack-prev.attack||c.defense-prev.defense
   if(diff)enqueue(s,diff>0?'up':'down',base+i,c.code)
  })
 }
}
const colors={safe:0x75ffd6,on:0xffca47,spell:0x2ef8b8,trap:0xfd5bcd,resolve:0xffefd0,target:0x83e4ff,
 up:0xffb633,down:0x9f72ff,heal:0x61ffbf,hurt:0xff5736,return:0x65eaff,banish:0xc377ff,control:0xff86af,destroy:0xff9b30}
export function effectLayer(scene){
 let paint,frame
 const tags=new Map()
 function label(zone,key=zone){
  if(tags.has(key))return tags.get(key)
  const canvas=document.createElement('canvas')
  canvas.width=356;canvas.height=112
  const c=canvas.getContext('2d')
  c.fillStyle='#081a35ed';c.fillRect(3,3,350,106);c.strokeStyle='#76d9ff';c.lineWidth=6;c.strokeRect(3,3,350,106)
  c.fillStyle='#c9f6ff';c.font='bold 60px Microsoft YaHei';c.textAlign='center'
  c.fillText(({2:'手牌',4:'场上',8:'场上',16:'墓地',32:'除外区'})[zone],178,78)
  const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),depthTest:false,depthWrite:false}))
  sprite.renderOrder=10;scene.add(sprite);tags.set(key,sprite)
  return sprite
 }
 const before=scene.onBeforeRender
 scene.onBeforeRender=function(renderer,world,cam,...args){
  before?.call(this,renderer,world,cam,...args)
  for(const tag of tags.values())tag.visible=false
  if(!paint&&!frame?.s.cues?.length)return
  paint??=brush(scene)
  paint(cam,tools=>{
   if(!frame||frame.s.phase==='ready'||frame.s.fall)return
   const {s,cards,me,foe}=frame
   const point=k=>{
    if(k===24||k===25)return (k===24?me:foe).position.clone().add(vector(k===24?-.54:.54,1.58,-.68))
    if(k>=20){
     const enemy=k>=22,side=enemy?1:-1
     return (enemy?foe:me).position.clone().add(vector(side*(k%2?3.1:1.65),k%2?3.4:2.45,-3.8))
    }
    const o=cards.children.find(x=>10*x.userData.p+x.userData.i===k)
    const rider=k>=10?foe:me
    if(!o)return rider.position.clone().add(vector(0,1.55,-1))
    return o.position.clone().add(vector(0,k%10<5?o.height*o.scale.x*.54:.7,0))
   }
   const {offset,ring,star,draw,hash,tau,tri,leaf,curve,ray}=tools
   const cues=s.cues??[]
   // The HUD owns the persistent disabled badge. Only animate transitions here.
   for(const e of cues){
    // Generic activation is drawn on the card mesh, never at the fallback rider point.
    if(e.kind==='spell'||e.kind==='trap')continue
    const phase=e.age/e.len
    // A material can be replaced by the new synchro in the same slot.
    const obj=e.kind==='redirect936'?null:cards.children.find(o=>10*o.userData.p+o.userData.i===e.key)
    if(e.kind==='self936'&&!cards.children.some(o=>10*o.userData.p+o.userData.i===e.target&&o.actor?.code===e.code))continue
    const p=obj?point(e.key):e.last??point(e.key)
    if(obj)e.last=p
    const size=obj?.currentSpan||3,height=obj?.height*obj?.scale.y||2.8
    const R=Math.max(1.7,height*.61,size*.37)
    const type=({return:'back',banish:'out',control:'take',destroy:'break'})[e.kind]??e.kind
    const actor={point:p,d:{x:size,y:height},end:point(e.target??e.key)}
    const accent=({44508094:0x75eaff,73580471:0xff397c,52687916:0x82dfff,24696097:0x88ffc9})[e.code]
    const c=accent||colors[e.kind]||0x64f3da,h=0xfff5cb
    const age=phase*1.05,f=S(0,.83,age),a=1-S(.54,1.02,age)
    const V=vector
  const polar=(p,r,b,k=1,z=0)=>offset(p,r*Math.cos(b),k*r*Math.sin(b),z)

    const rider=e.key>=10?foe:me
    const target=e.key>=10?me:foe
    const zones=(e.zones??[]).map(z=>target.position.clone().add(vector(z===2?-2:z===4?0:2,z===4?2.6:4.7,-2)))
    const stop=type==='rayStop'?2.12*phase-1.22:type==='brake'?2.89*phase-.94:type==='lock'||type==='unlock'?age:age-.21
    cancelPaint(tools,actor,type,stop)
    if(type==='copies'){
     for(let j=0;j<e.count;j++)star(offset(p,(j-(e.count-1)*.5)*1.22,3.7,.5),.54,[0xff5258,0xffbc32,0x4bffb8,0x9988ff][j]||c,a)
     burst(p,5,c,41,true)
    }
  function stream(p,d,u,color,n=1){
   for(let j=0;j<n;j++)curve(v=>{const b=u*v;return polar(p.clone().lerp(d,b),.34*Math.sin(Math.PI*b),b*14+age*6+j*tau/n)},24,.045,color,a)
  }
  function burst(p,r,color,n,stars=false){
   for(let j=0;j<n;j++){
    const b=j*2.4+f*.67,v=polar(p,r*(.25+hash(j))*f,b,.85,hash(j+3)*2)
    if(stars)star(v,.14+hash(j)*.31,color,a)
    else tri(v,polar(v,.16,b+1),polar(v,.38+hash(j)*.68,b),j%3?color:h,a,a*.5,0)
   }
  }
  function rose(p,u,n,r,alpha){
   for(let j=0;j<n;j++){
    const b=j*2.4+u*3.7,l=polar(p,r*(.24+hash(j))*(.26+.74*u),b,.69,hash(j+1)*4)
    leaf(l,.16+hash(j+5)*.31,b+u*9,j%3?0xff286f:0xffacc8,alpha)
   }
   for(let j=0;j<5;j++)curve(x=>polar(p,Math.sin(x*Math.PI)*r*.52,j*tau/5+x*1.48+u),19,.044,c,alpha)
  }
   if(type==='sweep'){
    const tint=e.trap?0x47dfff:0xff6436
    const wave=S(0,.43,phase),power=1-S(.36,1,phase)
    ring(p,.55+wave*R,tint,power,.70,age*3,1,.085)
    for(const at of e.slots.values()){
     if(!at)continue
     const tip=p.clone().lerp(at,wave)
     draw(p,tip,.060,tint,power*.76)
     star(tip,.32+power*.36,h,power)
     if(phase>.32)ring(at,.29+2.12*S(.32,.98,phase),tint,power,.63,age*4,1,.09)
    }
   }
   if(type==='rose'){
    const origin=me.position.clone().lerp(foe.position,.5).add(V(0,4,-4))
    rose(origin,S(0,2.25,phase*2.27),112,11,1-S(1.4,2.27,phase*2.27))
   }
   if(type==='protect'){
    for(const o of cards.children){
     if(o.userData.i>=5||!o.visible)continue
     const v=point(10*o.userData.p+o.userData.i);v.y=Math.max(1.72,v.y)
     const power=S(0,.38,phase*2.53)*(1-S(1.78,2.53,phase*2.53))
     for(let j=0;j<9;j++)star(polar(v,2.05,j*tau/9+e.age,.72),.28,c,power)
     ring(v,2.05,c,power,.72,0,1,.04)
    }
   }
    if(type==='target'){
     if(e.zone>=16){
      const tag=label(e.zone,'target'+e.key)
      tag.visible=true;tag.position.copy(p);tag.position.y+=.92
      tag.scale.set(2.22,.97,1).multiplyScalar(a);tag.updateMatrixWorld(true)
     }
     if(e.from!=null){
      const start=point(e.from)
      curve(t=>{const q=start.clone().lerp(p,t);q.y+=Math.sin(t*Math.PI)*.72;return q},22,.024,c,.72*a)
      const tip=start.clone().lerp(p,f);tip.y+=Math.sin(f*Math.PI)*.72
      star(tip,.21,h,a)
     }
    }
   if(type==='cross98'){
    for(const dir of [-1,1]){
     const q=S(dir<0?.02:.14,.42,age)
     curve(x=>polar(p,R*(x*q-.5)*2,dir*.81),15,.05,dir<0?0xc8f6ff:0xff513b,a)
    }
   }
   if(type==='inherit98'){
    for(let j=0;j<3;j++)ring(p,R*(.24+.34*j+age),j===1?0xff510b:0xffb834,a,.29,age*5,.94,.054)
   }
   if(type==='ember20'||type==='arc20'){
    const fire=type==='ember20'
    for(let j=0;j<18;j++){
     const q=S(.013*j,.67+.013*j,age),v=polar(p,R*(fire?.21+.24*q:.35-.17*q),j*2.4+q*4)
     v.y+=R*(fire?1.22*q-.45:.28*Math.sin(j+q*7))
     star(v,(fire?.22:.14)*Math.sin(Math.PI*q),fire?0xff6d13:0xffeb42,a)
    }
   }
   if(type==='seed13'){
    const fluff=e.code===15341821
    for(let j=0;j<18;j++){
     const q=S(.01*j,.77+.01*j,age),v=polar(p,R*(.13+.35*q),j*2.4+q*2.5)
     v.y+=R*(fluff?.7*q:-.42+.86*q)
     star(v,(fluff?.11:.16)*Math.sin(Math.PI*q),fluff?0xfffcd8:0xa0eaff,a)
    }
   }
   if(type==='surge98'||type==='call98'){
    const start=point(e.from),fire=type==='surge98'
    for(let j=0;j<(fire?20:11);j++){
     const q=S(j*.014,.56+j*.014,age),v=start.clone().lerp(p,q)
     v.y+=Math.sin(q*Math.PI)*(fire?1.1:2.4)
     star(polar(v,Math.sin(q*Math.PI)*R*.22,j*2.4+q*7),fire?.27:.14,fire?0xff610c:e.code===36857073?0xc579ff:0xffad36,a)
    }
   }
   if(type==='cut84'){
    const src=cards.children.find(o=>10*o.userData.p+o.userData.i===e.from&&o.actor?.code===26593852)
    if(src?.perform983){
     const eye=src.localToWorld(src.perform983.point('Eye'))
     star(eye,.24,0x9cffb3,a)
     for(let j=0;j<11;j++){
      const q=S(j*.019,.31+j*.019,age)
      star(eye.clone().lerp(p,q),.086,0x62ffc7,a)
     }
    }
    if(age>.24)for(const z of [-1,1])curve(t=>polar(p,R*(t-.5)*1.41,z*.86),12,.04,0xabff98,a)
   }
   if(type==='smoke76'){
    for(let j=0;j<13;j++){
     const at=polar(p,R*(.24+.86*age)*(1+j%3*.18),j*2.4)
     at.y+=R*(age+.22*Math.cos(7*j))
     star(at,R*(.18+.21*age),j%3?0xc28fff:0xfffaff,a*.73)
    }
   }
   if(type==='seal67'){
    const bow=e.code===42810973,blade=e.code===80321197,guard=e.code===37993923
    const color=bow?0x41dcff:guard?0x63ffaf:blade?0xffba44:0xff5523
    const at=bow&&e.from!=null?point(e.from).lerp(p,S(0,.29,age)):p
    if(bow)star(at,.21,color,a)
    const q=S(bow?.26:0,.91,age)
    if(q>0){
     ring(p,R*(bow?1-q:.2+q),color,a,.24,guard?Math.PI*q:0,.9,.064)
     if(blade)for(const z of [-1,1])curve(t=>polar(p,R*.6*(2*t-1),z*.78),9,.04,color,a)
    }
   }
   if(type==='bond60'){
    const dest=point(e.target),tone=e.code===23693634?0x53aeff:e.code===97792247?0x9bf9ff:e.code===291414?0xffdb60:0x994fff
    for(let j=0;j<8;j++){
     const q=S(j*.035,.75+j*.035,f)
     star(polar(p.clone().lerp(dest,q),R*.34*Math.sin(Math.PI*q),q*tau+j,.22),R*.085,tone,a)
    }
   }
   if(type==='crimson1052'){
    for(let j=0;j<3;j++){
     const q=S(.067*j,.86,age),r=R*(.25+2.8*q)
     ring(p,r,j===1?0xffdf63:0xff461d,(1-q)*a,.28,age*6,.96,.09)
     for(let i=0;i<9;i++)star(polar(p,r,i*tau/9+j*.26+q,.35),R*.083,0xff702e,(1-q)*a)
    }
   }
   if(type==='resolve'||type==='target'){
    ring(p,.55+.83*f,c,a,.85,age*tau,.86,.043)
    if(type==='resolve')star(p,(1-f)*1.4,c,a)
   }
   if(type==='on'){
    ring(p,R*(1.32-f*.42),c,a,.94,age*4,.85,.055)
    ring(p,R*(.76+f*.45),h,a,.27,-age*5,.81,.036)
    if(e.code===73580471)rose(p,f,34,R*1.32,a)
    else for(let j=0;j<16;j++)star(polar(p,R*(1.63-f*.8),j*tau/16+age),.29,j%3?c:h,a)
   }
   if(type==='rise'){
    const u=type==='rise'?1-f:f
    for(let j=0;j<34;j++){
     const v=polar(p,R*hash(j),j*2.4,.42)
     v.y+=R*(hash(j+2)-u)*1.7
     star(v,.34,c,a)
    }
    ring(p,R*(1-u*.56),c,a,.31,0,1,.06)
   }
   if(type==='cost')stream(p,actor.end,f,c,3)
   if(type==='no')burst(p,R*1.5,c,45,true)
   if(type==='chainCall'&&obj?.actor?.code===13764881){
    const hand=obj.resonator?.origin?.()??p
    const u=S(.06,.76,phase),end=actor.end
    for(let j=0;j<12;j++){
     const k=(j+1)/12
     if(k>u)break
     const q=hand.clone().lerp(end,k)
     q.y+=Math.sin(Math.PI*k)*.64
     ring(q,.137,0xffd269,a,j%2?.48:.92,j*1.4+age,1,.026)
    }
    star(hand,.25,0x91ff8f,a)
   }
   if(type==='scarStrike'&&obj?.actor?.code===80666118){
    const start=obj.scar?.origin()??p,goal=e.destination??actor.end
    const u=S(.1,.51,phase),burst=S(.39,.62,phase)
    stream(start,goal,u,0xff4424,3)
    star(start.clone().lerp(goal,u),.55,0xffcd74,a)
    for(let j=0;j<2;j++)ring(goal,burst*1.9,0xff5227,a*burst,.45,j*1.4+age,1,.065)
   }
   if(type==='wave938'&&obj?.actor?.code===77075360&&cards.children.some(o=>10*o.userData.p+o.userData.i===e.target)){
    const hand=obj.speeder?.origin()??p
    stream(hand,actor.end,S(.01,.72,phase),0x70ebff,2)
    star(hand,.34,0xffd47e,a)
   }
   if(type==='boost938'&&obj?.actor?.code===77075360){
    for(let j=0;j<2;j++)ring(p,(.16+f)*R,0xffbf44,a,.4,j*1.6+age,1,.05)
    star(p,.61,0xffe875,a)
   }
   if(type==='jetCost')stream(p,actor.end,S(0,.8,phase),0xff9145,2)
   if(type==='self936'||type==='redirect936'){
    const u=S(.02,.76,phase),end=actor.end,color=type==='redirect936'?0xbd86ff:e.code===9742784?0xff9b48:0x7beaff
    stream(p,end,u,color,2)
    star(p.clone().lerp(end,u),.34,0xffffff,a)
    ring(end,.27+u*.48,color,a,.66,age*3,1,.036)
   }
   if(type==='barrierCost')stream(p,actor.end,S(0,.81,phase),0x73dfff,2)
   if(type==='barrierOn'&&obj){
    stream(actor.end,p,S(.01,.43,phase),0x7ae9ff,2)
    const grow=S(.16,.54,phase),power=grow*(1-S(.7,1,phase))
    for(let j=0;j<3;j++)ring(p,R*grow,0x6bebff,power,.42,j*1.05+age,1,.055)
    star(p,.43,0xffe995,power)
   }
   if(type==='riseCost'){
    stream(p,actor.end,S(.03,.82,phase),0xff5c2e,3)
    ring(actor.end,1.32*(1-f)+.33,0xffb33e,a,.7,age*3,1,.045)
   }
   if(type==='riseEcho'&&cards.children.some(x=>10*x.userData.p+x.userData.i===e.target)){
    const u=S(.03,.78,phase)
    stream(p,actor.end,u,0xffac46,2)
    star(p.clone().lerp(actor.end,u),.48,0xfff5bb,a)
    ring(actor.end,.6+u*.96,0xff773a,a*u,.47,age,1,.04)
   }
   if(type==='soulWard'){
    const pointOnBike=(e.owner?foe:me).position.clone().add(V(0,1.55,-1.1))
    stream(p,actor.end,S(0,.38,phase),0xffc85c,2)
    stream(actor.end,pointOnBike,S(.19,.59,phase),0x8affcb,2)
    const cover=S(.28,.55,phase)*(1-S(.71,1,phase))
    if(cover)for(let j=0;j<3;j++)ring(pointOnBike,1.7+.44*j,0x76ffda,cover,.68,age*1.6+j*2,1,.041)
   }
   if(type==='safe'){
    // A brief rim closes over the protected unit, including its lower half.
    const radius=Math.min(3.25,R)*(.74+.26*S(0,.18,phase))
    const edge=a*(1-.5*f)
    for(let j=0;j<36;j++){
     const b=j*tau/36,end=b+tau/36
     const l=polar(p,radius,b),r=polar(p,radius,end)
     tri(p,l,r,c,.006*a,.11*edge,.11*edge)
     tri(l,r,polar(p,radius*.78,b+tau/72),c,.22*edge,.22*edge,0)
    }
    ring(p,radius,c,edge,1,0,1,.032)
    for(let j=0;j<3;j++){
     const b=j*tau/3+age*1.7
     ring(p,radius*1.06,h,edge,1,b,.17,.017)
     star(polar(p,radius,b),.18,h,edge)
    }
   }
   if(type==='break')burst(p,R*1.35,0xff984a,42)
   if(type==='out'||type==='back'){
    const v=type==='back'?p.clone().lerp(rider.position.clone().add(V(0,1,0)),f):p
    if(type==='back')stream(p,v,1,c,2)
    for(const d of [v])for(let j=1;j<6;j++)ring(d,(1-f*.85)*j*.43,type==='back'?c:0x70ceff,a,.83,age*6+j,.77,.055)
   }
   if(type==='on'&&e.code===52687916){
    for(let j=0;j<6;j++)draw(p,polar(p,R*1.52,j*tau/6+f),.054,c,a)
   }
   if(type==='ice'){
    for(const [i,d] of zones.entries()){
     const tag=label(e.zones[i])
     tag.visible=true;tag.position.copy(d);tag.position.y+=1.5
     tag.scale.set(2.68,1.17,1).multiplyScalar(1-S(.72,1,phase));tag.updateMatrixWorld(true)
     if(age>.58)for(let j=1;j<6;j++)ring(d,(1-S(.58,1,age)*.85)*j*.43,0x70ceff,a,.83,age*6+j,.77,.055)
     stream(p,d,S(0,.59,age),c,3)
     for(let j=0;j<6;j++){
      const b=j*tau/6,tip=polar(d,2.3*f,b)
      tri(polar(d,.42,b-1),polar(d,.42,b+1),tip,j%2?c:0xeaffff,f*.2,f*.8,f)
      draw(d,tip,.039,c,f)
     }
    }
   }
   if(type==='up'||type==='down'){
    const sign=type==='up'?1:-1
    for(let j=0;j<3;j++)for(const x of [-1,1])draw(offset(p,x*1.33,sign*(f*3-2-j*.7),1),offset(p,0,sign*(f*3-1-j*.7),1),.115,sign>0?0xffb638:0xbb5aff,a)
   }
   if(type==='take'){ring(p,2,c,1-S(1.1,1.6,age),.62);stream(p,actor.end,1,c,2)}
   if(type==='heal'||type==='hurt'){
    const v=rider.position.clone().add(V(0,1.2,0))
    if(type==='hurt'){stream(point(e.from??(e.key>=10?9:19)),v,S(0,.33,age),0xff5834);burst(v,2.5,0xff672a,40)}
    else for(let j=0;j<13;j++){
     const b=polar(v,1.78*hash(j),j*2.4);b.y+=f*2
     for(const d of [0,1.57])draw(polar(b,.26,d),polar(b,-.26,d),.06,0x55ff99,a)
    }
   }
   if(type==='flip'){
    for(let j=0;j<5;j++){
     const v=S(j*.4,j*.4+.26,e.age),mark=e.marks[j],b=offset(p,(j-2)*1.6,-2.57+.25*v,2)
     const col=v>.52?(mark?0x6effbe:0xb8c5dc):0xbd8841,w=.63*Math.cos(v*Math.PI)
     const card=[[-w,-.89],[w,-.89],[w,.89],[-w,.89]].map(([x,y])=>offset(b,x,y))
     tri(card[0],card[1],card[2],col,.27);tri(card[2],card[3],card[0],col,.27)
     card.forEach((v,i)=>draw(v,card[(i+1)%4],.032,col,1))
     if(mark&&v>.62)star(b,.49,col,1)
    }
   }
   if(type==='flip'){
    const n=e.marks.filter((v,j)=>v&&e.age>=j*.4).length
    for(let j=0;j<n;j++)star(offset(p,(j-(n-1)*.5)*1.22,3.7,.5),.54,[0xff5258,0xffbc32,0x4bffb8,0x9988ff][j]||c,1)
   }
   }
  })
 }
 return (s,cards,me,foe,dt)=>{
  frame={s,cards,me,foe}
  if(s.phase==='ready'){s.cues=null;s.layers=null;s.resolving=null}
  else if(s.cues?.length)s.cues=s.cues.filter(e=>{
   e.age=e.started==null?e.age+dt:(performance.now()-e.started)/1000
   return e.age<e.len
  })
 }
}
