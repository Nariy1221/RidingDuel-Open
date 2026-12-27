import {refreshNormals} from './deform.js'
import {env,atmosphere,specular,bodyLight,fabricLight} from './track-light.js'
import * as T from 'three'
export const bayState={value:new T.Vector3()}
export {upgraded}
export const mode={value:3},sun={value:new T.Vector3()},sky={value:new T.Color()},key={value:new T.Color()},fog={value:new T.Color()},strength={value:1}
const hd=new WeakMap(),hooks=[],seen=new WeakSet(),worlds=new WeakSet()
import {fx,declarations,lighting} from './scene-light.js'
const originalPaint=[{value:null},{value:null}]
export const active858=()=>mode.value!==0
const texture864=active858
const upgraded={value:1}
export function startArt(){
 const field=document.getElementById('artStyle')
 if(!field)return
 try{field.value=localStorage.getItem('riding.art.v1')??'3'}catch{}
 if(field.selectedIndex<0)field.value='3'
 function apply(){
  mode.value=Number(field.value)
  hooks.forEach(f=>f(mode.value))
 }
 field.onchange=()=>{
  apply()
  try{localStorage.setItem('riding.art.v1',field.value)}catch{}
 }
 apply()
}
export function lightArt(root,hemi,light,haze,cheap,district){
 sun.value.copy(light.position).normalize();sky.value.copy(hemi.color);key.value.copy(light.color);fog.value.copy(haze.color)
 fx.dusk861.value=0
 if(district){
  const {angle,night}=district.stats()
  if(district.id==='wrgp-circuit'){
   fx.dusk861.value=4*night*(1-night)
   sun.value.set(Math.cos(angle+.7)*(1-night),1,-Math.sin(angle+.7)*(1-night)).normalize()
   sky.value.setRGB(.68-.46*night,.81-.46*night,1-.32*night)
   key.value.setRGB(1-.38*night,.93-.19*night,.81+.19*night)
  }else{
   sun.value.set(.54,.84,-.45).normalize()
   sky.value.setRGB(.46,.34,.83);key.value.setRGB(.94,.68,1)
  }
 }
 strength.value=cheap||document.getElementById('quality')?.value==='low'?.68:1
 if(!root||worlds.has(root))return
 worlds.add(root)
 for(const top of Array.isArray(root)?root:[root])top.traverse?.(o=>{
  if(o.isMesh)for(const m of [].concat(o.material))if(m&&!m.transparent&&!m.isRawShaderMaterial)grade(m,0)
 })
}
export function syncArt(env){
 if(!mode.value)return false
 env.sunDir.value.copy(sun.value);env.sky.value.copy(sky.value);env.sun.value.copy(key.value)
 return true
}
export function grade(m,role,refresh=false){
 if(refresh&&m.customProgramCacheKey()==="wii-rider-fill")seen.delete(m)
 if(seen.has(m))return m
 seen.add(m)
 const old=m.onBeforeCompile,k=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>k+'art-style-'+role+!!m.userData.pilot+(m.userData.lens||0)+!!m.userData.helmet+'paint'+(m.userData.paint862||0)
 m.onBeforeCompile=function(sh,r){
  old.call(this,sh,r)
  const marker='#include <colorspace_fragment>'
  if(sh.fragmentShader.includes("uniform vec3 artSun")||!sh.fragmentShader.includes(marker))return
  Object.assign(sh.uniforms,env,fx,{bay39:bayState,upgrade858:upgraded,artMode:mode,artSun:sun,artSky:sky,artKey:key,artFog:fog,artPower:strength})
  if(m.userData.pilot){
   sh.vertexShader='attribute vec4 pilotTint; varying vec4 vTint;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTint=pilotTint;')
   sh.fragmentShader='varying vec4 vTint;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(upgrade858>.5&&artMode>.5){if(vTint.w>1.5) diffuseColor=vec4(vTint.rgb,1.); else if(vTint.w<.5 && vTint.r>.1) diffuseColor.rgb*=vTint.rgb;}')
  }
  if(m.userData.paint862){
   sh.uniforms.paint862=originalPaint[m.userData.paint862-1]
   sh.fragmentShader='uniform sampler2D paint862;\n'+sh.fragmentShader
  }
  const smooth864=role===1||role===2||!!m.userData.lens
  if(smooth864){
   sh.vertexShader='varying vec3 smooth864;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsmooth864=normalMatrix*normal;')
   sh.fragmentShader='varying vec3 smooth864;\n'+sh.fragmentShader
  }
  const custom=m.isShaderMaterial
  if(custom&&role!==4)return
  if(!custom){
   if(!sh.vertexShader.includes('#include <project_vertex>'))return
   sh.vertexShader='varying vec3 artPos;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nartPos=mvPosition.xyz;')
  }
  sh.fragmentShader=atmosphere+specular+declarations+(custom?'':'varying vec3 artPos;\n')+'uniform vec3 bay39;uniform vec3 artSun,artSky,artKey,artFog; uniform float upgrade858,artMode,artPower;\n'+sh.fragmentShader.replace(marker,`
  #ifdef ACTOR944
  if(raw944){}else if(edit944&&artMode>.5){
   vec3 ac=gl_FragColor.rgb;
   float dist944=smoothstep(13.,110.,eye.z);
   ac*=mix(vec3(1.),vec3(1.055,.962,.944),dusk861);
   ac*=1.-.13*(1.-smoothstep(.01,.94,local.y));
   if(on861>.5){
    vec3 delta944=local-hit861;
    ac+=min(flash861,vec3(1.4))*(.046+.18*nv)/(1.+.12*dot(delta944,delta944));
   }
   gl_FragColor.rgb=mix(ac,artFog,.14*dist944);
  }else
  #endif
  if(artMode>.5){
   vec3 ac=gl_FragColor.rgb;
   vec3 ap=${custom?'-eye':'artPos'};
   float lum=dot(ac,vec3(.213,.715,.072));
   float farMix=smoothstep(13.,110.,-ap.z);
   vec3 ambiance=mix(artSky,artKey,.38);
   ${role===0?`
    ac=mix(vec3(lum),ac,1.02-.29*farMix);
    ac*=mix(vec3(1.),ambiance,.09);
    ac=mix(ac,artFog,.115*farMix);
    if(rev864>.5&&upgrade858>.5){
     if(artMode<1.5)ac=mix(ac,floor(ac*24.+.5)/24.,.38);
     else if(artMode<2.5)ac*=vec3(.94,.985,1.03);
     ac=mix(ac,artFog,.08*farMix);
    }
   `:`
    vec3 an=cross(dFdx(ap),dFdy(ap));an*=inversesqrt(max(dot(an,an),1e-18));
    ${smooth864||custom?`
    vec3 sn864=${custom?'norm':'smooth864'};
    if(rev864>.5&&upgrade858>.5&&dot(sn864,sn864)>.00001){
     sn864=normalize(sn864);
     if(dot(an,sn864)<0.)sn864=-sn864;
     an=normalize(mix(an,sn864,.88*smoothstep(.45,.88,dot(an,sn864))));
    }`:''}
    vec3 av=normalize(-ap),al=mat3(viewMatrix)*artSun;
    float nl=dot(an,al),rim=pow(1.-clamp(dot(an,av),0.,1.),3.);
    float lit=artMode<1.5?smoothstep(-.14,-.055,nl):smoothstep(-.81,.96,nl);
    float gloss=${role===1?'.085':role===4?'.048':'.016'};
    vec3 shade=mix(vec3(.57,.67,.81)*mix(vec3(1.),artSky,.23),vec3(1.063,1.028,.986)*mix(vec3(1.),artKey,.19),lit);
    vec3 finish=ac*shade+artSky*(${role===1?'.002+.013*rim':'.012+.052*rim'});
    if(artMode<2.5)finish=mix(vec3(lum),finish,artMode<1.5?1.14:1.08);
    if(artPower>.9){
     float h=max(0.,dot(an,normalize(av+al)));
     float roof=(reflect(-av,an)*mat3(viewMatrix)).y;
     finish+=gloss*(1.-.76*smoothstep(.38,.95,lum))*(artKey*pow(h,38.)*.56+artSky*(.17*rim+.19*(1.-smoothstep(.02,.17,abs(roof-.36)))));
    }
    ac=mix(ac,finish,${role===3?'.12':role===4?'.57':role===2?'.68':'.92'});
    ac=mix(ac,artFog,.105*farMix);
    ${role===4?'if(rev864>.5){'+lighting+'}':role===1||role===2?lighting:''}
    ${role===1||role===2||role===4?`
    if(rev864>.5&&upgrade858>.5){
     float elev864=(cameraPosition+ap*mat3(viewMatrix)).y;
     float low864=1.-smoothstep(.01,.94,elev864);
     float red864=smoothstep(.045,.4,ac.r-max(ac.g,ac.b));
     float sp864=max(0.,dot(an,normalize(av+al)));
     float paint864=smoothstep(.065,.43,lum);
     float coat864=${role===1?'(.14*paint864+.72*red864)':role===2?'.045':'.13'};
     ${role===2?'ac=mix(ac,min(ac,diffuseColor.rgb*1.16+vec3(.018)),.62);':''}
     ac*=1.-low864*(artMode>2.5?.22:.105);
     if(artMode>1.5){
      ac+=artKey*coat864*pow(sp864,artMode>2.5?54.:33.)*.115;
      ac+=artSky*rim*paint864*${role===1?'.029':'.012'};
     }
     ac=mix(ac,ac*vec3(1.045,.92,.88)+vec3(.013,.006,.012),.54*dusk861);
    }`:''}
   `}
   if(upgrade858>.5){
    ${m.userData.lens?`
    vec3 sd858=reflect(-av,an)*mat3(viewMatrix);
    float shine858=exp(-abs(sd858.y+.53)*14.);
    if(${m.userData.lens}==1){
     vec3 mirror858=mix(vec3(.19,.16,.175),vec3(.51,.60,.67),smoothstep(-.92,.14,sd858.y));
     mirror858+=vec3(.038,.064,.086)+vec3(.57,.73,.84)*shine858*.62+vec3(.13,.18,.22)*rim;
     ac=mix(ac,mirror858*mirror858*mix(vec3(1.),artSky,.38),artMode>2.5?.64:.77);
    }else{
     ac+=smoothstep(.04,.18,ac.b-ac.r)*vec3(.07,.12,.21)*(.26*smoothstep(-.17,.16,sd858.y)+.63*shine858);
    }`:''}
   ${m.userData.paint862?`
   vec3 src862=texture2D(paint862,vMapUv).rgb;
   float level862=dot(src862,vec3(.213,.715,.072));
   vec3 albedo862=diffuseColor.rgb;
   float dark862=1.-smoothstep(.043,.18,level862);
   float red862=smoothstep(.04,.18,src862.r-src862.g);
   vec3 restored862=mix(albedo862,src862,.38+.6*dark862);
   restored862=mix(restored862,src862,red862*.35);
   vec3 diffuse862=restored862*mix(vec3(.58,.63,.73),vec3(.96,.94,.925),lit);
   ac=mix(ac,diffuse862,.36+.52*dark862+.1*red862);
   ac=min(ac,restored862*1.15+vec3(.009+.021*rim));
   ac-=max(ac-vec3(.69),vec3(0.))*.48;
   `:''}
   float y858=dot(ac,vec3(.213,.715,.072));
   ${role===0?'ac=mix(ac,artFog,.15*farMix)*vec3(.85,.91,.98);':role===4?`
    float edge858=pow(rim,.72);
    vec3 hue858=mix(vec3(.53,.72,1.),artSky,.5);
    ac*=mix(vec3(.61,.72,.89),vec3(1.17,1.10,1.02),lit);
    ac+=hue858*edge858*(.095+.11*lit)*(1.-smoothstep(.4,1.,y858));
    ac=mix(ac,artFog,.14*farMix);`:''}
   }
   ${m.userData.helmet||m.userData.paint862===1?`
   // The two atlases encode different reds. Match the enamel before reflections.
   float enamel=smoothstep(.025,.12,diffuseColor.r-max(diffuseColor.g,diffuseColor.b));
   vec3 coat=vec3(.54,.021,.036)*(.60+.39*lit)*(.78+.30*smoothstep(.06,.68,diffuseColor.r));
   ac=mix(ac,coat,.93*enamel);
   `:''}
   ${role===1?bodyLight:m.userData.lens?`
   if(reflectionWeight>0.){
    vec3 ray875=reflect(-av,an)*mat3(viewMatrix);
    vec3 lens875=sampleProbe(ray875,cameraPosition+ap*mat3(viewMatrix));
    ac=mix(ac,lens875*lens875*vec3(.65,.79,1.),.32*reflectionWeight);
   }`:role===2?fabricLight:''}
   ${m.userData.helmet||m.userData.paint862===1?`
   ac.gb=mix(ac.gb,min(ac.gb,vec2(.085,.14)*ac.r),.78*enamel);
   `:''}
   ${role===0?`
   if(artMode<1.5)ac*=vec3(1.20,1.13,1.04);
   else if(artMode<2.5)ac=ac*vec3(.83,.95,1.12)+vec3(.001,.005,.012);
   `:`
   if(artMode<1.5){
    float band=smoothstep(-.16,-.08,nl);
    ac*=mix(vec3(.68,.69,.84),vec3(1.42,1.31,1.18),band);
    ac=mix(vec3(dot(ac,vec3(.21,.72,.07))),ac,1.14);
   }else if(artMode<2.5){
    ac*=mix(vec3(.63,.83,1.14),vec3(1.22,1.11,1.06),lit);
    ac+=vec3(.008,.022,.052)*(1.-lit)+vec3(.15,.28,.39)*rim;
   }
   `}
   gl_FragColor.rgb=max(ac,vec3(0.));
   ${m.userData.pilot&&(m.userData.paint862===1||role===2||m.userData.lens)?`
   if(bay39.z>.5 && artMode>2.5){
   ${m.userData.paint862===1?'#define BODY39':role===2?'#define SUIT39':'#define LENS39'}
float vis39=smoothstep(120.,180.,abs(bay39.y+70.))+smoothstep(12.,42.,abs(bay39.x));
vis39=mix(.24,1.,min(1.,vis39));
vec3 old39=max(ac,vec3(0.))*mix(vec3(.68,.76,.88),vec3(1.),vis39);
gl_FragColor.rgb=old39;
if(artMode>2.5){
 vec3 local39=cameraPosition+ap*mat3(viewMatrix);vec3 wp=vec3(bay39.x+local39.x,bay39.y-local39.z,local39.y);
 float roof=(1.-smoothstep(125.,177.,abs(wp.y+70.)))*(1.-smoothstep(17.,44.,abs(wp.x)));
 float wash=.5+.5*cos(.314159*(wp.y-1.));
 float h39=smoothstep(.12,1.25,wp.z-0.);
 vec3 src=diffuseColor.rgb;
 vec3 N39=normalize(smooth864+vec3(1.e-7));
 vec3 eye39=normalize(-ap);
 N39*=dot(N39,eye39)<0.?-1.:1.;
 vec3 nw=N39*mat3(viewMatrix);
 float key39=dot(nw,artSun);
 float fill39=clamp(.48+.5*nw.y,0.,1.);
 float tone39=smoothstep(-.19,.035,key39)*.57+.43*smoothstep(-.72,.93,key39);
 float edge39=pow(1.-clamp(dot(N39,eye39),0.,1.),3.);
 vec3 env39=reflect(-eye39,N39)*mat3(viewMatrix);
 float ribbon39=1.-smoothstep(.022,.098,abs(env39.y-.31));
 float rim39=smoothstep(.80,.91,env39.y)*(1.-smoothstep(.94,1.,env39.y));
 float lamp39=roof*(.36+.64*wash);
 float red39=smoothstep(.025,.145,src.r-max(src.g,src.b))*smoothstep(.028,.2,src.r);
 red39*=1.-smoothstep(.18,.43,src.g/max(.001,src.r));
 float shade39=max(1.-vis39,roof*.65);
 vec3 settled39=mix(vec3(.72,.80,.96),vec3(1.,.987,.975),vis39);
 vec3 c39=max(ac,vec3(0.))*settled39;
 #ifdef BODY39
 vec3 pigment39=mix(src,texture2D(paint862,vMapUv).rgb,.33);
 float ivory39=smoothstep(.26,.68,min(pigment39.r,pigment39.g))*(1.-red39);
 vec3 vermilion39=pigment39*vec3(1.22,.79,.81);
 vermilion39*=.65+.31*tone39+.115*fill39-.085*shade39;
 vermilion39+=vec3(.039,.002,.005)*h39*(.66+lamp39);
 vermilion39+=vec3(.050,.017,.022)*tone39*vis39;
 vermilion39+=vec3(.038,.015,.023)*edge39;
 vermilion39*=.8+.2*smoothstep(.08,.65,wp.z-0.);
 c39=mix(old39,vermilion39,red39*(.54+.34*shade39));
 c39=mix(c39,min(pigment39*settled39*(.73+.19*tone39),vec3(.86)),ivory39*.68);
 if(artMode>2.5){
  float streak=(ribbon39*.059+rim39*.044)*(.38+.62*fill39);
  c39+=red39*vec3(.91,.72,.85)*(streak*(1.+lamp39)+(.032+.036*lamp39)*edge39);
  c39+=red39*roof*vec3(.031,.007,.016)*wash*h39;
  c39+=ivory39*roof*vec3(.008,.045,.068)*h39;
 }
 gl_FragColor.rgb=c39;
 #else
 if(artMode>2.5){
  #ifdef SUIT39
  float cloth=smoothstep(.017,.155,max(src.b,src.r));
  c39=mix(c39,src*(vec3(.69,.78,.98)+vec3(.36,.25,.09)*tone39),.52);
  c39+=cloth*vec3(.013,.03,.06)*fill39*(.5+lamp39);
  c39+=cloth*edge39*vec3(.05,.09,.14);
  c39+=red39*vec3(.08,.009,.003);
  #else
  c39+=vec3(.03,.084,.119)*(ribbon39+edge39)*(.4+lamp39);
  #endif
  gl_FragColor.rgb=c39;
 }
 #endif
}

   }`:''}
  }
  ${marker}`)
 }
 m.needsUpdate=true;return m
}
export function riderArt(body,j){
 const parts=body.children
 originalPaint[j].value=parts[0].material.map
 for(const o of parts)if(o.material===parts[0].material)o.material.userData.paint862=j+1
 const lens=parts[j?17:26]
 lens.material=lens.material.clone();lens.material.userData.lens=j?2:1
 if(!j){
  parts[25].material=parts[25].material.clone()
  parts[25].material.userData.helmet=true
 }
 for(const o of parts.slice(0,-1))o.material.userData.pilot=!j
 if(parts.length!==(j?19:28))return
 const g=parts[j?16:22].geometry,uv=g.attributes.uv,orig=g.index,keep=[]
 const [u,v]=j?[.00781,.02344]:[.00949,.02261],shell=i=>Math.abs(uv.getX(i)-u)<.00001&&Math.abs(uv.getY(i)-v)<.00001
 for(let i=0;i<orig.count;i+=3){const tri=orig.array.subarray(i,i+3);if(!tri.every(shell))keep.push(...tri)}
 if(orig.count-keep.length===(j?98:96)*3){
  const clean=new T.Uint16BufferAttribute(keep,1)
  g.setIndex(clean)
 }
 for(const [k,o] of parts.entries()){
  if(k===parts.length-1)continue
  const role=o.material.userData.helmet||k<(j?9:17)?1:k<(j?13:22)?2:3
  o.material.userData.art=role;grade(o.material,role)
 }
 {
  for(const i of [0,j?9:17]){
   const m=parts[i].material,base=m.map
   let tex
   const swap=style=>{m.map=texture864()&&hd.get(m)?hd.get(m):style&&tex?tex:base}
   hooks.push(swap)
   const ready=()=>{
    if(!base.image?.width)return
    try{tex=makeFinish(T,base,j,i?'suit':'shell');swap(mode.value)}catch{m.map=base}
   }
   const poll=setInterval(()=>{if(base.image?.width){clearInterval(poll);ready()}},250)
   setTimeout(()=>clearInterval(poll),20000)
  }
 }
 const covered=new Set()
 for(let i=0;i<parts.length-1;i++){
  const m=parts[i].material
  if(covered.has(m))continue
  covered.add(m)
  const id=j&&i===4?'disk':j&&i===6?'screen':!j&&i===26?'visor':(j?'w':'r')+(i<(j?9:17)?'body':i<(j?13:22)?'suit':'face')
  if(id.endsWith('face')&&m!==parts[j?17:25].material)continue
  const base=m.map,legacy=i===0||i===(j?9:17)
  const update=()=>{if(texture864()&&hd.get(m))m.map=hd.get(m);else if(!legacy)m.map=base}
  hooks.push(update)
  if(window.riderMesh)new T.TextureLoader().load('/art/'+id+'.png',t=>{
   t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
   hd.set(m,t);update()
  })
 }
 hooks.forEach(f=>f(mode.value))
}

