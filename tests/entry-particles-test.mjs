import assert from 'node:assert/strict'
import * as T from 'three'
import {localLight} from '../effects/light1042.js'

const starts=Array(18).fill(99)
starts[1]=102
const frames=Array.from({length:81},(_,i)=>Array(216).fill(i/100))
const valid={starts,frames}
for(const entryParticles of [undefined,{}, {starts,frames:frames.slice(1)}, {starts,frames:[[],...frames.slice(1)]},valid]){
 const o=new T.Group(),root=new T.Group(),g=new T.BufferGeometry()
 o.add(root)
 o.actor={code:7841112,parts:[[0]],images:[new T.Texture()],entryParticles}
 const pos=new T.Float32BufferAttribute(new Float32Array(9),3)
 g.setAttribute('position',pos).setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(6),2)).setIndex([0,1,2])
 const rig={names:['HANE'],j:Array(3).fill([0,0,0,0]),w:Array(3).fill([1,0,0,0])}
 const light=localLight(o,{geometry:g,pos},rig,new Float32Array(9))
 const tick=u=>light.update(0,0,0,u,0,0)
 const particles=root.children.find(m=>m.material.isMeshBasicMaterial)
 assert.equal(!!particles,entryParticles===valid)
 tick(0)
 assert.ok(!particles?.visible)
 tick(3.35)
 assert.ok(root.children.some(m=>m.visible&&m.material.isShaderMaterial))
 if(particles){
  assert.ok(particles.visible)
  assert.ok(Math.abs(particles.geometry.attributes.position.getX(0)-.015)<1e-6)
  assert.equal(particles.geometry.attributes.position.getX(4),0)
  light.fade(.5)
  assert.equal(particles.material.opacity,.465)
  tick(6)
  assert.ok(!particles.visible)
 }
 light.dispose()
 assert.equal(root.children.length,0)
}
console.log('Optional entrance particles and independent wing lighting passed')
