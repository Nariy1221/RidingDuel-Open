import {escortShadows} from './escort-shadows.js'
import {fx} from '../racing/scene-light.js'
import {grade,syncArt} from '../racing/art-style.js'
import {accent} from './profiles.js'
import {styles} from './attack-paths.js'
import * as T from 'three'
const V=(...x)=>new T.Vector3(...x), C=x=>new T.Color(x)
const palette=[
 [0x92dcff,0xffefcf,0x3c628a,0x78eaff,[-.54,.9,-.55]],
 [0xff9860,0xffcd86,0x454979,0x6bf5ff,[-.54,.39,-.85]],
 [0xc387ff,0xff77ca,0x432080,0xc585ff,[.65,.52,-.64]]
]
const effectColors={0:0x69eaff,14:0xff5299,5:0xff5423,171:0xff5c19,159:0x7dceff,111:0x5bcaff,139:0x5affaf,124:0xae75ff,8:0xda68ff,170:0x72edff}
export function lighting(scene,renderer){
 const dir=V(),env={clock:{value:0},style:{value:3},night:{value:0},special:{value:1},
  environment:{value:1},travel:{value:0},sunDir:{value:dir},pulseAt:{value:V()}}
 for(const k of ['sky','sun','ground','rail','pulse'])env[k]={value:C(0)}
 let last=-1
 function batch(kind,n){
  const geo=new T.PlaneGeometry(1,1)
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:kind?T.AdditiveBlending:T.NormalBlending,
   vertexShader:`varying vec2 v;varying vec3 rgb;
    void main(){v=uv*2.-1.;rgb=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;varying vec3 rgb;
    void main(){float d=dot(v,v);float a=max(0.,1.-d);
    ${kind?'gl_FragColor=vec4(rgb,a*a);':'gl_FragColor=vec4(.012,.009,.031,a*a*rgb.r);'}
    }`})
  const mesh=new T.InstancedMesh(geo,material,n)
  mesh.setColorAt(0,new T.Color(0));mesh.frustumCulled=false;mesh.renderOrder=kind?3:1;mesh.count=0;scene.add(mesh)
  return mesh
 }
 const escort=escortShadows(scene)
 const shadows=batch(0,80),lights=batch(1,120),tmp=new T.Object3D(),col=C(0)
 function tile(mesh,x,y,z,w,h,angle,color,alpha){
  if(mesh.count>=mesh.instanceMatrix.count)return
  tmp.position.set(x,y,z);tmp.rotation.set(-Math.PI/2,angle,0,'YXZ');tmp.scale.set(w,h,1);tmp.updateMatrix()
  mesh.setMatrixAt(mesh.count,tmp.matrix);mesh.setColorAt(mesh.count++,col.copy(color).multiplyScalar(alpha))
 }
 const white=C(0xffffff)
 const cast=(p,size,lift,air,yaw)=>{
  const h=Math.max(0,lift),w=size*(air?1.27:1.05)+.29*h
  const x=p.x-dir.x*Math.min(3.1,h*.41+.24),z=p.z-dir.z*Math.min(3.7,h*.49+.3)
  const power=.61/(1+.22*h)
  tile(shadows,x,.066,z,w,w*(air?.57:1.31),yaw,white,power)
  if(air)for(const i of [-1,1])tile(shadows,x+i*w*.28,.067,z+.2,w*.57,w*.34,i*.4,white,power*.47)
  if(h<1.4)tile(shadows,p.x,.07,p.z,size*.65,size*.72,0,white,.48*(1-h/1.4))
 }

 const wind=C(0),hue=C(0),materials=new WeakMap()
 const u={sky32:env.sky,sun32:env.sun,point32:env.pulseAt,pulse32:env.pulse}
 const declarations='uniform vec3 sky32,sun32,point32,pulse32;'
 function patch(o){
  const base=o.material
  if(materials.has(base))return materials.get(base)
  const mat=base.clone()
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,u)
    shader.vertexShader='varying vec3 pos32;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n pos32=(modelMatrix*vec4(transformed,1.)).xyz;')
    shader.fragmentShader=declarations+'varying vec3 pos32;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 d32=point32-pos32;
     outgoingLight*=vec3(.74)+.27*sky32+.14*sun32;
     outgoingLight+=pulse32*(.16+.35*outgoingLight)/(1.+.065*dot(d32,d32));
     #include <opaque_fragment>`)
   }
   mat.customProgramCacheKey=()=> 'road32'
  if(base.userData.art)grade(mat,base.userData.art)
  const pair=[base,mat]
  materials.set(base,pair);materials.set(mat,pair)
  base.addEventListener('dispose',()=>mat.dispose())
  return pair
 }
 // Compile the actual race materials before launch. Use detached meshes so
 // countdown lighting, loaded maps and the riders' visible poses stay intact.
 let warmed=false
 renderer?.domElement?.addEventListener?.('webglcontextrestored',()=>{warmed=false})
 function warmRiders(me,foe){
  const group=new T.Group(),seen=new Set()
  for(const bike of [me,foe])bike.traverse(o=>{
   if(!o.isMesh||!o.material.isMeshBasicMaterial)return
   const lit=patch(o)[1]
   if(seen.has(lit))return
   seen.add(lit)
   group.add(new T.Mesh(o.geometry,lit))
  })
  if(!seen.size)return
  warmed=true
  try{renderer.compile(group,new T.PerspectiveCamera(),scene)}
  catch(error){console.warn('骑手光照预编译失败，改为首次使用时编译',error)}
 }
 function update(cards,s,t,me,foe,road){
  const {look=3,custom=true,environment=3,airflow=true,trail=false}=s.looks??{}
  const map=s.theme==='wrgp'?0:s.theme?.startsWith('earthbound')?2:1
  if(last!==map){
   last=map
   const row=palette[map]
   ;['sky','sun','ground','rail'].forEach((key,j)=>env[key].value.setHex(row[j]))
   wind.copy(env.rail.value).lerp(white,.5)
   dir.fromArray(row[4]).normalize()
   env.night.value=map===2?.82:map===1?.23:0
  }
  if(syncArt(env))last=-1
  const mode=s.phase==='ready'&&!s.fall?0:environment
  env.clock.value=t;env.style.value=look;env.special.value=+custom;env.environment.value=mode
  const d=!s.fall&&s.action>=0?s.strike:null
  const attacker=d&&cards.children.find(o=>o.userData.p*10+o.userData.i===s.action)
  const target=d&&!d.contact&&cards.children.find(o=>o.userData.p*10+o.userData.i===s.target)
  let p=d?.contact??target?.position??(s.action<10?foe:me).position
  const beats=d&&!d.blocked?d.beats??[d.impact]:[]
  const b=mode>0,c=mode>=2
  const streaks=mode===2||(mode===3&&airflow)
  const wakes=mode>=2&&trail
  shadows.visible=b;lights.visible=c;shadows.count=lights.count=0
  const travel=(s.trackMeters??s.motion?.meters??t*40)*1.85
  env.travel.value=travel%6000
  let power=0
  for(const h of beats){
   const a=s.attackTime-h
   if(a>-.27&&a<.64)power+=a<0?.6*T.MathUtils.smoothstep(a,-.27,0):1.9*Math.exp(-a*6.3)
  }
  hue.setHex(accent(attacker?.actor?.code,effectColors[styles[attacker?.actor?.code]]??0xffa442))
  for(const [i,bike] of [me,foe].entries()){
   const ages=s.fall?(i===s.fall.p?[s.fall.age,s.fall.age-5.68]:[]):[s.hits?.[i]?.age]
   for(const a of ages)if(a>-.27&&a<.64){
    const light=a<0?.6*T.MathUtils.smoothstep(a,-.27,0):1.9*Math.exp(-a*6.3)
    if(light>power){power=light;p=bike.position;hue.setHex(0xff8827)}
   }
  }
  env.pulse.value.copy(hue).multiplyScalar(c?power:0)
  env.pulseAt.value.copy(p);fx.flash861.value.copy(env.pulse.value);fx.hit861.value.copy(p)
  for(const o of cards.children){
   if(s.fall||!b||o.fixed||!o.visible||o.userData.i>=5||o.userData.id===5||o.userData.p&&foe.position.z>8)continue
   const pos=o.position,size=o.currentSpan,air=o.actor?o.actor.lift>.5:size>=5
   if(o.entering||!escort.cast(o,road?.space,dir))cast(pos,size,pos.y,air,o.rotation.y)
   if(wakes){
    const v=(o.userData.p?s.motion?.otherV??s.race?.enemySpeed:s.motion?.v??s.race?.speed)??145
    const scale=Math.min(1.4,v/151.2)*(o===attacker?1.65:1)
    for(const side of [-1,1]){
     const q=(travel*.065+(o.escortRole??o.userData.i)*.37+side*.14)%1
     tile(lights,pos.x+size*(air?.32:.19)*side,pos.y+o.height*o.scale.x*.43,pos.z+size*.21+q*.55,.047*scale,scale*(1.1+size*.27),-.045*side,wind,(air?.53:.64)*Math.sin(q*Math.PI))
    }
   }
  }
  escort.finish()
  // The stadium feed and the chase pass both need the riding program.
  // Keep the same material through countdown without starting trails or hits.
  const bikeLit=b||(s.theme==='anime'&&s.phase==='ready'&&environment>0)
  for(const bike of [me,foe]){
   bike.traverse(o=>{if(o.isMesh&&o.material.isMeshBasicMaterial){const pair=patch(o);if(pair[0].userData.art)pair[1].map=pair[0].map;o.material=pair[+bikeLit]}})
   if(s.fall||!b||!bike.visible)continue
   const q=bike.position
   cast(q,2.3,.08,false,0)
   if(wakes)for(const side of [-1,1]){
    tile(lights,q.x+.32*side,.14,q.z+2.1,.086,3.1,-side*.045,wind,.6)
    tile(lights,q.x+.32*side,.13,q.z+2.1,.41,3.44,-side*.045,wind,.14)
   }
  }
  if(!warmed&&renderer?.compile&&!bikeLit&&environment>0&&s.countdown>0)warmRiders(me,foe)
  if(c){
   if(!s.fall&&streaks)for(let j=0;j<36;j++){
    const z=((travel*1.38+j*14.77)%48)-37,x=(j%2?1:-1)*(3+(j*2.3)%7)
    tile(lights,x+road.xAt(z),.11+(j*1.47)%2.6,z,.034,1.08+(j%5)*.41,-road.yawAt(z),wind,.38)
   }
   if(power>.002){
    const a=power/(1+p.y*p.y*.036)
    tile(lights,p.x,.094,p.z,11,13,0,hue,.85*a)
    tile(lights,p.x,.096,p.z,4,6,0,hue,1.4*a)
   }
  }
  for(const m of [shadows,lights])m.visible=m.visible&&m.count>0;for(const m of [shadows,lights])if(m.visible&&m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
 }
 return {env,update}
}

