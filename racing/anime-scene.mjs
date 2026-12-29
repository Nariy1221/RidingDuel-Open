export async function make(T,r){
const V=(...a)=>new T.Vector3(...a),Z=V(0,0,1)
const root='/wrgp-anime/'
async function fetchAsset(name,json=false){
 const res=await fetch(root+name)
 if(!res.ok)throw Error('Missing course asset '+name)
 return json?res.json():res.arrayBuffer()
}
const [{meta,pts,lookup,UV,facades,coast,roadside,stadium},raw,anchorData,detailData,skyTex]=await Promise.all([
 fetchAsset('world.json',true),fetchAsset('geometry.bin'),fetchAsset('anchors.bin'),
 fetchAsset('facades.bin'),new T.TextureLoader().loadAsync(root+'sky.png')
])

const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.2,14000);cam.up.copy(Z)
scene.background=new T.Color(0xd1e4ef);scene.fog=new T.FogExp2(0xd0e0eb,.00039)
const sky=new T.Mesh(new T.SphereGeometry(10300,40,20),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 pos;void main(){float h=smoothstep(-.06,.56,normalize(pos).z);gl_FragColor=vec4(mix(vec3(.84,.905,.945),vec3(.39,.60,.77),h),1.);}' }))
scene.add(sky,new T.HemisphereLight(0xeaf6ff,0xbec7d4,1.57))
const sun=new T.DirectionalLight(0xfff2da,2.05);sun.position.set(-900,-650,1380);scene.add(sun,sun.target)
sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
Object.assign(sun.shadow.camera,{near:1,far:4200});sun.shadow.normalBias=.56;sun.shadow.bias=-.00042
let upgraded=true,focus=0
const fresh=new T.Group()
scene.add(fresh)
const screen=new T.WebGLRenderTarget(320,320),live=new T.PerspectiveCamera(40,1,.1,2900)
live.up.copy(Z)
let globe
const surf=(fragmentShader,opts={})=>new T.ShaderMaterial({vertexShader:`
varying vec3 p;
attribute vec3 anchor;void main(){p=anchor;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:'varying vec3 p;\n'+fragmentShader,side:T.DoubleSide,...opts})
const fans=surf(`
float hash(vec2 a){vec3 p3=fract(vec3(a.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
void main(){
 float x=abs(p.x);float upper=step(22.,x);
 float row=floor((x-13.-10.*upper)/1.48+.5);
 float y=p.z-(54.47+row*.77+upper*12.);
 float u=p.y*1.56+hash(vec2(x,1.))*1.4;
 vec2 cell=vec2(floor(u),p.x);
 float id=hash(cell),id2=hash(cell+5.);
 float off=fract(u)-.5+.14*(id2-.5);
 y+=.19*(id-.5);
 vec3 cloth=mix(vec3(.32,.43,.67),vec3(.94,.91,.98),hash(cell+12.));
 if(id>.85)cloth=vec3(.82,.44,.49);
 if(id<.14)cloth=vec3(.35,.64,.72);
 vec3 c=cloth*(.72+.32*y);
 if(abs(off)>.32)c*=.82;
 if(y>.77-abs(off)*.31){
  vec2 f=vec2(off*1.4,y-.94);
  if(length(f)>.246)discard;
  c=mix(vec3(.83,.58,.47),vec3(.99,.86,.77),id2);
  if(f.y>.069+.03*cos(f.x*32.)||abs(f.x)>.205)c=mix(vec3(.15,.13,.24),vec3(.57,.41,.34),id);
  if(abs(abs(f.x)-.084)<.03&&abs(f.y)<.025)c*=.3;
 }
 float fade=smoothstep(50.,196.,distance(cameraPosition,p));
 gl_FragColor=vec4(mix(c,vec3(.58,.62,.76)+.19*(id-.5),fade*.8),1.);
}
`)
const glazing=surf(`
void main(){
 vec3 n=normalize(vec3(p.xy-vec2(0.,81.),(p.z-135.)*2.9));
 vec3 v=normalize(cameraPosition-p);vec3 ray=reflect(-v,n);
 float rim=pow(1.-abs(dot(n,v)),2.);
 float h=smoothstep(-.4,.9,ray.z);
 vec3 c=mix(vec3(.11,.27,.52),vec3(.37,.79,.96),h);
 c+=.16*rim+.18*smoothstep(.83,.98,sin(8.*ray.z+2.*ray.x))+.56*pow(max(dot(ray,normalize(vec3(-.5,-.5,.74))),0.),60.);
 gl_FragColor=vec4(c,.77+.22*rim);
}`,{transparent:true,side:T.FrontSide})
const projection=surf(`
uniform sampler2D feed;
void main(){
 vec3 center=vec3(0.,63.*floor(p.y/63.+.5),73.);
 vec3 n=normalize(p-center),v=normalize(cameraPosition-center);
 float d=dot(n,v);if(d<0.||length(p-center)<8.86)discard;
 vec3 right=normalize(cross(vec3(0.,0.,1.),v));vec3 up=cross(v,right);
 vec2 uv=.5+.55*vec2(dot(right,n),dot(up,n));
 vec3 col=texture2D(feed,clamp(uv,.001,.999)).rgb;
 float edge=pow(1.-d,1.45);
 vec3 c=pow(max(col,vec3(0.)),vec3(.45))*.72+vec3(.025,.22,.38);
 c+=vec3(.04,.46,.69)*(edge+.26)+.04*sin(p.z*31.);
 c+=vec3(.5,.9,1.)*pow(max(dot(n,normalize(v+up*.48-right*.42)),0.),50.);
 gl_FragColor=vec4(c,.84+.13*edge);
}`,{uniforms:{feed:{value:screen.texture}},side:T.FrontSide,transparent:true,depthWrite:true})
const dressed={value:1}
const glazing984=new Map()
function facade(name,color,far){
 const key=name+far
 if(glazing984.has(key))return glazing984.get(key)
 const m=new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.76})
 m.onBeforeCompile=shader=>{
 shader.uniforms.dressed=dressed;shader.uniforms.paneCloud={value:skyTex}
 shader.vertexShader='varying vec3 buildingPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n buildingPos=position;')
 shader.fragmentShader='uniform float dressed;uniform sampler2D paneCloud;varying vec3 buildingPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 x=buildingPos;
 vec3 fn=normalize(cross(dFdx(x),dFdy(x)));
 if(abs(fn.z)<.6){
  float height=clamp(x.z/200.,0.,1.);
  float u=abs(fn.x)>.62?x.y:x.x;
  vec2 q=vec2(u/3.35,x.z/4.2);
  vec2 edge=abs(fract(q)-.5);
  vec2 aa=min(vec2(.28),fwidth(q)*.56);
  vec2 mask=smoothstep(vec2(.46,.416)-aa,vec2(.49,.49)+aa,edge);
  float nearFade=1.-smoothstep(.36,1.37,length(fwidth(q)));
  float slant=smoothstep(.62,.665,sin(.034*u-.075*x.z+3.*fn.x));
  float gleam=smoothstep(.25,.97,sin(.015*u+fn.y*2.+.009*x.z));
  float pane=.91+.09*fract(sin(dot(floor(q),vec2(23.5,12.2)))*534.23);
  vec3 glass=diffuseColor.rgb*(.66+.48*height+.22*gleam)+vec3(.025,.05,.095);
  glass+=vec3(.085,.128,.165)*slant*(.14+.86*height);
  glass=mix( glass,glass*pane*(1.-.39*mask.y-.22*mask.x)+vec3(.02)*mask.x,nearFade);
if(dressed>.5){
 vec3 ray=normalize(x-cameraPosition);
 vec3 R=reflect(ray,fn);
 float farGlass=1.-smoothstep(230.,730.,distance(x,cameraPosition));
 float h=smoothstep(-.24,.27,R.z);
 float a=atan(R.y,R.x)*.159155+.53;
 vec2 unit=vec2(u/2.75,x.z/4.1);
 vec2 fw=fwidth(unit);
 float vis=1.-smoothstep(.13,.66,max(fw.x,fw.y));
 vec2 strip=abs(fract(unit)-.5);
 vec2 frame=smoothstep(vec2(.45,.393)-fw*.46,vec2(.5,.494)+fw*.46,strip);
 float id=fract(sin(dot(floor(unit),vec2(15.37,47.91)))*2756.2);
 vec3 tint=diffuseColor.rgb;
 vec3 paneColor=tint*vec3(.44,.58,.76)*(.44+.79*h)+vec3(.01,.017,.045);
 vec3 skyline=mix(vec3(.043,.087,.20),vec3(.24,.51,.84),h);
 float sc=sin(a*117.+.81)*.043+cos(a*67.)*.038;
 float ridge=floor(8.*sin(floor(a*135.)*64.1))*.009;
 float skylineShade=smoothstep(-.03,.008,R.z-sc-ridge);
 vec3 cl=texture2D(paneCloud,vec2(a,clamp(R.z*.87,.0,.99))).rgb;
 skyline+=cl.r*(.12+.28*cl.g)*smoothstep(.015,.19,R.z);
 skyline*=.52+.48*skylineShade;
 float fres=pow(1.-abs(dot(fn,ray)),2.);
 vec3 panel=mix(paneColor,skyline,.21+.33*fres);
 float band=smoothstep(.40,.435,fract(.008*u-.012*x.z+.21*fn.x))*(1.-smoothstep(.48,.55,fract(.008*u-.012*x.z+.21*fn.x)));
 panel+=vec3(.062,.096,.137)*band*farGlass;
 panel*=1.+vis*(id-.52)*.21;
 panel=mix(panel,vec3(.023,.042,.094),frame.y*vis*.76);
 panel=mix(panel,vec3(.31,.45,.56),frame.x*vis*.42);
 panel+=vec3(.085,.105,.113)*smoothstep(.455,.48,strip.y)*vis;
 glass=mix(glass,panel,.45+.55*farGlass);
}

  diffuseColor.rgb=glass;
 }else{diffuseColor.rgb=vec3(.42,.54,.61);}
`)
 }
 glazing984.set(key,m);return m
}

const bay=new T.Group(),water987=new T.Group();scene.add(bay,water987)
const sea987=surf(`
void main(){
 vec3 v=normalize(cameraPosition-p);
 float d=length(cameraPosition-p);
 vec2 q=p.xy;
 q+=vec2(sin(q.x*.018+q.y*.054)*12.+sin(q.y*.024)*19.,sin(q.x*.03+q.y*.05)*4.+sin(q.x*.12)*1.2);
 float crest=sin(q.y*.47+sin(q.x*.084+q.y*.04)*2.)+sin(q.x*.23+q.y*.83)+sin(q.x*.06-q.y*.21);
 float shallow=smoothstep(940.,1320.,max(abs(q.x),abs(q.y)*1.16));
 vec3 c=mix(vec3(.145,.374,.625),vec3(.22,.62,.767),shallow*.7+abs(v.z)*.28);
 c+=.12*(1.-smoothstep(.0,.35,abs(v.z)));
 c+=vec3(.30,.30,.25)*smoothstep(2.5,2.97,crest)*(1.-smoothstep(210.,800.,d));
 c+=vec3(.013,.019,.025)*sin(q.x*.064+sin(q.y*.04)*3.)*sin(q.y*.18)*(1.-smoothstep(400.,1250.,d));
 gl_FragColor=vec4(mix(c,vec3(.77,.86,.93),smoothstep(530.,3700.,d)),1.);
}`)

const kit=new T.Group(),deco=new T.Group()
scene.add(kit,deco)
const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=256*11
const ctx=atlas.getContext('2d')
;['WRGP   /   START','BAY  CIRCUIT','NEO  DOMINO  CITY','CITY   /   EAST','BAY  BRIDGE','STADIUM   /   01','WRGP   /   ARENA','DUEL  LANE','WRGP','‹‹‹','›››'].forEach((str,i)=>{
 ctx.save();ctx.translate(0,256*(10-i))
 ctx.fillStyle=i===8?'#27417b':'#101e38';ctx.fillRect(0,0,1024,256)
 ctx.fillStyle=i>=9||i===7?'#ffcf61':'#98ebff'
 if(i<9)for(let j=0;j<5;j++)for(let x of [65,900]){ctx.beginPath();ctx.moveTo(x+j*13,78);ctx.lineTo(x+j*13+10,78);ctx.lineTo(x+j*13-12,178);ctx.lineTo(x+j*13-22,178);ctx.fill()}
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='italic 900 '+(i>=9?250:i===8?173:126)+'px Arial'
 ctx.fillText(str,512,131,690)
 ctx.fillStyle=i===8?'#ff8055':'#4dbdcf';ctx.fillRect(0,225,1024,6);ctx.restore()
})
const map997=new T.CanvasTexture(atlas);map997.colorSpace=T.SRGBColorSpace;map997.anisotropy=4
const signs997=new T.MeshBasicMaterial({map:map997,side:T.DoubleSide})
const glass997=new T.MeshBasicMaterial({color:0x80b4d7,transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide});glass997.forceSinglePass=true
const tar=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:1})
tar.onBeforeCompile=s=>{
 s.uniforms.circuit=circuit;s.uniforms.swell=sea987.uniforms.swell
 s.vertexShader='attribute float bend33; varying float vBend;\n'+s.vertexShader
 s.fragmentShader='uniform float circuit;uniform sampler2D swell;varying float vBend;\n'+s.fragmentShader
 s.vertexShader='varying vec2 metric;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n metric=uv;vBend=bend33;')
 s.fragmentShader='varying vec2 metric;\n'+s.fragmentShader.replace('#include <color_fragment>',`
 float x=abs(metric.x), y=metric.y;
 float aa=clamp(fwidth(metric.x),.008,.45);
 float zone=smoothstep(455.,545.,y)*(1.-smoothstep(5330.,5470.,y));
 float t=smoothstep(1150.,1270.,y)*(1.-smoothstep(3000.,3200.,y));
 vec3 base=mix(vec3(.074,.119,.174),vec3(.097,.124,.16),zone);
 base=mix(base,vec3(.106,.16,.219),t*.72);
 float dist=length(vViewPosition);
 vec3 p3=fract(vec3(floor(metric*28.),1.)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 float grain=fract((p3.x+p3.y)*p3.z)-.5;
 float track=abs(mod(x+3.,6.)-3.);
 base*=1.+grain*.21*(1.-smoothstep(.02,.092,length(fwidth(metric))))+.027*sin(x*12.+sin(y*.02))-.12*(1.-smoothstep(.11,.45,abs(track-1.03)));
 base*=1.-.53*smoothstep(7.6,8.32,x);
 float seam=1.-smoothstep(.025,.025+fwidth(y),abs(mod(y+18.,36.)-18.));
 base*=1.-.44*seam*(1.-smoothstep(13.,50.,dist));
 float edge=1.-smoothstep(.105-aa,.105+aa,abs(x-7.87));
 float lanes=1.-smoothstep(.078-aa,.078+aa,abs(x-3.));
 float on=1.-smoothstep(3.3,3.3+min(1.,fwidth(y)),abs(mod(y,13.)-6.5));
 float start=1.-smoothstep(.19,.19+fwidth(y),abs(y-130.));
 float grid=0.;
 if(y>60.&&y<130.){
   vec2 cell=vec2(track,mod(y-1.,12.));
   grid=max((1.-smoothstep(.05,.05+aa,abs(cell.x-1.56)))*step(7.,cell.y)*step(cell.y,10.),(1.-smoothstep(.07,.07+fwidth(y),abs(cell.y-10.)))*step(cell.x,1.6));
 }
 float paint=max(max(edge,lanes*mix(1.,on,zone)),max(start,grid));
 base=mix(base,vec3(.76,.83,.86),paint*(1.-smoothstep(.07,.52,aa)));
 if(x>8.02)base*=.48+.12*step(.095,mod(y,.26));
if (circuit>.5) {
 float dy=max(.012,fwidth(y));
 float nearFade=1.-smoothstep(28.,100.,dist);
 float outer=1.-smoothstep(.255-aa,.255+aa,abs(x-7.43));
 float ripple=sin(x*8.+sin(y*.3))*.015+sin(y*.67+x*3.4)*.011;
 float chips=texture2D(swell,metric*vec2(.213,.131)).r-.5;
 float roll=texture2D(swell,metric*vec2(.015,.004)).r-.5;
 vec3 asphalt=base*vec3(.92,.95,.964)*(1.+ripple*nearFade+chips*.22+roll*.098);
 float rubber=1.-smoothstep(.07,.49,abs(track-1.14+roll*.24));
 asphalt*=1.-.072*rubber*nearFade;
 float edgeShade=smoothstep(6.72,8.19,x);
 asphalt*=1.-.36*edgeShade;
 vec3 ivory=vec3(.86,.86,.78);
 float apron=smoothstep(7.03-aa,7.03+aa,x);
 asphalt=mix(asphalt,vec3(.046,.068,.092)*(1.+.14*chips),apron);
 float bound=1.-smoothstep(.083-aa,.083+aa,abs(x-7.02));
 asphalt=mix(asphalt,ivory,bound*.94);
 float cycle=mod(y+1.9,7.6);
 float block=1.-smoothstep(1.85-min(1.8,dy),1.85+min(1.8,dy),abs(cycle-3.8));
 float stadium=1.-zone;
 float bend=smoothstep(.017,.074,vBend*sign(metric.x));
 float race=max(bend,stadium);
 vec3 curb=mix(vec3(.13,.18,.235),vec3(.79,.075,.035),race);
 curb=mix(curb,mix(vec3(.26,.325,.39),ivory,race),mix(.5,block,1.-smoothstep(.8,3.,dy)));
 asphalt=mix(asphalt,curb,outer);
 float pin=1.-smoothstep(.046-aa,.046+aa,abs(x-7.83));
 asphalt=mix(asphalt,mix(vec3(.8,.46,.095),ivory,stadium),pin*(1.-smoothstep(.05,.26,aa)));
 float expansion=1.-smoothstep(.055,.055+dy,abs(mod(y+31.,62.)-31.));
 asphalt*=1.-.39*expansion*nearFade;
 float dash=1.-smoothstep(.048,.048+aa,abs(track-1.67));
 float boxLine=1.-smoothstep(.085,.085+dy,abs(mod(y+1.,12.)-11.));
 if(y>60.&&y<130.)asphalt=mix(asphalt,vec3(.9,.46,.08),.72*boxLine*dash);
 float aaFade=1.-smoothstep(.105,.39,aa);
 base=mix(mix(base,asphalt,aaFade),base,clamp(max(max(grid,start),lanes*mix(1.,on,zone)),0.,1.));
 if(abs(y-130.)<.62&&x<6.94){
  float flag=mod(floor((metric.x+6.94)/.631)+floor((y-129.38)/.62),2.);
  base=mix(base,mix(vec3(.016,.025,.048),ivory,flag),1.-smoothstep(15.,44.,dist));
 }
}

 diffuseColor.rgb=base;
 `)
}

