import {lstatSync,realpathSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import manifest from '../server/course-files.mjs'
const [pack,approval]=process.argv.slice(2)
if(!pack)throw Error('请指定待审核的完整 Pack 目录')
const base=realpathSync(resolve(pack)),delta={}
const sha=b=>createHash('sha256').update(b).digest('hex')
for(const [key,[size,digest]] of Object.entries(manifest)){
 const file=join(base,'maps','enhanced',key)
 const stat=lstatSync(file)
 if(realpathSync(file)!==file||!stat.isFile()||stat.nlink!==1||stat.size>Math.max(size,1024*1024))throw Error(key)
 const b=readFileSync(file),hash=sha(b)
 if(size===b.length&&digest===hash)continue
 if(!/\.m?js$/.test(key))throw Error('本次不允许更换数据或模型 '+key)
 delta[key]=[b.length,hash]
}
if(!Object.keys(delta).length)throw Error('没有新模块')
const token=sha(JSON.stringify({...manifest,...delta}))
console.log(JSON.stringify(delta,null,2),'审核指纹',token)
if(approval){
 if(approval!=='--reviewed='+token)throw Error('审核指纹不匹配，未写入')
 writeFileSync(new URL('../server/course-v3.mjs',import.meta.url),
  '// Static offsets from course-files.mjs. Reviewed generation '+token+'\nexport default '+JSON.stringify(delta,null,2)+'\n')
}
