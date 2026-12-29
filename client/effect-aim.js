const $=id=>document.getElementById(id)
const id=t=>t.p+':'+t.i
const dest=(p,z,i,seat)=>(p^seat)+':'+(i+(z===8?5:0))
export function effectAim(seat,name){
 const layer=document.createElement('div')
 layer.id='effectAim'
 layer.innerHTML='<svg overflow="visible" viewBox="0 0 1600 900"><path/><circle r="8"/></svg><div></div><small></small>'
 $('fieldMarkers').append(layer)
 const line=layer.querySelector('svg'),path=line.querySelector('path'),dot=line.querySelector('circle'),pins=layer.querySelector('div'),caption=layer.querySelector('small')
 let prev=null,options=[],buttons=[]
 function update(g,q,live,list,t,mouse,marks){
  if(prev!==(live?.tune?live:q)){
   prev=live?.tune?live:q;pins.replaceChildren();buttons=[];options=[]
   if(live)options=live.entries
   else if(q&&['SELECT_CHAIN','SELECT_EFFECTYN','SELECT_IDLECMD','SELECT_BATTLECMD'].includes(q.kind)){
    for(const r of q.rows){
     if(r.enemy||r.slot>=5||![4,8].includes(r.zone)||!r.label.startsWith('发动'))continue
     const i=r.slot+(r.zone===8?5:0)
     if(!options.some(x=>x.i===i))options.push({p:0,i,code:r.code})
    }
   }
   for(const x of options){
    const pin=document.createElement('span')
    pin.dataset.field=id(x);pins.append(pin);buttons.push(pin)
   }
  }
  layer.hidden=!options.length
  if(layer.hidden)return
  const by=k=>list.find(z=>id(z)===k)
  const context=$('context'),slot=q?.trigger?$('ops').dataset.triggerSlot:null
  const selected=slot!=null?'0:'+slot:context.hidden?null:context.dataset.field
  const order=live?[...live.multi]:[]
  const hovered=t&&options.some(x=>id(x)===id(t))
  const set=(el,label)=>{if(el.textContent!==label)el.textContent=label}
  for(const [n,x] of options.entries()){
   const pin=buttons[n],at=by(id(x))
   // Keep the existing ready glow and targeting markers. Only the hovered
   // face-down back row card needs a floating activation label.
   const covered=!live&&!q?.trigger&&x.i>=5&&!(g.sides[x.p^seat].field[x.i]?.position&5)
   pin.hidden=!at||covered&&(!t||id(t)!==id(x))
   if(!at)continue
   const tune=live?.tune
   const num=order.indexOf(tune?x.i:x.index)+1
   const targeted=g.links.some(l=>l.targets.some(a=>!a.gone&&dest(a.p,a.zone,a.slot,seat)===id(x)))
   const title=q?.trigger?'发动':live?(num?String(num):targeted?'已指定':'\u25be'):
    name(x.code).replace('高速魔法·','').replace('活死人的呼声','呼声')
   set(pin,tune?(tune.forced===x.i?'必选 ':tune.tuner(x.i)?'调整 ':'')+'★'+tune.level(x.i):title)
   pin.className=num?'number':live?'pick':targeted?'threat':'activate'
   if(q?.trigger&&selected===id(x))pin.classList.add('triggerFocus')
   if(tune)pin.className='material'+(num?tune.tuner(x.i)?' green':' gold':'')
   pin.style.transform='translate('+at.x+'px,'+(at.y-(at.i<5?55:49))+'px) translate(-50%,-50%)'
   if(num||selected===id(x)||!t||id(x)!==id(t))marks.push({...at,key:id(x),color:tune&&num&&tune.tuner(x.i)?0x5effb8:num||selected===id(x)?0xffce59:targeted?0xff8962:live?0x6bcfff:0x63eed9,soft:!num&&selected!==id(x)})
  }
  line.hidden=true;line.style.display='none';caption.hidden=true
  if(!live||live.tune)return
  const link=live.link
  let src=by(dest(link.sourceP,link.zone,link.slot,seat))
  if(link.code===511600374){
   const r=document.querySelector('.worldEffect[data-cost="10"]').getBoundingClientRect(),a=$('app').getBoundingClientRect()
   src={x:(r.right-a.left)*1600/a.width,y:(r.y+r.height/2-a.top)*900/a.height}
  }
  if(hovered){
   const c=g.sides[t.p^seat].field[t.i]
   const label=c?.code?name(c.code):t.i>=5?'盖卡':'里侧怪兽'
   set(caption,(t.p?'对方':'我方')+' · '+label)
   caption.hidden=false
  }
  const end=hovered?t:mouse
  if(!src||!end||src===end)return
  const lift=Math.min(94,Math.hypot(end.x-src.x,end.y-src.y)*.24)
  path.setAttribute('d','M '+src.x+' '+src.y+' Q '+(src.x+end.x)/2+' '+((src.y+end.y)/2-lift)+' '+end.x+' '+end.y)
  dot.setAttribute('cx',end.x);dot.setAttribute('cy',end.y)
  line.classList.toggle('locked',!!hovered);line.style.display='';line.hidden=false
 }
 function marker(x,m){
  const n=options.findIndex(a=>id(a)===id(x))
  if(n<0||buttons[n].hidden||Math.abs(x.y-(x.i<5?55:49)-m.y)>=19)return false
  const r=buttons[n].getBoundingClientRect(),a=$('app').getBoundingClientRect()
  return Math.abs(x.x-m.x)<r.width*800/a.width+3
 }
 return {update,marker}
}
