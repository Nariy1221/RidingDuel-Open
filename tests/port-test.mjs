import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import WebSocket from 'ws'

test('occupied loopback port: preserve original server, announce and join the new room',{timeout:20000},async t=>{
 const existing=createServer((req,res)=>res.end('original'))
 existing.listen(0,'127.0.0.1')
 await once(existing,'listening')
 t.after(()=>existing.close())
 const port=existing.address().port,original='http://127.0.0.1:'+port
 const game=spawn(process.execPath,['--no-warnings','../server/server.mjs'],{
  env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit']
 })
 t.after(()=>game.kill())
 const lines=[]
 for await(const line of createInterface({input:game.stdout})){
  lines.push(line)
  if(line.startsWith('本机双人'))break
 }
 const links=lines.filter(line=>line.includes('http://127.0.0.1:')).map(line=>line.split(/\s+/).at(-1))
 assert.equal(links.length,2,lines.join('\n'))
 const origin=new URL(links[1]).origin
 assert.notEqual(origin,original)
 assert.deepEqual(links,[origin+'/play?seat=0&solo',origin+'/'])
 assert.equal(await (await fetch(original)).text(),'original')
 for(const url of links)assert.equal((await fetch(url)).status,200)
 for(const suffix of ['/?cpu=1','/']){
  const socket=new WebSocket(origin.replace('http:','ws:')+suffix,{origin})
  t.after(()=>socket.terminate())
  await once(socket,'open')
  const welcome=once(socket,'message')
  socket.send(JSON.stringify({type:'join',seat:0}))
  assert.equal(JSON.parse((await welcome)[0]).type,'welcome')
  socket.close()
 }
 const wrong=new WebSocket(origin.replace('http:','ws:'),{origin:original})
 t.after(()=>wrong.terminate())
 await assert.rejects(once(wrong,'open'),/401/)
})
