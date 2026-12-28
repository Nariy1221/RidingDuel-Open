import {report,monitorFailure} from '../server/diagnostics.mjs'
import {existsSync,readFileSync} from 'node:fs'
const impact='【无法启动】请重新解压与本体配套的完整离线包。'
monitorFailure(impact)
const {packages}=JSON.parse(readFileSync('package-lock.json','utf8'))
const platform='@esbuild/win32-'+process.arch
for(const name of [...Object.keys(packages[''].dependencies),platform]){
 const path='node_modules/'+name
 const file=path+'/package.json'
 if(!existsSync(file)||JSON.parse(readFileSync(file,'utf8')).version!==packages[path]?.version){
  report('离线包缺少必要组件或版本不匹配。',impact,{details:[name],raw:['离线包中的依赖缺失或版本不符 '+name,file]})
  process.exit(1)
 }
}
if(!existsSync('node_modules/'+platform+'/esbuild.exe')){
 report('离线包缺少游戏启动组件。',impact,{details:['esbuild.exe'],raw:['离线包缺少 esbuild.exe，请检查解压结果。',platform]})
 process.exit(1)
}