function makeFinish(T,base,j,type){
 const image=base.image
 if(!image?.width)return null
 const atlas=document.createElement('canvas'),p=atlas.getContext('2d')
 const W=type==='shell'?1024:512,H=type==='helmet'?256:W
 atlas.width=1024;atlas.height=1024*H/W
 p.scale(atlas.width/W,atlas.height/H)
 p.imageSmoothingQuality='high';p.drawImage(image,0,0,W,H)
 p.lineJoin='round';p.lineCap='round'
 function path(d,col,w,dashes=[]){
  p.setLineDash(dashes);p.lineWidth=w;p.strokeStyle=col;p.stroke(new Path2D(d))
 }
 function edge(d,w=1){
  p.save();p.translate(0,1.1*w);path(d,'#fff2d65c',w*.78);p.restore()
  path(d,'#1e1b31bb',w)
 }
 function seams(d,light=false){
  edge(d,1.04)
  p.save();p.translate(1.8,2);path(d,light?'#4e516599':'#cbd7e4a8',.74,[1.7,1.72]);p.restore()
 }
 function disk(x,y,r,fill){
  p.fillStyle=fill;p.beginPath();p.arc(x,y,r,0,2*Math.PI);p.fill()
 }
 function rivet(x,y,r,amber=false){
  disk(x,y,r,'#161827');disk(x,y,r*.81,amber?'#8e4627':'#767c8b')
  disk(x,y,r*.62,amber?'#d97b39':'#393848');disk(x,y,r*.43,amber?'#f4a352':'#858796')
  disk(x-.16*r,y-.31*r,r*.16,'#fff1cc')
 }
 function bar(x,y,w,dy,n,steel=false){
  for(let i=0;i<n;i++)path('M'+(x+i*dy)+' '+y+'l'+w+' '+(-w*.34),steel?'#363849a0':'#fbe8bf65',1.25)
 }
 if(type==='suit'){
  // Repeatable twill; mipmaps remove subpixel threads at racing distance.
  p.save();p.globalCompositeOperation='soft-light'
  for(let x=-512;x<512;x+=2.5){
   path('M'+x+' 0l512 512','#02091917',.74)
   path('M'+(x+.9)+' 0l512 512','#ffefd914',.68)
  }
  p.restore()
  if(!j){
   for(const d of ['M269 45L275 233L285 265L378 259','M286 48Q313 32 331 61L364 123L404 120','M263 331L299 316L340 313','M397 200L401 247L393 270L396 321','M501 199L496 249L504 276','M56 251L51 350L46 394','M60 431L57 492','M115 255L108 357L105 386','M425 22Q449 64 476 69L484 118'])seams(d)
   path('M273 47L278 207L289 257L376 253','#7392aa80',1.9)
   path('M283 43L307 43Q322 40 337 60L370 118','#506889',1.25)
   for(const [x,y,r] of [[284,20,10],[241,285,9],[478,136,8],[424,180,5],[469,180,5]])rivet(x,y,r,true)
   for(let i=0;i<4;i++)edge('M'+(404+i*25)+' 264l10 -2l5 3',.95)
   for(let y=0;y<4;y++)path('M432 '+(29+y*4)+'Q450 '+(42+y*3)+' 470 '+(28+y*3),'#712e20aa',.85)
   path('M431 20Q448 -2 470 16','#ffda9a99',1.4)
   path('M433 21Q447 8 462 13','#ffcb8b8f',.8)
  }else{
   for(const d of ['M237 60L245 116L244 194L242 230','M270 61L279 128L275 221','M438 53Q458 89 483 86L486 132','M308 315L318 420L332 491','M333 316L344 417L357 487','M15 35Q39 41 48 76L32 162','M116 257L127 363L140 398','M432 190L454 205L476 190','M428 227L421 274','M492 218L486 269'])seams(d,true)
   path('M109 342L193 349M101 350L193 357','#8e7992a8',1.25)
   path('M235 401L284 416L288 429L232 449','#cfb889ca',1.45)
   path('M86 275L79 331L62 371L26 372','#dbb673b0',1.5)
   for(const [x,y] of [[100,21],[118,21],[139,21],[160,21],[466,123],[440,123],[300,55],[271,54],[409,286],[482,284]])rivet(x,y,3.9)
   for(let i=0;i<4;i++)path('M424 '+(13+i*5)+'Q448 '+(24+i*5)+' 474 '+(14+i*4),'#22293999',1.14)
  }
 }else if(type==='helmet'){
  if(!j){
   edge('M313 180Q358 125 395 121L437 91L469 150',1.2)
   path('M318 178Q364 126 396 125L435 96','#ffaf948f',1.65)
   path('M356 147L397 137L413 177','#67152d99',.9)
   path('M374 228L426 211L484 200','#ffd3a967',1.04)
   path('M369 242L449 218L485 213','#55142ba8',1.15)
   for(let i=0;i<5;i++)edge('M'+(416+i*7)+' '+(133+i*4)+'l5 -8',1.3)
   for(const x of [382,465,475])rivet(x,x===382?232:207,1.95)
   path('M333 127L341 120L352 121','#ffe8b9',1.24)
  }else{
   edge('M374 191L390 165L465 165L490 171',1.13)
   path('M388 187L417 172L476 172','#958157c9',1.35)
   path('M398 223L480 223M404 226L449 226','#b69a69',1.0)
   path('M400 240L477 240','#61647b',.8)
   path('M303 168L342 160L350 172L315 180','#cadfff4e',1.15)
   path('M297 202L319 190L349 189','#b2bcf755',.75)
   for(let i=0;i<5;i++)edge('M'+(440+i*7)+' 185l4 -6',1.25)
   for(const x of [406,465,475])rivet(x,232,1.94)
  }
 }else if(!j){
  edge('M56 46L103 83L155 165L200 264L198 393',1.6)
  path('M283 251L410 222L438 300L397 319','#f6b19299',1.5)
  path('M223 274L265 278L364 280M225 436L302 418','#a3969999',1)
  edge('M583 53Q797 -6 875 189L888 262',1.38)
  path('M600 51Q797 -1 872 189','#ffb999a1',1.48)
  path('M926 634L994 634L1003 642M878 658L1001 658','#ffe9c97b',1.04)
  edge('M842 651L981 651L1003 647',.94)
  for(const [x,y] of [[130,130],[191,239],[432,299],[922,641],[992,649],[807,394],[746,460],[399,360],[424,414]])rivet(x,y,2.9)
  bar(847,641,6,8,4)
  for(let i=0;i<5;i++)edge('M558 '+(258+i*12)+'l81 10',1)
 }else{
  edge('M177 56L147 244L157 251L147 295L188 315',1.12)
  edge('M282 83L289 232L281 245L287 307L245 329',1.12)
  path('M175 69L153 235L163 246M278 94L284 225','#ac935ec9',2.12)
  path('M955 63L951 212L974 265M991 63L998 231L987 282','#9f8d6ea9',1.45)
  for(let i=0;i<8;i++)edge('M788 '+(125+i*10)+'l39 -2',1)
  for(let i=0;i<7;i++)edge('M874 '+(279+i*8)+'h32',1)
  for(const [x,y] of [[170,116],[153,291],[286,178],[280,298],[944,211],[995,230],[500,633],[850,580]])rivet(x,y,2.9)
  path('M0 933H1024M0 972H1024M0 1008H1024','#625f73a3',1.82)
  path('M0 937H1024M0 978H1024','#f9edd3bd',1.47)
 }
 const tex=new T.CanvasTexture(atlas)
 tex.flipY=base.flipY;tex.colorSpace=base.colorSpace;tex.wrapS=base.wrapS;tex.wrapT=base.wrapT
 tex.anisotropy=4
 return tex
}


