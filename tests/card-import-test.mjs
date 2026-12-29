import {pictureImport} from '../server/card-import.mjs'
import {cardFiles} from '../server/pictures.mjs'
import {createServer} from 'node:http'
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const dir=await mkdtemp(join(tmpdir(),'rd-card-import-'))
const catalog={1:{type:1},2:{type:1},3:{type:16385},4:{type:4}}
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')
await writeFile(join(dir,'1.jpg'),'original')
const prints=cardFiles(catalog,new Map(),dir)
let changes=0
const handler=pictureImport(catalog,prints,dir,null,()=>changes++)
const server=createServer((req,res)=>handler(req,res,req.url))
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const host='http://127.0.0.1:'+server.address().port
const save=(id,body=png,origin=host)=>fetch(host+'/api/card-art/save/'+id,{method:'POST',body,headers:{origin,'X-Card-Import':'1'}}).then(r=>r.status)
try{
 assert.equal(await save(1),200)
 assert.equal((await readFile(join(dir,'1.jpg'))).toString(),'original')
 assert.equal(await save(2,png,'http://invalid.test'),403)
 assert.equal(await save(3),400)
 assert.equal(await save(2,'not an image'),415)
 assert.equal(await save(2),200)
 assert.equal(await save(2,'replacement'),200)
 assert.equal(changes,1)
 assert.deepEqual(await readFile(join(dir,'2.png')),png)
 assert.ok(cardFiles(catalog,new Map(),dir).sources[2])
 await writeFile(join(dir,'4.webp'),'local')
 assert.equal(await save(4),409)
 console.log('PASS existing images, duplicates, invalid files, origin and rescanning')
}finally{
 server.close()
 await rm(dir,{recursive:true,force:true})
}
