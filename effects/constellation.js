import * as T from 'three'
const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
// Stable bone-space ordering. The last glints stay on the delayed tail.
function order(i){
 if(i>=20&&i<30)return .26-.044*((i-20)%5)
 if(i>=37)return .71+.044*(i-37)
 if(i>=31||i>=5&&i<=8||i>=16&&i<=19)return .34
 if(i>=9&&i<=15)return .55+.018*(i-9)
 return .48
}
export function dustSurface(m,cut,glow){
  m.uniforms.dustCut=cut;m.uniforms.dustGlow=glow
  m.vertexShader='attribute float dustRank; varying float band;\n'+m.vertexShader.replace('void main(){','void main(){band=dustRank;')
  m.fragmentShader='uniform float dustCut,dustGlow; varying float band;\n'+m.fragmentShader.replace('float y34=',`
   if(dustCut>-.5){
    float grain=fract(sin(dot(floor(st*290.),vec2(42.1,73.4)))*3215.83);
    float edge=band+.104*(grain-.5)-dustCut;
    if(edge<0.)discard;
    float rim=pow(1.-clamp(nv,0.,1.),2.);
    gl_FragColor.rgb+=vec3(.34,.94,1.)*((1.-smoothstep(0.,.146,edge))*1.65+dustGlow*(.23+rim));
   }
   float y34=`)
  m.needsUpdate=true
}
export function constellation(o){
 const cut={value:-1},glow={value:0},skin=o.actor.skin,stars=[]
 let k=0,seed=324
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(const {geometry:g,material:m} of o.children[0].children){
  const pos=g.attributes.position,rank=new Float32Array(pos.count)
  for(let v=0;v<pos.count;v++){
   for(let n=skin[k++];n>0;n--,k+=8)rank[v]+=order(skin[k])*skin[k+1]
   rank[v]+=(random()-.5)*.09
   if(random()<.105)stars.push({pos,v,r:rank[v],a:random()*6.283,b:random(),speed:.5+random(),size:random()})
  }
  g.setAttribute('dustRank',new T.BufferAttribute(rank,1))
  dustSurface(m,cut,glow)
 }
 const geo=new T.BufferGeometry(),n=stars.length
 const xyz=new T.BufferAttribute(new Float32Array(n*3),3),strength=new T.BufferAttribute(new Float32Array(n),1)
 geo.setAttribute('position',xyz);geo.setAttribute('strength',strength)
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`attribute float strength;varying float power;
 void main(){power=strength;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
 gl_PointSize=clamp(114.*strength/max(.3,-p.z),1.,19.);}`,
 fragmentShader:`varying float power;
 void main(){vec2 d=abs(gl_PointCoord-.5)*2.;float r=length(d);
 float rays=pow(max(0.,1.-min(d.x,d.y)*6.),3.)*(1.-smoothstep(.0,1.,r));
 float f=exp(-8.*r*r)+.68*rays+.16*exp(-3.*r*r);
 gl_FragColor=vec4(mix(vec3(.14,.66,1.),vec3(.97,1.,.96),min(1.,f)),f*power);}`})
 const points=new T.Points(geo,mat);points.frustumCulled=false;points.visible=false;points.renderOrder=12
 o.add(points)
 function draw(progress,charge,t){
  points.visible=true;cut.value=progress;glow.value=charge
  for(let j=0;j<n;j++){
   const {pos,v,r,a,b,speed,size}=stars[j],age=progress-r
   const d=S(-.02,.64,age),angle=a+d*speed*2.9
   const spread=d*(.11+.32*b)
   xyz.setXYZ(j,pos.getX(v)+Math.cos(angle)*spread,pos.getY(v)+spread*(.8+Math.sin(angle)),pos.getZ(v)+d*(b-.45)*.55)
   const spark=S(-.1,.03,age)*(1-S(.18,.61,age))
   strength.setX(j,(spark+.28*charge*(1-S(-.15,.03,age)))*(.53+size**5*2.5)*(.81+.19*Math.sin(t*12+a)))
  }
  xyz.needsUpdate=strength.needsUpdate=true
 }
 function reset(){cut.value=-1;glow.value=0;points.visible=false;o.star.gesture(0,0)}
 function release(k,t){
  const f=S(0,.23,k)
  o.star.gesture(1-f,f)
  draw(-.12+1.68*k,1-S(.24,.68,k),t)
 }
 return {draw,release,reset,dispose(){reset();geo.dispose();mat.dispose();points.removeFromParent()}}
}
