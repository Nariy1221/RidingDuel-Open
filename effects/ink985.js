import * as T from 'three'

// A single indexed ink mesh per rider. Forward is -Z, dimensions in metres.
export function inkRush(scene,bike,seat,flow){
 const geo=new T.BufferGeometry(),N=4096
 const attr=size=>new T.BufferAttribute(new Float32Array(N*size),size).setUsage(T.DynamicDrawUsage)
 const pos=attr(3),rgba=attr(4),idx=[]
 geo.setAttribute('position',pos);geo.setAttribute('color',rgba)
 for(let i=0;i<N;i+=4)idx.push(i,i+1,i+2,i+1,i+3,i+2)
 geo.setIndex(idx)
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,1,1.6),5)
 const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat)
 mesh.visible=false;mesh.name='InkRush1002';scene.add(mesh)
 let clock=0,age=2,power=0,held=false,count=0
 const white=[1,1,1],ice=[.25,.91,1],ink=[.015,.23,.39]
 function point(x,y,z,c,a){
  pos.setXYZ(count,x,y,z);rgba.setXYZW(count++,c[0],c[1],c[2],a)
 }
 // Abrupt shoulders and tapering, split ends like a loaded brush.
 function cut(side,j,head,tail,w,alpha,c,shift){
  const shoulder=j===2,low=j===3
  const start=shoulder?-.56:low?-1.09:-1.49
  for(let i=0;i<9;i++){
   for(let l=0;l<2;l++){
    const u=(i+l)/9,d=head+(tail-head)*u
    const curve=1-Math.exp(-1.9*d)
    const x=(shoulder?.29:low?.22:.145)+curve*(shoulder?.32:.605)+.083*d
    const y=(shoulder?1.36:low?.18:.5+j*.19)+curve*(shoulder?.22:low?.08:.42)-.038*d
    const width=w*Math.min(1,u*4.5)*(1-u)*(1+(i+l===5?-.58:.08))
    for(const edge of [-1,1]){
     const b=shift+width*edge
     point((flow?.drift(start+d)??0)+side*(x+b*(low?.92:.69)),y+b*(low?.3:-.76),start+d,c,alpha*(1-u*.46))
    }
   }
  }
 }
 function burst(u){
  // Broken bow wave opens on both sides and sheds a second set of shards.
  const fade=.72*power*Math.min(1,u*12)*(1-u*u)
  for(const side of [-1,1])for(let j=0;j<7;j++){
   const p=(u-j*.022)/.84
   if(p<=0||p>=1)continue
   const radius=.48+(.95+.79*power)*(1-(1-p)**3)
   const start=-.34+j*.253+.06*Math.sin(j*9+side)
   for(let i=0;i<7;i++)for(let l=0;l<2;l++){
    const t=(i+l)/7,angle=start+t*(j%2?.19:.31)
    const a=Math.cos(angle),b=Math.sin(angle)
    const width=Math.sin(Math.PI*t)*(.08+.13*(j%3===0))*(1-p)
    for(const e of [-1,1]){
     const r=radius+width*e
     point(side*r*a,.88+r*b,-1.26+4.78*p+t*.31+e*width*1.55,
       e===1?white:ice,fade*(1-p)*.98)
    }
   }
  }
 }
 return function update(v,dt,gas=false,brake=false,top=0){
  if(!(v>0)){
   mesh.visible=false;held=false;power=0;if(flow)flow.kick=0;age=2;return
  }
  dt=Math.min(.1,Math.max(.001,dt))
  const speed=T.MathUtils.smoothstep(v,68,232)
  age+=dt;clock+=dt*(.65+speed*.65)
  if(gas&&!held&&!brake&&age>.72&&top>v+1){
   power=Math.min(1,(top-v)/44)
   age=0
  }
  held=gas
  if(brake)age=2
  if(flow)flow.kick=power*Math.max(0,1-age/.46)
  mesh.visible=bike.visible&&(speed>0||age<.46)
  if(!mesh.visible)return
  mesh.position.copy(bike.position);mesh.quaternion.copy(bike.quaternion)
  count=0
  const punch=power*Math.max(0,1-age/.46)
  const strength=Math.min(1,speed+.8*punch)
  for(const side of [-1,1])for(let j=0;j<4;j++){
   const seed=seat*7+side*3.8+j*13.6
   const cycle=clock*(2.03+j*.37)+seed+12
   const u=cycle%1
   const rand=.5+.5*Math.sin(Math.floor(cycle)*14.63+seed)
   const fade=Math.min(1,u*7,(1-u)*4)
   const head=.055+u*u*(1.6+rand)
   const stop=flow?.brake??0
   const len=(1-.64*stop)*(1-.13*side*(flow?.turn??0))*(j===0?4.6:j===2?2.25:3.55)*(.58+.49*strength+.38*punch)*(.82+rand*.32)
   const tail=head+len*(.26+.74*Math.sin(Math.PI*u))
   const width=.46*(j===0?.165:j===2?.087:.107)*(.54+.63*strength+.6*punch)
   const alpha=(1-.86*stop)*(.15+.32*punch)*fade*Math.min(.96,strength*1.6)*(j===0?1:.84)
   const shift=(rand-.5)*.14
   cut(side,j,head,tail,width,alpha*.91,ice,shift)
   cut(side,j,head,tail-.12,width*.55,alpha,white,shift-.024)
   cut(side,j,head+.35,tail+.24,width*.22,alpha*.94,white,shift+width*1.48)
   cut(side,j,tail-.04,tail+.35+rand*.65,width*.31,alpha*.8,white,shift+.11)
  }
  if(punch>0)burst(age/.46)
  geo.setDrawRange(0,count*1.5)
  pos.needsUpdate=rgba.needsUpdate=true
 }
}