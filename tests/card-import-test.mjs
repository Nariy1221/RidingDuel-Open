import {validateTemplate,fetchCardImage} from '../editor/card-source.js'
import {pictureImport} from '../server/card-import.mjs'
import {cardFiles} from '../server/pictures.mjs'
import {createServer} from 'node:http'
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'

for(const value of ['ftp://example.test/{id}','https://user:pwd@example.test/{id}','https://{id}.test/a',
 'https://example.test/#/{id}','http://example.test/{id}','https://example.test/test']){
 assert.throws(()=>validateTemplate(value))
}
assert.equal(validateTemplate(' https://example.test/pic?id={id} '),'https://example.test/pic?id={id}')
const dir=await mkdtemp(join(tmpdir(),'rd-card-import-'))
const catalog={1:{type:1},2:{type:1},3:{type:16385},4:{type:4}}
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')
await writeFile(join(dir,'1.jpg'),'original')
const prints=cardFiles(catalog,new Map(),dir)
let changes=0
let template=''
const handler=pictureImport(catalog,prints,dir,null,()=>changes++,()=>template)
const server=createServer((req,res)=>{
 if(req.url==='/test/2')return res.end(png)
 if(req.url==='/large/2')return res.writeHead(200,{'content-length':6000000}).end()
 if(req.url==='/redirect/2')return res.writeHead(302,{location:'/test/2'}).end()
 return handler(req,res,req.url)
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const host='http://127.0.0.1:'+server.address().port
const save=(id,body=png,origin=host)=>fetch(host+'/api/card-art/save/'+id,{method:'POST',body,headers:{origin,'X-Card-Import':'1'}}).then(r=>r.status)
try{
 const local=validateTemplate(host+'/test/{id}')
 assert.deepEqual(Buffer.from(await (await fetchCardImage(local,2)).arrayBuffer()),png)
 await assert.rejects(fetchCardImage(host+'/large/{id}',2),/5 MB/)
 await assert.rejects(fetchCardImage(host+'/redirect/{id}',2),/无法读取/)
 assert.equal(await save(1),200)
 assert.equal((await readFile(join(dir,'1.jpg'))).toString(),'original')
 assert.equal(await save(2,png,'http://invalid.test'),403)
 assert.equal(await save(3),400)
 assert.equal(await save(2,'not an image'),415)
 const requestSource=(customSource)=>fetch(host+'/api/card-art/source/2',{method:'POST',headers:{origin:host,'X-Card-Import':'1',...(customSource?{'X-Card-Source':customSource}:{})}})
 assert.equal((await requestSource()).status,404)
 assert.equal((await requestSource('file:///tmp/{id}.png')).status,403)
 const viaHeader=await requestSource(host+'/redirect/{id}')
 assert.equal(viaHeader.status,200)
 assert.deepEqual(Buffer.from(await viaHeader.arrayBuffer()),png)
 template='file:///tmp/{id}.png'
 assert.equal((await requestSource()).status,403)
 template=host+'/large/{id}'
 assert.equal((await requestSource()).status,413)
 // Allow normal HTTP/HTTPS sources without CORS headers and with 302 redirects
 template=host+'/redirect/{id}'
 const redirected=await requestSource()
 assert.equal(redirected.status,200)
 assert.deepEqual(Buffer.from(await redirected.arrayBuffer()),png)
 template=host+'/test/{id}'
 const response=await requestSource()
 assert.equal(response.status,200)
 const bytes=Buffer.from(await response.arrayBuffer())
 assert.deepEqual(bytes,png)
 assert.equal(await save(2,bytes),200)
 assert.equal((await requestSource()).status,409)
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
