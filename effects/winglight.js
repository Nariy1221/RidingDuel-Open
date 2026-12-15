import * as T from 'three'

// Read the animated silhouette, not the rest pose. Canvas pixels keep the
// highlights thin even as a passing rider moves towards the camera.
const point=new T.Vector3()
const trails=new WeakMap()
function tips(body){
 const pair=[new T.Vector3(Infinity,0,0),new T.Vector3(-Infinity,0,0)]
 for(const part of body.children){
  const p=part.geometry.attributes.position.array
  for(let i=0;i<p.length;i+=3){
   if(p[i]<pair[0].x)pair[0].fromArray(p,i)
   if(p[i]>pair[1].x)pair[1].fromArray(p,i)
  }
 }
 return pair.map(v=>v.applyMatrix4(body.matrixWorld))
}
export function winglight(ctx,camera,group,s,time){
 ctx.save()
 ctx.globalCompositeOperation='lighter'
 for(const actor of group.children){
  const {id,p,i}=actor.userData
  if(id!==3&&id!==4)continue
  const atk=s.action===10*p+i
  if(!actor.visible||actor.currentSpan<3.45||atk||!actor.tag.visible||s.flip){
   trails.delete(actor);continue
  }
  const previous=trails.get(actor)
  const history=previous&&time-previous.time<.18?previous:[[],[]]
  history.time=time;trails.set(actor,history)
  const tint=id===3?'85,222,255':'255,94,32'
  const wake=8+(s.motion?.v??165)*.026
  tips(actor.children[0]).forEach((tip,side)=>{
   const row=history[side]
   row.unshift({v:tip,t:time})
   while(time-row.at(-1).t>.28||row.length>35)row.pop()
   let x,y
   for(let n=0;n<row.length;n++){
    const a=time-row[n].t,u=1-a/.28
    point.copy(row[n].v)
    point.z+=wake*a
    point.project(camera)
    const px=(1+point.x)*800,py=(1-point.y)*450
    if(n===0){
     const r=13+3*Math.sin(time*9)
     const g=ctx.createRadialGradient(px,py,0,px,py,r)
     g.addColorStop(0,'rgba(235,250,255,.95)')
     g.addColorStop(.24,'rgba('+tint+',.62)')
     g.addColorStop(1,'rgba('+tint+',0)')
     ctx.fillStyle=g;ctx.fillRect(px-r,py-r,2*r,2*r)
    }else if(Math.hypot(px-x,py-y)<95){
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(px,py)
     ctx.lineWidth=3.2*u
     ctx.strokeStyle='rgba('+tint+','+(.69*u*u)+')'
     ctx.stroke()
    }
    x=px;y=py
   }
  })
 }
 ctx.restore()
}
