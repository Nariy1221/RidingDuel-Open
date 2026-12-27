import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {readAnime,serveAnime} from '../server/anime.mjs'
import {openPack} from '../server/pack.mjs'

const skipped=[]
assert.equal(readAnime(()=>undefined,skipped),undefined)
assert.deepEqual(skipped,[])
assert.equal(openPack().catalog.anime,undefined)
const wrong=fileURLToPath(import.meta.url)
assert.equal(readAnime(()=>wrong,skipped),undefined)
assert.deepEqual(skipped,['wrgp-anime'])

const res={writeHead(code,headers){this.code=code;this.headers=headers;return this},end(data){this.data=data}}
const item={type:'application/json',tag:'"route"',bytes:Buffer.from('{}')}
serveAnime(item,{headers:{}},res)
assert.equal(res.code,200)
assert.equal(res.data,item.bytes)
serveAnime(item,{headers:{'if-none-match':item.tag}},res)
assert.equal(res.code,304)
assert.equal(res.data,undefined)

// Optional integration check with a full local pack. No course assets in Git.
if(process.env.TEST_ANIME_PACK){
 const pack=openPack(process.env.TEST_ANIME_PACK)
 const {spec,step,points}=pack.catalog.anime
 assert.equal(spec.id,'wrgp-anime')
 assert.ok(Math.abs(step*points.length-5698.88)<.1)
 assert.ok(pack.catalog.routes.some(t=>t.id==='wrgp-circuit'))
 assert.equal(pack.anime.size,7)
 assert.equal(pack.anime.has('/wrgp-anime/road.js'),false)
 assert.equal(pack.anime.get('/wrgp-anime/scene.mjs').type,'text/javascript')
}
console.log('PASS anime track fallback and resource cache')
