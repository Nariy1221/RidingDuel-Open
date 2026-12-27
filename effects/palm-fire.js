import * as T from 'three'

export function validEmbers(rows,count){
 const index=i=>Number.isInteger(i)&&i>=0&&i<count
 return Array.isArray(rows)&&rows.length===2&&rows.every(row=>Array.isArray(row)&&row.length===2&&
  Array.isArray(row[0])&&row[0].length>0&&row[0].length<=128&&row[0].every(index)&&
  Array.isArray(row[1])&&row[1].length<=count&&row[1].every(r=>Array.isArray(r)&&r.length===2&&index(r[0])&&Number.isFinite(r[1])&&r[1]>=0&&r[1]<=1))
}

export function palmFire(root,track,rows){
 const {material:m,pos,geometry}=track,mask=new Float32Array(pos.count)
 const active={value:1},points=rows.map(()=>new T.Vector3())
 rows.forEach(([,weights],k)=>{for(const [i,w] of weights)mask[i]=k?-w:w})
 geometry.setAttribute('emberMask',new T.BufferAttribute(mask,1))
 // Retract only the baked flame, keeping its closed surface under the live core.
 Object.assign(m.uniforms,{coals:{value:points},lit:active})
 m.vertexShader='attribute float emberMask;uniform vec3 coals[2];uniform float lit;varying float ember;\n'+
  m.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
   ember=abs(emberMask)*lit;
   vec3 baseCoal=emberMask<0.?coals[1]:coals[0];
   transformed+=(baseCoal-transformed)*vec3(.46,.93,.46)*ember;`)
 m.fragmentShader='varying float ember;\n'+m.fragmentShader.replace('if(t.a<.22)discard;',`if(t.a<.22)discard;
  t.rgb=mix(t.rgb,vec3(.31,.031,.018),smoothstep(.0,.26,ember));`)
 const plane=new T.PlaneGeometry(.197,.224)
 const sparks=points.map((p,i)=>{
  const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{time:{value:0},power:{value:0},visibility:{value:1},ice:m.uniforms.guard15},
   vertexShader:`varying vec2 st;
    void main(){
     st=uv;vec4 center=modelViewMatrix[3];
     center.xy+=(position.xy+vec2(0.,.071))*length(modelViewMatrix[0].xyz);
     gl_Position=projectionMatrix*center;
    }`,
   fragmentShader:`varying vec2 st;uniform float time,power,visibility,ice;
    float tongue(vec2 p,float seed,float width){
     float v=p.y;
     p.x+=v*(.136*sin(v*8.-time*6.+seed)+.078*sin(v*15.-time*9.+seed*2.));
     float r=width*(1.-v)*(.9+.14*sin(v*18.-time*11.+seed));
     return 1.-smoothstep(-.02,.046,max(abs(p.x)-r,-v-.035+abs(p.x)*.5));
    }
    void main(){
     vec2 q=vec2((st.x-.5)*2.,(st.y-.185)*1.37);
     vec2 p=q/(1.+power*.28);
     p.y/= .72+.09*sin(time*8.)+.055*cos(time*13.);
     float a=tongue(p,1.,.32);
     a=max(a,tongue(vec2(p.x+.225-p.y*.18,p.y*1.6),3.,.18));
     a=max(a,tongue(vec2(p.x-.24+p.y*.12,p.y*1.31),6.,.16));
     float b=tongue(vec2(p.x,p.y*1.6),1.,.225);
     float heat=exp(-dot(q*vec2(2.5,3.4),q*vec2(2.5,3.4)));
     vec3 col=vec3(1.,.045,.004)*(a*.94+heat*.8)+vec3(1.,.48,.028)*b+vec3(1.,.88,.38)*heat*heat;
     for(int i=0;i<6;i++){
      float j=float(i),t=fract(time*(.76+j*.056)+j*.382);
      vec2 d=q-vec2(.42*sin(23.*j+t*2.)*(1.-.32*t),t*.96);
      col+=vec3(1.,.29,.025)*(1.-smoothstep(.003,.023,length(d*vec2(1.,.5))))*sin(t*3.14159);
     }
     col=mix(col,col.bgr,ice*.94);
     float edge=smoothstep(0.,.11,st.y)*(1.-smoothstep(.86,1.,st.y));
     gl_FragColor=vec4(col,visibility*edge*(.86+.14*power));
     #include <colorspace_fragment>
    }`
  })
  const obj=new T.Mesh(plane,material)
  obj.frustumCulled=false;obj.renderOrder=4;obj.raycast=()=>{}
  root.add(obj)
  return obj
 })
 return {update(t,u,clip){
  active.value=Number(root.fireEnabled!==false)
  const attack=clip==='Attack'?u:0,s=T.MathUtils.smoothstep
  sparks.forEach((obj,k)=>{
   const p=points[k].set(0,0,0),ids=rows[k][0],a=pos.array
   for(const j of ids){p.x+=a[3*j];p.y+=a[3*j+1];p.z+=a[3*j+2]}
   p.multiplyScalar(1/ids.length)
   obj.position.copy(p);obj.position.y+=.011
   obj.visible=!!active.value&&clip!=='Death'
   const v=obj.material.uniforms
   v.time.value=t+k*4.37
   v.power.value=s(attack,.055,.33)*(1-s(attack,.34,.52))
   v.visibility.value=m.uniforms.alpha.value*(1-.84*s(attack,.38,.52)*(1-s(attack,.69,.96)))
  })
 },dispose(){for(const obj of sparks){obj.material.dispose();obj.removeFromParent()}plane.dispose()}}
}
