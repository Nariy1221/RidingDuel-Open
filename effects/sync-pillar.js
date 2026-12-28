import * as T from 'three'

// Keep the luminous shaft on the track. The back surface gives us one
// fragment per ray and a transverse coordinate for a feathered corona.
export const pillarSize=(radius,height)=>Math.min(height*.77,2.91+.26*Math.max(0,radius-2.4))
export function makePillar(root){
 const segments=184,sides=48
 const geometry=new T.CylinderGeometry(1,1,1,sides,segments,true)
 const uniforms={power:{value:0},phase:{value:0},surge:{value:0}}
 const material=new T.ShaderMaterial({
  uniforms,side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   attribute float slope;
   varying vec2 radial,ray;
   varying float travel,depth;
   void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    radial=vec2(sin(uv.x*6.2831853),cos(uv.x*6.2831853));
    ray=cameraPosition.xy-world.xy;
    travel=1.-uv.y;
    depth=cameraPosition.z-world.z;
    // Project the view ray along the local road tangent. On a bend the
    // world XY ray alone changes sign and cuts a notch through the shaft.
    ray.x-=depth*slope;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader:`
   uniform float power,phase,surge;
   varying vec2 radial,ray;
   varying float travel,depth;
   void main(){
    vec2 n=normalize(radial),v=ray/max(.001,length(ray));
    float r=abs(v.x*n.y-v.y*n.x);
    float streak=pow(.5+.5*cos(117.*r+travel*84.-phase*27.),8.);
    float strand=sin(43.*r+travel*39.-phase*14.)*.5+.5;
    float edge=.71+.009*strand+.044*surge+.075*smoothstep(8.,90.,depth);
    float core=1.-smoothstep(edge-.095,edge+.048,r);
    float halo=exp(-max(0.,r-edge)*7.5)*(1.-smoothstep(.85,1.,r));
    vec3 color=vec3(1.,.996,.98)*core+vec3(.41,.74,1.)*halo*(.69+.11*strand+.18*streak+.22*surge);
    gl_FragColor=vec4(color,power*(1.-smoothstep(60.,196.,depth)));
   }`
 })
 const shaft=new T.Mesh(geometry,material)
 shaft.frustumCulled=false
 shaft.renderOrder=4
 root.add(shaft)
 const pos=geometry.attributes.position
 const slope=new T.BufferAttribute(new Float32Array(pos.count),1)
 geometry.setAttribute('slope',slope)
 const circle=Array.from({length:sides+1},(_,k)=>[Math.sin(k*2*Math.PI/sides),Math.cos(k*2*Math.PI/sides)])
 const smooth=T.MathUtils.smoothstep
 function update({time,age=time,blast,clear,radius,height,curve,cameraZ,cameraX,cameraY,insert=false}){
  const power=smooth(time,6.37,6.77)*(1-clear)
  shaft.visible=power>.001
  if(!shaft.visible)return
  const surge=blast*(1-smooth(time,7.23,7.8))
  uniforms.phase.value=age*2.7
  uniforms.power.value=power
  uniforms.surge.value=surge
  // The side camera can look back along the track. Extend both ends
  // beyond the shot instead of exposing the open end behind the rider.
  const front=Math.max(insert?104:12,cameraZ+6)
  const reach=smooth(time,6.37,6.72)
  const size=pillarSize(radius,height)
  // Limit the whole silhouette by the camera-to-axis clearance. A
  // widening tube that surrounds the projected eye in the distance
  // inverts its silhouette and produces a second cone at the horizon.
  const safe=Math.hypot(cameraX-curve(cameraZ),cameraY-height)*.93
  for(let i=0;i<=segments;i++){
   const travel=i<64?i*.5:32+(i-64)*2.5
   const z=T.MathUtils.lerp(-15,front-travel,reach)
   const x=curve(z),dxDz=(curve(z+1)-curve(z-1))*.5
   const envelope=.14+blast*size+surge*.19
   const width=Math.min(envelope*1.32,Math.max(.32,safe))
   for(let k=0;k<=sides;k++){
    const [dx,dy]=circle[k]
    slope.setX(i*(sides+1)+k,dxDz)
    pos.setXYZ(i*(sides+1)+k,x+width*dx,height+width*dy,z)
   }
  }
  pos.needsUpdate=true
  slope.needsUpdate=true
 }
 return {update}
}
