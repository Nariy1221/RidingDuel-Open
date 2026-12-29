import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'

const files=['engine/engine.mjs','engine/attack-history.mjs','engine/material-sum.mjs','engine/printed-rules.mjs','engine/card-data.mjs','package-lock.json']
// latin1 round-trips every byte, including a BOM. Only CRLF pairs change.
const hash=bytes=>createHash('sha256').update(bytes,'latin1').digest('hex')
const digest=sources=>hash(sources.map(hash).join(','))

// Verified 0.13.0 source pair: the hand presentation log is excluded from
// both state digests. Only these exact normalized inputs share compatibility.
const handLogVersion='ab61364700867b2a8fda2432cbc04a0dcf9efb04c6b589166cb770035aec0307'
const beforeHandLog='07f60c25fe5e68bdeecdbeac9bb2f40fb5fd72965cc03891a0bc646156d8914e'
// Only the isolated projectedDuel constructor differs from the hand-log build.
const simulationBuild='d33b2cab5eba57f9c8c786ad7bb4507a75e017b85c8d196e6bd0d909ae90979a'

// Only on a mismatch, and only for the exact six normalized inputs for which
// the two original distributions were verified. Never read metadata from a replay.
function legacyVersions(sources){
 const versions=new Set()
 if(JSON.parse(sources.at(-1)).version!=='0.13.0')return versions
 const {binding,engines,endings}=JSON.parse(readFileSync(new URL('./replay-compat-013.json',import.meta.url),'utf8'))
 if(hash(JSON.stringify(sources))!==binding&&![handLogVersion,simulationBuild].includes(digest(sources)))return versions
 // Only the engine module changed. Recompute the other five components
 // from the bound sources, including the original Windows line endings.
 const windows=sources.map((source,i)=>{
  const bits=endings[files[i]]
  if(!bits)return source
  let n=0
  return source.replaceAll('\n',()=>bits[n++]==='1'?'\r\n':'\n')
 })
 const combine=(engine,rest)=>hash([engine,...rest.slice(1).map(hash)].join(','))
 versions.add(combine(engines[0],sources))
 versions.add(combine(engines[0],windows))
 versions.add(combine(engines[1],sources))
 return versions
}

export function ruleFingerprints(read){
 const sources=files.map(name=>read(name).toString('latin1').replaceAll('\r\n','\n'))
 const raw=digest(sources)
 const version=raw===simulationBuild?handLogVersion:raw
 let legacy
 return {version,
  matchesRecording:value=>value===version||version===handLogVersion&&value===beforeHandLog,
  matches(value){
  if(value===version)return true
  if(typeof value!=='string'||!/^[a-f0-9]{64}$/.test(value))return false
  legacy??=legacyVersions(sources)
  return legacy.has(value)
 }}
}
const current=ruleFingerprints(name=>readFileSync(new URL('../'+name,import.meta.url)))
export const rulesVersion=current.version
export const matchesRulesVersion=current.matches
export const matchesRecording=current.matchesRecording
