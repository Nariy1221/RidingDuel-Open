import * as T from 'three'
const V=(...v)=>new T.Vector3(...v)
const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
// Leave the original atlas intact. Core and transparent tips share the current skin.
function fires(o,track,source,rest){
 const {indices,weights}=source,{pos,material,geometry}=track
 const w=new Float32Array(pos.count),keys=[]
 for(let j=0;j<indices.length;j++)w[indices[j]]=weights[j]
 const mask=new T.BufferAttribute(w,1)
 for(let i=0;i<geometry.index.count;i+=3){
  const a=geometry.index.getX(i),b=geometry.index.getX(i+1),c=geometry.index.getX(i+2)
  if(Math.max(w[a],w[b],w[c])>.18)keys.push(a,b,c)
 }
 geometry.setAttribute('heat98',mask)
 const active={value:0}
 material.uniforms.active98=active
 material.vertexShader='attribute float heat98;varying float spark98;\n'+material.vertexShader.replace('void main(){','void main(){spark98=heat98;')
 material.fragmentShader='uniform float active98;varying float spark98;\n'+material.fragmentShader.replace('#include <colorspace_fragment>',`
 if(active98>0. && spark98>.61)discard;
 gl_FragColor.rgb+=vec3(.46,.065,.004)*active98*spark98;
 #include <colorspace_fragment>`)
 const g=new T.BufferGeometry()
 g.setAttribute('position',pos);g.setAttribute('uv',geometry.attributes.uv);g.setAttribute('heat98',mask);g.setIndex(keys)
 const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
 uniforms:{tex:material.uniforms.albedo,phase:{value:0},amount:{value:1},power:active},
 vertexShader:`attribute float heat98;varying float w;varying vec2 st;varying vec3 p;
 void main(){w=heat98;st=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D tex;uniform float phase,power,amount;varying float w;varying vec2 st;varying vec3 p;
 void main(){
 float s=sin(48.*p.y-10.*phase+sin(p.x*32.+p.z*22.+phase*4.)*2.2);
 vec4 base=texture2D(tex,st);
 float a=smoothstep(.18,.62,w)*(1.-smoothstep(.63,1.,w)*(.45+.29*s));
 gl_FragColor=vec4(base.rgb*1.09+vec3(1.,.19,.006)*w*power*(.68+.33*s),base.a*a*amount);
 #include <colorspace_fragment>
 }`})
 mat.forceSinglePass=true
 const tips=new T.Mesh(g,mat);tips.frustumCulled=false;o.add(tips)
 return {update(t,boost,fade){
  tips.visible=!o.clean983&&fade>.005
  active.value=tips.visible?.59+.34*boost:0
  if(!tips.visible)return
  mat.uniforms.phase.value=t
  mat.uniforms.amount.value=fade
  const v=pos.array
  for(let i=0;i<indices.length;i++){
   const at=indices[i]*3,r=weights[i]*.012
   const a=rest[at]*26+rest[at+1]*29-9*t
   v[at]+=r*Math.sin(a);v[at+1]+=r*(.6+.48*Math.sin(a*1.6))
   v[at+2]+=r*.71*Math.sin(a+rest[at+2]*26)
  }
 },fade(a){mat.uniforms.amount.value=a},dispose(){tips.removeFromParent();g.dispose();mat.dispose()}}
}
export function accents98(o,track,rig,rest,point){
 const k=o.actor.code,bane=k===36857073,king=k===67809530,fire=k===19299793
 const heat=fire?fires(o,track,rig.flame98,rest):null
 const trail=ribbons(o,point,k)
 const mesh=king||fire?wisps():new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),120)
 o.add(mesh);mesh.frustumCulled=false
 const col=new T.Color(),mat=new T.Matrix4(),v=V()
 let alpha=1,power=0,count
 function glow(p,r,h,tint){
  mesh.setColorAt(count,col.setHex(tint));mesh.setMatrixAt(count++,mat.makeScale(r,h,r).setPosition(p))
 }
 function blade(a,b,t,reverse){
  const tip=point(b),base=point(a)
  for(let i=0;i<36;i++){
   const q=(i*.618+t*1.8)%1
   v.copy(base).lerp(tip,i/35)
   v.y+=q*q*.048;v.z-=q*q*.069
   const r=.017*(1-q)
   glow(v,r,r*1.54,i%4?reverse?0x61dcff:0xff6825:0xfff7ba)
  }
 }
 function flame(p,t,r,tint){
  glow(p,r*.47,r*.62,0xff9d28)
  for(let i=0;i<32;i++){
   const a=i*2.4+t*4,q=(i*.618+t*1.93)%1,h=r*(1-q)
   v.copy(p);v.y+=r*(q*1.78-.48);v.z+=h*Math.cos(a);v.x+=h*Math.sin(a)
   glow(v,h*.32,h*(.45+q),i%5?tint:0xffd247)
  }
 }
 return {fade(a){alpha=a;heat?.fade(a);mesh.material.opacity=a*power;if(king||fire)mesh.material.uniforms.gain.value=a*power},
 update(t,x,m,u,f,h,clip,progress){
  const swing=S(.28,.54,x)*(1-S(.658,.835,x)),entry=u<0?0:S(.25,.56,u)*(1-S(.97,1.52,u))
  const burst=Math.max(m,swing,.71*entry)
  power=(1-f)*(1-h)*Math.max(burst,king?.16:fire?.32:0)
  trail?.update(x,alpha)
  heat?.update(t,burst,alpha*(1-f))
  mesh.visible=!o.clean983&&power>.006
  if(!mesh.visible)return
  count=0
  if(bane){blade('Base','Tip',t,false);blade('Edge','Tip',t,true)}
  else if(king){
   flame(point('Palm.R'),t,.058+.085*burst,0xff4a05)
   if(entry+m>.01)flame(point('Palm.L'),t+.37,.096*(entry+m),0xffce61)
  }else if(fire){
   flame(point('Fist.R'),t,.037+.056*burst,0xff4609)
   for(const n of ['FlameRoot.L','FlameRoot.R'])flame(point(n),t,.052+.083*m,0xff5811)
  }else{blade('Grip.L','Tip.L',t,true);blade('Grip.R','Tip.R',t,false)}
  mesh.count=count;mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
  mesh.material.opacity=power*alpha;if(king||fire)mesh.material.uniforms.gain.value=alpha*power
 },dispose(){trail?.dispose();heat?.dispose();mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh.dispose()}}
}
import arcs from './sweep98.json' with {type:'json'}
function ribbons(o,point,k){
 const path=arcs[k]
 if(!path)return
 const arms=k===36857073?[['Base','Tip',.42,.82,0xff9d4b]]:[['Grip.L','Tip.L',.135,.49,0x73bdff],['Grip.R','Tip.R',.418,.806,0xff583b]]
 const nodes=arms.map(([a,b,lo,hi,tint])=>{
  const geo=new T.BufferGeometry(),rgb=[],ix=[]
  for(let j=0;j<=18;j++){
   const q=(1-j/18)**2
   rgb.push(.64,.7,.94,.04*q,1,1,1,q)
   if(j<18)ix.push(2*j,2*j+1,2*j+2,2*j+1,2*j+3,2*j+2)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(114),3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,4));geo.setIndex(ix)
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,color:tint,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}))
  m.frustumCulled=false;m.material.forceSinglePass=true;o.add(m);return m
 })
 const v=V(),b=V()
 return {update(x,alpha){
  nodes.forEach((mesh,n)=>{
   const [start,end,lo,hi]=arms[n]
   mesh.visible=!o.clean983&&x>lo&&x<hi
   if(!mesh.visible)return
   mesh.material.opacity=alpha*.53*S(lo,lo+.064,x)*(1-S(hi-.075,hi,x))
   const attr=mesh.geometry.attributes.position
   for(let j=0;j<=18;j++){
    const sample=Math.max(0,(x-j*.0057)*120),p=Math.floor(sample)
    for(let side=0;side<2;side++){
     const id=n*2+side
     if(j)v.fromArray(path[p][id]).lerp(b.fromArray(path[p+1][id]),sample-p)
     else v.copy(point(side?end:start))
     attr.setXYZ(j*2+side,v.x,v.y,v.z)
    }
   }
   attr.needsUpdate=true
  })
 },dispose(){for(const m of nodes){m.removeFromParent();m.geometry.dispose();m.material.dispose()}}}
}
function wisps(){
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{gain:{value:1}},
 vertexShader:`varying vec2 uv98;varying vec3 color98;
 void main(){
 uv98=uv;color98=instanceColor;
 vec4 at=modelViewMatrix*instanceMatrix[3];
 at.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
 gl_Position=projectionMatrix*at;
 }`,
 fragmentShader:`varying vec2 uv98;varying vec3 color98;uniform float gain;
 void main(){
 vec2 p=2.*uv98-1.;p.x+=p.y*p.y*.28;p.x*=1.14+.55*p.y;
 float rim=1.-smoothstep(.12,1.,length(p));
 gl_FragColor=vec4(color98+vec3(.42,.21,.02)*rim*rim,rim*gain*.68);
 #include <colorspace_fragment>
 }`})
 return new T.InstancedMesh(new T.PlaneGeometry(2,2),mat,120)
}
