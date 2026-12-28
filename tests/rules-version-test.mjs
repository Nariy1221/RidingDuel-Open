import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ruleFingerprints,rulesVersion} from '../engine/rules-version.mjs'

const read=name=>readFileSync(new URL('../'+name,import.meta.url))
const current=ruleFingerprints(read)
const windows=ruleFingerprints(name=>Buffer.from(read(name).toString('latin1').replace(/\r?\n/g,'\r\n'),'latin1'))
const mixed=ruleFingerprints(name=>Buffer.from(read(name).toString('latin1')
 .replace(/\r?\n/g,(_,i)=>i%2?'\r\n':'\n'),'latin1'))
assert.equal(windows.version,rulesVersion)
assert.equal(mixed.version,rulesVersion)

// Independent golden vectors from actual 400c879 recordings. No play data.
const fixture=JSON.parse(read('tests/replay-013-fixture.json'))
export const oldVersions=[fixture.archive,fixture.windows,fixture.fixed]
const handLog='ab61364700867b2a8fda2432cbc04a0dcf9efb04c6b589166cb770035aec0307'
export const compatible=[fixture.semantic,handLog].includes(rulesVersion)
for(const fingerprint of [current,windows,mixed]){
 for(const id of oldVersions)assert.equal(fingerprint.matches(id),compatible)
 for(const id of [null,{},rulesVersion.slice(0,12),'0.13.0','0'.repeat(64)])assert.ok(!fingerprint.matches(id))
}
for(const name of ['engine/engine.mjs','engine/attack-history.mjs','engine/material-sum.mjs','engine/printed-rules.mjs','engine/card-data.mjs','package-lock.json']){
 const changed=ruleFingerprints(f=>f===name?Buffer.concat([read(f),Buffer.from(' ')]):read(f))
 assert.ok(!changed.matchesRecording(fixture.semantic))
 for(const id of [rulesVersion,...oldVersions])assert.ok(!changed.matches(id),name)
 assert.ok(!current.matches(changed.version),name)
}
console.log('PASS canonical rule inputs, legacy archive and mixed Windows replay versions, strict drift checks')
