import {testServer} from './test-server.mjs'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
import {script} from './path.mjs'
const matches=(r,label)=>typeof label==='string'?r.label.includes(label):Object.entries(label).every(([key,value])=>r[key]===value)
import {Duel} from '../engine/engine.mjs'
import {verifyReplay} from '../engine/replay.mjs'
import {mkdtempSync,readdirSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join as pathJoin} from 'node:path'
const replayDir=mkdtempSync(pathJoin(tmpdir(),'rd-replay-'))
const movieDir=pathJoin(replayDir,'movies')
const {port,origin,close}=await testServer({fixture:true,replayDir,movieDir,pack:process.env.RD_TEST_PACK}).catch(error=>{
 rmSync(replayDir,{recursive:true,force:true})
 throw error
})
import WebSocket from 'ws'
const peers=[],messages=[],tokens=[],shared=[new Map(),new Map()]
const send=(p,type,body={})=>peers[p].send(JSON.stringify({type,...body}))
async function until(fn){
 for(let i=0;i<1700;i++){if(fn())return;await sleep(15)}
 throw Error('timeout '+fn+' '+messages.map(m=>m?.stage+' '+m?.seq))
}
function join(p){
 const ws=peers[p]=new WebSocket('ws://127.0.0.1:'+port,{origin})
 ws.on('open',()=>send(p,'join',{seat:p,token:tokens[p]}))
 ws.on('message',data=>{
  const m=JSON.parse(data)
  if(m.type==='welcome')tokens[p]=m.token
  if(m.type==='state')messages[p]=m
  if(m.type==='pace')shared[p].set(m.race[0].meters,m)
 })
}
try{
 join(0);join(1)
 await until(()=>messages[0]?.online[1]&&messages[1]?.online[0])
 for(const p of [0,1])send(p,'ready',messages[p].track.revision==null?{}:{trackHash:messages[p].track.hash})
 send(0,'keys',{gas:true})
 await until(()=>messages.every(m=>m.stage==='duel'))
 assert.equal(messages[0].game.first,0)
 send(1,'keys',{manual:true,gas:true})
 await until(()=>Array.from(shared[0].values()).some(m=>m.leader===1&&shared[1].has(m.race[0].meters)))
 const passes=[...shared[0]].filter(([meters,m])=>m.leader===1&&shared[1].has(meters))
 for(const [meters,m] of passes){
  assert.deepEqual(m,shared[1].get(meters))
  assert(m.race[1].meters>m.race[0].meters)
 }
 assert.equal(messages[0].game.first,0)
 console.log('PASS both seats receive identical pass without changing first turn')
 // Simulate an answer in flight while the opposing seat is offline.
 const {seq:before,game:{actor}}=messages[0]
 const prompt=messages[actor].game.prompt
 peers[1-actor].close()
 await until(()=>!messages[actor].online[1-actor])
 send(actor,'answer',{seq:before,index:0})
 await new Promise(resolve=>{peers[actor].once('pong',resolve);peers[actor].ping()})
 join(1-actor)
 await until(()=>messages.every(m=>m.online.every(Boolean)))
 assert.equal(messages[actor].seq,before)
 assert.deepEqual(messages[actor].game.prompt,prompt)
 console.log('PASS offline answer ignored, same prompt restored')
 send(actor,'answer',{seq:before,index:-1,id:101})
 await until(()=>messages[actor].reply?.id===101)
 assert.equal(messages[actor].reply.status,'rejected')
 assert.equal(messages[actor].seq,before)
 send(actor,'answerCheck',{seq:before,id:102})
 await until(()=>messages[actor].reply?.id===102)
 assert.equal(messages[actor].reply.status,'unconfirmed')
 assert.equal(messages[1-actor].reply,undefined)
 console.log('PASS invalid answer and timeout query leave original prompt intact')
 const events=[],movesBySeat=[new Map(),new Map()]
 for(const label of [...script.slice(0,-2),'不发动','结束回合',...Array(2).fill(['发动 红莲','结束回合','战斗阶段','攻击 红莲','不发动','结束回合']).flat().slice(0,-1)]){
  const {seq,game:{actor:p}}=messages[0]
  const {game:g}=messages[p]
  assert.equal(messages[1-p].game.prompt,undefined)
  assert.deepEqual(g.sides[1-p].hand,[])
  assert.deepEqual(g.sides[1-p].extra,[])
  const index=g.prompt.rows.findIndex(r=>matches(r,label))
  assert(index>=0,JSON.stringify([label,g.prompt.rows.map(r=>r.label)]))
  if(label.enemy){
   assert.equal(g.sides[0].field[5].code,0)
   assert(g.history.some(r=>r.p===0&&r.text.includes('盖放一张魔陷')))
   assert(!JSON.stringify(g.history).includes('攻击无力化'))
   peers[1].close()
   await until(()=>!messages[0].online[1])
   join(1);await until(()=>messages[0].online[1]&&messages[1].seq===seq&&peers[1].readyState===1)
   assert.equal(messages[1].game.sides[0].field[5].code,0)
  }
  send(1-p,'answer',{seq,index});send(p,'answer',{seq:seq-1,index})
  send(p,'answer',{seq,index,id:seq});send(p,'answer',{seq,index})
  await until(()=>messages.every(m=>m.seq===seq+1))
  assert.deepEqual(messages[p].reply,{id:seq,status:'accepted'})
  assert.equal(messages[1-p].reply,undefined)
  const a=messages[0].game,b=messages[1].game
  for(const seat of [0,1]){
   const moves=messages[seat].game.handMoves
   if(moves)movesBySeat[seat].set(messages[seat].seq,moves)
   for(const m of moves||[]){
    if(m.p===seat)assert.ok(m.hand)
    else{
     assert.equal(m.hand,undefined)
     for(const item of m.items){
      assert.equal(item.index,undefined)
      if(!item.public)assert.equal(item.code,undefined)
     }
    }
   }
  }
  assert.deepEqual(a.events,b.events)
  assert.deepEqual(a.lines,b.lines)
  assert.deepEqual(a.history,b.history)
  assert.deepEqual(a.sides.map(x=>x.lp),b.sides.map(x=>x.lp))
  events.push(...a.events)
 }
 assert.equal(messages[0].stage,'end')
 assert.equal(messages[0].game.winner,1)
 let record
 await until(()=>{
  const files=readdirSync(replayDir).filter(f=>f!=='movies')
  if(!files.length)return false
  assert.equal(files.length,1)
  try{record=JSON.parse(readFileSync(pathJoin(replayDir,files[0]),'utf8'))}catch{return false}
  return true
 })
 assert.equal(verifyReplay(record).winner,1)
 console.log('PASS private server recording and offline replay')
 const id=messages[0].movieId
 assert.ok(id)
 await until(()=>readdirSync(replayDir).includes('movies')&&readdirSync(movieDir).includes(id+'.rdmovie'))
 for(const seat of [0,1]){
  const res=await fetch(origin+'/api/replays/'+id+'/'+seat,{headers:{'X-Local-Replay':'1'}})
  assert.equal(res.status,200)
  const film=await res.json()
  assert.equal(film.meta.schema,2)
  assert.ok(movesBySeat[seat].size)
  for(const [seq,moves] of movesBySeat[seat]){
   assert.deepEqual(film.frames.find(f=>f.seq===seq)?.game.handMoves,moves)
  }
  assert.equal(film.meta.first,0)
  assert.ok(film.meta.launch<film.meta.crossing)
  assert.deepEqual(film.history,messages[seat].game.history)
  assert.equal(film.frames.at(-1).historyEnd,film.history.length)
  assert.ok(film.path.length>1&&film.path.every(([t],i)=>!i||t>film.path[i-1][0]))
 }
 console.log('PASS both recorded perspectives match the live journal and race timeline')

 for(const phase of [8,512])assert(events.some(e=>e.kind==='phase'&&e.phase===phase))
 assert.deepEqual(events.filter(e=>e.kind==='damage').map(e=>e.n),[500,3000,3000])
 assert.equal(messages[0].game.sides[0].lp,0)
 assert.deepEqual(messages[0].game.history.filter(r=>r.p===0&&r.text.startsWith('LP')).map(r=>r.text.split('　')[1]),['4000 → 3500','3500 → 500','500 → 0'])
 send(0,'reset');send(1,'reset');await until(()=>messages.every(m=>m.stage==='wait'))
 console.log('PASS WebSocket race, two synchros, secret set, reconnect, decline, destruction, direct damage, win, rematch')
 const d=new Duel(0,1,true)
 let blocked=false
 for(const label of script){
  const i=d.prompt.rows.findIndex(r=>matches(r,label))
  assert(d.answer(d.actor,i),label)
  if(d.events.some(e=>e.kind==='block'))blocked=true
 }
 assert(blocked);assert.deepEqual(d.view(1).sides.map(x=>x.lp),[4000,4000]);d.destroy()
 const j=new Duel(1,2,true)
 assert.equal(j.actor,1);assert.equal(j.view(1).sides[1].hand[1],97021916)
 for(let i=0;i<14;){
  const q=j.prompt
  const index=q.rows.findIndex(r=>r.label==='结束回合')
  if(index>=0){assert(!q.rows.some(r=>r.label.includes('10 点')));j.answer(j.actor,index);i++}
  else j.answer(j.actor,q.multi?[0]:0)
 }
 assert.deepEqual(j.sp,[12,12]);j.destroy()
 console.log('PASS World I trap, Jack first, World II permanent fields excluded, cap')
}finally{
 peers.forEach(w=>w.close());await close()
 rmSync(replayDir,{recursive:true,force:true})
}
