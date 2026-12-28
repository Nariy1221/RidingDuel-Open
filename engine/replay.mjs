import {createHash} from 'node:crypto'
import {rulesVersion,matchesRulesVersion,matchesRecording} from './rules-version.mjs'
import {Duel,stateHash} from './engine.mjs'
import {read} from './card-data.mjs'
export function verifyReplay(data){
 const legacy=data?.schema===1
 if(legacy?data.rulesVersion===rulesVersion||!matchesRulesVersion(data.rulesVersion):
    data?.schema!==2||!matchesRecording(data.rulesVersion))throw Error('复盘版本不匹配')
 const {first,world,seed,decks,steps,winner}=data
 const list=(v,n,valid)=>Array.isArray(v)&&v.length===n&&v.every(valid)
 const cards=(v,n)=>Array.isArray(v)&&v.length<=n&&v.every(id=>Number.isSafeInteger(id)&&read(id))
 if(![0,1].includes(first)||![1,2].includes(world)||
    !list(seed,4,x=>typeof x==='string'&&/^\d{1,20}$/.test(x)&&BigInt(x)<2n**64n)||
    !list(decks,2,d=>cards(d?.main,60)&&d.main.length>=40&&cards(d.extra,15))||
    !Array.isArray(steps)||steps.length>100000)throw Error('复盘数据异常')
 // Never mix language modes per step. An old recording must match one
 // complete series of its original hashes including the initial state.
 if(!legacy)return replay(false)
 try{return replay(false)}catch(error){
  if(!(error instanceof StateMismatch))throw error
  try{return replay(true)}catch(retry){
   if(retry instanceof StateMismatch&&retry.step<error.step)throw error
   throw retry
  }
 }
 function replay(bareNames){
  const d=new Duel(first,world,false,decks,{setup:data,bareNames})
  const digest=choice=>legacy?createHash('sha256').update(JSON.stringify([d.view(0),d.view(1)])).digest('hex'):stateHash(d,choice)
  try{
   if(digest()!==data.initial)throw new StateMismatch(0)
   for(const [i,s] of steps.entries()){
    if(!d.answer(s.seat,s.index))throw Error('第 '+(i+1)+' 步不符')
    if(digest([s.seat,s.index])!==s.state)throw new StateMismatch(i+1)
   }
   if((d.winner??null)!==winner)throw Error('胜负不符')
   return {steps:steps.length,winner}
  }finally{d.destroy()}
 }
}
class StateMismatch extends Error{
 constructor(step){super(step?'第 '+step+' 步不符':'初始状态不符');this.step=step}
}