const revised=new T.Group()
scene.add(revised)
const vintage=[],roof1023=[]
function addMesh(col,name,color,start,len,data,parent){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(data,start*12,len*3),3));g.computeVertexNormals()
 let material=new T.MeshStandardMaterial({color,roughness:.9,side:T.DoubleSide})
 if((parent===fresh||parent===bay) && ['Silk','Harbour','Crystal'].includes(name))material=facade(name,color,col[0]==='J');
 if(/^[A-E] /.test(col)){
  if(name==='Fans')material=fans
  if(name==='Tint')material=glazing
  if(name==='Holo')material=projection
  if(['Canopy','LED','Amber','Shell','Vermilion','Indigo','Glacier'].includes(name)){
   material.emissive.setHex(color);material.emissiveIntensity=name==='LED'?1.2:name==='Canopy'?.52:.18
  }
 }
 if(parent===water987)material=sea987;if(UV[name]){
 const a=new Float32Array(UV[name]);if(a.length!==len*2)throw Error('UV '+name)
 if(name==='Sign997')for(let i=0;i<a.length;i+=6){let flip=Math.min(a[i+1],a[i+3],a[i+5])>=9;for(let j=i;j<i+6;j+=2){if(flip)a[j]=1-a[j];a[j+1]/=11}}
 g.setAttribute('uv',new T.BufferAttribute(a,2));material=name==='Dry997'?tar:signs997
}
if(name==='Glass997')material=glass997
if(name==='Lamp997')material=new T.MeshBasicMaterial({color:0xd5faff})
const mesh=new T.Mesh(g,material)
 if(material===projection)globe=mesh
 mesh.castShadow=col[0]!=='J'&&!['Sea','Holo','Tint'].includes(name);mesh.receiveShadow=true
 if(parent===deco||((parent===revised)&&["Sign997","Lamp997"].includes(name)))mesh.castShadow=false
 if(lookup[start]!==undefined)g.userData.anchor=new Float32Array(anchorData,lookup[start]*12,len*3)
 if([fans,projection,glazing,sea987].includes(material))g.setAttribute('anchor',new T.BufferAttribute(g.userData.anchor||g.attributes.position.array,3))
 if(col.startsWith('E /')||name==='Fans')vintage.push(mesh)
 if(col.startsWith('C /')&&name==='Canopy')roof1023.push([material,material.color.clone(),material.emissiveIntensity])
 parent.add(mesh)
}
for(const entry of meta)addMesh(...entry,raw,entry[0][0]==='T'?revised:/^[QRST] /.test(entry[0])?(['Dry997','Glass997','Sign997','Lamp997'].includes(entry[1])?deco:kit):/^([F-K]|12) /.test(entry[0])?fresh:/^[LNO] /.test(entry[0])?bay:entry[0].startsWith("01 /")?water987:scene)

