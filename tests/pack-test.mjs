import {spawnSync} from 'node:child_process'
import {actorFiles,readProfiles,profileReporter} from '../server/actor-files.mjs'
import {openPack,loadPack} from '../server/pack.mjs'
import {cardFiles} from '../server/pictures.mjs'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync,copyFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

const root=mkdtempSync(join(tmpdir(),'rd-pack-'))
try{
 assert.throws(()=>openPack(root),/未找到/)
 for(const d of ['local/assets','local/pics','sprint'])mkdirSync(join(root,d),{recursive:true})
 const put=(path,data='')=>writeFileSync(join(root,path),data)
 put('local/pics/123.jpg')
 put('local/assets/start1.wav')
 put('local/assets/private.json')
 put('local/assets/actor42.json.gz')
 put('local/assets/actor42.js')
 assert.deepEqual([...actorFiles(root).keys()],[42])
 assert.equal(actorFiles().size,0)
 put('local/assets/test.js')
 put('pack.json',JSON.stringify({names:['甲','乙']}))
 const p=openPack(root)
 assert.equal(p.files.size,2)
 assert.deepEqual(p.names,['甲','乙'])
 assert.deepEqual(p.sounds,['start1'])
 assert.equal(cardFiles({123:{}},p.files).files.get('/pics/123.jpg'),join(root,'local/pics/123.jpg'))
 mkdirSync(join(root,'local/speed-art'))
 put('local/speed-art/123.webp')
 put('local/speed-art/123.png')
 put('local/speed-art/456.png')
 put('local/speed-art/456.js')
 const speed=openPack(root)
 assert.equal(speed.files.size,5)
 const images=cardFiles({123:{speed:true},456:{speed:true}},speed.files)
 assert.deepEqual(images.sources[123].map(s=>s.split('?')[0]),['/speed-art/123.webp','/pics/123.jpg','/speed-art/123.png'])
 assert.equal(images.files.get('/speed-art/456.png'),join(root,'local/speed-art/456.png'))
 assert.ok(cardFiles({123:{}},speed.files).sources[123][0].startsWith('/pics/123.jpg?'))
 assert.ok(cardFiles({123:{world:true}},speed.files).sources[123][0].startsWith('/speed-art/123.webp?'))
 put('pack.json','{"names":["<x>","乙"]}')
 assert.throws(()=>openPack(root),/队名/)
 assert.deepEqual(loadPack(root).skipped,['pack'])
 put('pack.json','{}')
 put('sprint/riders.json','[{}]')
 put('sprint/monsters.json','[')
 put('sprint/portraits.json','{"bad":true}')
 put('sprint/tiles.json','{}')
 const partial=openPack(root)
 assert.deepEqual(partial.skipped,['riders','monsters','tiles','portraits'])
 assert.equal(partial.embeddedCount,0)
 assert.deepEqual(partial.sounds,['start1'])
 put('sprint/rider-joints.json','[]')
 assert(openPack(root).skipped.includes('riders'))
 assert.equal(openPack().files.size,0)
 const warnings=[]
 put('local/assets/actor-profiles.json',JSON.stringify({version:1,cards:{42:{attack:'invalid'},123:{}}}))
 readProfiles(root,new Set([42]),(...args)=>warnings.push(args))
 assert.deepEqual(warnings.map(args=>args.slice(1,3)),[['42','配置未通过校验'],['123','未找到可用模型 123']])
 const rendered=[]
 const reporter=profileReporter({42:{name:'卡甲'}},(...args)=>rendered.push(args))
 for(const w of [...warnings,...warnings])reporter.warn(...w)
 reporter.flush()
 assert.equal(rendered.length,1)
 assert.deepEqual(rendered[0][2].details.map(line=>line.replace(/\s+/g,' ').trim()),
  ['配置校验失败（1）','42 卡甲','未找到模型（1）','123 卡名未知'])
 assert.equal(rendered[0][2].raw.length,4)
 // Run against a temporary copy so no test warnings leak into a player's logs.
 mkdirSync(join(root,'server'))
 copyFileSync(new URL('../server/diagnostics.mjs',import.meta.url),join(root,'server/diagnostics.mjs'))
 const run=spawnSync(process.execPath,['--input-type=module','-e',`
  import {report} from './server/diagnostics.mjs'
  report('配置缺失','不影响决斗',{raw:Array.from({length:10},(_,i)=>'card '+i)})
  report('读取失败','可重试',{raw:[new Error('EACCES')]})
 `],{cwd:root,env:{...process.env,RD_RUN_ID:'123'},encoding:'utf8',windowsHide:true})
 assert.equal(run.status,0,run.stderr)
 const log=readFileSync(join(root,'logs/start-123.log'),'utf8')
 for(const output of [log,run.stderr]){
  assert.match(output,/【问题】配置缺失\s+【影响】不影响决斗/)
 }
 assert.doesNotMatch(run.stderr,/原始报错|card \d|Error: EACCES/)
 assert.equal(log.match(/card \d/g).length,10)
 assert.match(log,/Error: EACCES/)
 assert.match(log,/at file:/)
 console.log('Partial pack, name validation, allowlist and fallback passed')
}finally{rmSync(root,{recursive:true,force:true})}
