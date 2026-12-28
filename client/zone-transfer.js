const labels={1:'主卡组',4:'场上',8:'场上',16:'墓地',32:'除外区',64:'额外卡组'}
export function zoneDock({p,zone,slot},seat,table){
 const side=p^seat
 if(table)return document.querySelector(slot!=null?
  '.tableCard[data-place="'+side+'-'+slot+'"]':
  '.boards'+(side?'.foe':':not(.foe)')+' [data-zone="'+zone+'"]')
 if(side&&zone!==1)return null
 if(!side&&zone!==1){
  const selector={16:'#graveBtn',32:'#banishedBtn',64:'.extraTab'}[zone]
  return selector?document.querySelector(selector):null
 }
 return document.querySelector('#p'+side+' .stock')
}

export function zoneTransfer(app,moves,seat,table,preview,name,fast){
 const box=app.getBoundingClientRect(),scale=box.width/1600
 if(!scale)return
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const layer=document.createElement('div'),note=document.createElement('div')
 layer.className='zoneTransfer'+(table?' cockpit':'')
 layer.append(note);app.append(layer)
 note.className='zoneRoute'
 const groups=new Map()
 for(const {from,to,code} of moves){
  const key=[from.p,from.zone,to.p,to.zone].join('/')
  if(!groups.has(key))groups.set(key,{from,to,codes:[]})
  groups.get(key).codes.push(code)
 }
 const targets=new Set()
 const point=z=>{
  const dock=zoneDock(z,seat,table),r=dock?.getBoundingClientRect()
  if(r?.width)return [(r.left+r.width/2-box.left)/scale,(r.top+r.height/2-box.top)/scale]
  const pos=z.p===seat?[1320,774]:[z.zone===16?1160:1320,235]
  // A first banish has no existing pile button in the riding view.
  const key=z.p+'/'+z.zone
  if(!targets.has(key)){
   const mark=document.createElement('span')
   mark.className='zoneLanding';mark.textContent=labels[z.zone]
   mark.style.left=pos[0]+'px';mark.style.top=pos[1]+'px'
   layer.append(mark);targets.add(key)
  }
  return pos
 }
 const ms=fast?395:650
 for(const {from,to,codes} of groups.values()){
  const row=document.createElement('div'),line=document.createElement('b')
  line.textContent=(from.p===seat?'我方':'对方')+labels[from.zone]+' → '+
   (from.p!==to.p?(to.p===seat?'我方':'对方'):'')+labels[to.zone]+(codes.length>1?' ×'+codes.length:'')
  row.append(line)
  if(codes.length===1&&codes[0])row.append(document.createTextNode(name(codes[0])))
  note.append(row)
 }
 const still=reduced||(!table&&moves.every(m=>m.from.slot!=null))
 // In the road view the original 3D monster already flies back to its rider.
 // On the fixed board we capture its actual slot before commit removes it.
 if(!still){
  const moving=moves.filter(m=>table||m.from.slot==null)
  for(const [i,{from,to,code}] of moving.entries()){
   const [x,y]=point(from),[u,v]=point(to)
   const step=Math.min(110,490/moving.length),half=step*(moving.length-1)/2
   const midX=Math.max(80+half,Math.min(1520-half,(x+u)/2))+i*step-half
   const midY=Math.max(210,Math.min(655,(y+v)/2-82))
   const face=preview(code||0)
   face.className='zoneFlight'
   layer.append(face)
   const at=(x,y,s)=>'translate('+(x-52)+'px,'+(y-74)+'px) scale('+s+')'
   face.animate([
    {transform:at(x,y,from.slot!=null ? .78 : .34),opacity:from.slot!=null?1:.1},
    {transform:at(midX,midY,1),opacity:1,offset:.4},
    {transform:at(midX,midY-6,1),opacity:1,offset:.58},
    {transform:at(u,v,.32),opacity:0}
   ],{duration:ms,easing:'ease-in-out',fill:'forwards'})
  }
 }
 const fade=note.animate([{opacity:0},{opacity:1,offset:.09},{opacity:1,offset:.88},{opacity:0}],
  {duration:ms,fill:'forwards'})
 const done=fade.finished.then(()=>layer.remove(),()=>layer.remove())
 if(!reduced)return done
}
