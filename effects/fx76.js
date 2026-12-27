import * as T from 'three'
export function accents76(o,point){
 const k=o.actor.code,strong=k===97792247,jet=strong||k===80457744,chain=k===3431737
 const tint=strong?0x55cfff:jet?0xff6726:chain?0xffad35:0xd586ff
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),64)
 sparks.frustumCulled=false;o.add(sparks)
 const mat=new T.Matrix4(),col=new T.Color(),v=new T.Vector3()
 let alpha=1,power=0,count
 function add(p,r,l,c){
  sparks.setMatrixAt(count,mat.makeScale(r,r,l).setPosition(p))
  sparks.setColorAt(count++,col.setHex(c))
 }
 return {fade(a){alpha=a;sparks.material.opacity=a*power},
 update(t,x,m,u,f,h,clip){
  const S=T.MathUtils.smoothstep
  const swing=S(x,.3,.54)*(1-S(x,.65,.81)),burst=Math.max(swing,m,u<0?0:S(u,.24,.51)*(1-S(u,.72,1.4)))
  power=(jet?.36+.64*burst:chain?swing:burst)*(1-h)*(1-f)
  sparks.visible=!o.clean983&&power>.005&&clip!=='Death'
  if(!sparks.visible)return
  count=0
  if(jet)for(const side of ['L','R']){
   const a=point('Jet.'+side),len=(.093+.38*burst)*(1+.09*Math.sin(41*t))
   for(let i=0;i<14;i++){
    const q=(i/14+t*4)%1,r=(.021+.022*burst)*(1-q)
    v.copy(a);v.z-=q*len;v.x+=Math.sin(i*7)*q*.034;v.y-=q*len*(strong?.26:.52)+Math.cos(i*7)*q*.027
    add(v,r,r*2.1,i%3?tint:0xfff7ce)
   }
   if(strong&&burst>.03){
    const lo=point('Grip.'+side),hi=point('Tip.'+side)
    for(let i=0;i<10;i++)add(v.copy(lo).lerp(hi,(i/10+t*2)%1),.017*burst,.049*burst,tint)
   }
  }
  if(burst>0){
   const p=point(strong?'Tip.R':jet?'Fist.L':chain?'Tip':m>swing?'Fingertip.L':'Fingertip.R')
   for(let i=0;i<16;i++){
    const q=(i*.618+t*2)%1,r=.017*(1-q)*burst
    v.copy(p);v.x+=q*.117*Math.sin(i*8);v.y+=q*.117*Math.cos(i*8);v.z-=q*q*.17
    add(v,r,chain?r*3:r,i%3?tint:0xfff5d1)
   }
  }
  sparks.count=count;sparks.material.opacity=power*alpha
  sparks.instanceMatrix.needsUpdate=true;if(sparks.instanceColor)sparks.instanceColor.needsUpdate=true
 },dispose(){sparks.removeFromParent();sparks.geometry.dispose();sparks.material.dispose();sparks.dispose()}}
}