// Keep the generic meshes and legacy pack materials intact. Apply the
// common finish after their own lighting so missing actors stay playable.
export function basicFinish(body,env){
 for(const m of body.children){
  const mat=m.material
  if(!mat||!mat.isMeshStandardMaterial&&!mat.isMeshBasicMaterial)continue
  const previous=mat.onBeforeCompile
  mat.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer)
   Object.assign(shader.uniforms,env)
   shader.fragmentShader='uniform float style,clock,environment;uniform vec3 sky,sun;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float lum=dot(outgoingLight,vec3(.22,.67,.11));
    if(style==1.)outgoingLight*=vec3(.94,1.02,1.12);
    if(style==2.||style==3.)outgoingLight+=vec3(.16,.32,.52)*lum*(.55+.45*sin(gl_FragCoord.x*.045+clock))*(style==2.?1.4:.65);
    if(style==4.)outgoingLight*=.72+.68*smoothstep(.25,.3,lum);
    if(style==5.)outgoingLight=vec3(.05,.73,1.)*(.24+lum)*(.82+.18*sin(gl_FragCoord.y*1.9+clock*6.));
    if(style>0.&&environment>.5)outgoingLight*=.77+.18*sky+.13*sun;
    #include <opaque_fragment>`)
  }
 }
}