// Merge compatible static solids while preserving per-vertex facade colours.
function batchCity(fresh){
 const batches=new Map()
 for(const ob of fresh.children){
  const key=ob.material.onBeforeCompile===T.MeshStandardMaterial.prototype.onBeforeCompile?'solid':'pane'
  const id=key+Number(ob.castShadow)
  if(!batches.has(id))batches.set(id,[])
  batches.get(id).push(ob)
 }
 for(const [id,list] of batches){
  let len=0
  for(const mesh of list)len+=mesh.geometry.attributes.position.count
  let pos=new Float32Array(3*len),rgb=new Uint8Array(3*len),offset=0
  for(const mesh of list){
   let {position}=mesh.geometry.attributes, c=mesh.material.color
   pos.set(position.array,offset)
   for(let i=0;i<position.count;i++){
    rgb[offset++]=Math.round(c.r*255);rgb[offset++]=Math.round(c.g*255);rgb[offset++]=Math.round(c.b*255)
   }
   fresh.remove(mesh);mesh.geometry.dispose()
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(rgb,3,true));g.computeVertexNormals()
  let material=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.86,side:T.DoubleSide})
  if(id.startsWith('pane'))material.onBeforeCompile=list[0].material.onBeforeCompile
  const mesh=new T.Mesh(g,material);mesh.castShadow=list[0].castShadow;mesh.receiveShadow=true;fresh.add(mesh)
 }
}
batchCity(fresh);batchCity(bay);batchCity(kit)

for(const group of [revised]){
 const merged=new T.Group()
 for(const mesh of [...group.children])if(mesh.castShadow)merged.add(mesh)
 batchCity(merged);group.add(merged)
}

const P=pts.map(p=>V(...p)),D=[0]
for(let i=1;i<P.length;i++)D.push(D[i-1]+P[i].distanceTo(P[i-1]))
const L=D.at(-1),wrap=s=>(s%L+L)%L
function at(s){s=wrap(s);let i=bin(s)+1;return P[i-1].clone().lerp(P[i],(s-D[i-1])/(D[i]-D[i-1]))}

skyTex.wrapS=T.RepeatWrapping

