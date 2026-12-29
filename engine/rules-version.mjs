import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'

const files=['engine/engine.mjs','engine/attack-history.mjs','engine/material-sum.mjs','engine/printed-rules.mjs','engine/card-data.mjs','package-lock.json']
// latin1 round-trips every byte, including a BOM. Only CRLF pairs change.
const hash=bytes=>createHash('sha256').update(bytes,'latin1').digest('hex')
const digest=sources=>hash(sources.map(hash).join(','))

// Identical live rules before and after adding projectedDuel. Bind the full
// six-file digest, never just the engine, a version string or replay input.
const simulationBuild='9d3b5638a7671e6357112627ad39093c1eaba57f6b0c877b424902fc7e611cc7'
const liveBuild='07f60c25fe5e68bdeecdbeac9bb2f40fb5fd72965cc03891a0bc646156d8914e'

// Only on a mismatch, and only for the exact six normalized inputs for which
// the two original distributions were verified. Never read metadata from a replay.
function legacyVersions(sources){
 const versions=new Set()
 if(JSON.parse(sources.at(-1)).version!=='0.13.0')return versions
 const {binding,engines,endings}=JSON.parse(readFileSync(new URL('./replay-compat-013.json',import.meta.url),'utf8'))
 if(digest(sources)!==simulationBuild&&hash(JSON.stringify(sources))!==binding)return versions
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
 const version=raw===simulationBuild?liveBuild:raw
 let legacy
 return {version,matches(value){
  if(value===version)return true
  if(typeof value!=='string'||!/^[a-f0-9]{64}$/.test(value))return false
  legacy??=legacyVersions(sources)
  return legacy.has(value)
 }}
}
const current=ruleFingerprints(name=>readFileSync(new URL('../'+name,import.meta.url)))
export const rulesVersion=current.version
export const matchesRulesVersion=current.matches