export function buildWorkshop(T,bike,j){
 const body=bike.children[0], parts=body.children.slice(), swap=[], trims=[], pivots=[]
 const head=j?17:25, start=j?9:17
 const V=(...v)=>new T.Vector3(...v)
 // UV indices stay split. Weld only for finding the two faces sharing a geometric edge.
 function refine(g,wheel,strength,live){
  const pos=g.attributes.position,uv=g.attributes.uv,ix=g.index.array
  const points=[],ids=[],lookup=new Map(),edges=new Map(),indices=[],pairs=[],tex=Array.from(uv.array)
  for(let i=0;i<pos.count;i++){
   const p=V().fromBufferAttribute(pos,i),key=p.toArray().map(t=>Math.round(t*10000)).join('/')
   if(!lookup.has(key))lookup.set(key,i)
   ids.push(lookup.get(key));points.push(p)
  }
  function mid(a,b,op,n){
   const id=Math.min(ids[a],ids[b])*pos.count+Math.max(ids[a],ids[b])
   if(!edges.has(id))edges.set(id,[])
   const e=edges.get(id)
   const old=e.find(m=>(m.a===a&&m.b===b)||(m.a===b&&m.b===a))
   const k=old?old.k:pos.count+pairs.length
   const f={a,b,k,op,n,e}
   e.push(f)
   if(!old){pairs.push(f);tex.push((uv.getX(a)+uv.getX(b))*.5,(uv.getY(a)+uv.getY(b))*.5)}
   return k
  }
  for(let i=0;i<ix.length;i+=3){
   const a=ix[i],b=ix[i+1],c=ix[i+2],n=new T.Triangle(points[a],points[b],points[c]).getNormal(V())
   const x=mid(a,b,c,n),y=mid(b,c,a,n),z=mid(c,a,b,n)
   indices.push(a,x,z,x,b,y,z,y,c,x,y,z)
  }
  const smooth=[]
  for(const {a,b,e,k} of pairs){
   let weight=0,i=a,j=b
   if(!wheel&&e.length===2){
    const d=e[0].n.dot(e[1].n)
    if(d>.49&&d<.99998){
     i=e[0].op;j=e[1].op
     const limit=Math.min(.064,points[a].distanceTo(points[b])*.075)
     const off=points[a].clone().add(points[b]).sub(points[i]).sub(points[j]).length()
     weight=Math.min(limit/Math.max(.0001,off),strength*T.MathUtils.smoothstep(d,.49,.85))
    }
   }
   smooth.push(a*3,b*3,i*3,j*3,weight)
  }
  const fine=new T.BufferGeometry(),dst=new Float32Array((pos.count+pairs.length)*3)
  fine.setAttribute('position',new T.BufferAttribute(dst,3));fine.setAttribute('uv',new T.Float32BufferAttribute(tex,2));fine.setIndex(indices)
  if(live)fine.attributes.position.setUsage(T.DynamicDrawUsage)
  let version=-1
  function update(){
   if(version===pos.version)return
   version=pos.version
   const src=pos.array
   dst.set(src)
   for(let i=0,k=src.length;i<smooth.length;i+=5,k+=3){
    const a=smooth[i],b=smooth[i+1],u=smooth[i+2],v=smooth[i+3],w=smooth[i+4]
    for(let t=0;t<3;t++)dst[k+t]=(src[a+t]+src[b+t])*(.5+w)-(src[u+t]+src[v+t])*w
    if(wheel){
     const radius=(Math.hypot(src[a+1],src[a+2])+Math.hypot(src[b+1],src[b+2]))*.5
     const ratio=radius/Math.max(.001,Math.hypot(dst[k+1],dst[k+2]))
     if(ratio<1.08){dst[k+1]*=ratio;dst[k+2]*=ratio}
    }
   }
   fine.attributes.position.needsUpdate=true;if(live&&fine.attributes.normal)refreshNormals(fine)
  }
  update()
  return {fine,update}
 }
 for(let i=0;i<parts.length-1;i++){
  const obj=parts[i],src=obj.geometry,live=i>=start,wheel=(j?[7,8]:[14,16]).includes(i)
  if((!live&&!wheel&&src.attributes.position.count<60)||(!j&&[22,23].includes(i))||(j&&[9,13,16].includes(i)))continue
  let {fine,update}=refine(src,wheel,live?.082:.049,live)
  if(wheel)fine=refine(fine,true,0,false).fine
  fine.computeVertexNormals();if(!live)fine.computeBoundingSphere()
  swap.push({obj,src,fine,update,live})
 }
 // Turned concentric parts, axis X. All profile coordinates are in the source model's local units.
 function turned(parent,profile,segments,slots=0){
  const xyz=[],rgb=[],idx=[]
  for(let i=0;i<=segments;i++){
   const a=2*Math.PI*i/segments,sy=Math.cos(a),sz=Math.sin(a)
   for(let j=0;j<profile.length;j++){
    const [x,r,hex,mark]=profile[j],color=new T.Color(hex)
    if(mark&&slots&&i%(segments/slots)===0)color.multiplyScalar(.29)
    xyz.push(x,r*sy,r*sz);rgb.push(color.r,color.g,color.b)
    const k=i*profile.length+j,l=k+profile.length
    if(j&&i<segments)idx.push(k-1,l-1,k,k,l-1,l)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx)
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  mesh.frustumCulled=false;parent.add(mesh);trims.push(mesh);return mesh
 }
 for(const i of j?[8]:[14,16]){
  const wheel=parts[i]
  for(const side of [-1,1]){
   const rim=turned(wheel,j?[
    [1.31,8.04,0x373746],[1.46,8.13,0x555966],[1.49,8.17,0xe6e2d8],[1.50,8.24,0xb8b7bd],
    [1.51,8.27,0x343346],[1.55,8.43,0x666677,1],[1.56,8.49,0xb8ac92],[1.56,8.52,0xffe5ad],[1.54,8.57,0x514e60],[1.48,8.62,0x272937]
   ]:[
    [.48,1.96,0x171923],[.56,1.98,0x909095],[.59,2.025,0xbec5cc],[.62,2.06,0x474d56],
    [.76,2.13,0x292d39,1],[.85,2.25,0x747986,1],[.86,2.27,0xe8c47f],[.86,2.30,0xac7741],[.84,2.34,0x252635],[.80,2.38,0x171923]
   ],144,j?36:18)
   rim.scale.x=side
   const band=turned(wheel,j?[[.41,9.98,0x575666],[.48,10,0x454856],[.55,9.985,0x7f8089],[.59,9.93,0x82808b]]:[[.19,3.342,0x343440],[.21,3.348,0x161820],[.245,3.348,0x171a1e],[.26,3.342,0x46434a]],144)
   band.scale.x=side
  }
 }
 for(const side of [-1,1]){
  function axle(x,y,z,r,outer,core){
   const part=turned(body,[[-.10,1.01,0x292a36],[.02,1.01,0x4b4b5d],[.069,.955,outer],[.08,.86,outer],[.088,.838,0x5b5b66],[.085,.79,0x32313c],[.068,.746,0x41404c,1],[.065,.595,0x747480,1],[.087,.54,0xb3b0ab],[.094,.42,0x777783],[.090,.39,0x393842],[.075,.28,core],[.084,0,core]],48,8)
   part.position.set(side*x,y,z);part.scale.set(side*r,r,r)
  }
  if(!j){
   axle(2.53,2.97,3.81,1.065,0xc6bcb3,0x9d3436)
   axle(2.785,8.41,1.73,.45,0xd8d3c8,0xb09268)
  }else{
   axle(3.55,9.18,-3.03,.37,0xdcd8cf,0x79768b)
   const intake=turned(body,[[-.2,.52,0x3e3e4b],[.01,.56,0xafa9a0],[.075,.50,0x737381],[.084,.43,0x30313d,1],[.085,.32,0x505462,1],[.09,.29,0xaba59c],[.105,.21,0x7b7780],[.105,0,0x424450]],48,12)
   intake.position.set(3.43*side,5.025,-3.15);intake.rotation.y=-Math.PI/2
   for(const [z,r] of [[-5.52,.39],[-10.76,.53],[-12.88,.37]]){
    const part=turned(body,[[-.1,r*.97,0x494957],[.02,r*1.03,0xb5afa8],[.07,r,0x74737d],[.09,r*.83,0x373747],[.11,r*.67,0x616173,1],[.10,r*.57,0x2d303c],[.096,0,0x191c2b]],32,8)
    part.position.set(side*7.175,z===-5.52?2.59:2.635,z)
    part.rotation.y=z===-12.88?Math.PI/2:-Math.PI/2
   }
  }
 }

 const hp=parts[head].geometry.attributes.position
 const anchor=j?247:153
 const left=V().fromBufferAttribute(hp,anchor)
 let right=0,best=Infinity
 for(let i=0;i<hp.count;i++){
  const q=V().fromBufferAttribute(hp,i);q.x*=-1
  if(q.distanceTo(left)<best){best=q.distanceTo(left);right=i}
 }
 for(const side of [-1,1]){
  const joint=turned(body,[[-.09,.185,0x15192a],[.003,.193,0x352f3c],[.036,.175,j?0xe6dacd:0xb23340],[.044,.147,j?0xc2b8b7:0x872332],[.047,.133,0x202336],[.053,.104,0x565969],[.056,.079,0xa3a7ae],[.059,.065,0x343546],[.06,.033,j?0xe8c888:0xf6c663],[.06,0,0xfdeabc]],32)
  pivots.push({joint,side})
 }
 const ax=V(),ay=V(),unit=V(1,0,0),dir=V()
 return ()=>{
  for(const m of swap){
   if(active858()&&m.live)m.update()
   m.obj.geometry=active858()?m.fine:m.src
  }
  for(const m of trims)m.visible=active858()
  if(active858()){
   ax.fromBufferAttribute(hp,anchor);ay.fromBufferAttribute(hp,right)
   dir.subVectors(ay,ax).normalize()
   for(const {joint,side} of pivots){
    joint.position.copy(side===1?ay:ax)
    joint.quaternion.setFromUnitVectors(unit,dir)
    joint.scale.x=side
   }
  }
 }
}
