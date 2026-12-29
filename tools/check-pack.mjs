import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'

const input=process.argv[2]||process.env.RD_PACK
if(!input||process.argv.length>3)throw Error('用法：npm run check:pack -- <完整素材包目录>')
const pack=resolve(input)
if(!existsSync(resolve(pack,'pack.json')))throw Error('请选择含 pack.json 的完整素材包目录')
const cwd=fileURLToPath(new URL('..',import.meta.url))
const env={...process.env,RD_PACK:pack,RD_TEST_PACK:pack,RD_ART:'',RD_SIZE_LEDGER:'',RD_RUN_ID:''}
// Each probe must see the original registry and module cache.
for(const args of [
 ['tools/check-actors.mjs',pack],
 ['tests/calibration-test.mjs'],
 ['tests/road-speed-adapter-test.mjs'],
 ['tests/installed-routes-test.mjs','--full-pack']
]){
 const result=spawnSync(process.execPath,['--no-warnings',...args],{cwd,env,stdio:'inherit',windowsHide:true})
 if(result.error)throw result.error
 if(result.status!==0)process.exit(result.status??1)
}
