import * as T from 'three'

const kinds=['fire','sign','wing','fist','coal']
export function validFlow(flow,parts){
 const count=parts[0][2].length/3
 return kinds.includes(flow.kind)&&parts.length===1&&Array.isArray(flow.faces)&&
  flow.faces.length>0&&flow.faces.length<count&&flow.faces.every((i,j)=>Number.isInteger(i)&&i>=0&&i<count&&(!j||i>flow.faces[j-1]))
}

// Keep the original triangle list for normals and animated poses. Only partition the draw.
export function makeFlow(body,track,flow){
 const {geometry:g,material:m}=track,main=body.children[0]
 const base=[],fx=[],idx=g.index.array
 for(let i=0,j=0;i<idx.length;i+=3){
  const on=i===flow.faces[j]*3
  if(on)j++
  const dst=on?fx:base
  dst.push(idx[i],idx[i+1],idx[i+2])
 }
 const subset=indices=>{
  const geo=new T.BufferGeometry()
  for(const [name,a] of Object.entries(g.attributes))geo.setAttribute(name,a)
  geo.setIndex(indices)
  geo.computeBoundingSphere=g.computeBoundingSphere
  return geo
 }
 const solid=subset(base),layer=subset(fx)
 main.geometry=solid
 const {guard15:guard,hit15,fade15,alpha,silence,exit34,cut}=m.uniforms
 const kind=flow.kind
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:['fire','sign'].includes(kind)?T.FrontSide:T.DoubleSide,
  defines:{['FLOW_'+kind]:1},uniforms:{tick:{value:0},map66:m.uniforms.albedo,guard,hit15,fade15,alpha,silence,exit34,cut},
  vertexShader:`
   uniform float tick;
   varying vec3 p,n,v;
   varying vec2 tc;
   void main(){
    tc=uv;p=position;vec3 q=p;
    #ifdef FLOW_fire
     float w=smoothstep(.135,.26,abs(p.x))+.6*smoothstep(.7,.86,p.y);
     q.x+=.023*w*sin(tick*4.-13.*p.y+7.*p.z);
     q.y+=.021*w*sin(tick*5.+12.*p.x);
    #endif
    vec4 c=modelViewMatrix*vec4(q,1.);v=-c.xyz;n=normalMatrix*normal;
    gl_Position=projectionMatrix*c;
   }`,
  fragmentShader:`
   uniform sampler2D map66;
   uniform float tick,guard,hit15,fade15,alpha,silence,exit34,cut;
   varying vec3 p,n,v;
   varying vec2 tc;
   float hash(vec2 a){vec3 b=fract(a.xyx*.1031);b+=dot(b,b.yzx+33.33);return fract((b.x+b.y)*b.z);}
   float noise(vec2 x){
    vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
   }
   void main(){
    vec3 tex=texture2D(map66,tc).rgb;
    float rim=pow(1.-clamp(abs(dot(normalize(v),normalize(n+vec3(.000001)))),0.,1.),2.);
    vec2 uv=vec2(p.x+p.z*.76,p.y-.29*tick);
    float f=noise(uv*vec2(14.,6.)+noise(uv*6.))*.69+noise(uv*vec2(32.,13.))*.31;
    vec3 col;float a=1.;
    #ifdef FLOW_sign
     float gleam=pow(.5+.5*sin(18.*p.x+tick*2.6-7.*p.y),3.);
     col=tex*1.18+vec3(.33,.59,.63)*(.12+gleam+rim);
     a=.53+.24*gleam+.2*rim;
    #else
     float heat=clamp(f+.17*rim,0.,1.);
     vec3 flame=mix(vec3(.66,.016,.002),vec3(1.7,.22,.008),smoothstep(.18,.54,heat));
     flame=mix(flame,vec3(1.95,1.2,.16),smoothstep(.54,.89,heat));
     #ifdef FLOW_fire
      col=flame*.84;
      float tip=max(smoothstep(.19,.38,abs(p.x)),smoothstep(.69,.87,p.y));
      a=mix(.37,.035,tip)+(.54+.33*tip)*smoothstep(.13,.77,heat);
      col+=vec3(.18,.018,0.)*sin(18.*p.y-tick*7.+p.x*26.);
     #elif defined(FLOW_wing)
      col=tex*.5+flame*(.13+.44*smoothstep(.42,.83,heat));
      a=.75+.23*heat;
     #elif defined(FLOW_fist)
      col=tex*(.54+.42*abs(normalize(n+vec3(.000001)).y))+flame*(.055+.6*smoothstep(.49,.82,heat))*(.26+tex.r);
     #else
      col=tex*.68+flame*(.05+.55*smoothstep(.49,.83,heat));
     #endif
    #endif
    float lum=dot(col,vec3(.299,.587,.114));
    col=mix(col,vec3(.23,.56,.87)*(.27+lum),guard*.93);
    col=mix(col,vec3(.48,.55,.65)*lum,silence);
    col+=hit15*vec3(.94,.62,.33);
    float dissolve=max(fade15,max(exit34,cut));
    if(dissolve>0.&&hash(floor(gl_FragCoord.xy))<dissolve)discard;
    gl_FragColor=vec4(col,a*alpha);
    #include <colorspace_fragment>
   }`
 })
 mat.forceSinglePass=true
 const mesh=new T.Mesh(layer,mat)
 mesh.frustumCulled=false;mesh.renderOrder=1
 body.add(mesh)
 return {update(t){mat.uniforms.tick.value=t;solid.boundingSphere=layer.boundingSphere=null},
  dispose(){body.remove(mesh);solid.dispose();layer.dispose();mat.dispose();main.geometry=g}}
}
