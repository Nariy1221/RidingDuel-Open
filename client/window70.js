// A screen-space opening through scenery only. Never disable actor depth tests.
export function battleWindow(){
 const amount={value:0},seen=new WeakSet()
 let active
 function prepare(m){
  if(!m||seen.has(m))return
  seen.add(m)
  const compile=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-duel70'
  m.onBeforeCompile=function(shader,...args){
   compile.call(this,shader,...args)
   shader.uniforms.open70=amount
   shader.vertexShader='varying vec4 projected70;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n projected70=gl_Position;')
   shader.fragmentShader='varying vec4 projected70;uniform float open70;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    gl_FragDepth=gl_FragCoord.z;
    if(open70>0.0){
     vec2 point=projected70.xy/projected70.w;
     float dist=length((point-vec2(0.,.51))*vec2(.72,1.0));
     float weight=open70*(1.-smoothstep(.54,.83,dist));
     gl_FragDepth=1.-(1.-gl_FragCoord.z)*mix(1.,.012,weight);
     outgoingLight=mix(outgoingLight,vec3(.012,.032,.085),.86*weight);
    }
    #include <opaque_fragment>`)
  }
  m.needsUpdate=true
 }
 return {set(model,k){
  amount.value=k
  if(k>0&&model&&model!==active){
   active=model
   model.traverse(o=>{if(Array.isArray(o.material))o.material.forEach(prepare);else prepare(o.material)})
  }
 }}
}
