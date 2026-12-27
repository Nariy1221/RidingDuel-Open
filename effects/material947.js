import {mode} from '../racing/art-style.js'
// Material families for a mixed atlas. More specific image bindings take priority.
export const families=[
 ['机械漆与钢件',[11069680,15310033,19665973,20932152,29071332,37675907,37799519,37993923,42810973,50091196,56410040,59771339,60800381,62125438,63977008,64880894,74860293,74892653,77075360,77202120,80457744,9365703,9742784,97682931,97792247,8102334,16898077,28002611,59797187,72714226,89493368,93542102]],
 ['暗鳞与翼膜',[16172067,39765958,62242678,66141736,70902743,80666118,87451661,97489701,9753964,99585850,54343893]],
 ['珍珠鳞与细翼',[291414,24696097,25862681,30983281,35952884,40939228,44508094,91262474,89631139]],
 ['皮肤与角质',[14898066,3431737,52589809,70780151,48649353,94664694,100000074]],
 ['绒毛与羽毛',[23571046,36472900,10321588,47432275]],
 ['织物与皮革',[8487449,53855409,53855410,53855411,7391448,80321197,90953320,97268402,60410769,100004001,100004003,93483212]],
 ['晶体与能量纹',[50321796,52687916,63184227,10875327]],
 ['骨质与焰纹',[25784595,26293219,62782218,99899504]],
 ['花瓣与叶片',[67441435,73580471,30069398]],
 ['鳞片与链甲',[57421866,19974580,80769747]],
 ['共鸣者与铜器',[13764881,34761841,40975574,5780210,62991792,77360173,89127526,97021916,98396890]],
 ['岩石',[25247218]],
 ['金属饰件',[]],['光源',[]],['柔性膜',[]]
]
const lookup=new Map()
families.forEach(([,ids],i)=>ids.forEach(id=>lookup.set(id,i+8)))
// Image indices in the verified rigged assets, not mesh order.
const layers={
 11069680:[8,20,21,8,20,8,8,20,20],37799519:[21,8,8,20,21,20,20,8],
 9742784:[8,8,20,8,20,20,8],63977008:[8,21],53855409:[13,13,13,20,8],
 34761841:[18,13,18,20,13,20],62991792:[18,21,18,20,13,20],
 13764881:[13,18,18,20,20,20,20],89127526:[13,20,20,18,20,20,20,20,20],
 66141736:[21,9,9,20,21,9],70902743:[9,22,15,9,9],
 97489701:[9,22,15,9,20,20,22,14,21,21,9,22,9,9,21],
 35952884:[8,10,21,14,20,8,21,10,14,20,10,10,10,8,8],
 77075360:[8,13],50091196:[8,20,8]
}
export function family(code,image=-1,refined=false){
 const k=+code
 if(refined&&layers[k]?.[image])return layers[k][image]
 if(k===7391448&&image===1)return 20
 if(k===73580471&&image===1)return 22
 return lookup.get(k)??0
}
export const shade947=`
vec3 toon947(vec3 t,float kind,float d,float h,float edge){
 float hi=max(t.r,max(t.g,t.b)),lo=min(t.r,min(t.g,t.b));
 float sat947=(hi-lo)/(.015+hi);
 float ivory=smoothstep(.13,.61,lo);
 float metal=(1.-smoothstep(.12,.58,sat947))*smoothstep(.035,.23,hi);
 float gold=smoothstep(.08,.45,t.r-t.b)*smoothstep(.075,.34,t.g)*(1.-smoothstep(.06,.26,t.b));
 float hot=smoothstep(.055,.48,t.r-max(t.g,t.b));
 float cyan=smoothstep(.08,.46,min(t.g,t.b)-t.r);
 float lit=.69+.29*smoothstep(-.22,.05,d)+.13*smoothstep(.49,.73,d);
 float spec=.035,glow=0.,soft=0.;
 vec3 tint=vec3(1.);
 if(kind==8.||kind==20.){
  float steel=kind==20.?1.:max(metal,gold);
  spec=mix(.046,.27,steel);lit+=steel*.055*smoothstep(.34,.48,d);
  glow=.12*cyan; tint=mix(tint,vec3(1.06,.99,.89),gold);
 }else if(kind==9.){
  soft=.45*hot;spec=.056+.064*ivory;
  tint=mix(tint,vec3(1.23,.82,.90),hot);glow=.12*hot*smoothstep(.38,.72,hi);
 }else if(kind==10.){
  spec=.115;soft=.27;glow=.18*cyan;
  tint=mix(vec3(.98,1.,1.018),vec3(1.04,1.,.97),gold);
 }else if(kind==11.||kind==22.){
  soft=kind==22.?.87:.66*(1.-ivory);spec=.015+.069*ivory;
  tint=mix(tint,vec3(1.075,.98,.96),hot);
 }else if(kind==12.){
  soft=.88;spec=.012;lit+=.095*edge;glow=.055*ivory;
 }else if(kind==13.){
  soft=.57;spec=.012+.17*gold+.038*metal;tint=mix(tint,vec3(1.04,1.,.95),gold);
 }else if(kind==14.||kind==21.){
  spec=kind==14.?.21:.045;glow=kind==21.?.44:.28*max(cyan,sat947);
  lit+=.09*smoothstep(.63,.7,h);
 }else if(kind==15.){
  soft=.34;spec=.044;glow=.37*max(hot,gold);
 }else if(kind==16.){
  soft=.76;spec=.012;glow=.07*hot;tint=vec3(1.05,1.,.99);
 }else if(kind==17.){
  spec=.04+.18*metal;lit+=.05*metal;
 }else if(kind==18.){
  spec=.018+.21*max(gold,metal);soft=.56*(1.-max(gold,metal));glow=.1*hot;
 }else{spec=.009;lit=.58+.34*smoothstep(-.12,.02,d)+.19*smoothstep(.4,.52,d);}
 lit=mix(lit,.845+.21*abs(d),soft);
 float spark=smoothstep(.918,.989,h)+edge*(.18+.32*soft);
 return t*tint*(lit+glow)+mix(t,vec3(1.),.31)*spec*spark*smoothstep(.007,.32,hi);
}`
// Native Basic meshes already carry their guard and fade tint in diffuseColor.
// Derive the current triangle normal directly from the skinned position.
export function nativeFinish(m,kind,env,finish,guard){
 if(!kind||!env||!m.map)return
 const prev=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.userData.part947=kind
 m.customProgramCacheKey=()=>key+'-native947'
 m.onBeforeCompile=function(sh,r){
  prev.call(this,sh,r)
  Object.assign(sh.uniforms,{native947:finish,kind947:{value:kind},guard947:guard,look947:env.style,custom947:env.special,mode947:mode,sun947:env.sunDir})
  sh.vertexShader='varying vec3 point947;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\npoint947=mvPosition.xyz;')
  sh.fragmentShader='varying vec3 point947;uniform vec3 sun947;uniform float native947,kind947,guard947,look947,custom947,mode947;\n'+shade947+sh.fragmentShader.replace('#include <colorspace_fragment>',`
   vec3 cross947=cross(dFdx(point947),dFdy(point947));
   if(guard947==0.&&opacity>=.999&&look947==3.&&custom947>.5&&mode947>2.5){
    vec3 n947=cross947*inversesqrt(max(dot(cross947,cross947),1.e-16));
    vec3 light947=mat3(viewMatrix)*sun947,eye947=normalize(-point947);
    float d947=dot(n947,light947),h947=dot(n947,normalize(light947+eye947));
    float edge947=smoothstep(.76,.97,1.-abs(dot(n947,eye947)))*smoothstep(.06,.46,d947);
    if(native947<.5)gl_FragColor.rgb=diffuseColor.rgb;
    else if(native947==2.)gl_FragColor.rgb=mix(diffuseColor.rgb,gl_FragColor.rgb,.21);
    else if(native947==3.)gl_FragColor.rgb=toon947(diffuseColor.rgb,kind947,d947,h947,edge947);
   }
   #include <colorspace_fragment>`)
 }
}
// The independent 902 rig has its own PBR materials and dissolve pass.
// Evaluate before the cut so its sparks, discard and rim survive untouched.
export function novaFinish(meshes,env,finish,hold){
 if(!env?.style)return
 for(const mesh of meshes){
  const m=mesh.material,prev=m.onBeforeCompile,key=m.customProgramCacheKey()
  const kind=/Bone|象牙/.test(m.name)?15:/Obsidian|暗钢|黑曜/.test(m.name)?20:/Lingual/.test(m.name)?22:/Basalt/.test(m.name)?19:9
  m.customProgramCacheKey=()=>key+'-nova947'
  m.onBeforeCompile=function(sh,r){
   prev.call(this,sh,r)
   Object.assign(sh.uniforms,{novaFinish947:finish,novaKind947:{value:kind},novaHold947:hold,novaLook947:env.style,novaSpecial947:env.special,novaMode947:mode,novaSun947:env.sunDir})
   sh.fragmentShader='uniform float novaFinish947,novaKind947,novaHold947,novaLook947,novaSpecial947,novaMode947; uniform vec3 novaSun947;\n'+shade947+sh.fragmentShader.replace('if(cut901>0.){',`
    if(novaHold947==0.&&novaLook947==3.&&novaSpecial947>.5&&novaMode947>2.5){
     vec3 l947=mat3(viewMatrix)*novaSun947,v947=normalize(vViewPosition);
     float d947=dot(normal,l947),e947=smoothstep(.76,.97,1.-abs(dot(normal,v947)))*smoothstep(.06,.46,d947);
     if(novaFinish947==0.)outgoingLight=diffuseColor.rgb;
     else if(novaFinish947==2.)outgoingLight=mix(diffuseColor.rgb,outgoingLight,.26);
     else if(novaFinish947==3.)outgoingLight=toon947(diffuseColor.rgb,novaKind947,d947,dot(normal,normalize(l947+v947)),e947)+totalEmissiveRadiance;
    }
    if(cut901>0.){`)
  }
 }
}