const style={value:1},hemi=scene.children.find(o=>o.isHemisphereLight)
const axis=V(-1180,-710,1060)
sky.material.uniforms={weather:style,clouds:{value:skyTex},axis:{value:axis.clone().normalize()}}
sky.material.fragmentShader=`varying vec3 pos;
uniform float weather;
uniform vec3 axis;
uniform sampler2D clouds;
void main(){
 vec3 v=normalize(pos);
 float z=v.z;
 if(weather<.5){
  float h=smoothstep(-.06,.56,z);
  gl_FragColor=vec4(mix(vec3(.84,.905,.945),vec3(.39,.60,.77),h),1.);return;
 }
 float hd=0.;
 float u=atan(v.y,v.x)*.15915494+.53;
 float y=asin(clamp(z,-1.,1.))*.848826;
 vec3 a=texture2D(clouds,vec2(u,y)).rgb;
 float h=clamp(z*1.94,0.,1.);
 float shine=max(dot(v,axis),0.);
 vec3 base=mix(vec3(.865,.971,1.),vec3(.234,.626,.949),pow(h,.6));
 base=mix(base,mix(vec3(.105,.298,.794),vec3(.062,.33,.726),hd),smoothstep(.08,.68,z));
 base+=a.b*vec3(.35,.28,.13)+hd*vec3(.09,.045,.004)*pow(shine,5.);
 float cloudLight=mix(smoothstep(.38,.76,a.g),a.g,step(1.5,weather));
 vec3 white=mix(vec3(.52,.748,.958),vec3(1.,1.,.99),cloudLight);
 white+=vec3(.045,.021,.0)*pow(shine,4.);
 base=mix(base,white,a.r*smoothstep(-.01,.075,z));
 base+=vec3(1.,.85,.64)*(.13+.2*hd)*pow(shine,15.)+.85*pow(shine,550.);
 gl_FragColor=vec4(base,1.);
}`
const skin=new T.Group();scene.add(skin)

for(const [name,c,start,len] of facades){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(detailData,start*12,len*3),3))
 const m=name.startsWith('Vision')?facade(name,c,false):new T.MeshStandardMaterial({color:c})
 skin.add(new T.Mesh(g,m))
}
batchCity(skin)

const marina=new T.Group(),coastal={value:2},tide={value:0}
scene.add(marina)
{
 const batches=[[],[],[]]
 for(const [,rgb,pts,idx,,k] of coast) {
  const b=batches[k==="AB"?0:pts[0][1]<-1000?1:2],col=new T.Color(rgb)
  for(const i of idx)b.push(...pts[i],col.r,col.g,col.b)
 }
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide})
 for(const buf of batches){
  const geo=new T.BufferGeometry(),a=new T.InterleavedBuffer(new Float32Array(buf),6)
  geo.setAttribute('position',new T.InterleavedBufferAttribute(a,3,0))
  geo.setAttribute('color',new T.InterleavedBufferAttribute(a,3,3))
  geo.computeVertexNormals()
  const o=new T.Mesh(geo,m);o.receiveShadow=true;marina.add(o)
 }
}
const circuit={value:2},rails33=new T.Group(),lights33=new T.Group()
scene.add(rails33,lights33)
{
 const buf=[[],[],[]]
 for (const [n,rgb,v,index,uv,k] of roadside){
  let dest=buf[k==='AC'?0:n==='Frost33'?2:1],c=new T.Color(rgb)
  for(const j of index)dest.push(...v[j],c.r,c.g,c.b)
 }
 const alloy=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82})
 for(let j=0;j<3;j++){
  const geo=new T.BufferGeometry(),a=new T.InterleavedBuffer(new Float32Array(buf[j]),6)
  geo.setAttribute('position',new T.InterleavedBufferAttribute(a,3,0))
  geo.setAttribute('color',new T.InterleavedBufferAttribute(a,3,3))
  geo.computeVertexNormals()
  const o=new T.Mesh(geo,j===2?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):alloy)
  o.receiveShadow=j!==2
  ;(j?lights33:rails33).add(o)
 }
}
const newBoard=(()=>{
 const a=atlas.cloneNode(),g=a.getContext('2d')
 g.drawImage(atlas,0,0)
 const names=['START','BAY CIRCUIT','NEO DOMINO','CITY EAST','BAY BRIDGE','HOME STRAIGHT','ARENA','DUEL LANE','WRGP']
 for(const [i,txt] of names.entries()){
  g.save();g.translate(0,256*(10-i))
  const c=['#ff6244','#56efff','#60e1ff','#ffc75b','#72f0ff','#ffc354','#ff6543','#ffbc49','#63ecff'][i]
  const grad=g.createLinearGradient(0,0,1024,220)
  grad.addColorStop(0,'#102045');grad.addColorStop(.57,'#284980');grad.addColorStop(1,'#0d1937')
  g.fillStyle=grad;g.fillRect(0,0,1024,256)
  g.fillStyle=c;g.fillRect(0,233,1024,8);g.fillRect(0,15,1024,4)
  g.transform(1,0,-.17,1,24,0)
  for(let j=0;j<3;j++){
   g.fillStyle=j===0?'#fff':c;g.fillRect(28+29*j,64,19,128)
   g.fillStyle=c;g.fillRect(922+j*29,64,17,128)
  }
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffffff'
  g.font='900 132px Arial';g.fillText(txt,512,137,742)
  g.restore()
 }
 const tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
})()

