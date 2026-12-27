// Usage: node tools/check-actors.mjs <pack> [overlay]
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {verifyProfiles} from './profile-audit.mjs'
import {actorFiles,readProfiles} from '../server/actor-files.mjs'
import {installProfiles,profile,fieldActors} from '../effects/profiles.js'
import {decodeActor} from '../effects/actor.js'
import {catalog,presets} from '../engine/decks.mjs'

const dirs=process.argv.slice(2).map(dir=>resolve(dir))
if(!dirs.length||dirs.length>2)throw Error('用法：node tools/check-actors.mjs <素材包目录> [增量目录]')
const actors=new Map(),valid=new Set()
function warn(...args){console.error(...args);process.exitCode=1}
for(const dir of dirs){
 const files=actorFiles(dir)
 for(const name of readdirSync(resolve(dir,'local/assets'))){
  if(!/^actor.*\.gz$/i.test(name))continue
  const code=Number(/^actor([1-9]\d{0,8})\.json\.gz$/.exec(name)?.[1])
  if(!files.has(code))warn('文件名、路径或大小不符合要求',name)
 }
 for(const [code,file] of files){
  if(catalog[code]?.type&1)actors.set(code,file)
  else warn('卡池未收录此怪兽',code)
 }
}
const ids=new Set(actors.keys())
const profiles=Object.assign({},...dirs.map(dir=>readProfiles(dir,ids,warn)))
// Verify the effective, whole-card replacement, never the union of profile fields.
const registry=dirs.map(dir=>resolve(dir,'local/size69')).reverse().find(d=>existsSync(d))
if(registry||process.env.RD_SIZE_LEDGER||dirs.some(d=>existsSync(resolve(d,'pack.json')))){
 verifyProfiles(profiles,ids)
 console.log('演出配置基准一致',Object.keys(profiles).length)
}else console.log('仅检查散装模型，未验证完整发布包')
installProfiles(ids,profiles)
for(const [code,file] of actors){
 try{
  const data=JSON.parse(gunzipSync(readFileSync(file),{maxOutputLength:256*1024*1024}))
  decodeActor(data,code)
  const attack=profile(code)?.attack??(fieldActors[code]?'固定场景':'默认')
  console.log(code,catalog[code].name,attack,data.span,data.lift)
  valid.add(code)
 }catch(error){warn('模型解码失败，请核对卡号、动作帧及攻击锚点',file,error.message)}
}
console.log('可解码模型',valid.size,'/',actors.size)
for(const deck of presets){
 const list=new Set([...deck.main,...deck.extra].filter(c=>catalog[c]?.type&1))
 console.log(deck.name,[...list].filter(c=>valid.has(c)).length,'/',list.size)
}

// Development delivery gate. Legacy packs can still be opened by the game.
if(registry||process.env.RD_SIZE_LEDGER){
 const {verify}=await import('./size-gate.mjs')
 await verify(dirs,registry||process.env.RD_SIZE_LEDGER)
}
