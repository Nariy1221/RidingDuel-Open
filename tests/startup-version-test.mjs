import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openPack} from '../server/pack.mjs'
import {versionLine,legacyLayout} from '../server/startup-version.mjs'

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
