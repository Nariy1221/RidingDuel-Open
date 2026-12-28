import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
import WebSocket from 'ws'
import {testServer} from './test-server.mjs'

const {origin,port,close}=await testServer({pack:process.env.RD_PACK})
const seats=[]
async function until(check){
 const deadline=performance.now()+15000
 while(!check()){
  assert.ok(performance.now()<deadline,'timeout waiting for room')
  await delay(10)
 }
}
function connect(n,token){
 const ws=seats[n]=new WebSocket('ws://127.0.0.1:'+port,{headers:{origin}})
 ws.sendData=m=>ws.send(JSON.stringify(m))
 ws.on('open',()=>ws.sendData({type:'join',seat:n,token}))
 ws.states=[]
 ws.on('message',body=>{
  const m=JSON.parse(body)
  if(m.type==='welcome')ws.token=m.token
  if(!m.stage)return
  if(m.type==='state')ws.states.push(m)
  if(m.stage==='race'&&!ws.launch)ws.launch={m,at:performance.now()}
  ws.last=m
 })
 return ws
}
const input={type:'keys',manual:true,gas:true,brake:true,steer:-1}
async function interrupt(p,ms,both=false){
 const dropped=seats[p],stay=seats[1-p]
 for(const ws of seats)ws.sendData(input)
 await until(()=>stay.last.race.every(r=>r.brake))
 dropped.close()
 await until(()=>stay.last.online?.[p]===false)
 const left=stay.last.left
 assert.ok(left>0)
 stay.sendData(input)
 if(both){await delay(55);stay.close();await until(()=>stay.readyState===3)}
 await delay(ms)
 if(both){
  const one=connect(1-p,stay.token)
  await until(()=>one.last)
  assert.equal(one.last.left,left)
  one.sendData(input)
 }
 const t=performance.now()
 connect(p,dropped.token)
 await until(()=>seats.every(ws=>ws.states.some(m=>m.online.every(Boolean)&&m.stage==='count'&&m.left===left)))
 for(const ws of seats){
  const m=ws.states.at(-1)
  assert.equal(m.left,left)
  assert.ok(m.race.every(r=>!r.brake&&!r.inkGas&&!r.steer&&r.meters===0))
 }
 console.log('resumed seat',p,'remaining',left,'both offline',both)
 return {left,t}
}
try{
 connect(0);connect(1)
 await until(()=>seats.every(ws=>ws.last?.stage==='wait')&&seats.length===2)
 for(const ws of seats)ws.sendData({type:'ready',trackHash:ws.last.track.hash})
 await until(()=>seats.every(ws=>ws.last.stage==='count'))
 await interrupt(1,300)
 await until(()=>seats[0].last.left<=70)
 await interrupt(0,500,true)
 await until(()=>seats[0].last.left<=13)
 const {left,t}=await interrupt(1,900)
 await until(()=>seats.every(ws=>ws.launch))
 for(const ws of seats){
  const {m,at}=ws.launch
  assert.equal(m.left,0)
  assert.ok(at-t>=left*50-65&&at-t<left*50+500)
  assert.ok(m.race.every(r=>!r.brake&&!r.steer&&!r.inkGas))
  // At most one capped 150 ms tick of neutral acceleration.
  assert.ok(m.race.every(r=>r.speed<=48*.15+1e-6&&r.meters<=.15*r.speed/3.6+1e-6))
 }
 assert.deepEqual(seats[0].launch.m,seats[1].launch.m)
 seats[0].sendData({type:'keys',manual:true,gas:true,steer:1})
 await until(()=>seats[1].last.race[0].inkGas)
 console.log('PASS resumed launch, peer state, cleared keys and fresh steering')
}finally{
 for(const ws of seats)ws.terminate()
 await close()
}
