import * as T from 'three'
const V=(...p)=>new T.Vector3(...p),S=(x,a,b)=>T.MathUtils.smoothstep(x,a,b),pulse=(u,a,b,c,d)=>S(u,a,b)*(1-S(u,c,d))
const axis=V(0,0,1),gold=0xffce62
export function makeFX(parent,color){
 const root=new T.Group();parent.add(root)
 const shapes={halo:new T.SphereGeometry(1,20,12),trail:new T.CylinderGeometry(1,.01,1,10).rotateX(Math.PI/2),orb:new T.SphereGeometry(1,20,12),ice:new T.OctahedronGeometry(1),ring:new T.TorusGeometry(1,.026,6,56),ray:new T.CylinderGeometry(1,1,1,12).rotateX(Math.PI/2)}
 const pool={}
 function piece(type,p,scale,c,alpha=1,dir=axis){
  if(alpha<=.001)return
  const bucket=pool[type]??={i:0,list:[]}
  let o=bucket.list[bucket.i++]
  if(!o){
   o=new T.Mesh(shapes[type],new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
   if(type==='halo'){
    o.material.onBeforeCompile=shader=>{
     shader.vertexShader='varying float radial;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      radial=abs(dot(normalize(normalMatrix*normal),normalize(-mvPosition.xyz)));`)
     shader.fragmentShader='varying float radial;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      diffuseColor.a*=pow(clamp(radial,0.,1.),7.);
      #include <opaque_fragment>`)
    }
   }
   root.add(o);bucket.list.push(o)
  }
  o.visible=true;o.position.copy(p);o.scale.copy(scale);o.material.opacity=alpha;o.material.color.set(c)
  o.quaternion.setFromUnitVectors(axis,dir)
  return o
 }
 function ray(p,q,r,c,a){
  const diff=q.clone().sub(p)
  if(diff.length()<.001)return
  piece('ray',p.clone().lerp(q,.5),V(r,r,diff.length()),c,a,diff.normalize())
 }
 function glow(p,r,alpha,c=color){
  piece('orb',p,V(1,1,1).multiplyScalar(r*.42),0xfffadc,alpha)
  piece('halo',p,V(1,1,1).multiplyScalar(r*1.72),c,alpha)
  piece('halo',p,V(1,1,1).multiplyScalar(r*3.5),c,alpha*.29)
 }
 function burst(p,t){
  if(t<=0||t>=1)return
  piece('ring',p,V(.21*t,.21*t,.05),color,1-t)
  for(let i=0;i<17;i++){
   const ang=i*2.4,d=V(Math.sin(ang),Math.cos(ang),Math.sin(i)).normalize()
   const x=p.clone().addScaledVector(d,(.12+.21*(i%5)/5)*t)
   piece('ice',x,V(.009,.009,.053).multiplyScalar(1-t),i%3?color:0xffefb3,1-t*t,d)
  }
 }
 return {dispose(){root.removeFromParent();for(const o of root.children)o.material.dispose();for(const g of Object.values(shapes))g.dispose()},root,piece,ray,glow,burst,clear(){for(const b of Object.values(pool)){b.i=0;for(const o of b.list)o.visible=false}}}
}

// Sample the original weapon, head and hand tracks in actor space.
const colors={48:0xff7952,171:0xff572a,159:0x77cfff,111:0x89f5ff,139:0x69ffb5,124:0xbb7afa}
export function weapon(parent,id,anchors,tint){
 const heavy=id===139&&!!tint
 const c=heavy?new T.Color(tint):colors[id],paths=anchors.map(row=>row.map(p=>V(...p)))
 const {root,clear,piece,glow,burst,ray,dispose}=makeFX(parent,c)
 function past(u,i){
  const t=Math.max(0,Math.min(1,u))*48,j=Math.floor(t)
  return paths[j][i].clone().lerp(paths[Math.min(j+1,48)][i],t-j)
 }
 function trail(i,life,r,alpha,u){
  for(let j=0;j<14;j++){
   let p=past(u-life*j/14,i),q=past(u-life*(j+1)/14,i)
   ray(p,q,r*(1-j/15),c,alpha*(1-j/14))
   ray(p,q,r*.32*(1-j/15),0xfffdf1,alpha*(1-j/14))
  }
 }
 function draw(goal,spread,u,palms){
  const a={goal,spread}
  root.visible=true
  clear()
  const pts=palms??paths[0].map((_,i)=>past(u,i)),p=pts[0],charge=pulse(u,.07,.33,.38,.48),shot=pulse(u,.34,.43,.59,.72)
  if(id===48){
   const times=[.46]
   times.forEach((t,i)=>{
    const power=pulse(u,t-.18,t-.07,t+.02,t+.19)
    trail(i,.14,id===48?.036:.029,power,u)
    glow(pts[i],id===48?.026:.063,power)
    burst(past(t,i),(u-t)*5.5)
   })
  }else if(id===159||id===171){
   const dest=a.goal
   pts.forEach((q,i)=>{
    const time=u-[0,.055,.026][i],power=pulse(time,.32,.405,.555,.68)
    glow(q,.043,charge+power*.6)
    const target=dest.clone()
    if(id===159){target.x+=(i-1)*a.spread;target.y+=(i===1?.7:-.3)*a.spread}
    const end=q.clone().lerp(target,S(time,.32,.425))
    if(id===159){burst(target,(time-.415)*4);glow(target,.029,pulse(time,.4,.47,.55,.68),[0x728aff,0xa7f3ff,0x40ceff][i])}
    const ice=id===159
    ray(q,end,ice?.006:.014,0xfff9d8,power);ray(q,end,ice?.017:.034,ice?[0x567bff,0x98efff,0x26adff][i]:c,.56*power);ray(q,end,ice?.036:.06,c,.13*power)
    for(let j=0;j<30;j++){
     const t=(j*.618+time*4)%1,r=(id===171?.13:.032)*(.25+t),ang=j*2.4+time*13
     const pos=q.clone().lerp(end,t).add(V(Math.cos(ang)*r,Math.sin(ang)*r,0))
     piece('ice',pos,id===171?V(.028,.024,.10):V(.008,.008,.043),id===171&&j%3?0xff3514:c,power*.72)
    }
   })
   if(id===171){burst(dest,(u-.428)*3.5);glow(dest,.093,pulse(u,.41,.49,.59,.74))}
  }else if(id===111){
   glow(p,.043,charge)
   for(let j=-1;j<=1;j++){
    const t=S(u,.33+j*.035,.60+j*.035),q=p.clone().lerp(a.goal,t).add(V(j*a.spread*t,j*.45*a.spread*t,0))
    const o=piece('ice',q,V(.029,.029,.18).multiplyScalar(.3+.7*t),c,pulse(u,.26,.38,.585,.72))
    if(o){o.quaternion.setFromUnitVectors(axis,a.goal.clone().sub(p).normalize());o.rotateZ(u*26)}
    piece('trail',q.clone().lerp(p,.18),V(.016,.016,q.distanceTo(p)*.36),0xbbf8ff,.68*shot,a.goal.clone().sub(p).normalize())
   }
   burst(a.goal,(u-.59)*4.7)
  }else if(heavy){
   // Both palms feed a single core. The leading edge reaches the target at .64.
   const axis=a.goal.clone().sub(p.clone().lerp(pts[1],.5)).normalize()
   const src=p.clone().lerp(pts[1],.5).addScaledVector(axis,.062)
   const build=pulse(u,.09,.405,.57,.78),fire=pulse(u,.43,.528,.68,.795)
   const reach=S(u,.465,.64),head=src.clone().lerp(a.goal,reach)
   const radius=.059*fire*(1+.04*Math.sin(92*u))
   for(const hand of pts){
    glow(hand,.039,build)
    ray(hand,src,.019,c,build*.76);ray(hand,src,.006,gold,build)
   }
   glow(src,.106*build+.02,build,c)
   glow(src,.05,build,gold)
   for(let i=0;i<12;i++){
    const angle=i*Math.PI/6+u*5,r=.22-.13*((u*4+i*.37)%1)
    const dir=V(Math.cos(angle),Math.sin(angle),0)
    ray(src.clone().addScaledVector(dir,r),src.clone().addScaledVector(dir,r-.063),.0027,gold,build*(1-fire))
   }
   ray(src,head,radius*1.82,c,fire*.23)
   ray(src,head,radius*1.28,c,fire*.83)
   ray(src,head,radius*.76,0xff9a23,fire)
   ray(src,head,radius*.36,0xfff9dc,fire)
   glow(head,.097,fire,c)
   for(let i=0;i<5;i++){
    const x=(u*5+i*.2)%1,r=(.146-.065*x)*fire
    piece('ring',src.clone().lerp(head,x),V(r,r,r),i%2?gold:c,fire*(1-x*.58),axis)
   }
   const shock=(u-.63)*5
   if(shock>0&&shock<1){
    const r=.08+.27*shock
    piece('ring',a.goal,V(r,r,r),gold,1-shock,axis)
    glow(a.goal,.14,1-shock,c)
    burst(a.goal,shock)
   }
  }else if(id===139){
   const center=p.clone().lerp(pts[1],.5).add(V(0,.015,.09))
   for(const hand of pts){ray(hand,center,.008,c,charge);glow(hand,.024,charge)}
   const t=S(u,.36,.64),orb=center.clone().lerp(a.goal,t)
   const wake=4*t*(1-t),tail=center.clone().lerp(a.goal,Math.max(0,t-.32))
   ray(tail,orb,.026,c,.48*wake)
   ray(tail,orb,.008,0xfff7b8,.92*wake)
   glow(orb,.15,.32*wake)
   glow(orb,.105,pulse(u,.11,.34,.615,.71))
   for(let j=0;j<3;j++)piece('ring',center.clone().add(V(0,0,j*.14)),V(.17-j*.026,.17-j*.026,.1),j===1?gold:c,pulse(u,.13,.3,.48,.66),V(.17*Math.sin(u*20+j),.24*Math.cos(u*20+j),1).normalize())
   burst(a.goal,(u-.635)*4.8)
  }else{
   glow(p,.075,charge+shot)
   for(let j=0;j<3;j++){
    const t=(u-.31-j*.072)*3.2
    if(t<=0||t>=1)continue
    const q=p.clone().lerp(a.goal,t),r=.07+Math.min(.26,a.spread*1.7)*t
    for(let i=0;i<3;i++)piece('ring',q,V(r,r,r),i===0?0xff95ff:c,Math.sin(t*Math.PI),V(Math.sin(14*t+i)*.32,Math.cos(14*t+i)*.26,1).normalize())
    glow(q,.055,1-t)
   }
  }
 }
 return {draw,root,dispose}
}

export function cannon(parent,track){
 const fx=makeFX(parent,0xffb13e)
 const launches=[.274,.438,.602,.848].map(x=>x-.105)
 const pose=u=>{
  const t=T.MathUtils.clamp(u,0,1)*1000,i=Math.floor(t)
  return track[i].map((v,k)=>V(...v).lerp(V(...track[Math.min(1000,i+1)][k]),t-i))
 }
 const fists=launches.map((p,i)=>pose(p)[i%2])
 const S=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
 function draw(goal,spread,u){
  fx.root.visible=true
  fx.clear()
  const wrists=pose(u)
  for(const [i,p] of launches.entries()){
   const d=u-p
   if(d<-.09||d>.142)continue
   const last=i===3,origin=fists[i],target=goal,dir=target.clone().sub(origin).normalize()
   const power=S(-.09,0,d)*(1-S(.003,.043,d))
   fx.glow(wrists[i%2],last?.135:.09,power)
   if(d<0)continue
   const flash=1-S(0,.054,d)
   for(let j=0;j<3;j++){
    const rad=(.044+.155*(1-flash))*(1-j*.18)
    fx.piece('ring',origin.clone().addScaledVector(dir,-j*.038),V(rad,rad,rad),0xffe7aa,flash*(.88-.2*j),dir)
   }
   const t=Math.min(1,d/.105),end=origin.clone().lerp(target,t)
   const amp=1-S(.105,.139,d),r=(.083+.147*t)*(last?1.43:1)
   for(let j=0;j<5;j++){
    const q=end.clone().addScaledVector(dir,-.035*j*t),rad=r*(1-.055*j)
    fx.piece('ring',q,V(rad,rad,rad),j===0?0xfff6bd:0xff8626,amp*(1-.15*j),dir)
   }
   fx.glow(end,.11,amp,0xffaf38)
   const right=V(0,1,0).cross(dir).normalize(),up=dir.clone().cross(right)
   fx.piece('orb',end,V(r,r,.049),0xff9922,amp*.13,dir)
   for(let j=0;j<16;j++){
    const theta=Math.PI*2*j/16+u*3
    const delta=right.clone().multiplyScalar(Math.sin(theta)*r).addScaledVector(up,Math.cos(theta)*r)
    const q=end.clone().add(delta)
    fx.ray(q,q.clone().addScaledVector(dir,-(.29+.19*Math.sin(j*53))*t),.005,0xffe882,amp*.65)
   }
   for(let j=0;j<12;j++){
    const v=j/12,rr=Math.sqrt(1-v*v)*r
    fx.piece('ring',end.clone().addScaledVector(dir,v*r*.44),V(rr,rr,rr),0xffce67,amp*(.45-.21*v),dir)
   }
   fx.piece('halo',end,V(r*1.6,r*1.6,r*.79),0xff9c19,amp*.76,dir)

  }
 }
 return {draw,root:fx.root,dispose:fx.dispose}
}
