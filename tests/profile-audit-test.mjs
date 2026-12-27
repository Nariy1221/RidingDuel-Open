import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {audit,inherit,verifyProfiles,fingerprint} from '../tools/profile-audit.mjs'

const fx={aura:'dark_aura',auraColor:'#223344',trailColor:'#556677'}
const borrowed={baseModel:907,pitch:.1,tint:'#ff8800',...fx}
const old={901:borrowed,902:{attack:'bolt',span:5,material:'plain',entry:'auto'}}
const own={attack:'bolt',color:'#123456',contact:.5}
const next={901:own,902:old[902],907:{attack:'bolt'}}
const fixed=inherit(old,next)
assert.deepEqual(fixed[901],{...own,...fx})
assert.deepEqual(fixed[907],next[907])
assert.deepEqual(next[901],own)
assert.equal(audit(old,next).draft.decisions.length,3)
assert.equal(audit(old,fixed).ok,true)
assert.equal(audit(old,fixed).changes.filter(c=>c.status==='解除借模').length,3)
assert.deepEqual(inherit(old,{901:borrowed},new Set([901]))[901],fx)
assert.throws(()=>audit(old,{901:{...own,pitch:.1}}),/残留借模/)
assert.throws(()=>audit(old,{901:{auraColor:'#112233'}}),/残留配色/)
assert.throws(()=>audit(old,{901:{aura:'unknown'}}),/无效/)
assert.throws(()=>audit(old,{901:{attack:'bolt',contact:1}}),/无效/)
assert.throws(()=>audit(old,{901:{baseModel:907},907:{baseModel:905}}),/不兼容/)
assert.equal(audit(fixed,{...fixed,901:borrowed}).ok,false)
assert.equal(audit(fixed,{}).ok,false)
assert.throws(()=>verifyProfiles({901:borrowed},new Set([901,907])),/独立模型/)
assert.throws(()=>verifyProfiles({901:own},new Set()),/无对应模型/)
assert.throws(()=>verifyProfiles(next),/未审定/)
assert.deepEqual(fingerprint({901:own}),fingerprint({901:{contact:.5,color:'#123456',attack:'bolt'}}))
const changed={...fixed,901:{...fixed[901],auraColor:'#000000'},902:{attack:'bolt'}}
const {draft}=audit(old,changed)
assert.deepEqual(draft.decisions.map(d=>d.field),['auraColor','span','material','entry'])
assert.throws(()=>audit(old,changed,draft),/理由/)
const decisions=draft.decisions.map(d=>({...d,reason:'测试样例逐项批准'}))
const approved={version:1,decisions}
assert.ok(audit(old,changed,approved).ok)
assert.throws(()=>audit(old,changed,{version:1,decisions:[...decisions,decisions[0]]}),/重复/)
assert.throws(()=>audit(old,fixed,approved),/过期/)
assert.throws(()=>audit(old,{...changed,901:{...changed[901],auraColor:'#eeeeee'}},approved),/值不符/)

const dir=mkdtempSync(join(tmpdir(),'profile-check-'))
try{
 const run=(...args)=>spawnSync(process.execPath,[fileURLToPath(new URL('../tools/profile-audit.mjs',import.meta.url)),...args],{cwd:dir,encoding:'utf8'})
 for(const [key,cards] of Object.entries({old,next,changed}))writeFileSync(join(dir,key),JSON.stringify({version:1,cards}))
 writeFileSync(join(dir,'approved'),JSON.stringify(approved))
 assert.equal(run('old','next','--draft','draft','--inherit','suggest').status,1)
 assert.deepEqual(JSON.parse(readFileSync(join(dir,'suggest'))).cards,fixed)
 assert.equal(run('old','changed','--decisions','approved').status,0)
 assert.equal(run('old','changed','--decisions','approved','--lock-out','lock').status,1)
 assert.equal(run('old','next','--inherit','old').status,1)
 assert.deepEqual(JSON.parse(readFileSync(join(dir,'old'))).cards,old)
}finally{rmSync(dir,{recursive:true,force:true})}
console.log('PASS 配置按卡继承、借模隔离、逐项审定、旧值漂移、命令行与拒绝覆盖')
