import {openPack} from '../server/pack.mjs'
import {worldRule} from '../client/loadout.js'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

const root=mkdtempSync(join(tmpdir(),'rd-lobby-'))
try{
 const put=path=>writeFileSync(join(root,path),'')
 for(const dir of ['local/lobby','local/speed-art'])mkdirSync(join(root,dir),{recursive:true})
 for(const name of ['Stage06rev.jpg','GrandPrix.jpg','rider1.webp','unknown.png','rider0.svg'])put('local/lobby/'+name)
 put('local/speed-art/511600373.webp')
 put('local/speed-art/511600373.js')
 const media=openPack(root).files
 assert.deepEqual([...media.keys()].sort(),
  ['lobby/GrandPrix.jpg','lobby/Stage06rev.jpg','lobby/rider1.webp','speed-art/511600373.webp'])
}finally{rmSync(root,{recursive:true,force:true})}

for(const rule of ['每次盖放或发动非高速魔法卡，操作者受到2000点伤害','仅发动非高速魔法卡时受到2000点伤害，盖放无伤害']){
 const catalog={511600373:{desc:rule+'。后续规则。'}}
 assert.equal(worldRule(catalog,1).join(''),rule)
}
assert.equal(worldRule({},2).join(''),'发动非高速魔法卡时，自己受到2000点伤害')
console.log('PASS lobby media and current world rules')
