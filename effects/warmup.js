import * as T from 'three'
import {preloadMonsters} from './monster.js'
import {preloadProjection} from './project.js'
import {passage} from './passage.js'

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
 stage.traverse(o=>{o.frustumCulled=false;o.visible=true})
 async function prepare(){
  const maps=[...new Set([...preloadMonsters(),...preloadProjection()])]
  await renderer.compileAsync(stage,camera)
  for(const texture of maps)if(texture.image?.width)renderer.initTexture(texture)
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
