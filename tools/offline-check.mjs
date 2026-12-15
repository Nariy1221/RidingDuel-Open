import {existsSync,readFileSync} from 'node:fs'
const {packages}=JSON.parse(readFileSync('package-lock.json','utf8'))
const platform='@esbuild/win32-'+process.arch
for(const name of [...Object.keys(packages[''].dependencies),platform]){
 const path='node_modules/'+name
 const file=path+'/package.json'
 if(!existsSync(file)||JSON.parse(readFileSync(file,'utf8')).version!==packages[path]?.version){
  console.error('离线包中的依赖缺失或版本不符',name)
  process.exit(1)
 }
}
if(!existsSync('node_modules/'+platform+'/esbuild.exe')){
 console.error('离线包缺少 esbuild.exe，请检查解压结果。')
 process.exit(1)
}
