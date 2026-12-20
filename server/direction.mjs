import {beats} from '../racing/beats.mjs'
// Pick once in the room, using public information only. Alternate takes share
// a memory per speaker and situation, not per browser or per card slot.
export function director(random=Math.random,sounds=[]){
 const available=new Set(sounds)
 const custom=(p,code,event)=>{
  const key=(p?'JAK':'YOU')+event+code
  return code&&available.has(key)?key:undefined
 }
 const last=new Map(),materials=[[],[]]
 let prior,lastPass,passTime=-Infinity,reactionTime=-Infinity,lead,leadSince,passPending=false
 const tag=(p,n)=>(p?'JAK':'YOU')+String(n).padStart(2,'0')
 function pick(p,scene,options){
  const usable=options.filter(n=>available.has(tag(p,n)))
  if(usable.length)options=usable
  const key=p+scene
  const bag=options.filter(n=>n!==last.get(key))
  const pool=bag.length?bag:options
  const n=pool[Math.floor(random()*pool.length)]
  last.set(key,n)
  return tag(p,n)
 }
 function summon(p,c,special,extra){
  // Even the owner must not announce the name of a set monster.
  if(!(c.position&5))return tag(p,33)
  // This take names Junk Synchron in 1.55 s, before its next action.
  if(!p&&c.code===63977008&&available.has('YOU27'))return 'YOU27'
  const line=custom(p,c.code,'Summon')
  if(line)return line
  const named=[{44508094:24,60800381:25,63977008:27,9365703:28,36472900:26},
   {70902743:24,97021916:27,25247218:25,94664694:26}][p][c.code]
  if(named&&(!sounds.length||available.has(tag(p,named))))return tag(p,named)
  if(extra)return tag(p,20)
  if(special)return tag(p,19)
  return pick(p,'normal',[16,17,18])
 }
 function monsterLine(p,e){
  const zone=e.origin??e.zone,loc=({2:'Hand',4:'Field',16:'Grave',32:'Banished'})[zone]
  const key=kind=>custom(p,e.code,'Effect'+kind)
  if(!p&&zone===4&&e.code===63977008&&available.has('YOUfx3'))return 'YOUfx3'
  if(e.onSummon)return key('OnSummon')
  // Stardust Trail's material trigger has no description; its hand/GY effect is slot 0.
  const material=zone===16&&(
   ([11069680,53855409].includes(e.code)&&e.slot===1)||
   (e.code===63184227&&e.slot===null))
  return (material&&(key('MaterialShort')||key('Material')))||
   (loc&&e.slot!=null&&key(loc+e.slot+'For'))||
   (e.slot!=null&&key('Slot'+e.slot+'For'))||
   (loc&&key(loc))||key('')
 }
 function plan(g,target,now=performance.now()){
  let tuning
  const field=[{},{}],events=[]
  let finale=[]
  const orig=(p,i)=>prior?.sides[p].field[i]
  for(const [j,e] of g.events.entries()){
   const {p,i}=e
   if(e.kind==='draw')events[j]=tag(p,13)
   if(e.kind==='phase'&&e.phase===8)events[j]=tag(p,59)
   if(e.kind==='phase'&&e.phase===512){
    const lp=g.sides[p].lp
    events[j]=p===1&&lp>0&&lp<=1000?'JAKend3':pick(p,'end',['end1','end2'])
   }
   if(e.kind==='declare'){
    const code=orig(p,i)?.code??g.sides[p].field[i]?.code
    const move=[{44508094:30,60800381:29,9365703:31},{70902743:30}][p][code]
    events[j]=custom(p,code,'Attack')||tag(p,move||32)
   }
   if(e.kind==='strike'&&!p&&e.j>=0&&!g.events.some(x=>x.kind==='damage'||x.kind==='leave')&&available.has('YOU40'))events[j]='YOU40'
   if(e.kind==='chain'){
    const zone=e.origin??e.zone
    const monster=e.monster&&monsterLine(p,e)
    if(monster)events[j]=monster
    else if(!e.monster&&zone===16){
     events[j]=custom(p,e.code,'GraveEffect')
    }else if(zone===8&&i<10){
     const trap=e.trap,kind=trap?'Trap':'Spell',before=orig(p,i)
     const continuing=before?.code===e.code&&(before.position&5)
     const clip=custom(p,e.code,kind+(continuing?'Effect':''))
     events[j]=clip||pick(p,trap?'trap':'magic',trap?[37,38,39]:[34,35,36])
    }else if(p===1&&e.code===70902743&&e.burnGuard)events[j]='JAK60'
    else if(e.code===511600374)events[j]=p?'JAK54':'YOU14'
    else if(e.code===44508094&&p===0)events[j]=e.zone===16?'YOU61':'YOU15'
    else if(e.monster&&!e.onSummon)events[j]=p?'JAKfx1':pick(p,'monster',['fx1','fx2','fx3'])
   }
   if(e.kind==='leave'&&e.why==='material'&&(orig(p,i)?.position&5))materials[p].push(orig(p,i).code)
  }
  // One reaction per exchange. Damage takes precedence over destruction.
  if(g.winner==null&&now-reactionTime>=6000){
   const damage=g.events.filter(e=>e.kind==='damage'&&e.n>0)
   const danger=e=>g.sides[e.p].lp>0&&g.sides[e.p].lp<=1000
   const hit=damage.find(danger)||damage.find(e=>e.n>=1500)
   const reaction=hit||(!damage.length&&g.events.find(e=>e.kind==='block'||(e.kind==='leave'&&e.why==='destroy')))
   if(reaction){
    const {p}=reaction
    const choices=hit?(danger(hit)?[44,46,p?43:48]:p?[44,45]:[44,45,46]):
     reaction.kind==='block'?(p?[45,47,58]:[45,47,46]):p?[45,47]:[43,45,47]
    events[g.events.indexOf(reaction)]=pick(p,'reaction',choices)
    reactionTime=now
   }
  }
  for(const p of [0,1]){
   // Commit the prelude once, after the engine has accepted the materials.
   if(g.events.some(e=>e.kind==='leave'&&e.why==='material'&&e.p===p)){
    const id=g.events.find(e=>e.kind==='arrival'&&e.extra&&e.p===p)
    const code=id?g.sides[p].field[id.i]?.code:g.summoning?target:0
    const used=materials[p]
    const pre=custom(p,code,'Tune')
    if(pre&&(custom(p,code,'Summon')||[44508094,60800381,70902743].includes(code)))tuning=pre
    else if(!p&&code===24696097&&available.has('YOU62'))tuning='YOU62'
    else if(p&&code===97489701&&available.has('JAK51'))tuning='JAK51'
    else if(!p&&code===60800381&&used.length===2&&used.includes(63977008)&&used.includes(9365703))tuning='YOU21'
    else if(!p&&[44508094,60800381].includes(code))tuning=pick(p,'pre'+code,[20,code===44508094?22:23])
    else if(p&&code===70902743)tuning='JAK20'
    else if(!p&&code&&used.length>=2&&used.every(Boolean)&&available.has('YOU63')&&available.has('YOU10'))
     tuning=pick(0,'support',[63,10])
   }
   const arrival=g.events.filter(e=>e.kind==='arrival'&&e.p===p)
   for(const e of arrival){
    const c=g.sides[p].field[e.i]
    if(!c)continue
    if(e.i>=5){if(!(c.position&5))field[p][e.i]=tag(p,33);continue}
    if(p===1&&e.extra&&e.i<5&&(c.position&5)&&![70902743,97489701].includes(c.code)&&!tuning&&available.has('YOU58')&&!events.some(Boolean))events[g.events.indexOf(e)]='YOU58'
    field[p][e.i]=summon(p,c,e.special,e.extra)
   }
  }
  if(g.winner===0||g.winner===1){
   const w=g.winner
   finale=[pick(1-w,'loss',[4,5,6]),pick(w,'victory',w?(g.sides[w].lp>=3000?[1,7,40,48,53]:[1,2,3,8,9]):[1,2,3,7,8,9,51,60])]
  }
  if(!g.summoning||g.events.some(e=>e.kind==='arrival'&&e.extra))for(const m of materials)m.length=0
  const timing=beats(g,prior,events)
  prior=g
  return {field,events,finale,tuning,timing}
 }
 function pass(race,now,quiet){
  const gap=race[0].meters-race[1].meters
  if(Math.abs(gap)<2)return
  const p=Number(gap<0)
  if(lead!==p){passPending=lead!=null;lead=p;leadSince=now;return}
  if(!passPending||now-leadSince<950)return
  if(now-leadSince>3300){passPending=false;return}
  if(!quiet||now-passTime<60000||Math.abs(gap)<5)return
  passPending=false;passTime=now
  const reply=lastPass===1
  lastPass=p
  return pick(p,'pass',p?[50,11,14,15,49,12,9,10]:[14,49,11,12,51,...(reply?[50]:[])])
 }
 return {plan,pass,summon}
}
