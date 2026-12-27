import * as T from 'three'
const u=value=>({value})
// The optional circuit uses one shared set of uniforms for track, bikes and riders.
export const state={full:true,tier:1}
export const env={fullCircuit:u(1),detailRange:u(170),tunnelWeight:u(0),trackLighting:u(0),sunsetWeight:u(0),nightWeight:u(0),trackDistance:u(0),reflectionWeight:u(0),westProbe:u(null),eastProbe:u(null)}
export function updateTrackQuality(canvas,software){
 const quality=document.getElementById('quality')?.value||'auto'
 const width=canvas.width
 const automatic=width<=960?0:width<=1440?1:2
 const fixed=quality==='low'?0:quality==='medium'?1:2
 const tier=software?0:quality==='auto'?automatic:fixed
 state.tier=tier
 env.fullCircuit.value=+state.full
 env.detailRange.value=[92,171,256][tier]
 counters.tier=tier
}
export function setWeather(id,m,phase){
 m=(m%9600+9600)%9600
 const ramp=T.MathUtils.smoothstep
 // The authoring grid has 139 sections of 128 units over one 9600 m lap.
 const s=(m-850)*(139*128)/9600
 const tunnel=(ramp(s,5820,5920)*(1-ramp(s,9030,9115))+.66*ramp(s,1250,1300)*(1-ramp(s,1500,1550)))
 env.tunnelWeight.value=id==='wrgp-circuit'?tunnel:0
 const active=id==='wrgp-circuit'
 env.trackLighting.value=Number(active)
 env.trackDistance.value=m*1.85
 env.nightWeight.value=T.MathUtils.smoothstep(phase,.42,.73)
 env.sunsetWeight.value=T.MathUtils.smoothstep(phase,.13,.42)*(1-env.nightWeight.value)
}
const views=[-1,1].map(sign=>{
 const cam=new T.PerspectiveCamera(100,2,.28,65)
 cam.position.set(0,1.65,0);cam.lookAt(sign,1.65,0)
 return cam
})
let lastFrame=0,backoff=0
const masked=[]
const skyColor=new T.Color(),saveColor=new T.Color(),warm=new T.Color(.98,.58,.35),night=new T.Color(.045,.10,.20)
let buffers,index=0,prev=0,next=0,valid=0,owner
export const counters={bays:{},captures:0,enabled:false,size:0}
// The two alternating side views belong to the current district only.
export function releaseTrackLight(){
 env.westProbe.value=env.eastProbe.value=null
 env.reflectionWeight.value=env.trackLighting.value=0
 buffers?.forEach(target=>target.dispose())
 buffers=owner=null
 valid=index=lastFrame=next=prev=backoff=0
 masked.length=0
 counters.enabled=false
 counters.size=0
 counters.bays={}
}
export function capture(renderer,district){
 const w=[96,160,256][state.tier]
 const root=district?.stageRoot
 const now=performance.now(),dt=now-lastFrame
 lastFrame=now
 if(dt>26&&dt<250)backoff=Math.min(70,backoff+14)
 else if(dt<19)backoff=Math.max(0,backoff-.36)
 const active=!!(root&&env.trackLighting.value)
 counters.enabled=active
 if(!active){if(buffers)releaseTrackLight();return}
 if(!buffers||buffers[0].width!==w){
  buffers?.forEach(b=>b.dispose())
  buffers=views.map(()=>new T.WebGLRenderTarget(w,w/2,{depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}))
  counters.size=w;valid=0
 }
 if(owner!==root||Math.abs(env.trackDistance.value-prev)>12){valid=0;owner=root}
 if(valid===3&&now<next)return
 const i=index++%2
 const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),color=renderer.getClearColor(saveColor),auto=renderer.autoClear
 // Capture only the track group. Disconnect both samplers to avoid feedback.
 env.westProbe.value=env.eastProbe.value=null;env.reflectionWeight.value=0
 try{
  renderer.autoClear=true
  const horizon=skyColor.setRGB(.54,.71,.89).lerp(warm,env.sunsetWeight.value).lerp(night,env.nightWeight.value)
  renderer.setClearColor(horizon,1)
  renderer.setRenderTarget(buffers[i])
  masked.length=0
  for(const obj of root.children){
   if(obj.visible&&(obj.userData.horizon876>58||obj.userData.skipProbe||obj.material?.transparent||obj.name==="WRGP batch 01")){masked.push(obj);obj.visible=false}
  }
  try{renderer.render(root,views[i])}finally{for(const obj of masked)obj.visible=true}
  valid|=1<<i;counters.captures++;prev=env.trackDistance.value
  next=now+[95,50,32][state.tier]+backoff
 }finally{
  renderer.setRenderTarget(old);renderer.setClearColor(color,alpha);renderer.autoClear=auto
  env.westProbe.value=buffers[0].texture;env.eastProbe.value=buffers[1].texture
  env.reflectionWeight.value=valid===3?env.trackLighting.value:0
 }
}
export const atmosphere=`
 uniform float fullCircuit,detailRange,tunnelWeight,trackLighting,sunsetWeight,nightWeight,trackDistance;
 vec3 keyDirection(){return normalize(vec3(-.69,mix(.89,.31,sunsetWeight),-.55));}
 vec3 lampColor(){return mix(mix(vec3(1.,.93,.77),vec3(1.,.57,.29),sunsetWeight),vec3(.44,.72,1.),nightWeight);}
 float lampPoolAt(vec3 p){
  float dz=mod(trackDistance-p.z-3.7+18.5,37.)-18.5;
  if(fullCircuit>.5){
   float s=trackDistance-p.z-1572.5;
   if(s>5877.&&s<9072.)return exp(-.011*pow(abs(mod(s+18.,36.)-18.),2.));
   if(s>1533.&&s<16130.){
    float spacing=s>9072.&&s<13032.?60.:96.;
    dz=mod(trackDistance-p.z,spacing)-spacing*.5;
   }
  }
  float dx=abs(p.x)-7.4;
  return exp(-.026*dz*dz-.027*dx*dx);
 }
 float trackShade(vec3 p){
  if(fullCircuit>.5&&trackDistance>2850.&&trackDistance<17665.){
   float r=trackDistance-p.z-1572.5;
   if(r>5877.&&r<9072.)return 1.;
   float pitch=r<5877.?128.:r<13032.?64.:96.;
   float side=abs(mod(r-p.x*.85+pitch*.5,pitch)-pitch*.5);
   return .35*(1.-smoothstep(.45,1.43,side))+.22*smoothstep(5.,12.,abs(p.x));
  }
  float sun=sunsetWeight;
  float lateral=p.x-(-5.2+8.*sun)+.08*p.z;
  float d=trackDistance-p.z-3.7+.54*p.x;
  float bar=abs(mod(d+18.5,37.)-18.5);
  float rafter=(1.-smoothstep(.18,.65,bar))*smoothstep(-10.,-4.,-p.x);
  return clamp((1.-smoothstep(-.55,.55,lateral))*.69+rafter*.63,0.,1.);
 }
`
export const specular=`
 uniform float reflectionWeight;
 uniform sampler2D westProbe,eastProbe;
 vec3 sampleProbe(vec3 r,vec3 p){
  float side=r.x<0.?-1.:1.;
  float len=max(1.,(18.-side*p.x)/max(.02,abs(r.x)));
  vec2 uv=.5+vec2(side*(p.z+r.z*len),p.y-1.65+r.y*len)/vec2(85.806,42.903);
  float edge=1.-smoothstep(.39,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
  vec3 sky=mix(vec3(.31,.54,.85),vec3(.99,.51,.235),sunsetWeight);
  sky=mix(sky,vec3(.052,.125,.28),nightWeight);
  sky*=.22+.78*smoothstep(-.22,.22,r.y);
  vec3 tex=side<0.?textureLod(westProbe,uv,1.55).rgb:textureLod(eastProbe,uv,1.55).rgb;
  return mix(sky,tex,edge*smoothstep(.06,.22,abs(r.x)));
 }
`
export const bodyLight=`
 if(trackLighting>.0){
  vec3 p875=cameraPosition+ap*mat3(viewMatrix);
  vec3 nw875=normalize(an*mat3(viewMatrix));
  float shadeB=trackShade(p875),localB=lampPoolAt(p875);
  float facingB=max(0.,dot(nw875,keyDirection()));
  vec3 tintB=mix(vec3(1.04,1.015,.97),vec3(.75,.84,.99),shadeB);
  tintB=mix(tintB,vec3(1.05,.79,.71)+vec3(.23,.10,.01)*facingB,sunsetWeight);
  tintB=mix(tintB,vec3(.49,.62,.84)+localB*vec3(.34,.36,.31),nightWeight);
  tintB=mix(tintB,vec3(.49,.66,.88)+localB*vec3(.45,.46,.41),tunnelWeight);
  float gateB=smoothstep(.025,.16,max(ac.r,max(ac.g,ac.b)));
  ac*=mix(vec3(1.),tintB,trackLighting*gateB);
  vec3 rayB=reflect(-av,an)*mat3(viewMatrix);
  if(reflectionWeight>.0){
   vec3 bounceB=sampleProbe(rayB,p875);
   float wB=(.099+.16*rim)*gateB*reflectionWeight;
   vec3 coatB=bounceB*bounceB;
   ac=mix(ac,ac*(.69+.43*bounceB)+coatB*vec3(.38,.43,.49),wB*2.0);
  }
  ac+=lampColor()*pow(max(0.,dot(rayB,keyDirection())),40.)*.076*(1.-shadeB)*gateB*trackLighting;
  ac+=vec3(.032,.082,.13)*rim*localB*gateB*trackLighting*(nightWeight+.42*sunsetWeight);
 }`

export const fabricLight=`
 if(trackLighting>.0){
  vec3 garmentP=cameraPosition+ap*mat3(viewMatrix);
  float nearby=lampPoolAt(garmentP);
  vec3 fabric=mix(vec3(1.01,1.,.98),vec3(.83,.9,.99),trackShade(garmentP));
  fabric=mix(fabric,vec3(1.04,.82,.75),sunsetWeight);
  fabric=mix(fabric,vec3(.54,.64,.8)+vec3(.29,.3,.29)*nearby,nightWeight);
  fabric=mix(fabric,vec3(.56,.72,.88)+nearby*.29,tunnelWeight);
  ac*=mix(vec3(1.),fabric,trackLighting);
  ac+=vec3(.025,.06,.09)*nearby*nightWeight*trackLighting*rim;
 }`
