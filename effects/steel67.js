import * as T from 'three'
import paths from './arcs67.json' with {type:'json'}
const S=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
export function steel67(o,point){
 const k=o.actor.code,blade=k===80321197,shield=k===37993923
 const path=paths[k],tint=blade?0xff9a21:shield?0x6affcb:0xff5714
 const names=blade?[['Edge.L','Tip.L'],['Edge.R','Tip.R']]:shield?[['ShieldFace.L','Tip']]:[['Poll','Tip']]
 const shell=new T.Group();o.add(shell)
 const trails=names.map(()=>{
  const g=new T.BufferGeometry(),tri=[],col=[]
  for(let j=0;j<=18;j++){
   const v=(1-j/18)**1.4
   col.push(.5*v,.12*v,.01*v,v,v,v)
   if(j<18){const i=j*2;tri.push(i,i+1,i+2,i+1,i+3,i+2)}
  }
  g.setIndex(tri);g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('position',new T.BufferAttribute(new Float32Array(114),3))
  const node=new T.Mesh(g,new T.MeshBasicMaterial({color:tint,side:T.DoubleSide,transparent:true,depthWrite:false,vertexColors:true,blending:T.AdditiveBlending}))
  node.frustumCulled=false;node.material.forceSinglePass=true;shell.add(node);return node
 })
 const flames=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),48)
 shell.add(flames);flames.frustumCulled=false
 const mat=new T.Matrix4(),v=new T.Vector3(),w=new T.Vector3(),col=new T.Color()
 let fade=1
 return {fade(a){fade=a;for(const n of shell.children)n.material.opacity=a*(n.userData.alpha??0)},
 update(t,x,m,u,f,h,clip,progress){
  const cross=blade&&u>=0?S(.32,.49,progress/2.03)*(1-S(.56,.71,progress/2.03)):0
  const power=Math.max(m,cross,S(.28,.49,x)*(1-S(.67,.83,x)))
  shell.visible=!o.clean983&&power>.002&&f<.12
  if(!shell.visible)return
  let count=0
  for(const [n,pair] of names.entries()){
   const mesh=trails[n],attr=mesh.geometry.attributes.position
   const start=blade&&n===0?.28:.48,end=blade&&n===0?.609:.762
   mesh.userData.alpha=.91*S(start,start+.075,x)*(1-S(end-.078,end,x))
   mesh.material.opacity=fade*mesh.userData.alpha;mesh.visible=mesh.userData.alpha>.001
   const a=point(pair[0]),b=point(pair[1])
   if(mesh.visible){
    for(let j=0;j<=18;j++){
     const at=Math.max(0,(x-.0062*j)*120),idx=Math.floor(at)
     for(let side=0;side<2;side++){
      const ii=n*2+side
      if(j)v.fromArray(path[idx][ii]).lerp(w.fromArray(path[idx+1][ii]),at-idx)
      else v.copy(side?b:a)
      attr.setXYZ(2*j+side,v.x,v.y,v.z)
     }
    }
    attr.needsUpdate=true
   }
   const lo=shield&&m>.15?point('ShieldFace.R'):a
   for(let i=0;i<24;i++){
    const q=(i*.618+t*2)%1,r=(blade?.021:.014)*(.63+.37*Math.sin(i+27*t))
    v.copy(lo).lerp(b,i/23);v.y+=q*q*(blade?.061:.024);v.z+=.013*Math.sin(i+t*15)
    flames.setColorAt(count,col.setHex(i%3?tint:0xfffccc))
    flames.setMatrixAt(count++,mat.makeScale(r*(1-q),r*(1.7-q),r).setPosition(v))
   }
  }
  flames.count=count;flames.instanceMatrix.needsUpdate=flames.instanceColor.needsUpdate=true
  flames.userData.alpha=power;flames.material.opacity=power*fade
 },dispose(){shell.removeFromParent();for(const n of shell.children){n.geometry.dispose();n.material.dispose();n.dispose?.()}}}
}
