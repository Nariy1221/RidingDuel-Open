import {beats,turnDrawDelay,turnBoardMs} from '../racing/beats.mjs'
import {readVoices} from './voices.mjs'
// Pick once in the room, using public information only. Alternate takes share
// a memory per speaker and situation, not per browser or per card slot.
export function director(random=Math.random,sounds=[],config=readVoices(undefined,null,sounds)){
 const available=new Set(sounds)
 const card=(p,code)=>config.profiles[p].cards[code]??{}
 const lines=p=>config.profiles[p].events
 const present=k=>available.has(k)?k:undefined
 const last=new Map(),materials=[[],[]]
 let pendingTurn,prior,lastPass,passTime=-Infinity,reactionTime=-Infinity,lead,leadSince,passPending=false
 function pick(p,scene,options=lines(p)[scene]){
  if(!Array.isArray(options))return options
  const usable=options.filter(n=>available.has(n))
  if(usable.length)options=usable
  const key=p+scene
  const bag=options.filter(n=>n!==last.get(key))
  const pool=bag.length?bag:options
  const n=pool[Math.floor(random()*pool.length)]
  last.set(key,n)
  return n
 }
 function summon(p,c,special,extra){
  // Even the owner must not announce the name of a set monster.
  if(!(c.position&5))return pick(p,'set')
  const rule=card(p,c.code)
  return present(rule.shortSummon)||rule.Summon||
   (!sounds.length?rule.namedSummon:present(rule.namedSummon))||
   pick(p,extra?'extra':special?'special':'normal')
 }
 function monsterLine(rule,e){
  const zone=e.origin??e.zone,loc=({2:'Hand',4:'Field',16:'Grave',32:'Banished'})[zone]
  const key=kind=>rule['Effect'+kind]
  if(zone===4&&present(rule.shortField))return rule.shortField
  if(e.onSummon)return key('OnSummon')
  const material=zone===16&&Object.hasOwn(rule,'materialSlot')&&e.slot===rule.materialSlot
  return (material&&(key('MaterialShort')||key('Material')))||
   (loc&&e.slot!=null&&key(loc+e.slot+'For'))||
   (e.slot!=null&&key('Slot'+e.slot+'For'))||
   (loc&&key(loc))||key('')
 }
 function plan(g,target,now=performance.now(),prompt,loss){
  let tuning
  const field=[{},{}],events=[],arrivals={}
  // A slot can be reused before the chain ends. Read the first snapshot
  // that covers this event, even if the slot is empty in that snapshot.
  const arrivalCard=e=>{
   const at=g.events.indexOf(e)
   const snapshot=g.frames?.find(f=>f.at>=at)??g
   return snapshot.sides[e.p].field[e.i]
  }
  let finale=[]
  const orig=(p,i)=>prior?.sides[p].field[i]
  for(const [j,e] of g.events.entries()){
   const {p,i}=e
   if(e.kind==='draw'&&e.turnDraw!==false)events[j]=pick(p,'draw')
   if(e.kind==='phase'&&e.phase===8)events[j]=pick(p,'battle')
   if(e.kind==='phase'&&e.phase===512){
    const lp=g.sides[p].lp
    events[j]=pick(p,lp>0&&lp<=1000&&lines(p).endDanger?'endDanger':'end')
   }
   if(e.kind==='declare'&&!e.redirect){
    const code=orig(p,i)?.code??g.sides[p].field[i]?.code
    const rule=card(p,code)
    events[j]=rule.Attack||rule.namedAttack||pick(p,'attack')
   }
   if(e.kind==='strike'&&e.j>=0&&!g.events.some(x=>x.kind==='damage'||x.kind==='leave')&&lines(p).strike)events[j]=pick(p,'strike')
   if(e.kind==='chain'){
    const zone=e.origin??e.zone,rule=card(p,e.code)
    const monster=e.monster&&monsterLine(rule,e)
    if(monster)events[j]=monster
    else if(!e.monster&&zone===16){
     events[j]=rule.GraveEffect
    }else if(zone===8&&i<10){
     const trap=e.trap,kind=trap?'Trap':'Spell',before=orig(p,i)
     const continuing=before?.code===e.code&&(before.position&5)
     const clip=rule[kind+(continuing?'Effect':'')]
     events[j]=clip||pick(p,trap?'trap':'magic')
    }else if(rule.outsideEndSlot0&&e.activationPhase!==512&&e.descriptionSlot===0)events[j]=rule.outsideEndSlot0
    else if(e.zone===16&&rule.fallbackGrave)events[j]=rule.fallbackGrave
    else if(rule.fallbackEffect)events[j]=rule.fallbackEffect
    else if(e.monster&&!e.onSummon)events[j]=pick(p,'monster')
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
    const scene=hit?(danger(hit)?'danger':'hit'):reaction.kind==='block'?'block':'destroy'
    events[g.events.indexOf(reaction)]=pick(p,'reaction',lines(p)[scene])
    reactionTime=now
   }
  }
  for(const p of [0,1]){
   // Commit the prelude once, after the engine has accepted the materials.
   if(g.events.some(e=>e.kind==='leave'&&e.why==='material'&&e.p===p)){
    const id=g.events.find(e=>e.kind==='arrival'&&e.extra&&e.p===p)
    const c=id&&arrivalCard(id)
    const code=id?(c?.position&5?c.code:0):g.summoning?target:0
    const used=materials[p]
    const rule=card(p,code),support=lines(p).support
    if(rule.Tune&&(rule.Summon||rule.allowTune))tuning=rule.Tune
    else if(present(rule.shortTune))tuning=rule.shortTune
    else if(rule.comboTune&&rule.materials?.length===used.length&&rule.materials.every(n=>used.includes(n)))tuning=rule.comboTune
    else if(rule.fallbackTune)tuning=pick(p,'pre'+code,rule.fallbackTune)
    else if(code&&used.length>=2&&used.every(Boolean)&&[support].flat().every(present))tuning=pick(p,'support')
   }
   const arrival=g.events.filter(e=>e.kind==='arrival'&&e.p===p)
   for(const e of arrival){
    const at=g.events.indexOf(e)
    const c=arrivalCard(e)
    if(!c||e.i>=5&&(c.position&5))continue
    if(e.extra&&(c.position&5)&&!card(p,c.code).quietArrival&&!tuning&&lines(1-p).opponentExtra&&!events.some(Boolean))
     events[at]=pick(1-p,'opponentExtra')
    const cue=summon(p,c,e.special,e.extra)
    field[p][e.i]=cue
    if(g.frames?.length&&cue)arrivals[at]=cue
   }
  }
  if(g.winner===0||g.winner===1){
   const w=g.winner
   const win=lines(w)
   finale=[pick(1-w,'loss'),pick(w,'victory',g.sides[w].lp>=3000&&win.victoryHigh||win.victory)].filter(Boolean)
  }
  if(!g.summoning||g.events.some(e=>e.kind==='arrival'&&e.extra))for(const m of materials)m.length=0
  const timing=beats(g,prior,events,config.chainMs)
  // A turn may span several responses, including automatic passes with no events.
  // Hold only the public hand-off until the first safe action window.
  const draw=g.events.at(-1)
  let turnBoard,damageBoard
  const publicStats=state=>state.sides.map(({lp,sp})=>({lp,sp}))
  if(loss&&g.world===1&&g.winner==null&&g.turn===prior?.turn&&g.active===prior.active&&
     (prompt==='SELECT_BATTLECMD'||prompt==='SELECT_IDLECMD')&&!g.links?.length&&
     g.events.filter(e=>e.kind==='damage').length===1&&!g.events.some(e=>e.kind==='draw'||e.kind==='arrival')){
   const {owner,before,after}=loss,hit=g.events.find(e=>e.kind==='damage')
   const was=prior.sides[owner],side=g.sides[owner]
   if(hit.p===owner&&side.lp>0&&was.lp-side.lp===hit.n&&was.sp===before&&side.sp===after&&
      before>after&&before-after===Math.min(before,Math.floor(hit.n/1000))&&
      prior.sides[1-owner].sp===g.sides[1-owner].sp&&prior.sides[1-owner].lp===g.sides[1-owner].lp){
    const from=publicStats(g)
    from[owner].sp=before
    damageBoard={from,to:publicStats(g),previous:g.active,damage:true}
   }
  }
  if(g.turn!==prior?.turn){
   pendingTurn=prior?.turn>0&&prior.turn+1===g.turn?
    {previous:prior.active,from:publicStats(prior)}:null
  }
  if(g.winner!=null||g.phase>=256)pendingTurn=null
  if(pendingTurn&&g.actor===g.active&&!g.links?.length&&
     (g.phase===4&&prompt==='SELECT_IDLECMD'||g.phase===8&&prompt==='SELECT_BATTLECMD')){
   const cue=present(pick(g.active,'turnStart'))
   const lead=cue?600:0
   const direct=prior.turn!==g.turn&&!g.frames?.length&&draw?.kind==='draw'&&
    draw.turnDraw===true&&draw.p===g.active&&
    g.events.slice(0,-1).every(e=>e.kind==='phase'&&e.phase===512)
   const to=publicStats(g)
   const {previous,from}=pendingTurn
   pendingTurn=null
   if(direct){
    turnBoard={from,to,previous,cue,lead}
    timing[timing.length-1]+=lead+turnDrawDelay
   }else{
    // A resolved effect may have changed LP or spent counters. Don't undo it.
    const start=to.map(({lp,sp},p)=>({lp,sp:sp===from[p].sp+1?from[p].sp:sp}))
    turnBoard={from:start,to,previous,cue,lead,afterMs:lead+turnBoardMs}
    damageBoard=undefined
   }
  }
  prior=g
  return {field,events,finale,tuning,timing,...(turnBoard?{turnBoard}:{}),...(damageBoard?{damageBoard}:{}),...(g.frames?.length?{arrivals}:{})}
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
  const reply=lastPass===1-p
  lastPass=p
  return pick(p,'pass',reply&&lines(p).passReply||lines(p).pass)
 }
 return {plan,pass,summon}
}
