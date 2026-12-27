import {matchesRulesVersion} from './rules-version.mjs'
import {Duel,stateHash} from './engine.mjs'
import {read} from './card-data.mjs'
export function verifyReplay(data){
 if(data?.schema!==1||!matchesRulesVersion(data.rulesVersion))throw Error('复盘版本不匹配')
 const {first,world,seed,decks,steps,winner}=data
 const list=(v,n,valid)=>Array.isArray(v)&&v.length===n&&v.every(valid)
 const cards=(v,n)=>Array.isArray(v)&&v.length<=n&&v.every(id=>Number.isSafeInteger(id)&&read(id))
 if(![0,1].includes(first)||![1,2].includes(world)||
    !list(seed,4,x=>typeof x==='string'&&/^\d{1,20}$/.test(x)&&BigInt(x)<2n**64n)||
    !list(decks,2,d=>cards(d?.main,60)&&d.main.length>=40&&cards(d.extra,15))||
    !Array.isArray(steps)||steps.length>100000)throw Error('复盘数据异常')
 const d=new Duel(first,world,false,decks,{setup:data})
 try{
  if(stateHash(d)!==data.initial)throw Error('初始状态不符')
  for(const [i,s] of steps.entries()){
   if(!d.answer(s.seat,s.index)||stateHash(d)!==s.state)throw Error('第 '+(i+1)+' 步不符')
  }
  if((d.winner??null)!==winner)throw Error('胜负不符')
  return {steps:steps.length,winner}
 }finally{d.destroy()}
}
