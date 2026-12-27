import {fx} from './scene-light.js'
import {mode,sun,sky,key,upgraded} from './art-style.js'
// Scene cards only. Keep print opacity, hand UI and original face selection.
export function stock864(mat){
 mat.customProgramCacheKey=()=> 'track-card-864'
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,fx,{tone864:mode,key864:key,sun864:sun,sky864:sky,models864:upgraded})
  shader.vertexShader='varying vec3 pos864,n864;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\npos864=mvPosition.xyz;n864=normalMatrix*normal;')
  shader.fragmentShader=`varying vec3 pos864,n864;
   uniform vec3 key864,sun864,sky864,flash861,hit861;
   uniform float tone864,rev864,dusk861,models864;
  `+shader.fragmentShader.replace('#include <colorspace_fragment>',`
   if(rev864>.5&&models864>.5&&tone864>.5){
    vec3 n=normalize(n864),v=normalize(-pos864),l=mat3(viewMatrix)*sun864;
    vec2 q=vMapUv,border=min(q,1.-q)*vec2(1.,1.43);
    float edge=1.-smoothstep(.003,.018,min(border.x,border.y));
    float sheen=pow(max(0.,1.-abs(q.y-.23*q.x-.52+.38*dot(v,l))),5.);
    vec3 src=gl_FragColor.rgb;
    float y=dot(src,vec3(.213,.715,.072));
    float face=abs(dot(n,v));
    vec3 ambient=mix(vec3(.69,.78,.95)*sky864,vec3(1.,.97,.94)*key864,max(dot(n,l),0.));
    vec3 c=mix(vec3(y),src,.88)*mix(vec3(1.),ambient,.64)*(.85+.13*face);
    float gloss=tone864>2.5?.031:tone864>1.5?.022:.014;
    c+=vec3(.45,.68,1.)*(.003+.009*(1.-face)+gloss*sheen)*(1.-smoothstep(.46,.95,y));
    c=mix(c,vec3(.66,.79,.91),edge*.22);
    c=mix(c,c*vec3(1.,.77,.75)+vec3(.036,.008,.013),dusk861);
    vec3 d=cameraPosition+pos864*mat3(viewMatrix)-hit861;
    c+=min(flash861,vec3(1.4))*(.065+.082*sheen)/(1.+.1*dot(d,d));
    gl_FragColor.rgb=clamp(c,0.,1.);
   }
   #include <colorspace_fragment>`)
 }
 return mat
}
