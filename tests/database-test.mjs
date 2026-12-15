import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {mkdtempSync,readFileSync,writeFileSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {ensureArtifact} from '../tools/verified-download.mjs'

test('slow mirror, invalid hash, gzip fallback, cache reuse and repair',{timeout:10000},async t=>{
 const root=mkdtempSync(join(tmpdir(),'rd-db-'))
 const cache=join(root,'cache'),file=join(root,'cards.cdb')
 const data=Buffer.alloc(1024*128,42),sha=createHash('sha256').update(data).digest('hex')
 const requests=[]
 const server=createServer((req,res)=>{
  requests.push(req.url)
  if(req.url==='/slow'){res.write('a');return}
  if(req.url==='/invalid'){res.end(Buffer.alloc(data.length));return}
  res.writeHead(200,{'Content-Encoding':'gzip'})
  res.end(gzipSync(data))
 })
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>{server.closeAllConnections();server.close();rmSync(root,{recursive:true,force:true})})
 const base='http://127.0.0.1:'+server.address().port
 const urls=['/slow','/invalid','/valid'].map(path=>base+path)
 const ensure=(target,sources)=>ensureArtifact(target,sources,sha,data.length,{cache,interval:200})
 await ensure(file,urls)
 assert.deepEqual(requests,['/slow','/invalid','/valid'])
 assert.deepEqual(readFileSync(file),data)
 assert(!readdirSync(root).some(s=>s.endsWith('.part')))
 const second=join(root,'copy.cdb')
 await ensure(second,urls)
 assert.equal(requests.length,3)
 assert.deepEqual(readFileSync(second),data)
 writeFileSync(join(cache,sha+'.cdb'),Buffer.alloc(data.length))
 writeFileSync(second,'broken')
 await ensure(second,[base+'/valid'])
 assert.equal(requests.length,4)
 assert.deepEqual(readFileSync(second),data)
 assert.deepEqual(readFileSync(join(cache,sha+'.cdb')),data)
})
