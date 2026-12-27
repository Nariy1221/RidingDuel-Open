import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'

const files=['engine/engine.mjs','engine/attack-history.mjs','engine/material-sum.mjs','engine/printed-rules.mjs','engine/card-data.mjs','package-lock.json']
// latin1 round-trips every byte, including a BOM. Only CRLF pairs change.
const hash=bytes=>createHash('sha256').update(bytes,'latin1').digest('hex')
const digest=sources=>hash(sources.map(hash).join(','))

// Only on a mismatch, and only for the exact six normalized inputs for which
// the two original distributions were verified. Never read metadata from a replay.
function legacyVersions(sources){
 const versions=new Set()
 if(JSON.parse(sources.at(-1)).version!=='0.13.0')return versions
 const {binding,restore,endings}=JSON.parse(readFileSync(new URL('./replay-compat-013.json',import.meta.url),'utf8'))
 if(hash(JSON.stringify(sources))!==binding)return versions
 const archive=sources.slice()
 // The old engine fingerprinted its own import and export declarations.
 for(const [current,old] of restore)archive[0]=archive[0].replace(current,old)
 const windows=archive.map((source,i)=>{
  const bits=endings[files[i]]
  if(!bits)return source
  let n=0
  return source.replaceAll('\n',()=>bits[n++]==='1'?'\r\n':'\n')
 })
 versions.add(digest(archive))
 versions.add(digest(windows))
 return versions
}

export function ruleFingerprints(read){
 const sources=files.map(name=>read(name).toString('latin1').replaceAll('\r\n','\n'))
 const version=digest(sources)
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
