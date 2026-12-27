import * as T from 'three'

// Each stroke is a tapered stroke in world space. Only its thickness faces the viewer.
export function speedInk(scene,bike,seat,flow){
 const slots=18,total=2*slots
 const geo=new T.BufferGeometry(),indices=[]
 const attr=n=>new T.BufferAttribute(new Float32Array(total*18*n),n).setUsage(T.DynamicDrawUsage)
 const pos=attr(3),color=attr(4)
 geo.setAttribute('position',pos);geo.setAttribute('color',color)
 for(let k=0;k<total*18;k+=2)if(k%18<16)indices.push(k,k+1,k+2,k+2,k+1,k+3)
 geo.setIndex(indices)
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,1,2.8),6)
 const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
  side:T.DoubleSide,toneMapped:false,fog:false})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat)
 mesh.name='Contour1002';mesh.visible=false;scene.add(mesh)
 const eye=new T.Vector3()
 const hash=n=>{const h=Math.sin(n*73.714+1.39)*43758.545;return h-Math.floor(h)}
 const sat=x=>Math.max(0,Math.min(1,x))
 // Half widths sampled along the two fairings, from nose to wake.
 const profiles=seat?[
  [.34,.52,.64,.70,.73,1.17,1.2,1.09,.94,.88],
  [.31,.52,.64,.71,.70,.78,.89,.84,.78,.72],
  [.32,.57,.7,.86,1.22,.97,.82,.72,.68,.66]
 ]:[
  [.22,.38,.59,.57,.61,.62,.52,.47,.44,.42],
  [.21,.34,.47,.56,.61,.56,.51,.45,.42,.40],
  [.20,.30,.42,.84,1.11,.76,.61,.55,.52,.50]
 ]
 const stations=[-2.8,-2,-1.35,-.76,0,.69,1.54,2.35,3.7,6]
 function path(row,z){
  let j=1
  while(j<9&&stations[j]<z)j++
  const t=sat((z-stations[j-1])/(stations[j]-stations[j-1]))
  return row[j-1]+(row[j]-row[j-1])*t
 }
 let travel=0
 return function step(v,dt,cam){
  if(!(v>0)){
   mesh.visible=false;travel=0;return
  }
  dt=Math.min(.1,Math.max(.001,dt))
  const kick=flow?.kick??0
  const s=T.MathUtils.smoothstep(v,55,226)
  mesh.visible=bike.visible&&s>0
  if(!mesh.visible)return
  mesh.position.copy(bike.position)
  mesh.rotation.y=bike.rotation.y
  eye.copy(cam.position).sub(mesh.position).applyAxisAngle(T.Object3D.DEFAULT_UP,-mesh.rotation.y)
  travel+=dt*(10+v*.113)
  const density=Math.min(slots,4+11*s+4*kick)
  let k=0
  function vertex(x,y,z,a){
   pos.setXYZ(k,x,y,z);color.setXYZW(k++,1,1,1,a)
  }
  for(const side of [-1,1])for(let i=0;i<density;i++){
   const seed=seat*157+i+(side>0?57:0)
   const time=travel*(.092+.032*hash(seed+144))+(i*.618034+hash(seed+63)*.16+side*.28+seat*.4+1)
   const u=time%1,n=seed*1031+Math.floor(time)*13
   const long=i%5===0
   const stop=(flow?.brake??0)*(1-.78*u)
   const turn=side*(flow?.turn??0)
   const len=(1-.69*stop)*(1-.16*turn)*(long?1.96+1.18*hash(n):.42+1.14*hash(n))*(.69+.48*s+.22*kick)
   const start=(seat?-2.74:-2.46)+u*(6.65-len*.4)
   const band=[1,0,1,2,0][i%5]
   const gap=(.05+.39*hash(n+1))*(1-.36*turn)+.17*stop
   const h=hash(n+2)
   const w=(long?.019:.009)*(.68+hash(n+3))*(.81+.36*s)
   const a=sat(u*9)*sat((1-u)*4.6)*sat(density-i)*sat(s*4)*(.72+.28*hash(n+4))
   const peak=.29+.38*hash(n+5)
   for(let j=0;j<=8;j++){
    const t=j/8,z=start+len*t
    const rise=T.MathUtils.smoothstep(z,-2.6,-.28)
    const wake=T.MathUtils.smoothstep(z,.8,4.7)
    const y=(band===0?.17+h*.32:band===1?.51+h*.37+.18*rise:.91+h*.23+rise*(seat?.79:.47))-.13*band*wake
    const x=(flow?.drift(z)??0)+side*(path(profiles[band],z)+gap*(.62+.38*rise-.22*wake))
    const dx=eye.x-x,dy=eye.y-y
    const scale=w*Math.min(t/peak,(1-t)/(1-peak))/Math.max(.01,Math.hypot(dx,dy))
    const lean=-Math.sin(bike.rotation.z)*y*(1-wake)
    const alpha=.46*a*(1-.89*stop)*(1-.55*wake)
    vertex(x+lean-dy*scale,y+dx*scale,z,alpha)
    vertex(x+lean+dy*scale,y-dx*scale,z,alpha)
   }
  }
  geo.setDrawRange(0,k/18*48)
  pos.needsUpdate=color.needsUpdate=true
 }
}
