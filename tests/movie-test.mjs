import {movies} from '../server/movies.mjs'
import {movieScene} from '../client/movie-scene.mjs'
import {mkdtemp,writeFile,rm,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:http'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const dir=await mkdtemp(join(tmpdir(),'rd-movie-'))
const m=movies(dir)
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
 const d={view:p=>({turn:end?2:1,winner:end?0:null,prompt:{secret:true},sides:[0,1].map(i=>({field:end&&i===1?[]:[{code:10+i,position:1},{code:888,position:8}],hand:i===p?[101+i]:[]}))})}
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
 console.log('PASS recording lifecycle, privacy, same-origin deletion, seek board and corrupt archive')
}finally{s.close();await rm(dir,{recursive:true,force:true})}
