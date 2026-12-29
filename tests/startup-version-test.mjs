import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openPack} from '../server/pack.mjs'
import {startupMessages} from '../server/startup-messages.mjs'
import {versionLine,legacyLayout,startupStatus} from '../server/startup-version.mjs'

const game='0.13.0'
const notice=(release,build=game,skipped=[])=>versionLine(build,{release,skipped},true)
const compatible={version:'1.1.0',minGame:'0.9.0',maxGame:'0.13.0'}
const message=(declared,build)=>notice({declared},build)
assert.match(versionLine(game,{},false),/素材包 未启用/)
assert.match(notice(null,game,['pack']),/素材包 未加载/)
assert.match(notice(),/素材包 未知/)
assert.equal(message(compatible),'<span>游戏本体 v0.13.0</span> ｜ <span>素材包 v1.1.0</span>')
for(const version of ['0.9.0','0.10.0','0.13.0'])assert.doesNotMatch(message(compatible,version),/mismatch/)
assert.match(message(compatible,'0.13.1'),/<span class="mismatch">素材包 v1.1.0/)
assert.match(message({version:'2.0.0',minGame:'0.13.0'},'0.13.0-rc.2'),/<span class="mismatch">游戏本体/)
assert.doesNotMatch(message({version:'2.0.0',minGame:'0.13.0-rc.2'},'0.13.0-rc.10'),/mismatch/)
for(const r of [null,{},false,{...compatible,version:'<script>'},{...compatible,maxGame:'0.8.0'}]){
 assert.doesNotMatch(message(r),/mismatch|script/)
}
const historic={version:game,target:game}
assert.match(notice({historic,original:true},'0.9.0'),/mismatch">游戏本体/)
assert.match(notice({historic,original:false}),/素材包 未知/)
assert.match(notice({historic,original:true},'0.14.0',['enhanced']),/mismatch">素材包/)
const output=(pack,count=1,requested=true)=>startupMessages(startupStatus(game,pack,requested),pack,count).join('\n')
assert.match(output({},1,false),/基础模式/)
assert.match(output({skipped:['pack'],packIssue:'找不到素材包目录'}),/找不到素材包目录.*\n.*可以继续游玩.*\n.*StartPack/)
const old={release:{historic:{version:'1.1.0',target:'0.9.0'},original:true},skipped:['enhanced','track:wii-city']}
assert.match(output(old,9),/可选路线 9 个.*\n.*游戏 v0\.9\.0.*\n.*Wii 赛道未加载/)
const restored={release:{historic:{...old.release.historic,basicModels:true},original:true},skipped:[]}
assert.match(output(restored,22),/22 个.*\n.*可继续游玩.*素材包版本偏旧.*v0\.9\.0.*基础模型/)
assert.doesNotMatch(output(restored,22),/Wii 赛道未加载|未通过校验/)
assert.doesNotMatch(notice(restored.release),/mismatch/)
assert.equal(startupStatus('0.9.0',restored,true).basicModels,false)
const current={release:{historic,original:true},skipped:[]}
assert.equal(output(current,23).split('\n').length,1)
const partial=output({...current,skipped:['art','enhanced']},9)
assert.match(partial,/基础画面.*Wii 赛道/)
assert.doesNotMatch(partial,/版本偏旧/)
assert.match(output({release:{declared:{version:'2.0.0',minGame:'0.14.0'}},skipped:[]}),/游戏本体版本偏旧/)
assert.doesNotMatch(output({skipped:[]}),/版本偏旧|不可用/)
const root=mkdtempSync(join(tmpdir(),'rd-version-'))
try{
 mkdirSync(join(root,'local/cache'),{recursive:true})
 writeFileSync(join(root,'local/cache/cn.json'),'{}')
 writeFileSync(join(root,'pack.json'),JSON.stringify({release:compatible,names:['青','红']}))
 const pack=openPack(root)
 assert.deepEqual(pack.names,['青','红'])
 assert.equal(versionLine(game,pack,true),message(compatible))
 const baseline=legacyLayout(root)
 mkdirSync(join(root,'local/pics'))
 const art=join(root,'local/pics/44508094.webp')
 writeFileSync(art,'test')
 assert.equal(legacyLayout(root),baseline)
 writeFileSync(art,'replacement')
 assert.equal(legacyLayout(root),baseline)
 const updated=openPack(root)
 assert.ok(updated.files.has('pics/44508094.webp'))
 assert.equal(versionLine(game,updated,true),message(compatible))
 writeFileSync(join(root,'local/cache/cn.json'),'{"changed":true}')
 assert.notEqual(legacyLayout(root),baseline)
}finally{rmSync(root,{recursive:true,force:true})}
console.log('PASS lobby version, legacy hints, bounded ranges, invalid metadata and pack fallback')
