import {readFileSync,writeFileSync,statSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual as equal} from 'node:util'
import {validateProfile} from '../effects/profiles.js'
import {actorFiles} from '../server/actor-files.mjs'

const identity=['aura','auraColor','trailColor']
const alias=['baseModel','pitch','tint']
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const card=id=>typeof id==='string'&&/^[1-9]\d{0,8}$/.test(id)
const json=file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
const lockFile=new URL('./profile-lock.json',import.meta.url)

function validate(cards,ids){
 if(!object(cards))throw Error('缺少 cards')
 for(const [id,p] of Object.entries(cards)){
  if(!card(id)||!validateProfile(p,+id))throw Error(id+' 配置无效')
  if(ids&&!ids.has(p.baseModel??+id))throw Error(id+' 无对应模型')
  if(p.baseModel){
   if(ids?.has(+id))throw Error(id+' 已有独立模型，不能保留借模路由')
   if(cards[p.baseModel]?.baseModel||!validateProfile({...cards[p.baseModel],...p},+id))throw Error(id+' 借模继承不兼容')
  }
 }
}
function readInput(path){
 const dir=statSync(path).isDirectory()
 const file=dir?resolve(path,'local/assets/actor-profiles.json'):path
 if(statSync(file).size>512*1024)throw Error('配置超过 512 KiB')
 const doc=json(file)
 if(doc?.version!==1)throw Error('需要 version 1')
 validate(doc.cards)
 return {cards:doc.cards,ids:dir?actorFiles(path):null}
}
export function loadCards(path){
 const {cards,ids}=readInput(path)
 validate(cards,ids)
 return cards
}

export function inherit(before,next,ids){
 validate(before);validate(next)
 const cards=structuredClone(next)
 for(const [id,p] of Object.entries(cards)){
  const old=before[id]
  if(!old)continue
  if(old.baseModel&&(!p.baseModel||ids?.has(+id)))for(const k of alias)delete p[k]
  for(const k of identity)if(k in old&&!(k in p))p[k]=old[k]
 }
 validate(cards)
 return cards
}

// Exact transitions only. An approval does not permit another value or a later deletion.
export function audit(before,next,ledger={version:1,decisions:[]}){
 validate(before);validate(next)
 if(ledger?.version!==1||!Array.isArray(ledger.decisions))throw Error('审定台账格式错误')
 const pending=new Map(),changes=[],decisions=[]
 for(const d of ledger.decisions){
  if(!object(d)||!card(d.id)||typeof d.field!=='string'||typeof d.reason!=='string'||!d.reason.trim())throw Error('审定项需要卡号、字段与理由')
  const key=d.id+'.'+d.field
  if(pending.has(key))throw Error(key+' 重复审定')
  pending.set(key,d)
 }
 for(const id of new Set([...Object.keys(before),...Object.keys(next)])){
  const a=before[id]??{},b=next[id]??{}
  const converted=!!(a.baseModel&&next[id]&&!b.baseModel)
  if(converted&&alias.some(k=>k in b))throw Error(id+' 转独立后残留借模字段')
  if(a.aura&&next[id]&&!b.aura&&('auraColor' in b||'trailColor' in b))throw Error(id+' 删除常驻特效后残留配色')
  const fields=new Set([...Object.keys(a),...Object.keys(b)])
  if(!fields.size&&before[id]&&!next[id])throw Error(id+' 空配置被删除')
  for(const field of fields){
   const from=a[field]??null,to=b[field]??null,key=id+'.'+field
   const group=identity.includes(field)?'身份':alias.includes(field)?'借模':'模型'
   const reroute=field==='baseModel'&&before[id]&&to!==null
   let status=equal(from,to)?'保留':from===null&&!reroute?'新增':converted&&group==='借模'?'解除借模':'待审'
   const d=pending.get(key)
   if(status==='待审'){
    if(d&&equal(d.from,from)&&equal(d.to,to)){
     status='已审';pending.delete(key)
    }else decisions.push({id,field,from,to,reason:''})
   }
   changes.push({id,field,group,from,to,status,...(d?{reason:d.reason}:{})})
  }
 }
 if(pending.size)throw Error('审定过期、值不符或无对应变更 '+[...pending.keys()].join(','))
 return {ok:!decisions.length,changes,draft:{version:1,decisions}}
}

// Only code-reviewed hashes live in the program. Never trust a lock from a Pack.
export function fingerprint(cards){
 validate(cards)
 const entries=Object.entries(cards).map(([id,p])=>{
  const body=JSON.stringify([id,Object.keys(p).sort().map(k=>[k,p[k]])])
  return [id,createHash('sha256').update(body).digest('hex')]
 })
 return {version:1,cards:Object.fromEntries(entries)}
}
export function verifyProfiles(cards,ids){
 validate(cards,ids)
 const lock=json(lockFile),actual=fingerprint(cards)
 if(lock.version!==1||!object(lock.cards)||!Object.keys(lock.cards).length)throw Error('缺少受审配置基准')
 const differences=[...new Set([...Object.keys(lock.cards),...Object.keys(cards)])].filter(id=>actual.cards[id]!==lock.cards[id])
 if(differences.length)throw Error('未审定的演出配置差异 '+differences.join(',')+'，请运行 tools/profile-audit.mjs')
}

function main([oldPath,newPath,...args]){
 const opts=new Map()
 for(let i=0;i<args.length;i+=2){
  const key=args[i]
  if(!['--decisions','--draft','--report','--inherit','--lock-out'].includes(key)||opts.has(key)||!args[i+1])throw Error('参数错误 '+key)
  opts.set(key,args[i+1])
 }
 if(!newPath)throw Error('用法：node tools/profile-audit.mjs 旧包 候选包 [--report 报告] [--draft 草案] [--inherit 建议配置] [--decisions 已审台账] [--lock-out 新指纹]')
 const old=loadCards(oldPath),{cards:next,ids}=readInput(newPath)
 function emit(key,data){
  if(opts.has(key))writeFileSync(opts.get(key),JSON.stringify(data,null,2)+'\n',{flag:'wx'})
 }
 if(opts.has('--inherit'))emit('--inherit',{version:1,cards:inherit(old,next,ids)})
 validate(next,ids)
 const result=audit(old,next,opts.has('--decisions')?json(opts.get('--decisions')):undefined)
 emit('--report',result);emit('--draft',result.draft)
 console.log('检查字段',result.changes.length,'待审',result.draft.decisions.length)
 if(!result.ok){
  for(const d of result.draft.decisions)console.error(d.id,d.field,JSON.stringify(d.from),'→',JSON.stringify(d.to))
  process.exitCode=1
 }else if(opts.has('--lock-out')){
  if(!ids)throw Error('生成指纹需要完整候选包')
  verifyProfiles(old)
  emit('--lock-out',fingerprint(next))
 }
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{main(process.argv.slice(2))}catch(error){console.error(error.message);process.exitCode=1}
}
