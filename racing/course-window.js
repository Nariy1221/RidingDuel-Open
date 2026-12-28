import {Vector2,Vector4} from 'three'

// Course meshes combine the pavement, rails and buildings. Reject only
// foreground fragments above the road, keeping the actor depth buffer intact.
export function courseWindow(){
 const plane={value:new Vector4()},size=new Vector2(),prepared=new WeakSet()
 const roots=new WeakSet()
 function bind(m){
  if(!m||prepared.has(m)||m.isRawShaderMaterial||!m.depthTest)return
  prepared.add(m)
  const compile=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-pass-window'
  m.onBeforeCompile=function(shader,...args){
   compile.call(this,shader,...args)
   shader.uniforms.passWindow=plane
   shader.fragmentShader='uniform vec4 passWindow;\n'+shader.fragmentShader.replace(/void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/,main=>main+`
    if(passWindow.x>0.){
     float invDepth=gl_FragCoord.w;
     float aboveRoad=(passWindow.y*gl_FragCoord.y+passWindow.z)/invDepth+passWindow.w;
     // Preserve overhead slabs, but remove the top of a clipped
     // guardrail together with its wall, avoiding floating strips.
     float rise=abs(dFdy(aboveRoad))*invDepth;
     bool ceiling=dFdy(invDepth)>0. && rise<passWindow.y*.34;
     if(invDepth*passWindow.x>1. && aboveRoad>0. && !ceiling)discard;
    }
   `)
  }
  m.needsUpdate=true
 }
 function open(root,cam,depth,renderer){
  if(!root)return
  if(!roots.has(root)){
   root.traverse(o=>{
    if(!o.isMesh)return
    if(Array.isArray(o.material))o.material.forEach(bind)
    else bind(o.material)
   })
   roots.add(root)
  }
  // In this roll-free side shot clip W is eye depth. Reconstruct height
  // from pixel Y and camera pitch in the rider's local road coordinates.
  renderer.getDrawingBufferSize(size)
  const e=cam.matrixWorld.elements,k=e[5]/cam.projectionMatrix.elements[5]
  plane.value.set(depth*.91,2*k/size.y,-k-e[9],cam.position.y-.85)
 }
 return {open,close(){plane.value.x=0}}
}
