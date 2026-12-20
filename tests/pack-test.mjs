import {actorFiles} from '../server/actor-files.mjs'
import {openPack,loadPack} from '../server/pack.mjs'
import {cardFiles} from '../server/pictures.mjs'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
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
 console.log('Partial pack, name validation, allowlist and fallback passed')
}finally{rmSync(root,{recursive:true,force:true})}
