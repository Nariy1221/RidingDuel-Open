import assert from 'node:assert/strict'
import * as T from 'three'
import {lighting} from '../effects/environment.js'
const scene=new T.Scene(),cards=new T.Group(),canvas=new EventTarget(),compiled=[]
const rig=lighting(scene,{domElement:canvas,compile(group,camera,target){
 assert.equal(target,scene)
 compiled.push(group.children.map(m=>m.material))
}})
const bikes=[0,1].map(()=>new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()))
const base=bikes.map(o=>o.material)
const state={phase:'ready',action:-1,countdown:6,looks:{environment:0,airflow:false}}
const tick=()=>rig.update(cards,state,0,...bikes,{xAt:()=>0,yawAt:()=>0})
tick()
assert.equal(compiled.length,0)
state.looks.environment=3
tick();tick()
assert.equal(compiled.length,1)
bikes.forEach((o,i)=>{assert.equal(o.material,base[i]);assert.notEqual(o.material,compiled[0][i])})
canvas.dispatchEvent(new Event('webglcontextrestored'))
tick()
assert.equal(compiled.length,2)
state.phase='race'
tick()
bikes.forEach((o,i)=>assert.equal(o.material,compiled[0][i]))
state.looks.environment=0
tick()
bikes.forEach((o,i)=>assert.equal(o.material,base[i]))
console.log('PASS race reuses staged materials, countdown untouched, context restore and lights off')
