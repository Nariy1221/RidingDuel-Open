import assert from 'node:assert/strict'
import {MeshBasicMaterial,MeshStandardMaterial,ShaderLib,Texture} from 'three'
import {surface,finish944} from '../effects/surface.js'
import {nativeFinish,novaFinish} from '../effects/material947.js'

// Inspect the shader after the runtime grade and material hooks have composed it.
function compile(material,source=material){
 const sh={uniforms:{},vertexShader:source.vertexShader,fragmentShader:source.fragmentShader}
 material.onBeforeCompile(sh)
 return sh.fragmentShader
}
const env={style:{value:3},special:{value:1},sunDir:{value:null}}
for(const [id,part] of [[9753964,9],[80666118,1],[44508094,6]]){
 const m=surface(null,id,env,{value:0},{},1)
 assert.equal(m.uniforms.part944.value,part)
 const shader=compile(m)
 assert.match(shader,/#define ACTOR944 1/)
 // No transient uniform may select the pigment, reflection or final grading path.
 assert.equal(shader.match(/bool edit944=([^;]+);/)[1],'finish944>1.5&&style==3.&&artMode>2.5&&special>.5')
 assert.match(shader,/if\(edit944\)\{\s*c\*=mix/)
 assert.match(shader,/else if\(edit944&&artMode>/)
 assert.match(shader,/outgoingLight=mix\(outgoingLight,.*guard15\)/)
 assert.match(shader,/outgoingLight\+=hit15/)
 assert.match(shader,/if\(left<0\.\)discard/)
 assert.match(shader,/a\*alpha\)/)
 assert.match(shader,/if\(exit34>=0\.\)/)
}
assert.doesNotMatch(compile(surface(null,0,env,{value:0})),/#define ACTOR944 1/)
const basic=new MeshBasicMaterial({map:new Texture()})
nativeFinish(basic,9,env,finish944)
const fixed=compile(basic,ShaderLib.basic)
assert.match(fixed,/if\(look947==3\.&&custom947>\.5&&mode947>2\.5\)\{/)
assert.match(fixed,/toon947\(diffuseColor.rgb,kind947/)
const material=new MeshStandardMaterial()
material.onBeforeCompile=sh=>{
 sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>','if(cut901>0.){discard;}')
}
novaFinish([{material}],env,finish944)
const nova=compile(material,ShaderLib.standard)
assert.match(nova,/if\(novaLook947==3\.&&novaSpecial947>\.5&&novaMode947>2\.5\)\{/)
assert.match(nova,/toon947\(diffuseColor.rgb,novaKind947,.*\+totalEmissiveRadiance;\s*\}\s*if\(cut901>0\.\)/)
console.log('material stability: surface, native and independent dissolve paths passed')
