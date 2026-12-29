import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const root=new URL('../',import.meta.url)
// Keep suites isolated: renderer fixtures can install their own DOM and clocks.
const suites=[
 'entry-particles',
 'material-stability','dial-stability','terrain-stability','flight-stability',
 'escort','choreography','dial-layout','shot-cue','remote-combat','remote-lens','stability-route'
].map(name=>'tests/'+name+'-test.mjs')
const missing=suites.filter(file=>!statSync(new URL(file,root),{throwIfNoEntry:false})?.isFile())
assert.equal(missing.length,0,'缺少必需的稳定性回归文件 '+missing.join(', '))
for(const file of suites){
 console.log('RUN',file)
 const result=spawnSync(process.execPath,['--no-warnings',file],{
  cwd:fileURLToPath(root),stdio:'inherit',windowsHide:true
 })
 if(result.error)throw result.error
 assert.equal(result.status,0,file+' 运行失败 '+(result.signal??result.status))
}
console.log('PASS stability suites:',suites.length)
