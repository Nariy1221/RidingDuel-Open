export const vert=`
out vec3 nrm;
out vec2 st;
out vec3 pos;
void main(){
 st=uv;nrm=normalMatrix*normal;
 pos=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}`
export const frag=`
uniform sampler2D tex;
in vec3 nrm;
in vec2 st;
in vec3 pos;
layout(location=0) out vec4 albedo;
layout(location=1) out vec4 field;
void main(){
 vec4 col=texture(tex,st);
 if(col.a<.26)discard;
 vec3 n=normalize(nrm)*(gl_FrontFacing?1.:-1.);
 float light=.72+.30*max(dot(n,normalize(vec3(-.4,.65,.6))),0.);
 albedo=vec4(col.rgb*light+.04*vec3(.2,.6,1.)*(1.-abs(n.z)),1.);
 field=vec4(n,pos.z);
}`
export const composite=`
uniform sampler2D albedo,field;
uniform vec2 pixel;
uniform float enter,exitMix,grouped;
uniform vec3 roadLine;
uniform float radius,flowTime,ride,clock,spacing,ink,zoom;
uniform int rings,stars;
uniform bool flow;
varying vec2 v;
float sat(float x){return clamp(x,0.,1.);}
float hash(float x){return fract(sin(x*42.37)*43758.54);}
float line(float x,float width){return 1.-smoothstep(0.,width,abs(x));}
vec2 axis(vec2 p){return mat2(.958,.287,-.287,.958)*p;}
float lum(vec3 v){return dot(v,vec3(.299,.587,.114));}
float stroke(vec2 uv,vec2 off,vec4 a,vec4 f){
 vec4 b=texture2D(albedo,uv+off);
 vec4 g=texture2D(field,uv+off);
 float edge=abs(a.a-b.a);
 if(a.a*b.a>.2){
  edge=max(edge,smoothstep(.035,.105,abs(f.w-g.w)));
  edge=max(edge,.76*smoothstep(.24,.85,length(f.xyz-g.xyz)));
  edge=max(edge,.9*smoothstep(.12,.4,abs(lum(a.rgb)-lum(b.rgb))));
 }
 return edge;
}
void main(){
 vec2 world=(v-.5)*vec2(3.55556,2.)/zoom;
 vec2 p=axis(vec2(-world.x,world.y));
 float speed=-flowTime*.86;;
 vec3 bg=mix(vec3(.064,.15,.49),vec3(.05,.68,.96),.5+.45*sin(p.y*4.+speed*.36));
 if(flow){
  for(int i=0;i<4;i++){
   float k=float(i),r=p.y*(14.+k*k*16.);
   float a=hash(floor(r)+19.*k);
   float u=fract(p.x*(.12+.27*a)+speed*(.6+a*.7)+a*44.);
   bg+=vec3(.45,.78,1.)*(.075+.30*a)*line(fract(r)-.5,.47)*line(u-.5,.24)*smoothstep(.34,.96,a);
   bg*=1.-.10*line(fract(r)-.6,.49);
  }
 }else bg=vec3(.065,.114,.2)+vec3(.035,.064,.095)*(1.-length(v-.5));
 bg*=1.-.4*dot(v-.5,v-.5);
 vec4 a=texture2D(albedo,v),f=texture2D(field,v);
 float z=f.a;
 // Symmetric ring centers. Only the illumination continues beyond contact.
 float span=float(rings-1)*spacing;
 float lead=.65*span;
 float propagation=max(0.,1.6-lead)*smoothstep(3.55,5.73,clock);
 float d=lead-p.x-.34*z+propagation;
 float edge=0.,bloom=0.;
 if(a.a>.0){
  for(int i=0;i<8;i++){
   float t=float(i)*.785398;
   vec2 dir=vec2(cos(t),sin(t))*pixel;
   edge=max(edge,stroke(v,dir*1.48*ink,a,f));
   bloom+=stroke(v,dir*4.*ink,a,f)*.125;
  }
 }
 float convert=clock<2.28?0.:smoothstep(-.014,.014,d);
 float rim=pow(1.-sat(abs(f.z)),3.);
 vec3 gold=mix(bg,vec3(.91,.57,.28),.34)+vec3(.17,.105,.04)*lum(a.rgb);
 gold+=vec3(1.,.46,.085)*(.31*bloom+.28*rim);
 gold=mix(gold,vec3(1.,.91,.73),sat(edge*1.18));
 vec3 col=mix(bg,mix(a.rgb,gold,convert),a.a);
 float haze=0.;
 if(convert>.0||clock>8.32){
  for(int j=0;j<12;j++){
   vec2 dir=vec2(cos(float(j)*2.4),sin(float(j)*2.4))*pixel;
   vec4 farA=texture2D(albedo,v+dir*(3.+float(j)*.78));
   haze+=abs(farA.a-a.a);
  }
 }
 col+=vec3(1.,.60,.23)*convert*(.052*haze+.17*bloom);
 if(clock>=2.28)col+=a.a*vec3(1.,.76,.22)*exp(-abs(d)*40.);
 if(clock<2.28){
  float power=smoothstep(.76,1.10,clock);
  float noise=hash(dot(floor(p*105.),vec2(317.,11.)));
  float vanish=smoothstep(1.02,1.22,clock+.12*noise-.07*length(p));
  col=mix(bg,mix(a.rgb,vec3(.84,1.,.91)+vec3(.3)*edge,power),a.a*(1.-vanish));
  col+=vec3(.26,1.,.73)*power*(1.-vanish)*a.a*(bloom+rim);
 }else col=mix(bg,col,smoothstep(2.28,2.85,clock)*(1.-mix(smoothstep(6.33,7.35,clock),smoothstep(4.99,5.42,ride),grouped)));

 for(int i=0;i<12;i++){
  if(i>=rings)break;
  float x=(.5*float(rings-1)-float(i))*1.30*spacing;
  vec2 uv=vec2((p.x-x)/.34,p.y);
  float seed=smoothstep(1.06,1.24,clock)*(1.-smoothstep(1.24,1.53,clock));
  vec2 q=p-vec2(x,0.);
  col+=seed*vec3(.51,1.,.79)*(2.7*exp(-length(q)*19.)+.7*exp(-length(q*vec2(4.,.55))*17.)+.5*exp(-length(q*vec2(.4,6.))*17.));
  if(radius<.001)continue;
  float h=length(uv),ang=atan(uv.y,uv.x);
  float aa=length(pixel)*1.4/zoom;
  float dist=abs(h-radius)/mix(1.,2.94,abs(uv.x)/max(.001,h));
  float thin=abs(h-radius*.95)/mix(1.,2.94,abs(uv.x)/max(.001,h));
  float ticks=step(.66,cos(ang*112.+clock*3.))*line(h-radius*.973,radius*.024);
  float occ=a.a*smoothstep(2.28,2.85,clock)*(1.-mix(smoothstep(6.33,7.35,clock),smoothstep(4.99,5.42,ride),grouped));float vis=((1.-occ)+occ*(p.x<x?1.:.1+.32*convert))*smoothstep(1.23,1.32,clock)*(1.-smoothstep(7.42,7.83,clock));
  float hit=line(clock-1.425,.225);
  col+=vis*hit*vec3(.32,1.,.68)*exp(-dist*24.);
  float light=(line(dist,2.*(.003+aa))+.61*line(thin,.002+aa)+.48*ticks);
  col=mix(col,vec3(.04,1.,.36),sat(vis*light));
  col+=vis*vec3(.02,1.,.35)*(.68*exp(-dist*74.)+.21*exp(-dist*25.));
 }
 // Move along the common axis even when there is only one ring.
 float intervals=max(1.,float(stars)-1.);
 float compact=min(.34*intervals,clamp(span*.52,.87,1.23));
 float openWidth=min(2.85,min(2.96/zoom,1.72+.285*intervals));
 float spread=smoothstep(5.84,6.51,ride);
 float stepX=mix(compact,openWidth,spread)/intervals;
 for(int i=0;i<12;i++){
  if(clock>8.2||i>=stars)break;
  float x=(float(i)-.5*float(stars-1))*stepX;
  vec2 q=p-vec2(x,0.);
  float r=length(q),ang=atan(q.y,q.x);
  float k=smoothstep(0.,.22,ride-4.97-(1.-grouped)*float(i)*min(.23,1.37/intervals))*(1.+smoothstep(6.15,7.1,clock));
  float s=stars==1?.092:min(.099,.39*stepX);
  float star=exp(-r/s*1.85)*(1.2+1.3*pow(abs(cos(ang*6.+clock)),12.)+1.4*pow(abs(cos(ang*2.)),32.));
  col+=k*(1.-smoothstep(7.44,7.74,clock))*(vec3(1.,.74,.32)*.39*exp(-r/s*.89)+vec3(1.,.96,.91)*star*1.28);
 }
 if(clock>8.32){
  float crystal=smoothstep(9.15,9.87,clock);
  float reveal=smoothstep(10.27,11.42,clock+.36*world.y);
  float glow=exp(-1.72*length(world));
  vec3 sky=mix(vec3(.014,.025,.049),vec3(.17,.105,.39)+vec3(.54,.49,.9)*glow,crystal);
  vec2 cell=(world+vec2(.1,.26)*clock)*14.;
  float seed=hash(dot(floor(cell),vec2(33.,71.)));
  sky+=crystal*step(.78,seed)*vec3(.8,.92,1.)*exp(-length((fract(cell)-.5)*vec2(62.,20.)))*(.6+.4*sin(clock*4.+seed*131.));
  float shine=line(world.x+.43*world.y-3.*sin((clock-9.95)*1.3),.28);
  vec3 gem=mix(vec3(.18,.31,.73),vec3(.97,.93,1.),sat(.4+.38*f.y+.32*f.x+.29*lum(a.rgb)));
  gem+=vec3(.48,.8,1.)*(.58*edge+.52*shine+.32*bloom+.33*rim);
  vec3 dark=vec3(.012,.02,.042)+vec3(.57,1.,.8)*(.16*rim+.09*edge+pow(sat(-f.x*.64+f.y*.73+f.z*.21),5.));
  vec3 body=mix(mix(dark,gem,crystal),a.rgb,reveal);
  col=mix(sky,body,a.a);
  col+=vec3(.53,1.,.85)*haze*(1.-reveal)*.072;
  col+=vec3(.61,.8,1.)*line(clock-9.62,.28)*(.52*glow+.47*a.a);
 }
 float charge=smoothstep(6.67,7.39,clock);
 float blast=smoothstep(7.44,8.4,clock);
 // Fold the screen-space beam into the track's actual vanishing line.
 float turn=smoothstep(6.94,7.61,ride);
 float r=abs(mix(p.y,dot(roadLine,vec3(world,1.)),turn));
 float width=.019*charge+.56*blast*blast;
 float flash=1.-smoothstep(8.4,8.85,clock);
 col+=flash*charge*vec3(.48,.81,1.)*(exp(-max(0.,r-width)*8.)+.45*exp(-r*3.));
 col=mix(col,vec3(1.),flash*charge*(1.-smoothstep(width,width+.024,r)));
 float edgeTime=.12+.75*v.x+.05*sin(p.y*47.)+.05*hash(floor(p.y*72.));
 float wipe=smoothstep(edgeTime-.11,edgeTime+.11,enter*1.24);
 float coverage=mix(wipe,1.,a.a);
 // Open the road through the bright core first, then clear the edges.
 float fade=1.-smoothstep(.38*sat(r*1.5),.64+.36*sat(r*1.5),exitMix);
 gl_FragColor=vec4(col,coverage*fade);
}`
