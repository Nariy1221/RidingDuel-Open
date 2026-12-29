import {sprintTick} from '../racing/sprint.mjs'
import {resolveTrackSpec} from '../racing/track-physics.mjs'
import {recordedRide} from '../client/recorded-ride.mjs'
import {movies} from '../server/movies.mjs'
import {movieScene} from '../client/movie-scene.mjs'
import {mkdtemp,writeFile,rm,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:http'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const dir=await mkdtemp(join(tmpdir(),'rd-movie-'))
let opened
const m=movies(dir,async p=>{opened=p})
const s=createServer((req,res)=>m.api(req,res,req.url,s.address().port))
s.listen(0,'127.0.0.1')
await once(s,'listening')
const origin='http://127.0.0.1:'+s.address().port
const api=(path='',method='GET',from=origin)=>fetch(origin+'/api/replays'+path,{method,headers:{Origin:from,'X-Local-Replay':'1'}})
const list=async()=> (await (await api()).json()).list
try{
 assert.equal((await fetch(origin+'/api/replays')).status,403)
 assert.equal((await api('/invalid/1')).status,400)
 const options={track:{id:'classic',name:'赛道'},names:['甲','乙'],world:2,cpu:1,first:0,version:'1'}
 const session=m.begin(options)
 const race=[{speed:120,meters:5},{speed:130,meters:6}]
 let end=false
 const d={view:p=>({active:0,phase:4,turn:end?2:1,winner:end?0:null,prompt:{secret:true},sides:[0,1].map(i=>({lp:4000,sp:0,field:end&&i===1?[]:[{code:10+i,position:1},{code:888,position:8}],hand:i===p?[101+i]:[]}))})}
 session.append(d,5,'duel',race,[],{})
 session.append(d,5,'duel',race,[],{})
 assert.deepEqual(await list(),[])
 end=true
 session.append(d,6,'end',race,[{kind:'strike',p:0,i:0,j:0}],{timing:[2100]})
 session.append(d,7,'end',race,[],{})
 for(let n=0;n<100&&!(await list()).length;n++)await new Promise(r=>setTimeout(r,20))
 const results=await list()
 assert.equal(results.length,1)
 assert.equal(results[0].steps,2)
 assert.equal(results[0].winner,0)
 const path='/'+session.id
 for(const seat of [0,1]){
  const data=await (await api(path+'/'+seat)).json()
  assert.equal(data.frames[1].game.prompt,undefined)
  assert.deepEqual(data.frames[0].game.sides[1-seat].hand,[])
  assert.deepEqual(data.frames[0].game.sides[seat].hand,[101+seat])
  const first=data.history.slice(0,data.frames[0].historyEnd)
  assert.equal(first[0].text,'回合开始')
  assert.ok(first.some(r=>r.text==='盖放一只怪兽'))
  assert.ok(first.every(r=>r.turn===1&&r.code!==888))
  assert.equal(data.history.at(-1).text,'决斗胜利')
  assert.equal(data.frames[1].historyEnd,data.history.length)
  const scene=movieScene(data,seat,1)
  assert.equal(scene.action,'attack')
  assert.equal(scene.slots[scene.target],11)
  assert.equal(scene.slots.includes(888),false)
 }
 assert.equal((await api(path,'DELETE','https://example.invalid')).status,403)
 assert.equal((await api(path,'DELETE')).status,200)
 assert.deepEqual(await list(),[])
 assert.equal((await api(path+'/0')).status,404)
 await writeFile(join(dir,session.id+'.rdmovie'),'bad')
 assert.equal((await list())[0].broken,true)
 assert.equal((await api(path,'DELETE')).status,200)
 assert.deepEqual(await readdir(dir),[])
 let tick=0
 const timed=m.begin({...options,countdown:140,now:()=>tick})
 const bikes=race.map((r,i)=>({...r,x:i-1}))
 tick=2;timed.sample(bikes)
 tick=7000;timed.launch();timed.sample(bikes)
 tick=7010;timed.pause();tick+=8000;timed.resume()
 timed.cue(0,{key:'start',duration:300,n:1,delay:0},['start'])
 tick+=40;timed.cue(0,{end:true,n:1},[])
 timed.gate(1,.5,.05,bikes.map(r=>({...r,meters:r.meters+2})))
 tick+=100;timed.append(d,8,'end',bikes,[],{})
 for(let n=0;n<100&&!(await list()).length;n++)await new Promise(r=>setTimeout(r,20))
 const saved=await (await api('/'+timed.id+'/0')).json()
 assert.deepEqual(saved.frames.map(f=>f.at),[0,7000,7000,7150])
 assert.deepEqual(saved.frames.map(f=>f.historyEnd),[0,0,0,saved.history.length])
 assert.equal(saved.history.filter(r=>r.text==='决斗胜利').length,1)
 assert.equal(saved.meta.first,1)
 assert.equal(saved.meta.crossing,7025)
 assert.deepEqual(saved.voices,[[7010,'start',40,0]])
 assert.throws(()=>movieScene(saved,0,1),/抢先/)
 for(const p of [0,1]){
  const ride=recordedRide(saved.path,p)
  assert.equal(ride.read(7050).meters,7+p)
  assert.equal(ride.read(7025).meters,6+p)
  assert.equal(ride.read(0).other.x,-p||0)
 }
 // Paused countdown, then a same-tick overtake beyond the line.
 tick=0
 const start=m.begin({...options,cpu:-1,countdown:3400,now:()=>tick})
 const pair=[{x:-2.4,meters:200.32967350936605,speed:192.49999999999932},
             {x:2.4,meters:200.25020254419974,speed:208.5687178437281}]
 for(const bike of pair)Object.assign(bike,{enemyMeters:0,enemySpeed:0})
 start.sample(pair)
 tick=1200;start.pause();tick+=7500;start.resume()
 tick+=2200;start.launch();start.sample(pair)
 const result=sprintTick(pair,[{gas:true},{brake:true}],.15,resolveTrackSpec('classic'),-1,()=>assert.fail())
 tick+=150
 start.gate(result.first,result.fraction,.15,pair,result.atGate)
 start.append(d,9,'end',pair,[],{})
 for(let n=0;n<100&&!(await list()).some(v=>v.id===start.id);n++)await new Promise(r=>setTimeout(r,20))
 for(const seat of [0,1]){
  const replay=await (await api('/'+start.id+'/'+seat)).json()
  assert.equal(replay.meta.launch,3400)
  assert.equal(replay.meta.crossing,3502)
  assert.equal(replay.meta.first,1)
  const gate=replay.path.find(row=>row[0]===3502)
  assert.equal(gate[2][0],206)
  assert.ok(gate[1][0]<206)
 }
 const prefs=async()=> (await api('/settings')).json()
 const change=async(action,state,confirm=false)=>fetch(origin+'/api/replays/settings/'+action,{method:'POST',
  headers:{Origin:origin,'X-Local-Replay':'1','If-Match':state.revision,'X-Confirm-Delete':confirm?'yes':'no'}})
 let st=await prefs()
 assert.equal(st.enabled,true);assert.equal(st.keep,0)
 assert.equal((await api('/settings/clear','POST','https://example.invalid')).status,403)
 assert.equal((await change('folder',st)).status,200);assert.equal(opened,dir)
 assert.equal((await change('2',st)).status,400)
 assert.equal((await change('off',st)).status,200)
 assert.equal(m.begin(options),null)
 assert.equal(movies(dir).begin(options),null)
 assert.equal((await api('/'+start.id+'/0')).status,200)
 assert.equal((await change('clear',st,true)).status,409)
 for(const choice of ['on','50','30','0'])assert.equal((await change(choice,await prefs())).status,200)
 const spare=join(dir,'keep.txt')
 await writeFile(spare,'unchanged')
 for(let i=0;i<12;i++){
  const id='10000000-0000-0000-0000-'+String(i).padStart(12,'0')
  await writeFile(join(dir,id+'.rdmovie'),JSON.stringify({id,schema:2,ended:i+1})+'\n')
 }
 st=await prefs()
 assert.equal((await change('10',st)).status,400)
 assert.equal((await change('10',st,true)).status,200)
 assert.equal((await list()).length,10)
 const fresh=m.begin(options)
 fresh.append(d,10,'end',race,[],{})
 for(let i=0;i<100&&!(await list()).some(v=>v.id===fresh.id);i++)await new Promise(r=>setTimeout(r,20))
 const retained=await list()
 assert.equal(retained.length,10)
 assert(retained.some(v=>v.id===fresh.id)&&retained.some(v=>v.id===start.id))
 assert(!retained.some(v=>v.ended<=4))
 st=await prefs()
 assert.equal((await change('clear',st)).status,400)
 assert.equal((await change('clear',st,true)).status,200)
 assert.deepEqual(await list(),[])
 assert.deepEqual((await readdir(dir)).sort(),['keep.txt','recording.json'])
 assert.equal((await prefs()).keep,10)
 console.log('PASS persistent recording switch, read while off, folder, retention and confirmed deletion')
 console.log('PASS recording lifecycle, privacy, same-origin deletion, seek board and corrupt archive')
}finally{s.close();await rm(dir,{recursive:true,force:true})}
