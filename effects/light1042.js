import * as T from 'three'
// Shared deformed vertices include the native root exactly once.
export function localLight(o,{geometry:g,pos},r,rest){
 const k=o.actor.code,star=k===7841112,red=k===67030233
 if(!star&&!red&&k!==40939228)return
 const sparkle=star?stars(o):null
 const re=star?/HANE|KAZARI/:red?/Arm|Shoulder/:/Fan|Wing|Pinion|Chest|Head|Shoulder|Shin|Thigh/
 const band=new Float32Array(pos.count),tri=[]
 for(let i=0;i<pos.count;i++)for(let j=0;j<4;j++)if(re.test(r.names[r.j[i][j]]))band[i]+=r.w[i][j]
 const index=g.index.array
 for(let j=0;j<index.length;j+=3){
  const a=index[j],b=index[j+1],c=index[j+2]
  if(band[a]+band[b]+band[c]>1.45)tri.push(a,b,c)
 }
 if(!tri.length)return
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',pos);geo.setAttribute('uv',g.attributes.uv)
 geo.setAttribute('rest',new T.BufferAttribute(rest,3));geo.setIndex(tri)
 const uniforms={fade:{value:1},tex:{value:o.actor.images[o.actor.parts[0][0]]},pulse:{value:0},phase:{value:0},tint:{value:new T.Color(star?0x51cdff:red?0xff4320:0x36ffbe)}}
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,blending:T.AdditiveBlending,
 vertexShader:'attribute vec3 rest;varying vec2 v;varying float d;void main(){v=uv;d=abs(rest.x)+.20*rest.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tex;uniform vec3 tint;uniform float pulse,phase,fade;varying vec2 v;varying float d;
 void main(){vec4 c=texture2D(tex,v);if(c.a<.3)discard;
 float mask=${star?'smoothstep(.03,.48,c.b-.53*c.r)':red?'smoothstep(.012,.20,c.r-.72*c.b)':'smoothstep(.016,.24,c.g-.86*c.r)*smoothstep(.01,.16,c.b)'};
 float glint=pow(max(0.,cos(phase-13.*d)),6.);
 vec3 lightColor=tint;
 ${star||red?'':'float ruby=smoothstep(.08,.49,c.r-max(c.g,c.b));lightColor=mix(tint,vec3(1.,.15,.18),ruby);mask=max(ruby,mask);'}
 gl_FragColor=vec4(lightColor+glint*.18,mask*fade*pulse*(.45+.55*glint));}`})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=2;o.children[0].add(mesh)
 const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
 return {fade(a){uniforms.fade.value=a;sparkle?.fade(a)},update(t,x,m,u,f,h){
  sparkle?.tick(u)
  mesh.visible=!o.clean983&&f<.97
  const charge=S(.11,.51,x)*(1-S(.60,.85,x))
  uniforms.pulse.value=(1-f)*(1-.7*h)*(.16+.055*Math.sin(3*t)+.66*Math.max(charge,m,u<0?0:Math.pow(Math.sin(u*(star||red?.51:1.26)),4)))
  uniforms.phase.value=t*(red?3:4)+x*12
 },dispose(){sparkle?.dispose();mesh.removeFromParent();geo.dispose();mat.dispose()}}
}
// The particle track is optional and uses the same model space as the rig.
// Older packs still render the wing shader and the full entrance clip.
function stars(o){
 const {starts,frames}=o.actor.entryParticles??{}
 if(!Array.isArray(starts)||starts.length!==18||!starts.every(v=>Number.isInteger(v)&&v>=0&&v<180)||
    !Array.isArray(frames)||frames.length!==81||!frames.every(row=>Array.isArray(row)&&row.length===216&&
     row.every(v=>Number.isFinite(v)&&Math.abs(v)<=20)))return null
 const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(216),3)
 const uv=[],idx=[]
 for(let i=0;i<72;i+=4){uv.push(.316,.381,.447,.381,.447,.25,.316,.25);idx.push(i,i+1,i+2,i,i+2,i+3)}
 g.setAttribute('position',pos);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
 const mat=new T.MeshBasicMaterial({map:o.actor.images[0],transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(g,mat);o.children[0].add(mesh);mesh.frustumCulled=false;mesh.visible=false
 let alpha=0,opacity=1
 return {fade(a){opacity=a;mat.opacity=opacity*alpha},tick(u){
  const f=u*30-99
  if(!(mesh.visible=!o.clean983&&f>=0&&f<81))return
  const i=Math.floor(f),a=frames[i],b=frames[Math.min(80,i+1)]
  for(let j=0;j<216;j++)pos.array[j]=starts[Math.floor(j/12)]>f+99?0:a[j]+(b[j]-a[j])*(f-i)
  pos.needsUpdate=true;alpha=.93*(1-T.MathUtils.smoothstep(f,71,81));mat.opacity=opacity*alpha
 },dispose(){mesh.removeFromParent();g.dispose();mat.dispose()}}
}
