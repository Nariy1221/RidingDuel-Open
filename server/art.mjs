import {packWarning} from './startup-messages.mjs'
import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
const files={
  "disk.png": "1ec096d40a39eb233ac6865e366367d9f2448e5909fc0f2974a8272392b03f7c",
  "earth-art.js": "8370034c241c2ae892f2b05b6608303e126ca059ea4d78e5fab015f052df303f",
  "high.json": "3e2c2b824dd17f06dea52b066af134e043d7a4602da02c04f9c4eec89d98368e",
  "low.json": "5f764532930b742fe447edc4d461888a9580acce0d2652a1557c78265c4072cb",
  "mid.json": "6aa9faafbba5992f11ed54b9294e2ac3100fc5bc584a3b23729e0e268c26e2cc",
  "rbody.png": "cb70aa0df047d4c32cf2e66c0c0368493515c06d3ae53aac9635104b5f8e600b",
  "rface.png": "ce3226c25d25e05f2ae2d3f6331bc8a5b7506b83b82ea3f010b25c0d3efbebb0",
  "road.js": "3a7df78d0c1b8bfc4323e02919f7979d3e1fe92050b38cad20d6a74751d75741",
  "rsuit.png": "373c9084262138e2762aa85c352523b9e80f34dff99d096422862b30ffa56155",
  "screen.png": "8d4477d0e35d7ab88713a2330fcafede15e9bd3b82363fd46b9f73ada0b69234",
  "visor.png": "cea76e7f6d9987f1ce1a6cf2ae1bbc129732a22b4f1d3646e7a34a3f8ec7add2",
  "wbody.png": "78efea07ea53ca145db09b031564759e4f5bcbad5a304707845f384c545d7b44",
  "wface.png": "f3d24a37b236b6cd0f174a8ade9905c59c2581da3b581c3a64095d6683150da3",
  "wii-scene.js": "725bb7d40fad1ce0fa4450360123ca6dd2fbe658c22e5e5fb580726ec8e901ae",
  "wrgp-art.js": "2dce56888f813951761b5385162222551a155d28705746a3f5b64eef0f772aad",
  "wsuit.png": "aa07e79a93c24e3005c2f7df4d15d53edddac426fb2dda41cca0be528b8e6534"
}
const circuitFiles={
  ...files,
  "duel-district.js": "65fe52c4f6947e56bbd357c8be786ca17cd24a9966fb63ade4f42d36a9eebfaa",
  "earth-art.js": "e686beb72fe0de4ce0c66fb7541a3154353b6bcb8481c298b5711508561add59",
  "road.js": "439e52df4809c95d2440d1a18f2624e0d3ed1aa4a2653b28152a723c9aa658b9",
  "wrgp-art.js": "69c64b07cdabca4e7f81088a4e6c8189c7f366a4d6da2e38fe7d558ba3545893",
  "wrgp-kit.js": "30aacac963fd2595459146386066305558db74d93993252db60b54f89e8af19b"
}
// The optional coastline is a single revision of the classic circuit.
const coastFiles={
  "aqua-span.js": "e12fd9d5355beba6e541497ec84414dd96b9ca6dbfaf4186d34a9338ac1a22d2",
  "berth.js": "a44120b7427a35ebfa52088aa959b6d611652eba662399bd5e5cc5942d0188c3",
  "docks950-data.js": "63ff831079b2073fd472852a31c89c5db2d96b9adff458d5ed5745f426827a4b",
  "docks950.js": "1c28d1ff538a375c623e26ec1176de6b298db371836053c725afb3228a67c8f3",
  "quay948-data.js": "09731c345a6b36368bc24b290361a0280462ee1f8ef956078b4cbd4cf885f8f1",
  "span952-data.js": "d36b42ed0e56570bf64709022ee00487a03d321f9be7428704bb12596537cc6d",
  "wrgp-art.js": "4d8388e8b7ee1e2d66079de5526e6d1f763ee8a9173d16e68b13cb1cbeeac779"
}
function loadCoast(root,assets,skipped){
 const folder=join(root,'coast')
 if(!existsSync(folder))return
 const verified=new Map()
 try{
  for(const [name,digest] of Object.entries(coastFiles)){
   const bytes=readFileSync(join(folder,name))
   if(hash(bytes)!==digest)throw Error(name)
   verified.set(name,bytes)
  }
 }catch(error){
  skipped.push('coast')
  packWarning(skipped,null,'海湾增量不完整，沿用原赛道',error)
  return
 }
 for(const [name,bytes] of verified)assets.set(name,bytes)
}
const maps={
  "earth-art.js": "0b26ef4b4c101558b9b0001433758a5aac2556140427179ad5e986998831b181",
  "road.js": "96598b958d286ee4c88caa3da58a730a8e18315d13367bd06010afde88fa14e1",
  "wii-scene.js": "28f75bf4b96d21a6f1415675bc89cbd902603795b7a6ec04b148217f8bdaf901",
  "wrgp-art.js": "326fc26e2f8ee149293f6053814f28d32860447e2001b09425a10735969ec181"
}
const hash=data=>createHash('sha256').update(data).digest('hex')
// Optional local overlay. Never execute unverified modules or mix map generations.
export function loadArt(root,skipped=[]){
 const assets=new Map()
 if(!root)return assets
 try{
  // Select by the road module digest, never by an untrusted manifest.
  const road=readFileSync(join(root,'road.js'))
  const expected=hash(road)===files['road.js']?files:circuitFiles
  for(const [name,digest] of Object.entries(expected)){
   const data=name==='road.js'?road:readFileSync(join(root,name))
   if(hash(data)!==digest)throw Error(name)
   assets.set(name,data)
  }
  if(expected===circuitFiles)loadCoast(root,assets,skipped)
 }catch(error){
  skipped.push('art')
  const name=Object.keys({...files,...circuitFiles}).find(n=>error.path===join(root,n)||error.message===n)
  packWarning(skipped,name?'art/'+name:null,'美术增强文件缺失或校验失败'+(name?'（art/'+name+'）':'')+'，使用基础画面。',error)
  assets.clear()
 }
 return assets
}
export function supportsArt(get,assets){
 if(!assets.size)return false
 if(assets.has('duel-district.js')){
  const path=get('maps/enhanced/racing/duel-district.js')
  if(!path||hash(readFileSync(path))!=='51a41b580510ec04a8450ccdc71e10d68af43be018fd8823e69ecfd76cd78b1f')return false
 }
 return Object.entries(maps).every(([name,digest])=>{
  const path=get('maps/enhanced/racing/'+name)
  return path&&hash(readFileSync(path))===digest
 })
}
