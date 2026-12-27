import * as T from 'three'

// Preview overrides never mutate pack profiles or shared materials.
export const previews=new Map()
export const palettes={
 accel_cone:['#ff4da6','#38ff9c'],
 radiant_glow:['#ffd86b','#fffad8'],
 dark_aura:['#9f41ff','#e09cff'],
 flame_cloak:['#ff2417','#ffbf39']
}
const common=`
 uniform float clock59,power59,drive59;
 uniform vec3 main59,tail59;
 varying vec2 st;
`
const coneVS=common+`
 varying float rim;
 void main(){
  st=uv;
  vec4 p=modelViewMatrix*vec4(position,1.);
  rim=pow(1.-abs(dot(normalize(normalMatrix*normal),isOrthographic?vec3(0.,0.,1.):normalize(-p.xyz))),2.);
  gl_Position=projectionMatrix*p;
 }`
const coneFS=common+`
 varying float rim;
 void main(){
  float x=st.x*6.283185,y=st.y,t=clock59*(.92+drive59*.43);
  float line=pow(.5+.5*cos(25.*x+sin(9.*x)+y*.8),14.);
  float ridge=pow(.5+.5*cos(22.*y-8.*t+sin(x*5.)*.36),9.);
  float lip=exp(-abs(y-.825)*62.)+.42*exp(-abs(y-.86)*115.);
  float a=(.034+.16*rim+.32*line*(.45+ridge)+.28*ridge+.51*lip)*smoothstep(.01,.29,y)*(1.-smoothstep(.85,1.,y));
  gl_FragColor=vec4(mix(main59,vec3(1.,.67,.86),lip*.65),a*power59);
  #include <colorspace_fragment>
 }`
const spriteVS=common+`
 attribute vec4 seed;
 varying float fade,kind;
 void main(){
  st=uv;kind=seed.w;
  float a=seed.x*6.283185;
  float age=fract(seed.y+clock59*(.33+.39*seed.z));
  float r=.12+.28*seed.z;
  vec3 p=vec3(sin(a)*r,age*.59-.23,cos(a)*r*.66);
  vec2 scale=vec2(.027+.043*seed.z);
  fade=sin(3.14159*age);
  #ifdef FLAME_CLOAK
   p.x*=.84;p.y=age*.34-.12+.08*seed.z;p.z-=age*.3*drive59;
   if(kind<.5){scale=vec2(.091,.27)*(.55+seed.z);p.y-=.034;}
   else scale=vec2(.012,.028)*(.48+seed.z);
  #endif
  #ifdef DARK_AURA
   p.x+=sin(age*6.+a)*.065;
   scale=vec2(.14,.23)*(.54+age);
  #endif
  #ifdef ACCEL_CONE
   age=fract(seed.y+clock59*(1.12+.63*drive59));
   fade=sin(age*3.14159);
   p=vec3(sin(a)*(.16+.26*seed.z),cos(a)*.19,-.03-age*(.46+.23*drive59));
   p.xy*=1.+.18*age+.34*(.5-uv.y);
   p.z+=(uv.y-.5)*(.18+.18*drive59);
   scale=vec2(.019,.016);
  #endif
  vec4 mv=modelViewMatrix*vec4(p,1.);
  mv.xy+=position.xy*scale*length(modelViewMatrix[0].xyz);
  gl_Position=projectionMatrix*mv;
 }`
const spriteFS=common+`
 varying float fade,kind;
 void main(){
  vec2 d=st*2.-1.;
  float a=max(0.,1.-length(d));
  vec3 col=tail59;
  #ifdef ACCEL_CONE
   a=exp(-abs(d.x)*5.)*sin(st.y*3.14159);col=mix(tail59,main59,step(.7,kind));
  #endif
  #ifdef RADIANT_GLOW
   a=a*a*.65+exp(-abs(d.x*d.y)*54.)*a*1.6;
   col=mix(main59,tail59,a);
  #endif
  #ifdef DARK_AURA
   float w=sin(d.y*6.-clock59*4.+kind*7.)*.21;
   float f=length(vec2(d.x+w,d.y));
   a=.52*(1.-smoothstep(.22,1.,f));
   col=mix(vec3(.028,.002,.055),main59,.28*smoothstep(.27,.65,f));
  #endif
  #ifdef FLAME_CLOAK
   if(kind<.5){
    float y=st.y,x=d.x+y*(.27*sin(y*9.-clock59*7.+kind*53.)+.19*sin(17.*y-clock59*11.));
    float f=abs(x)+y*.82;
    a=(1.-smoothstep(.62,1.,f))*smoothstep(.0,.28,y)*(1.-y*y)*.49;
    col=mix(tail59,main59,smoothstep(.18,.7,f));
   }
  #endif
  gl_FragColor=vec4(col,a*power59*fade);
  #include <colorspace_fragment>
 }`

