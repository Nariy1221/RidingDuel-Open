import * as T from 'three'
import {dustSurface} from './constellation.js'
import {preloadMonsters,monster} from './monster.js'
import {redGate} from './red-gate.js'
import {projection,preloadProjection} from './project.js'
import {surface} from './surface.js'
import {lighting,basicFinish} from './environment.js'
import {passage,preloadPassage} from './passage.js'

// Prepare real program variants against the main framebuffer before the first duel.
// The small batch stays alive so disposing a short-lived effect cannot evict a program.
export function warmEffects(renderer,scene){
 const stage=new T.Scene(),camera=new T.PerspectiveCamera(55,16/9,.1,380)
 camera.position.z=4
 stage.fog=scene.fog
 for(const o of scene.children)if(o.isLight)stage.add(o.clone())
 const geometry=new T.PlaneGeometry()
 const map=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 // Packed meshes and broken card fragments have no normals. Three.js
 // compiles a different vertex program even for unlit material in this case.
 const flat=geometry.clone().deleteAttribute('normal')
 const add=(m,geo=geometry)=>stage.add(new T.Mesh(geo,m))
 add(new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide}),flat)
 stage.add(new T.LineSegments(flat,new T.LineBasicMaterial({transparent:true,blending:T.AdditiveBlending})))
 const planes=[new T.Plane(new T.Vector3(0,1,0),1)]
 for(const transparent of [false,true]){
  for(const clippingPlanes of [null,planes]){
   const options={transparent,clippingPlanes}
   add(new T.MeshBasicMaterial({...options,map,alphaTest:.22,side:T.DoubleSide}),flat)
   add(new T.MeshStandardMaterial(options))
  }
  for(const side of [T.FrontSide,T.DoubleSide]){
   add(new T.MeshBasicMaterial({map,transparent,side}))
   add(new T.MeshBasicMaterial({transparent,side}))
  }
 }
 stage.add(new T.Sprite(new T.SpriteMaterial({map,transparent:true})))
 passage(stage,3,true,false)
 passage(stage,3,false,false)
 redGate(stage)
 projection(stage,()=>document.createElement('canvas'),3,false,false,false,false,true)
 // Warm the real actor surface programs, including the portal cut plane.
 // Atlas indices and colors are uniforms. Share one mesh per shader variant.
 const env=lighting(new T.Scene()).env
 // The fallback body also goes through the actual finishing pass.
 for(const transparent of [false,true])for(const clippingPlanes of [null,planes]){
  const body=monster(5,env).children[0]
  basicFinish(body,env)
  const m=body.children[0].material
  m.transparent=transparent;m.clippingPlanes=clippingPlanes
  add(m)
 }
 const sample=geometry.clone()
 for(const k of ['occlusion','zoneAttr','dustRank'])sample.setAttribute(k,new T.Float32BufferAttribute([1,1,1,1],1))
 const variants=new Set()
 for(const code of [14778250,63977008,97021916,44508094,70902743,9365703,37799519,24696097,60800381,97489701,80666118,62991792,66141736]){
  const probe=surface(map,code,env,{value:0},{},1)
  if(variants.has(probe.fragmentShader)){probe.dispose();continue}
  variants.add(probe.fragmentShader)
  for(const transparent of [false,true])for(const clippingPlanes of code===70902743?[null,planes]:[null]){
   const m=transparent||clippingPlanes?surface(map,code,env,{value:0},{},1):probe
   m.clippingPlanes=clippingPlanes
   m.transparent=transparent
   add(m,sample)
   if(code===44508094){
    const dust=surface(map,code,env,{value:0},{},1)
    dustSurface(dust,{value:-1},{value:0})
    dust.transparent=transparent
    add(dust,sample)
   }
  }
 }
 stage.traverse(o=>{o.frustumCulled=false;o.visible=true})
 async function prepare(){
  const maps=[...new Set([...preloadMonsters(),...preloadProjection(),...preloadPassage()])]
  await renderer.compileAsync(stage,camera)
  // Yield only between complete uploads. Never suspend with a modified scissor.
  let slice=performance.now()
  for(const texture of maps)if(texture.image?.width){
   if(performance.now()-slice>=8){
    if(globalThis.scheduler?.yield)await globalThis.scheduler.yield()
    else await new Promise(resolve=>setTimeout(resolve,0))
    slice=performance.now()
   }
   renderer.initTexture(texture)
  }
  const rect=renderer.getScissor(new T.Vector4()),test=renderer.getScissorTest()
  try{
   renderer.setScissor(0,0,1,1)
   renderer.setScissorTest(true)
   renderer.render(stage,camera)
  }finally{
   renderer.setScissor(rect)
   renderer.setScissorTest(test)
  }
 }
 const run=()=>prepare().catch(e=>console.warn('特效预热失败，改为首次使用时编译',e))
 renderer.domElement.addEventListener('webglcontextrestored',run)
 return run()
}
