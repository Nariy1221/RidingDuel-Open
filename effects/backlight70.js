import * as T from 'three'

// Prompt slots are 0..4 within zone 8. Side 0 is always the local player.
export function availableBacks(q){
 if(!['SELECT_CHAIN','SELECT_EFFECTYN','SELECT_IDLECMD','SELECT_BATTLECMD'].includes(q?.kind))return 0
 let mask=0
 for(const r of q.rows){
  if(r.enemy||r.zone!==8||!Number.isInteger(r.slot)||r.slot<0||r.slot>4||!r.label?.startsWith('发动'))continue
  mask|=1<<r.slot
 }
 return mask
}

const plane=new T.PlaneGeometry(1.68,2.11)
export function backlight(o,enabled,over,cue){
 const elapsed=cue?cue.age-cue.edgeStart:0
 const pulse=cue?T.MathUtils.smoothstep(elapsed,0,.10)*(1-T.MathUtils.smoothstep(elapsed,.18,.53)):0
 if(!enabled&&!pulse){if(o.edge70)o.edge70.visible=false;return}
 if(!o.edge70){
  const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{power:{value:1},activation:{value:0}},
   vertexShader:`varying vec2 local;
   void main(){local=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 local;
   uniform float power,activation;
   void main(){
    vec2 q=abs(local)-vec2(.5,.715);
    float d=length(max(q,0.))+min(max(q.x,q.y),0.);
    float rim=exp(-pow(abs(d)/.044,2.));
    float halo=exp(-pow(max(d,0.)/.16,2.))*smoothstep(-.10,.005,d);
    vec3 col=mix(vec3(1.,.49,.045),vec3(1.,.79,.32),rim);
    if(activation!=0.){
     vec3 tint=activation>0.?vec3(.06,1.,.51):vec3(.76,.20,1.);
     float band=exp(-pow(max(d,0.)/.095,2.))*smoothstep(-.012,.005,d);
     gl_FragColor=vec4(mix(tint,vec3(1.),.32*rim),power*band*(.6+.8*rim));
     return;
    }
    gl_FragColor=vec4(col,power*(.36*rim+.59*halo));
   }`
  })
  const edge=o.edge70=new T.Mesh(plane,material)
  edge.position.z=.008;edge.renderOrder=3
  o.add(edge)
 }
 o.edge70.visible=true
 const material=o.edge70.material
 material.uniforms.power.value=pulse||(over?1.12:.88)
 material.uniforms.activation.value=pulse?(cue.kind==='spell'?1:-1):0
 material.side=pulse?T.DoubleSide:T.FrontSide
}
