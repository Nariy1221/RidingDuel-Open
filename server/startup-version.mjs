import {createHash} from 'node:crypto'
import {opendirSync,readFileSync,statSync} from 'node:fs'
import {join} from 'node:path'

// Older releases have no version field. Identify only the original layouts,
// never trust a folder name or use this hint to authorize loading an asset.
const legacy=new Map([
 ['4d735b1d65bc1f96f486c5f8c270ea168a207c38b037a52fd93119ec9d8a03aa',
  {version:'1.1.0',target:'0.9.0',layout:'37874dace912fc0c4ca7f932592803a6bb615821ac2208201e6667794fa8c1ef'}],
 ['479dbc4819934d5a062ef8ea539211d09210024c441f3bd07a4cd6869fca25b3',
  {version:'0.13.0',target:'0.13.0',layout:'70db758524cb456d360ad2848ced0d6046d78326867f454d606d6288f4b44f03'}]
])
const digest=data=>createHash('sha256').update(data).digest('hex')
function layout(root){
 const entries=[]
 let remaining=1200
 function scan(prefix,depth){
  const dir=opendirSync(join(root,prefix))
  try{
   for(let e;(e=dir.readSync());){
    if(--remaining<0||depth>10||e.isSymbolicLink())throw Error()
    const name=prefix+e.name
    if(e.isDirectory())scan(name+'/',depth+1)
    else if(e.isFile())entries.push(name+':'+statSync(join(root,name)).size)
    else throw Error()
   }
  }finally{dir.closeSync()}
 }
 scan('',0)
 return digest(entries.sort().join('\n'))
}

export function identifyRelease(settings,root,get){
 if(!root)return
 if(Object.hasOwn(settings??{},'release'))return {declared:settings.release}
 try{
  const file=get('local/assets/actor-profiles.json')
  if(!file||statSync(file).size>512*1024)return
  const record=legacy.get(digest(readFileSync(file)))
  if(record)return {historic:record,original:layout(root)===record.layout}
 }catch{} // Optional metadata must not break a custom pack.
}

function parse(s){
 if(typeof s!=='string')return
 const match=/^(0|[1-9]\d{0,6})\.(0|[1-9]\d{0,6})\.(0|[1-9]\d{0,6})(?:-rc\.(0|[1-9]\d{0,6}))?$/.exec(s)
 if(match)return [+match[1],+match[2],+match[3],match[4]==null?Infinity:+match[4]]
}
function compare(a,b){
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i]
 return 0
}

export function versionLine(game,pack,requested){
 const build=parse(game)
 let label=requested?'未知':'未启用',wrongGame=false,wrongPack=false
 if(requested){
  const r=pack.release
  if(pack.skipped?.includes('pack'))label='未加载'
  else if(r?.original){
   const {version,target}=r.historic
   label='v'+version
   if(build){
    const diff=compare(build,parse(target))
    wrongGame=diff<0
    wrongPack=diff>0&&pack.skipped?.includes('enhanced')
   }
  }else if(parse(r?.declared?.version)){
   const {version,minGame,maxGame}=r.declared
   label='v'+version
   const lo=parse(minGame),hi=parse(maxGame)
   if(build&&lo&&(maxGame===undefined||hi&&compare(lo,hi)<=0)){
    wrongGame=compare(build,lo)<0
    wrongPack=hi&&compare(build,hi)>0
   }
  }
 }
 const part=(text,red)=>red?'<span class="mismatch">'+text+'</span>':'<span>'+text+'</span>'
 return part('游戏本体 '+(build?'v'+game:'未知'),wrongGame)+' ｜ '+part('素材包 '+label,wrongPack)
}