for(const ob of deco.children)if(ob.material===tar){
 const uv=ob.geometry.attributes.uv,arr=new Float32Array(uv.count)
 const tang=i=>P[(i+609)%608].clone().sub(P[(i+607)%608]).normalize()
 const curve=P.map((_,j)=>tang(j-1).cross(tang(j+1)).z)
 for(let i=0;i<arr.length;i++){
  const pos=uv.getY(i),j=D.findIndex(d=>d>=pos-.005)
  arr[i]=curve[j<0?0:j]
 }
 ob.geometry.setAttribute('bend33',new T.BufferAttribute(arr,1))
}
const touched=new Set()
scene.traverse(o=>{
 const m=o.material
 if(!m||!m.isMeshStandardMaterial||touched.has(m))return
 touched.add(m)
 const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+'sky11'
 m.onBeforeCompile=function(s,r){
   prior.call(this,s,r);s.uniforms.weather=style;s.uniforms.eventLight=eventLight;s.uniforms.coastal=coastal
   s.vertexShader=s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
   if(weather>.5)vFogDepth*=1.-.36*smoothstep(125.,430.,position.z);`)
   s.vertexShader='uniform float weather;\n'+s.vertexShader
   s.fragmentShader='uniform float coastal;uniform float eventLight;uniform float weather;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    if(weather>.5){
     float hd=weather-1.;
     float d=length(vViewPosition);
     vec3 N=inverseTransformDirection(normal,viewMatrix);
     float l=dot(outgoingLight,vec3(.23,.66,.11));
     vec3 chroma=mix(vec3(l),outgoingLight,1.16);
     float wall=1.-abs(N.z);
     vec3 world=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
     float aloft=smoothstep(80.,380.,world.z);
     float shadowPath=dot(world,vec3(.014,-.008,.01023));
     float bank=smoothstep(.16,.92,sin(shadowPath)+.32*sin(shadowPath*3.2));
     chroma*=mix(1.,.82,bank*hd);
     chroma*=mix(vec3(.73,.80,.93),vec3(1.),smoothstep(0.,90.,world.z)+0.);
     chroma+=vec3(.01,.025,.046)*max(N.z,0.)*(1.-hd);
     float lit=dot(N,normalize(vec3(-1180.,-710.,1060.)));
     float lightBand=smoothstep(-.03,.16,lit);
     vec3 shade=mix(vec3(.012,.018,.058),vec3(.009,.015,.048),hd);
     chroma+=shade*(1.-smoothstep(.06,.44,l));
     chroma*=mix(.88,1.06,lightBand);
     chroma+=wall*vec3(.018,.038,.062)*lightBand;
     chroma+=hd*wall*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.)*vec3(.045,.085,.12);
     chroma=mix(chroma,vec3(.21,.48,.89),smoothstep(75.,940.,d)*(.22-.09*hd)*(1.-aloft*.55));
     chroma*=1.+hd*.09*lightBand;
     if(eventLight>.5 && abs(world.x)<51. && abs(world.y+70.)<150. && world.z<88.){
 float cone=1.-smoothstep(117.,149.,abs(world.y+70.));
 float floorLight=pow(max(0.,cos(.31416*(world.y-1.))),3.)*.5+.5;
 float edgeLight=smoothstep(3.,14.,abs(world.x));
 float cyan=1.-smoothstep(0.,24.,abs(mod(world.y+31.5,63.)-31.5));
 chroma+=cone*(vec3(.003,.047,.078)*cyan+vec3(.014,.03,.077)*floorLight*(.5+edgeLight));
 chroma+=cone*edgeLight*vec3(.061,.024,.037)*smoothstep(58.,73.,world.z);
 }
 if(coastal>1.5 && (world.x>600. || world.y< -780.)){
 float bayzone=max(smoothstep(600.,865.,world.x),1.-smoothstep(-1100.,-780.,world.y));
 float keylight=max(0.,dot(N,normalize(vec3(-1.18,-.71,1.06))));
 float towerEdge=smoothstep(.07,.46,keylight)*wall;
 float warm=smoothstep(24.,132.,world.z);
 vec3 tint=chroma*(vec3(.89,.98,1.11)+keylight*vec3(.33,.24,.11));
 tint+=towerEdge*vec3(.14,.115,.063)*(.35+warm);
 tint+=vec3(.016,.052,.073)*wall*(1.-warm);
 tint=mix(tint,vec3(.45,.69,1.),smoothstep(260.,1480.,d)*.23);
 chroma=mix(chroma,tint,bayzone*smoothstep(13.,35.,d)*(.97-.62*smoothstep(.44,1.,l)));
 }
 outgoingLight=max(vec3(.001),chroma);
    }
    #include <opaque_fragment>`)
 }
})
for(const [m,code] of [
 [sea987,'c=mix(c,vec3(.026,.135,.411)+.55*c,.56);c+=vec3(.034,.082,.11)*smoothstep(90.,920.,d);'],
 [fans,'c=mix(c,vec3(.47,.47,.71),.18)+vec3(.09,.08,.12)*id;'],
 [projection,'c+=vec3(.05,.13,.18)*(.56+edge);'],
 [glazing,'c=mix(c,c*vec3(.63,.83,1.12),.72);']
]){
 m.uniforms.weather=style;m.fragmentShader='uniform float weather;\n'+m.fragmentShader.replace('gl_FragColor=', 'if(weather>.5){'+code+'}gl_FragColor=')
}
{
 let seed=31;const a=new Uint8Array(256*256);
 for(let i=0;i<a.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;a[i]=seed>>>24}
 const noise=new T.DataTexture(a,256,256,T.RedFormat)
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.generateMipmaps=true;noise.minFilter=T.LinearMipmapLinearFilter;noise.magFilter=T.LinearFilter;noise.needsUpdate=true
 sea987.uniforms.swell={value:noise}
}
sea987.uniforms.coastal=coastal;sea987.uniforms.tide=tide
sea987.fragmentShader='uniform float coastal;uniform float tide;uniform sampler2D swell;\n'+sea987.fragmentShader.replace('gl_FragColor=',`if (coastal > .5) {
 vec2 u=p.xy;
 float t=tide;
 float w=sin(u.y*.7+u.x*.09+t)+.56*sin(u.y*1.54-u.x*.25-t*1.4)+.36*sin(q.y*3.2+q.x*.6+t);
 float reach=min(1250.-u.x,min(u.y+1120.,1070.-u.y));
 float coast=1.-smoothstep(0.,175.,reach+9.*w);
 float wash=texture2D(swell,(u+q*.16)/vec2(6300.,3100.)).r;
 float bands=(wash-.5)*2.3+.26*sin(.085*q.y-.016*q.x);
 vec3 sea=mix(vec3(.027,.185,.52),vec3(.045,.49,.68),.38+.11*bands+.44*coast+.15*abs(v.z));
 float ribbon=smoothstep(.46,.54,wash+.034*w);
 sea+=vec3(.018,.036,.045)*ribbon;
 float side=abs(u.x-(1090.-.00028*(u.y-698.)*(u.y-698.))-36.);
 float shade=(1.-smoothstep(8.,16.,side+w))*smoothstep(30.,140.,u.y)*(1.-smoothstep(870.,940.,u.y));
 sea*=1.-.32*shade;
 float coastLine=1.-smoothstep(2.,6.,abs(reach-13.+w*1.5));
 sea+=vec3(.16,.27,.21)*coastLine;
 float sweep=pow(max(0.,dot(normalize(v.xy+vec2(.00001)),normalize(vec2(1.18,.71)))),8.);
 vec2 uv=(u+vec2(.46*w+t*.49,.18*w-t*.21));
 float wave=texture2D(swell,uv/vec2(310.,1350.)).r;
 float foam=texture2D(swell,(uv+vec2(0.,t*.43))/vec2(880.,210.)).r;
 float sparkle=smoothstep(.77-.07*sweep,.88-.07*sweep,.59*wave+.41*foam+.042*w)*(1.-smoothstep(115.,480.,d));
 sea+=vec3(.025,.081,.103)*(wave+foam-1.);
 sea+=vec3(.73,.87,.86)*sparkle*(.42+sweep)*(1.-shade);
 sea+=vec3(.12,.14,.16)*sweep*(.65+.35*ribbon);
 sea=mix(sea,vec3(.47,.76,.93),smoothstep(185.,1350.,d)*.69);
 c=sea;
}

`+'gl_FragColor=')
function paintBoard(){
 const sheet=document.createElement('canvas'),g=sheet.getContext('2d')
 const W=1024,H=128;sheet.width=W;sheet.height=H*31
 const palette=[['#131d50','#3359bc','#6bfbff','WRGP'],['#1d114c','#ac225f','#ffc563','SOLARIS'],['#062854','#0084ab','#8fffe8','AQUA'],['#332073','#62389b','#ffc4f6','GEMINI'],['#132c60','#2364b2','#d4fbff','ORBIT']]
 const poly=(fill,...a)=>{g.fillStyle=fill;g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.closePath();g.fill()}
 const line=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
 const label=(s,x,y,font,c,w)=>{g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(s,x,y,w)}
 function icon(i,x,y,z,c){
  g.save();g.translate(x,y);g.scale(z,z);g.transform(1,0,-.14,1,0,0)
  if(i===0){
   for(let j=0;j<3;j++)poly(j===2?'#ff674d':c,-70+j*8,-49+j*28,80-j*18,-49+j*28,48-j*18,-31+j*28,-42+j*10,-31+j*28)
   poly('#fff',-8,-20,37,-20,-6,60,-29,27)
  }else if(i===1){
   for(let j=0;j<12;j++){g.rotate(Math.PI/6);poly(c,0,-71,10,-32,-4,-29)}
   g.fillStyle='#fff';g.beginPath();g.arc(0,0,22,0,Math.PI*2);g.fill()
  }else if(i===2){
   for(let j=0;j<3;j++){g.rotate(Math.PI*2/3);poly(j===0?'#fff':c,-55,34,-25,-52,8,-52,-19,5)}
  }else if(i===3){
   for(let k of [-1,1]){let x=26*k;poly(c,x,-65,x+8,-12,x+29,0,x+8,12,x,65,x-8,12,x-29,0,x-8,-12)}
  }else{
   g.strokeStyle=c;g.lineWidth=10;g.beginPath();g.ellipse(0,0,49,49,0,0,7);g.stroke()
   g.strokeStyle='#fff';g.beginPath();g.ellipse(0,0,79,17,-.49,0,7);g.stroke()
  }g.restore()
 }
 for(let i=0;i<31;i++){
  g.save();g.translate(0,(30-i)*H);g.beginPath();g.rect(0,0,W,H);g.clip();g.scale(1,128/168)
  let k=i<5?i:i>=14&&i<18?i-13:i===13?1:i>=20&&i<=22?i-19:0
  let [a,b,c,title]=palette[k]
  const vert=i===12||i===13,crest=i===18,small=i>=14&&i<19||i>=20
  const w=i>=23?270:vert?520:small?530:i>=5&&i<=10?1720:i===11?525:i===19?2300:1080
  g.scale(W/w,1)
  const bg=g.createLinearGradient(0,0,w,100);bg.addColorStop(0,b);bg.addColorStop(.28,a);bg.addColorStop(.77,a);bg.addColorStop(1,b)
  g.fillStyle=bg;g.fillRect(0,0,w,168)
  for(let j=0;j<7;j++){
   let x=j*28-74
   poly('#ffffff26',x,0,x+11,0,x+90,H,x+70,H)
   poly('#ffffff22',w-x,0,w-x-18,0,w-x-93,H,w-x-83,H)
  }
  line(c,0,4,w,4);line(c,0,160,w,4)
  if(i>=23){
   line('#102045',0,0,w,168);line(c,10,10,4,148);if(i<29)for(let k=0;k<4;k++)line('#324577',37,98+k*12,187,4)
   label(i<29?'0'+(i-22):i===29?'W':'GP',134,i<29?51:88,i<29?'italic 1000 64px Arial':'italic 1000 98px Arial','#badaff',163)
   for(let j=0;j<3;j++)poly(c,214+j*14,55,225+j*14,55,209+j*14,116,198+j*14,116)
  }else if(i>=5&&i<=10){
   let num='0'+(i-4);icon(0,150,84,.85,c)
   label('PIT   /   '+num,510,89,'italic 1000 110px Arial','#fff',470)
   label('NEO DOMINO     •     RACING DIVISION',1100,88,'bold 30px Arial',c,560)
   for(let j=0;j<6;j++)line(j<=i-5?c:'#ffffff44',1450+j*24,43,15,82)
  }else if(i===11){
   label('TEAM   /   LINK',255,45,'bold 39px Arial','#fff',365)
   for(let j=0;j<26;j++)line(j%7?c:'#ff967c',61+j*16,135-22-(j*23%41),10,22+j*23%41)
  }else if(i===19){
   for(let j=0;j<14;j++)poly('#62def5',j*172,28,36+j*172,28,106+j*172,84,36+j*172,141,j*172,141,70+j*172,84)
   line(a,640,9,1020,149);label('NEO DOMINO CITY',1150,87,'italic 900 83px Arial','#c9edff',840)
  }else{
   icon(k,w*.205,82,small||vert?.76:.87,c)
   const name=vert?'WRGP':title
   label(name,w*.59,crest?74:89,'italic 1000 118px Arial',b,w*.55)
   label(name,w*.59,crest?68:82,'italic 1000 118px Arial','#fff',w*.55)
   if(crest)label('WORLD  RIDING  GRAND  PRIX',w*.575,137,'bold 16px Arial',c,w*.67)
   if(!small&&!vert)for(let j=0;j<3;j++)poly(c,920+j*25,55,936+j*25,55,904+j*25,117,888+j*25,117)
  }
  g.restore()
 }
 return sheet
}
function paintPeople(){
 const a=document.createElement('canvas'),g=a.getContext('2d');a.width=1280;a.height=16*124
 let seed=1827
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pick=arr=>arr[Math.floor(rand()*arr.length)]
 const circle=(x,y,w,h,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()}
 const colors=['#7ba4f5','#365896','#f9f4f8','#c9e1f4','#5c68a6','#9874ab','#344375','#f58383','#f7b75e','#67c6da','#f9eefe','#4460bc']
 for(let i=0;i<16;i++){
  g.save();g.translate(0,124*i);g.beginPath();g.rect(0,2,1280,120);g.clip()
  for(let j=0;j<39;j++){
   let x=j*33+13+rand()*8,y=47+rand()*31,skin=pick(['#ffe3c6','#f2c1ab','#ce917f','#ffddbb']),hair=pick(['#30234c','#26355a','#533c51','#854a44','#c68b65','#2e416d']),shirt=pick(colors)
   g.fillStyle=shirt;g.fillRect(x-16,y+24,32,62);circle(x,y+26,16,13,shirt)
   for(let k of [-1,1]){
    let lift=rand()<.33,xx=x+k*(12+rand()*12),yy=lift?y-17-rand()*24:y+40
    g.strokeStyle=shirt;g.lineCap='round';g.lineWidth=8;g.beginPath();g.moveTo(x+10*k,y+27);g.lineTo(xx,yy);g.stroke();circle(xx,yy,4.2,5.4,skin)
    if(lift&&rand()<.6){g.strokeStyle=pick(['#96ffff','#ff83a1','#ffeb9d']);g.lineWidth=3;g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+5*k,yy-18);g.stroke()}
   }
   circle(x,y,11,13,hair);circle(x,y+4,9,10,skin);circle(x-2,y-4,9,5,hair)
   for(let k of [-1,1])circle(x+4*k,y+5,1.1,1.5,hair)
   circle(x,y+10,2,1.4,'#a9586d');g.fillStyle='#28336544';g.fillRect(x+7,y+26,7,52)
  }g.restore()
 }
 return a
}

