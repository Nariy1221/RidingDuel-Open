import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {mkdtemp,rm,readdir} from 'node:fs/promises'
import {musicHandler} from '../server/music.mjs'
import {setVolume,effectOutput,output} from '../client/duel-audio.js'

const dir=await mkdtemp(join(tmpdir(),'riding-music-'))
let opened
const handler=musicHandler(dir,path=>{opened=path})
const server=createServer((req,res)=>handler(req,res,req.url))
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url='http://127.0.0.1:'+server.address().port
function send(action,name='',body='ID3-test',origin=url){
 return fetch(url+'/music/'+action,{method:'POST',headers:{origin,'X-Local-Music':'1','X-Music-Name':encodeURIComponent(name)},body}).then(r=>r.status)
}
try{
 assert.equal(await send('open','','','http://invalid.test'),403)
 assert.equal(opened,undefined)
 assert.equal(await send('open'),204)
 assert.equal(opened,dir)
 assert.equal(await send('import','../bad.mp3'),400)
 assert.equal(await send('import','bad.mp3','not audio'),415)
 assert.equal(await send('import','测试 1.mp3'),201)
 assert.equal(await send('import','测试 1.mp3','ID3-second'),409)
 assert.deepEqual(await readdir(dir),['测试 1.mp3'])
 const [src]=await (await fetch(url+'/music.json')).json()
 assert.equal(await (await fetch(url+src)).text(),'ID3-test')
 const part=await fetch(url+src,{headers:{Range:'bytes=0-2'}})
 assert.equal(part.status,206)
 assert.equal(await part.text(),'ID3')
}finally{
 server.close()
 await rm(dir,{recursive:true,force:true})
}
const c={state:'running',currentTime:0,createGain(){return {context:c,gain:{setTargetAtTime(v){this.value=v}},connect(){}}}}
setVolume('speech',.3)
const voice=output(c),fx=effectOutput(c),road=effectOutput(c,'road')
setVolume('effect',.5)
setVolume('road',.7)
assert.deepEqual([voice,fx,road].map(g=>g.gain.value),[.3,.5,.7])
setVolume('speech',0)
assert.deepEqual([voice,fx,road].map(g=>g.gain.value),[0,.5,.7])
console.log('PASS music management, range playback, independent fallback gains')
