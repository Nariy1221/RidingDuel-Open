// The ribbon follows the bikes, but the clickable choices never do.
export function battleGuide({fieldAnchor,declarationAnchor,riderAnchor,seat,name,tableAnchor}){
 const layer=document.createElement('div')
 layer.id='battleGuide'
 layer.innerHTML='<svg viewBox="0 0 1600 900"><defs><marker id="attackTip" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto"><path d="M0 0 L5 3 L0 6 L1.6 3Z" fill="#ffde72"/></marker></defs><use href="#attackInk" class="attackGlow"/><use href="#attackInk" class="attackEdge" y="2"/><g id="attackInk"><circle class="attackStart" r="40"/><path class="attackPath" marker-end="url(#attackTip)"/><circle class="attackEnd" r="45"/></g></svg><strong></strong><div class="attackReady"></div>'
 document.getElementById('app').append(layer)
 const find=s=>layer.querySelector(s),ready=find('.attackReady'),label=find('strong')
 const svg=find('svg'),path=find('.attackPath'),start=find('.attackStart'),end=find('.attackEnd')
 let id=0,attack=null
 function reset(){
  cancelAnimationFrame(id);ready.replaceChildren();label.textContent='';layer.hidden=true;layer.dataset.stage='idle';attack=null
 }
 reset()
 function enter(g){
  if(g.events.some(e=>['chain','strike','block','declare','standDown'].includes(e.kind))||g.prompt?.battle||g.prompt?.replay||!g.attack)reset()
 }
 function badges(g){
  if(g.prompt?.kind==='SELECT_BATTLECMD'){
   reset()
   for(const row of g.prompt.rows.filter(r=>r.label.startsWith('攻击 '))){
    const mark=document.createElement('span')
    mark.dataset.slot=row.slot;mark.textContent='▲ 可攻击'
    ready.append(mark)
   }
  }
 }
 function tick(){
  for(const mark of ready.children){
   const a=fieldAnchor({p:0,i:+mark.dataset.slot})
   mark.hidden=!a
   if(a)mark.style.transform='translate('+a.x+'px,'+(a.y-24)+'px)'
  }
  if(attack){
   const {p,i,j}=attack,side=p^seat
   const fixed=tableAnchor?.()
   const anchor=(p,i)=>fixed?fixed({p,i}):i<0?riderAnchor(p):declarationAnchor({p,i})
   const a=anchor(side,i),b=anchor(1-side,j)
   svg.style.visibility=a&&b?'visible':'hidden'
   if(a&&b){
    for(const [el,v] of [[start,a],[end,b]]){el.setAttribute('cx',v.x);el.setAttribute('cy',v.y)}
    const x=(a.x+b.x)/2,y=fixed?(a.y+b.y)/2:Math.min(a.y,b.y)-Math.max(70,Math.abs(a.x-b.x)*.24)
    const angle=Math.atan2(b.y-y,b.x-x)
    path.setAttribute('d','M '+a.x+' '+a.y+' Q '+x+' '+y+' '+(b.x-44*Math.cos(angle))+' '+(b.y-44*Math.sin(angle)))
   }
  }
  id=requestAnimationFrame(tick)
 }
 function show(stage,text){
  layer.dataset.stage=stage;layer.hidden=false;label.textContent=text
  cancelAnimationFrame(id);tick()
 }
 function play(stage,e,g){
  if(stage==='declare'){
   attack=e
   const attacker=g.sides[e.p].field[e.i],target=g.sides[1-e.p].field[e.j]
   const dest=e.j<0?'直接攻击':target?.code?name(target.code):'里侧怪兽'
   show(stage,(e.redirect?(e.same?'继续攻击':'改选目标'):'攻击宣言')+'　'+name(attacker?.code)+' → '+dest)
  }else if(stage==='stop'||stage==='block'){
   reset();show(stage,stage==='stop'?'已放弃本次攻击':'攻击被无效')
  }else{
   reset();layer.dataset.stage=stage
  }
 }
 function unlock(g){
  badges(g)
  if(ready.childElementCount)show('ready','')
  else if(['stop','block'].includes(layer.dataset.stage))reset()
 }
 return {reset,enter,play,unlock}
}