const eventGroup=new T.Group();scene.add(eventGroup)
const art1023=paintBoard(),people1023=paintPeople()
function sheet1023(img,alpha=false){
 const map=new T.CanvasTexture(img);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:alpha?.42:0,alphaToCoverage:alpha})
}
const mAd=sheet1023(art1023),mFans=sheet1023(people1023,true)
mFans.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`

 outgoingLight=mix(outgoingLight*vec3(.75,.78,.94),vec3(.20,.245,.55),.19);
 #include <opaque_fragment>`)
}
mAd.color.setRGB(.75,.81,.89)
const glow=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;void main(){vec2 p=abs(v*2.-1.);float l=exp(-p.x*p.x*5.-p.y*p.y*5.)*.52+exp(-p.y*20.-p.x*p.x*2.5)*.44;gl_FragColor=vec4(.6,.82,1.,l);}`})
glow.forceSinglePass=true
const buckets=new Map()
for(const [name,color,vs,faces,coords,col] of stadium){
 const k=name==='Printed1023'?(col==='Z'&&coords[0][1]<16?'crowd':'ad'):name==='Halo1023'?'glow':name==='Ink1023'||name==='Steel1023'?'body':'lights'
 if(!buckets.has(k))buckets.set(k,{p:[],uv:[],rgb:[]})
 const {p,uv,rgb}=buckets.get(k),tint=new T.Color(color)
 for(const id of faces){
  p.push(...vs[id]);rgb.push(tint.r,tint.g,tint.b)
  if(coords.length){
   let [u,v]=coords[id],n=k==='crowd'?16:k==='ad'?31:1
   if(k==="ad"&&(coords[0][1]===12||coords[0][1]===13)){
    let row=coords[0][1];u=v-row;v=row+1-coords[id][0]
    uv.push(.01+.98*u,(v+(v===row?.02:-.02))/n);continue
   }
   uv.push(.002+.996*u,(v+(id<2?.016:-.016))/n)
  }
 }
}
for(const [k,{p,uv,rgb}] of buckets){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals()
 if(uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));else g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 const m={ad:mAd,crowd:mFans,glow,lights:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),body:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})}[k]
 const o=new T.Mesh(g,m);o.name=k;eventGroup.add(o)
}
const eventLight={value:1}
const screenFX=projection.clone()
screenFX.uniforms.feed.value=screen.texture
screenFX.uniforms.weather=style
screenFX.fragmentShader=projection.fragmentShader.replace('*.72+vec3(.025,.22,.38)','*.86+vec3(.006,.071,.15)').replace('+.04*sin(p.z*31.)','+.009*sin(p.z*19.)').replace('vec3(.05,.13,.18)*(.56+edge)','vec3(.05,.16,.21)*(.24+edge)+vec3(.44,.88,1.)*pow(1.-d,5.)').replace('vec4(c,.84+.13*edge)','vec4(c,.94+.05*edge)')
const rings=new T.Group();eventGroup.add(rings)
for(let y of [-126,-63,0]){
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`varying vec2 xy;void main(){xy=uv*2.-1.;gl_Position=projectionMatrix*(modelViewMatrix*vec4(0,0,0,1)+vec4(position.xy,0.,0.));}`,fragmentShader:`varying vec2 xy;void main(){float r=length(xy);float l=exp(-abs(r-.71)*15.)*.39+exp(-abs(r-.71)*7.)*.16;gl_FragColor=vec4(.19,.79,1.,l);}`})
 const halo=new T.Mesh(new T.PlaneGeometry(27,27),material);halo.position.set(0,y,73);halo.renderOrder=6;rings.add(halo)
}
function chooseEvent(i){
 eventGroup.visible=i>0
 eventLight.value=i===2?1:0
 rings.visible=i===2
 for(const ob of eventGroup.children)if(ob.name==='glow')ob.visible=i===2
 for(const ob of vintage)ob.visible=i===0
 globe.material=i===2?screenFX:projection
 for(const [m,c,e] of roof1023){
  m.color.copy(c);m.emissiveIntensity=e
  if(i===2){m.color.multiplyScalar(.49);m.emissiveIntensity=e*.22}
 }
}

const blend=[0xb9deff,0x8696db,1.29,0xfff3dc,3.83,0xc7e5ff,1.49]

style.value=1.73;dressed.value=1;skin.visible=true;chooseEvent(2);coastal.value=2;marina.visible=true;circuit.value=2;rails33.visible=true;lights33.visible=true;signs997.map=newBoard;
 const [a,b,h,c,l,f]=blend
 hemi.color.setHex(a);hemi.groundColor.setHex(b);hemi.intensity=h;sun.color.setHex(c);sun.intensity=l
 scene.fog.color.setHex(f)
 sun.shadow.normalBias=.27;sun.shadow.bias=-.00024
scene.fog.density=.00036*blend[6]
// Preserve all source attributes. Only partition static, opaque triangle lists.
const multi=!!T.BatchedMesh && r.extensions.has('WEBGL_multi_draw')
const cellSize=multi?310:820
const blocks=[]
scene.traverseVisible(o=>{
 if(o.isMesh && !o.material.transparent && !o.geometry.index && o.geometry.attributes.position.count>=48000 && o!==globe)blocks.push(o)
})
for(const o of blocks){
 const g=o.geometry,p=g.attributes.position,cells=new Map(),v=V()
 for(let i=0;i<p.count;i+=3){
  const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3
  const k=Math.floor((x+180)/cellSize)*1000+Math.floor((y+60)/cellSize)
  let cell=cells.get(k)
  if(!cell)cells.set(k,cell={box:new T.Box3(),indices:[]})
  for(let j=i;j<i+3;j++){cell.indices.push(j);cell.box.expandByPoint(v.fromBufferAttribute(p,j))}
 }
 if(cells.size<2)continue
 const group=new T.Group()
 group.position.copy(o.position);group.quaternion.copy(o.quaternion);group.scale.copy(o.scale)
 o.parent.add(group);o.removeFromParent()
 // Each cell keeps its own frustum bound, including in shadow & live passes.
 // Share one multi-draw submission per original opaque material.
 if(multi && !o.material.isShaderMaterial){
  const batch=new T.BatchedMesh(cells.size,p.count,0,o.material)
  batch.sortObjects=false
  batch.castShadow=o.castShadow;batch.receiveShadow=o.receiveShadow
  batch.renderOrder=o.renderOrder
  for(const {box,indices} of cells.values()){
   const h=new T.BufferGeometry()
   for(const [key,a] of Object.entries(g.attributes)){
    const stride=a.isInterleavedBufferAttribute?a.data.stride:a.itemSize,offset=a.offset||0
    const src=a.array,size=a.itemSize,dst=new src.constructor(indices.length*size)
    for(let j=0;j<indices.length;j++)for(let k=0;k<size;k++)dst[j*size+k]=src[indices[j]*stride+offset+k]
    h.setAttribute(key,new T.BufferAttribute(dst,size,a.normalized))
   }
   h.boundingBox=box;h.boundingSphere=box.getBoundingSphere(new T.Sphere())
   batch.addInstance(batch.addGeometry(h))
  }
  group.add(batch)
  continue
 }

 for(const {box,indices} of cells.values()){
  const h=new T.BufferGeometry()
  for(const [key,value] of Object.entries(g.attributes))h.setAttribute(key,value)
  h.setIndex(indices);h.boundingBox=box;h.boundingSphere=box.getBoundingSphere(new T.Sphere())
  const part=new T.Mesh(h,o.material)
  part.castShadow=o.castShadow;part.receiveShadow=o.receiveShadow;part.renderOrder=o.renderOrder
  group.add(part)
 }
}
// Build once per closed course. No frame history or input filtering.
const smooth=(a,b,v)=>{
 const t=Math.max(0,Math.min(1,(v-a)/(b-a)))
 return t*t*(3-2*t)
}
function adaptiveGuide(path,read,width){
 const n=Math.round(path.length/2),step=path.length/n
 const raw=Array.from({length:n},(_,i)=>read(i*step))
 const wrap=i=>(i+n)%n
 // Difference of Gaussian kernels with zero second moment. A steady
 // bend keeps its radius, unlike a long moving average of coordinates.
 function filtered(sigma){
  const r=Math.ceil(5.8*sigma/step)
  const kernel=s=>{
   const a=Array.from({length:2*r+1},(_,i)=>Math.exp(-.5*((i-r)*step/s)**2))
   const sum=a.reduce((x,y)=>x+y)
   return a.map(v=>v/sum)
  }
  const a=kernel(sigma),b=kernel(sigma*Math.SQRT2),w=a.map((v,i)=>2*v-b[i])
  return raw.map((p,i)=>{
   let x=0,z=0
   for(let j=0;j<w.length;j++){
    const q=raw[wrap(i+j-r)]
    x+=q.x*w[j];z+=q.z*w[j]
   }
   return {x,z}
  })
 }
 const long=filtered(22),short=filtered(10)
 const limits=short.map((v,i)=>{
  const a=short[wrap(i-10)],b=short[wrap(i+10)]
  const x=v.x-a.x,z=v.z-a.z,u=b.x-v.x,h=b.z-v.z
  const bend=Math.abs(Math.atan2(x*h-z*u,x*u+z*h))
  const room=smooth(3.55,4.35,width(path,i*step))
  const tight=smooth(.14,.40,bend)
  const clearance=(.26+.74*room)*(1-.82*tight)
  const p=raw[i],q=long[i]
  const fit=(target,budget)=>Math.min(1,budget/Math.max(.001,Math.hypot(target.x-p.x,target.z-p.z)))
  return [fit(v,.47*clearance),Math.min(fit(q,.64*clearance),1-smooth(.12,.28,bend),.3+.7*room)]
 })
 // Anticipate a narrow section and ease back after it. The envelope
 // never exceeds either local displacement allowance.
 // If a pulled-back chase camera can reach a choke point, retain the
 // original guide there, including the tangent samples either side of it.
 const room=raw.map((_,i)=>smooth(3.85,4.3,width(path,i*step)))
 const guard=raw.map((_,i)=>{
  let g=1
  for(let j=-38;j<=30;j++){
   const fade=smooth(12,30,Math.abs(j+4))
   const safe=room[wrap(i+j)]
   g=Math.min(g,safe+(1-safe)*fade)
  }
  return g
 })
 const result=raw.map((p,i)=>{
  let near=1,far=1
  for(let j=-16;j<=16;j++){
   const t=smooth(0,16,Math.abs(j)),[s,l]=limits[wrap(i+j)]
   near=Math.min(near,s+(1-s)*t)
   far=Math.min(far,l+(1-l)*t)
  }
  const blend=k=>p[k]+near*(1-far)*(short[i][k]-p[k])+far*(long[i][k]-p[k])
  return {x:blend('x'),z:blend('z')}
 })
 return m=>{
  const f=((m%path.length)+path.length)%path.length/step,i=Math.floor(f),t=f-i
  const a=result[i%n],b=result[(i+1)%n]
  const p=read(m),g=guard[i%n]*(1-t)+guard[(i+1)%n]*t
  return {...p,x:p.x+g*(a.x+(b.x-a.x)*t-p.x),z:p.z+g*(a.z+(b.z-a.z)*t-p.z)}
 }
}

// Q rail in map XY, not Wii XZ. Elevation is solved from the original surface.
const laneGuide=adaptiveGuide({length:L},s=>{const a=at(s);return {x:a.x,z:a.y}},()=>9)
const guidePoint=s=>{
 const p=at(s),g=laneGuide(s),x=g.x-p.x,y=g.z-p.y
 const w=1/(1+(Math.hypot(x,y)/.32)**4)**.25
 p.x+=x*w;p.y+=y*w
 return p
}
function roadFrame(s){
 pos.copy(guidePoint(s))
 back.copy(guidePoint(s-10)).sub(guidePoint(s+10)).normalize()
 right.crossVectors(Z,back).normalize()
 up.crossVectors(back,right)
 q.setFromRotationMatrix(basis.makeBasis(right,up,back))
 inv.copy(q).invert()
}

// The driving plane is sampled from the rendered pavement, not a second route.
const road=meta.find(e=>e[1]==='Dry997'),xyz=new Float32Array(raw,road[3]*12,road[4]*3)
const neighbor=[0,1,-1,2,-2,3,-3]
const pavement=Array.from({length:road[4]},(_,i)=>V().fromArray(xyz,i*3))
let station=0
function bin(s){
 let lo=0,hi=D.length-1
 while(hi-lo>1){const j=(lo+hi)>>1;if(D[j]<=s)lo=j;else hi=j}
 return lo
}
const ray=new T.Ray(),hit=V(),origin=V(),normal=V(),slope=new T.Quaternion()
function height(x,z,center){
 const n=D.length-1,j=bin(wrap(center))
 origin.copy(pos).addScaledVector(right,x).addScaledVector(back,z)
 ray.origin.copy(origin).addScaledVector(up,12);ray.direction.copy(up).negate()
 for(const d of neighbor){
  const i=((j+d+n)%n)*6
  for(let a=i;a<i+6;a+=3){
   if(ray.intersectTriangle(pavement[a],pavement[a+1],pavement[a+2],false,hit))return hit.sub(origin).dot(up)
  }
 }
 return 0
}
// Keep distant riders on their own road segment, including the far side of bends.
const distant=V(),tangent=V(),lateral=V()
function followLane(b,lane){
 const blend=T.MathUtils.smoothstep(Math.abs(b.position.z),5,13)
 if(!blend)return
 const s=station-b.position.z
 tangent.copy(guidePoint(s+10)).sub(guidePoint(s-10)).normalize()
 lateral.crossVectors(tangent,Z).normalize()
 distant.copy(guidePoint(s)).addScaledVector(lateral,lane).sub(pos).applyQuaternion(inv)
 b.position.x+=(distant.x-b.position.x)*blend
 b.position.z+=(distant.z-b.position.z)*blend
 tangent.applyQuaternion(inv)
 b.rotation.y+=Math.atan2(-tangent.x,-tangent.z)*blend
}

function ground(b,yusei,flat,lane){
 const center=station-b.position.z
 followLane(b,lane)
 const {x,z}=b.position,s=Math.sin(b.rotation.y),c=Math.cos(b.rotation.y)
 const f=yusei?1.668:.36,h=yusei?1.147:.36
 const front=height(x-s*f,z-c*f,center),rear=height(x+s*h,z+c*h,center)
 const grade=(front-rear)/(f+h),across=height(x+.5*c,z-.5*s,center)-height(x-.5*c,z+.5*s,center)
 b.position.y+=(front*h+rear*f)/(f+h)+.003
 normal.set(s*grade-c*across,1,c*grade+s*across).normalize()
 slope.setFromUnitVectors(hit.set(0,1,0),normal)
 b.quaternion.premultiply(slope)
 b.shadow.quaternion.copy(b.quaternion).invert().multiply(slope).multiply(flat)
}
const anchor=V(Infinity,0,0)

let sh=-1,clock=0,feed=-1
const basis=new T.Matrix4(),q=new T.Quaternion(),back=new T.Vector3(),up=new T.Vector3(),right=new T.Vector3(),pos=new T.Vector3(),inv=new T.Quaternion()
const tv=new T.PerspectiveCamera(42,1,.2,14000)
const tint=new T.Vector3()
function place(c,target){
 target.position.copy(c.position).applyQuaternion(q).add(pos)
 target.quaternion.copy(q).multiply(c.quaternion)
 target.aspect=c.aspect;target.fov=c.fov;target.zoom=c.zoom;target.near=c.near;target.far=c.far
 target.projectionMatrix.copy(c.projectionMatrix);target.projectionMatrixInverse.copy(c.projectionMatrixInverse)
}
function update(m,dt,light,hemiGame,fog){
 const s=station=wrap(m)
 roadFrame(s)
 light.position.copy(axis).applyQuaternion(inv).normalize().multiplyScalar(12)
 light.color.copy(sun.color);light.intensity=sun.intensity
 hemiGame.color.copy(hemi.color);hemiGame.groundColor.copy(hemi.groundColor);hemiGame.intensity=hemi.intensity
 fog.color.copy(scene.fog.color);fog.density=.0029
 tide.value+=dt*1.4;clock+=dt
 return pos
}
// Main and stadium-feed cameras retain map depth for the actor pass.
function draw(c,game,me,cheap){
 const sm=r.shadowMap,flags=[sm.enabled,sm.type,sm.autoUpdate,sm.needsUpdate],rt=r.getRenderTarget(),auto=r.autoClear
 try{
  r.autoClear=false;sm.enabled=true;sm.type=T.PCFShadowMap;sm.autoUpdate=false
  const refresh=anchor.distanceToSquared(pos)>80*80
  if(refresh){
   sh++;anchor.copy(pos);sun.target.position.copy(pos);sun.position.copy(pos).add(axis)
   Object.assign(sun.shadow.camera,{left:-172,right:172,top:172,bottom:-172});sun.shadow.camera.updateProjectionMatrix()
   sm.needsUpdate=true
  }
  if((!refresh||feed<0)&&Math.abs(pos.x)<90&&Math.abs(pos.y+70)<320&&clock-feed>(cheap?.16:.066)){
   feed=clock
   tv.fov=42;tv.updateProjectionMatrix()
   tv.position.copy(me.position).add(V(2.7,1.45,-3.8))
   tv.lookAt(me.position.x,.9,me.position.z)
   game.userData.prepareRoadView?.(tv)
   place(tv,live);globe.visible=rings.visible=false
   sky.position.copy(live.position);r.setRenderTarget(screen);r.clear();r.render(scene,live)
   sm.enabled=false;r.render(game,tv);sm.enabled=true
   r.setRenderTarget(rt);globe.visible=rings.visible=true
  }
  game.userData.prepareRoadView?.(c)
  place(c,cam)
  // The overview can rise above the stadium roof. Cut foreground structures
  // only in the map pass. The separate actor pass keeps its own depth.
  const overhead=c.userData.monsterOverview&&c.position.y>12
  const passDepth=(c.userData?.incomingShot?c.userData.incomingDepth:game.userData.passDepth?.(c))
  if(overhead||passDepth){
   cam.near=Math.max(cam.near,passDepth?passDepth*.80:c.position.y*.76)
   cam.updateProjectionMatrix()
  }
  sky.position.copy(cam.position);r.render(scene,cam)
  if(overhead||passDepth)r.clearDepth()
 }finally{
  globe.visible=rings.visible=true
  r.setRenderTarget(rt);r.autoClear=auto
  ;[sm.enabled,sm.type,sm.autoUpdate,sm.needsUpdate]=flags
 }
}
function forwardPitch(){
 const ahead=guidePoint(station+25).sub(pos).applyQuaternion(inv)
 return Math.atan2(ahead.y,Math.hypot(ahead.x,ahead.z))
}
function gatePose(z,out){
 const s=station-z
 const center=guidePoint(s).sub(pos).applyQuaternion(inv)
 const forward=guidePoint(s+2).sub(guidePoint(s-2)).normalize()
 const across=V().crossVectors(forward,Z).normalize()
 const vertical=V().crossVectors(across,forward)
 out.makeBasis(across.applyQuaternion(inv),vertical.applyQuaternion(inv),forward.negate().applyQuaternion(inv))
 out.setPosition(center)
}
return {update,draw,ground,forwardPitch,gatePose,pavement:(x,z)=>height(x,z,station-z)}
}
