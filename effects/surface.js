import {family,shade947} from './material947.js'
import {grade} from '../racing/art-style.js'
import * as T from 'three'
import {materialFor,profile} from './profiles.js'
export const finish944={value:3}
const custom={
5:`
 float hot=smoothstep(.05,.30,t.r-max(t.g,t.b)*1.35);
 float ivory=smoothstep(.12,.39,t.g);
 vec3 obsidian=t.rgb*vec3(.62,.69,.85)*(.38+.97*key);
 obsidian+=vec3(.32,.41,.61)*(.32*stripe+.6*pin+.21*soft+.25*f)*smoothstep(.003,.072,t.r);
 vec3 fire=vec3(1.,.105,.018)*hot*(.45+1.8*t.r);
 vec3 leather=t.rgb*vec3(1.6,.72,.64)*(.6+.7*abs(nl))+vec3(1.,.145,.035)*(.24*f+.32*back+.16*sat(-nl))*smoothstep(.005,.14,t.r);
 col=mix(obsidian*ao+fire,leather,zone);
 col+=ivory*(vec3(.98,.69,.41)*(.4*soft+.25*pin)+t.rgb*.48);
 col+=vec3(.99,.19,.042)*(.38*back+.15*f)*smoothstep(.006,.09,t.r);
`,
14:`
 float red=smoothstep(.024,.23,t.r-t.b*.8);
 float fuzz=pow(1.-nv,2.1);
 vec3 velvet=t.rgb*vec3(1.34,.67,1.04)*(.30+.94*key);
 velvet+=vec3(1.,.16,.28)*red*(.125*sat(-nl)+.21*back+.24*fuzz+.10*soft);
 vec3 thorn=t.rgb*vec3(1.18,.83,1.3)*(.52+.8*key)+vec3(.40,.19,.59)*(.15*stripe+.28*pin+.19*f);
 col=mix(thorn,velvet,max(zone,red*.72))*mix(.55,1.,ao);
 col+=vec3(.94,.27,.15)*pow(red,4.)*.045;
`,
31:`
 float scale=smoothstep(.018,.42,t.b);
 vec3 frost=t.rgb*vec3(.97,1.21,1.36)*(vec3(.30,.45,.59)+key*.97);
 vec3 crystal=vec3(.59,.89,1.)*(.31*soft+.52*pin+.19*stripe+.42*f+.40*back);
 vec3 silk=t.rgb*vec3(.90,1.18,1.42)*(.65+.57*abs(nl))+vec3(.49,.81,1.)*(.18*f+.21*back+.12*sat(-nl));
 col=mix((frost+crystal*scale)*mix(.34,1.,ao),silk,zone);
 col+=vec3(.04,.29,.50)*scale*pow(1.-nv,4.);
`,
1:`
 float gold=smoothstep(.04,.25,t.r-t.b)*smoothstep(.03,.29,t.g);
 float paint=smoothstep(.015,.16,t.b-t.r);
 float grain=.92+.08*sin(st.y*870.);
 vec3 panel=t.rgb*mix(vec3(.96,1.,1.06),vec3(1.09,.81,1.24),paint)*(.32+.90*key);
 vec3 metal=mix(vec3(.6,.72,.99),vec3(1.,.68,.22),gold);
 panel+=metal*(stripe*.47*grain+.79*pin+.24*soft+.43*f+.35*back)*smoothstep(.006,.17,t.b+t.r);
 panel+=gold*vec3(.31,.12,.014)*(key+.18)+metal*pow(sat(1.-abs(R.y-.29)*4.),3.)*.17;
 col=mix(panel,t.rgb*(.6+key*.62)+vec3(.17,.12,.22)*f,zone)*mix(.19,1.,ao);
 col+=vec3(1.,.07,.015)*smoothstep(.08,.32,t.r-t.g)*1.12;
`,
9:`
 float gold=smoothstep(.04,.28,t.r-t.b)*smoothstep(.06,.34,t.g);
 float lacquer=smoothstep(.025,.20,t.r-max(t.g,t.b));
 vec3 baseCoat=t.rgb*mix(vec3(1.1,.96,1.04),vec3(1.58,.60,.43),lacquer);
 vec3 brocade=t.rgb*vec3(.87,1.,1.22)*(.46+key*.65)+vec3(.21,.19,.36)*(.18*f+.16*back);
 vec3 brass=vec3(1.,.61,.20);
 vec3 coat=baseCoat*(.37+key*.94)+vec3(.95,.74,.6)*(.20*soft+.54*pin+.13*stripe+.17*f)*smoothstep(.01,.26,t.r+t.b);
 col=mix(coat,brocade,zone*(1.-lacquer))*(.43+.57*ao);
 col=mix(col,brass*(.47+.72*key+.53*stripe+.9*pin+.3*f)*ao,gold);
`
}
export function surface(map,id,env,guard,contact=null,image=-1){
 const group=family(id,Math.abs(image)-1,image>0)
 const target=group>0
 const sample=contact&&image>0&&[80666118,44508094,60800381,24696097].includes(+id)
 // Atlas groups: scar hide/trim, warrior paint/metal, turquoise, pearl, pale panels.
 image=Math.abs(image)-1
 const part=!sample?group:+id===80666118?(image===0?1:2):
  +id===60800381?([1,2,8,9].includes(image)?4:3):
  +id===24696097?(image===0?5:6):(image===2?7:6)
 const code=materialFor(id)
 const glossy=[1,162,189,4,9,159,170,0,111,171].includes(code)
 const recipe=custom[code]||''
 const fn=recipe?`
 vec3 signature(vec4 t,vec3 n,vec3 v,vec3 l,float nv,float nl,float key,float f,float back,float stripe,float soft,float pin){
 vec3 R=reflect(-v,n),col=vec3(0.);
 ${recipe}
 return col;
 }`:''

 const material=new T.ShaderMaterial({side:T.DoubleSide,clipping:true,uniforms:{...env,guard15:guard,hit15:{value:0},fade15:{value:0},...contact,finish944,part944:{value:part},edge59:{value:new T.Color(0)},shade59:{value:1},modelTint:{value:new T.Color(profile(id)?.tint??0xffffff)},exit34:{value:-1},grave34:{value:0},silence:{value:0},cut:{value:0},albedo:{value:map},guard,paint:{value:new T.Color()},alpha:{value:1}},vertexShader:`
 ${recipe?"attribute float occlusion,zoneAttr;varying float ao,zone;":""}
 #include <common>
 #include <skinning_pars_vertex>
 #include <clipping_planes_pars_vertex>
 varying vec3 norm,eye,local,vLocal15;varying vec2 st;
 void main(){
 #include <beginnormal_vertex>
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 ${recipe?"ao=occlusion;zone=zoneAttr;":""}
 vLocal15=transformed;norm=normalMatrix*objectNormal;st=uv;local=(modelMatrix*vec4(transformed,1.)).xyz;
 vec4 p=modelViewMatrix*vec4(transformed,1.);eye=-p.xyz;gl_Position=projectionMatrix*p;
 vec4 mvPosition=p;
 #include <clipping_planes_vertex>
 }`,fragmentShader:`
 varying vec3 norm,eye,local,vLocal15;varying vec2 st;
 ${recipe?"varying float ao,zone;":""}
 #include <clipping_planes_pars_fragment>
 ${target?'#define ACTOR944 1':''}
 uniform float finish944,part944;
 ${target?shade947:""}
 uniform float guard15,hit15,fade15;
 uniform float exit34,grave34,silence,cut,special,guard,alpha,environment,travel;
 uniform vec3 edge59;uniform float shade59;
 uniform vec3 modelTint,paint,sky,sun,ground,rail,sunDir,pulse,pulseAt;
 uniform sampler2D albedo;uniform float clock,style,night;
 float sat(float x){return clamp(x,0.,1.);}
 ${fn}
 void main(){
 #include <clipping_planes_fragment>
 vec4 t=texture2D(albedo,st);if(t.a<.22)discard;
 vec3 n=norm*inversesqrt(max(dot(norm,norm),1.e-8)),v=normalize(eye);float signedNV=dot(n,v);
 float facing=smoothstep(-.30,.30,signedNV);
 float nv=abs(signedNV);
 float graze=1.-smoothstep(.04,.34,nv);
 // Evaluate the two sides continuously. Reflection is invariant under normal reversal.
 vec3 reflected=reflect(-v,n);
 n*=2.*facing-1.;
 vec3 l=normalize(mat3(viewMatrix)*vec3(-.8,.92,.53));
 vec3 r=normalize(mat3(viewMatrix)*vec3(.8,.55,-.85));
 float nl=dot(n,l),edge=.70*pow(1.-nv,2.2),rim=pow(sat(dot(n,r)),3.);
 float key=smoothstep(-.48,.91,nl),spec=pow(sat(dot(n,normalize(l+v))),24.)*.72;
 vec3 c=t.rgb;float a=1.;
 #ifdef ACTOR944
 bool raw944=finish944<.5&&guard15==0.&&hit15==0.&&fade15==0.&&exit34<0.&&silence==0.&&style<5.;
 // Base finish and environment response stay paired throughout combat overlays.
 bool edit944=finish944>1.5&&style==3.&&artMode>2.5&&special>.5;
 bool old944=!raw944&&(!edit944||finish944<2.5);
 if(old944){
 #endif
 vec3 base=t.rgb;float brightness=dot(base,vec3(.22,.67,.11));
 base=mix(vec3(brightness),base,1.09);base+=sqrt(max(base,vec3(.0)))*.115*(1.-smoothstep(.025,.30,brightness));
 vec3 cool=vec3(.29,.42,.69),warm=mix(vec3(1.12,.94,.81),vec3(.62,.84,1.14),night);
 float strip=pow(sat(1.-abs(reflected.y-.49)*2.),5.);
 vec3 clean=base*(cool*.69+warm*(.16+key))+(warm*(.34*spec+.08*strip)+vec3(.33,.72,1.)*(.44*rim+.29*edge))*smoothstep(.0,.12,brightness)+vec3(.21,.57,.98)*(.18*rim+.18*edge)*smoothstep(.006,.04,brightness);
 vec3 film=.51+.46*cos(vec3(1.5,.05,-.72)+vec3(3.1,4.2,2.3)*(1.-nv)+.9*reflected.x);
 film.b=max(.82,film.b);
 vec3 pearl=base*(.34+.94*key)*mix(vec3(1.),film,.44)+film*(.73*edge+.48*strip+.38*spec+.61*rim)*smoothstep(.0,.09,brightness)+film*(.17*edge+.09*rim);
 c=clean;
 if(style==2.)c=pearl;
 if(style==3.)c=mix(clean,pearl,.26+.30*edge);
 if(style==4.){
 float aa=clamp(.85*fwidth(nl),.085,.20);float band=.45+.43*smoothstep(-aa,aa,nl)+.22*smoothstep(.61-aa,.61+aa,nl);
 c=base*band*mix(vec3(.68,.76,1.),warm,smoothstep(-aa,aa,nl))+.12*smoothstep(.34,.60,spec)+vec3(.13,.28,.38)*smoothstep(.6,.9,rim);
 c*=.76+.24*smoothstep(.02,.28,nv);
 }
 if(style==5.){
 float scan=.5+.5*sin(local.y*95.-clock*5.);
 float sweep=pow(sat(1.-abs(fract(local.y*.15-clock*.24)-.5)*9.),4.);
 c=mix(vec3(.008,.04,.15),vec3(.08,.81,.99),sat(brightness*.8+key*.26+edge*.9))*(.57+.45*scan)+vec3(.17,.94,1.)*(edge+.5*sweep)+base*.22;
 a=.67+.26*edge+.06*scan;
 }
 if(style==0.)c=t.rgb;
 ${recipe?`
 if(special>.5){
  vec3 coat=signature(t,n,v,l,nv,nl,key,edge,rim,strip,pow(sat(dot(n,normalize(l+v))),25.),pow(sat(dot(n,normalize(l+v))),70.)*.67);
  if(style==0.)c=coat;
  if(style==1.)c=coat*.83+clean*.17;
  if(style==2.)c=mix(coat,pearl,.42)+film*(.18*edge+.09*strip);
  if(style==3.)c=mix(coat,clean,.12)+film*(.16*edge+.07*strip+.09*rim);
  if(style==4.)c=mix(c,coat*(.74+.32*smoothstep(-.06,.16,nl)+.16*smoothstep(.52,.76,nl)),.70)*(.78+.22*smoothstep(.02,.28,nv));
  if(style==5.)c=c*.69+coat*(.43+.11*sin(local.y*95.-clock*5.));
 }
 `:''}
 if(style>0.&&style<5.){
  float weight=style==4.?.30:.17;
  c=mix(c,t.rgb*(.83+.21*key),weight+.16*graze);
 }
 ${code===14?`
 // The flower has separate front and reverse sheets. Preserve pigment in grazing light.
 if(zone>.01&&style<5.&&(style>0.||special>.5)){
  vec3 petal=max(t.rgb,vec3(.0));
  float redLight=clamp(.46+.45*abs(nl)+.14*(.5+.5*n.y)+.14*spec,.46,1.12);
  float velvet=pow(1.-nv,2.4);
  vec3 litPetal=petal*vec3(1.12,.87,1.)*redLight*mix(.72,1.,ao);
  litPetal+=petal*vec3(.34,.19,.24)*(velvet+.28*rim);
  if(style==4.)litPetal*=.86+.22*smoothstep(.20,.40,abs(nl));
  vec3 filtered=min(max(c,vec3(0.)),petal*vec3(1.68,1.82,1.85)+vec3(.003,.0007,.002));
  float weight=(style==2.)?.42:.65;
  c=mix(c,mix(filtered,litPetal,weight),zone);
 }
 `:''}
 // Let dark pigments and saturated markings retain their contrast under broad reflections.
 // Roll off only excess energy, retaining the hue travel of the pearl finish.
 vec3 tint=vec3(.11,.27,.55)*night*(1.-guard)*${code===14?'mix(1.,smoothstep(.0,.11,brightness),zone)':'1.'}*(.15+edge*.3);
 c+=tint;
 ${code!==14?`
 if(style>0.&&style<5.){
  float peak=max(t.r,max(t.g,t.b));
  float chroma=(peak-min(t.r,min(t.g,t.b)))/(.015+peak);
  float iridescence=style==2.?1.:style==3.?.48:.0;
  vec3 diffuse=t.rgb*(.70+.42*key);
  vec3 budget=t.rgb*.77+vec3(.0025+peak*(.23+.23*iridescence)*(1.-.63*chroma));
  ${[145,171].includes(code)?`
  // Dark NDS atlases have broad planar highlights even away from silhouettes.
  budget=t.rgb*.42+vec3(.001+peak*(.04+.046*iridescence));
  diffuse=t.rgb*(.69+.30*key);
  `:''}
  vec3 excess=max(c-diffuse,vec3(0.));
  vec3 spill=max(excess-.42*budget,vec3(0.));
  vec3 limited=c-spill+spill/(1.+spill/(.58*budget));
  float protect=1.-smoothstep(.08,.56,peak)*(1.-.72*chroma);
  c=mix(c,limited,${[145,171].includes(code)?"max(.96,protect)":"protect"});
 }
 `:''}
 #ifdef ACTOR944
 }

 if(edit944){
  // Preserve pigment in the shadows. Keep the normal unit length at grazing angles.
  vec3 normal944=norm*inversesqrt(max(dot(norm,norm),1.e-8))*(signedNV<0.?-1.:1.);
  vec3 light944=environment>.5?mat3(viewMatrix)*sunDir:l;
  float d944=dot(normal944,light944);
  float level944=.65+.31*smoothstep(-.23,.04,d944)+.16*smoothstep(.51,.71,d944);
  float band944=smoothstep(.91,.985,dot(normal944,normalize(light944+v)));
  float edge944=smoothstep(.76,.97,1.-nv)*smoothstep(.06,.46,d944);
  vec3 pigment=t.rgb;
  float shine944=.025;
  if(finish944>2.5){
   if(part944>=8.){
    c=toon947(t.rgb,part944,d944,dot(normal944,normalize(light944+v)),edge944);
   }else{
   if(part944==1.){
    float red944=smoothstep(.004,.07,t.r-max(t.g,t.b))*(1.-smoothstep(.45,.86,t.g));
    pigment*=mix(vec3(1.),vec3(1.32,.72,.84),red944);
    shine944=.036;
   }else if(part944==2.){
    pigment*=vec3(1.08,.98,.91);shine944=.13;
   }else if(part944==3.||part944==4.){
    float metal944=max(float(part944==4.),smoothstep(.15,.55,t.g));
    shine944=mix(.025,.16,metal944);
    pigment*=mix(vec3(1.02,.99,1.06),vec3(1.),metal944);
   }else{
    shine944=part944==5.?.024:part944==7.?.04:.098;
    level944=mix(level944,.92+.16*abs(d944),part944==5.?.74:.24);
   }
   float energy944=smoothstep(.005,.29,max(pigment.r,max(pigment.g,pigment.b)));
   c=pigment*level944+mix(pigment,vec3(1.),.28)*shine944*energy944*(band944+.55*edge944);
   }
  }else c=mix(t.rgb*(.77+.34*key),c,.22);
 }
 #endif
 if(guard>0.){
  vec3 lum=vec3(.23,.65,.12);
  float y=dot(max(mix(c,t.rgb,.42),vec3(0.)),lum);
  float tone=clamp(pow(y,.49),0.,1.);
  vec3 shade=mix(vec3(.012,.030,.086),vec3(.080,.188,.380),smoothstep(.01,.48,tone));
  vec3 blue=mix(shade,vec3(.31,.49,.69),smoothstep(.50,1.,tone));
  c=mix(c,blue*.93+.07*min(t.rgb,vec3(1.))*vec3(.58,.70,.92),guard);
 }
 if(environment>.5){
   vec3 nw=normalize(vec3(vec4(n,0.)*viewMatrix));
   vec3 rw=vec3(vec4(reflected,0.)*viewMatrix);
   float facing32=max(0.,dot(nw,sunDir));
   vec3 env=mix(ground,sky,smoothstep(-.95,.95,nw.y));
   float fres=pow(1.-nv,2.);
   float lane=pow(max(0.,1.-abs(rw.y+.055)*8.),3.);
   float run=.56+.44*cos(.54*(travel-local.z)+rw.z*7.);
   vec3 tint32=.51+.63*env+.47*sun*facing32;
   float gloss=${glossy?'1.0':'.52'};
   #ifdef ACTOR944
   if(edit944){
    c*=mix(vec3(1.),tint32,.29);
    if(finish944<2.5)c+=.07*gloss*(sky*(.08+.26*fres)*smoothstep(.05,.95,rw.y)+rail*lane*(.12+.39*run));
   }else
   #endif
   {
   c=c*tint32 + sun*(.26*fres+.16)*facing32;
   c+=gloss*(sky*(.08+.26*fres)*smoothstep(.05,.95,rw.y)+rail*lane*(.12+.39*run)+sun*pow(max(0.,dot(rw,sunDir)),15.)*.53);
   }
   vec3 delta32=pulseAt-local;
   c+=pulse*(.13+.87*max(0.,dot(nw,normalize(delta32+vec3(.001)))))*(.42+min(t.rgb,vec3(.65)))/(1.+dot(delta32,delta32)*.086);
 }
 ${contact?`vec3 outgoingLight=c;
  if(guard15>0.0){
   float l=sqrt(max(0.,dot(outgoingLight,vec3(.23,.65,.12))));
   vec3 c=mix(vec3(.009,.027,.075),vec3(.08,.185,.38),smoothstep(.0,.53,l));
   c=mix(c,vec3(.29,.48,.72),smoothstep(.53,1.,l));
   outgoingLight=mix(outgoingLight,c*.92+.08*outgoingLight,guard15);
  }
  outgoingLight+=hit15*mix(vec3(1.35,.53,.24),vec3(.46,1.,1.25),guard15);
  if(fade15>0.){
   vec3 p=vLocal15;
   vec3 cell=floor(p*27.+sin(p.zxy*34.)*.45);
   float rnd=fract(sin(dot(cell,vec3(127.1,311.7,74.7)))*4375.54);
   float field=.51*rnd+.34*clamp(p.y+.07,0.,1.)+.15*(1.-clamp(length(p.xz)*1.9,0.,1.));
   float left=field-1.12*fade15;
   if(left<0.)discard;
   outgoingLight+=vec3(.23,1.26,2.5)*(1.-smoothstep(0.,.085,left))*smoothstep(.0,.11,fade15);
  }

 c=outgoingLight;`:''}
 c=max(c,vec3(0.));gl_FragColor=vec4(modelTint*paint*((style==0.&&special<.5&&guard==0.)?c:c/(1.+.20*c)),a*alpha);
 if(cut>0. && fract(dot(floor(gl_FragCoord.xy),vec2(.7548777,.56984)))<cut)discard;
 gl_FragColor.rgb=gl_FragColor.rgb*shade59+edge59*pow(max(0.,1.-nv),2.2);
 float y34=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.49,.56,.69)*y34,silence);
   if(exit34>=0.){
    float e=exit34;
    float r=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
    if(r<smoothstep(.22,.71,e))discard;
    vec3 pink=mix(vec3(1.,.14,.51),vec3(.19,.48,1.),grave34);
    float edge=pow(1.-clamp(nv,0.,1.),2.);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,pink,.78*smoothstep(.02,.41,e))+smoothstep(.01,.23,e)*(edge*.94+smoothstep(.24,.58,e)*.58)*vec3(1.,.69,.92);
   }
 #ifdef ACTOR944
 if(raw944)gl_FragColor=vec4(t.rgb,t.a);
 #endif
 #include <colorspace_fragment>
 }`})

 material.map=map
 material.color=material.uniforms.paint.value
 return grade(material,4)
}