// All motes in one draw. Deterministic seeds also give repeatable orthographic stills.
function motes(){
 const pos=[],uv=[],seed=[],index=[]
 for(let i=0;i<84;i++){
  const j=i*4
  for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]]){
   pos.push(x-.5,y-.5,0);uv.push(x,y)
   seed.push(i*.618034%1,i*.4138%1,(i*.75487+.25)%1,i*.32313%1)
  }
  index.push(j,j+1,j+2,j,j+2,j+3)
 }
 const g=new T.BufferGeometry()
 for(const [name,a,n] of [['position',pos,3],['uv',uv,2],['seed',seed,4]])g.setAttribute(name,new T.Float32BufferAttribute(a,n))
 g.setIndex(index)
 return g
}
export function createAura(parent,root,tracks,cfg){
 const group=new T.Group(),box=new T.Box3(),size=new T.Vector3()
 parent.add(group)
 const uniforms={clock59:{value:0},power59:{value:0},drive59:{value:0},main59:{value:new T.Color()},tail59:{value:new T.Color()}}
 let current
 function clear(){
  for(const m of group.children){m.geometry.dispose();m.material.dispose()}
  group.clear()
 }
 function add(g,v,f){
  const m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:v,fragmentShader:f,uniforms,
   defines:{[current.toUpperCase()]:1},transparent:true,depthWrite:false,side:T.DoubleSide,
   blending:current==='dark_aura'?T.NormalBlending:T.AdditiveBlending}))
  m.material.forceSinglePass=true;m.frustumCulled=false;m.raycast=()=>{};group.add(m)
 }
 function select(name){
  clear();current=name
  if(!palettes[name])return
  const [main,tail]=palettes[name]
  uniforms.main59.value.set((cfg.aura===name&&cfg.auraColor)||main)
  uniforms.tail59.value.set((cfg.aura===name&&cfg.trailColor)||tail)
  if(name==='accel_cone'){
   const path=Array.from({length:37},(_,i)=>new T.Vector2(.56*i/36,.54-.81*(i/36)**2))
   add(new T.LatheGeometry(path,72).rotateX(Math.PI/2).scale(1.08,.414,1),coneVS,coneFS)
  }
  add(motes(),spriteVS,spriteFS)
 }
 function update(clip){
  const name=previews.get(root.actor.code)??cfg.aura
  if(name!==current)select(name)
  const u=tracks[0].material.uniforms,drive=root.drive??.65
  const power=!palettes[current]||clip==='Death'||u.exit34.value>=0?0:
   u.alpha.value*(1-.76*root.guard)*(1-.93*u.silence.value)*(clip==='Attack'||clip==='Summon'?1.24:.72+.24*drive)
  group.visible=power>.001
  for(const {material:{uniforms:m}} of tracks){
   m.edge59.value.copy(uniforms.main59.value).multiplyScalar(power*(current==='radiant_glow'?1.55:.76))
   m.shade59.value=current==='dark_aura'?1-.66*power:1
  }
  if(!group.visible)return
  // Follow animated vertex caches, including the original entrance flight.
  box.makeEmpty()
  for(const {pos} of tracks)for(let j=0;j<pos.count;j+=5)box.expandByPoint(size.fromBufferAttribute(pos,j))
  box.getCenter(group.position);size.copy(root.dimensions)
  group.scale.setScalar(Math.max(size.x,size.y,size.z,.01))
  uniforms.clock59.value=root.still59 ? .57 : performance.now()*.001
  uniforms.drive59.value=drive;uniforms.power59.value=power
 }
 return {update,dispose:clear,get preset(){return current}}
}
