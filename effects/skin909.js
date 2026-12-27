import * as T from 'three'

const standard=42*12
function floats(encoded){
 const bytes=atob(encoded),array=new Uint8Array(bytes.length)
 for(let i=0;i<bytes.length;i++)array[i]=bytes.charCodeAt(i)
 return new Float32Array(array.buffer)
}
export async function refined(red=false){
 const width=red===923?360:red===919?39*12:red?41*12:standard
 const response=await fetch(red===923?'/junk923.json':red===921?'/quasar921.json':red===919?'/nova919.json':red?'/red918.json':'/stardust909.json',{signal:AbortSignal.timeout(7000)})
 if(!response.ok)throw Error('精修资源不可用')
 const data=await response.json(),loader=new T.TextureLoader()
 if(data.quasar921){data.wing=floats(data.wing);data.poses={}}
 data.clips=data.quasar921?{enter:{length:72},idle:[null]}:{}
 for(const [name,encoded] of Object.entries(data.poses)){
  const rows=floats(encoded)
  data.clips[name]=Array.from({length:rows.length/width},(_,i)=>rows.subarray(i*width,(i+1)*width))
 }
 delete data.poses
 data.skin=floats(data.skin)
 if(!red)data.star={lips:data.mouth,pivots:data.pivots}
 data.images=await Promise.all(data.images.map(async src=>{
  const t=await loader.loadAsync(src)
  t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
  return t
 }))
 return data
}

// A palette of bone-local -> normalized actor transforms. The two non-indexed lip
// controls take exactly the same animation, residual flight and clearance path as the mesh.
export function skin909(tracks,skin,width=standard){
 const pose=new Float32Array(width),world=new Float32Array(width)
 let captured
 for(const t of tracks){
  t.norm=new T.BufferAttribute(new Float32Array(t.pos.array.length),3).setUsage(T.DynamicDrawUsage)
  t.geometry.setAttribute('normal',t.norm)
 }
 function sample(frames,frame,w){
  const i=Math.floor(frame),u=frame-i,a=frames[i],b=frames[Math.min(i+1,frames.length-1)]
  for(let k=0;k<width;k++)pose[k]+=w*(a[k]+(b[k]-a[k])*u-pose[k])
 }
 function hit(dying,a,b,amount){
  if(dying){captured??=world.slice();pose.set(captured)}
  for(let i=0;i<width;i++)pose[i]+=(b[i]-a[i])*amount
 }
 function draw(delta,clip,red,guard,u,fade){
  if(red)delta=red.apply(pose,guard,u,clip,fade)
  if(clip!=='Death')captured=null
  if(!delta)world.set(pose)
  else for(let i=0;i<width/12;i++){
   const a=delta[i].elements,j=i*12
   for(let k=0;k<3;k++)for(let r=0;r<4;r++){
    world[j+4*k+r]=a[k]*pose[j+r]+a[k+4]*pose[j+r+4]+a[k+8]*pose[j+r+8]+(r===3?a[k+12]:0)
   }
  }
  let k=0
  for(const {pos,norm} of tracks){
   const p=pos.array,n=norm.array
   for(let v=0;v<p.length;v+=3){
    let x=0,y=0,z=0,nx=0,ny=0,nz=0
    for(let j=skin[k++];j>0;j--){
     const i=12*skin[k++],w=skin[k++],a=skin[k++],b=skin[k++],c=skin[k++],u=skin[k++],s=skin[k++],t=skin[k++]
     x+=w*(world[i]*a+world[i+1]*b+world[i+2]*c+world[i+3])
     y+=w*(world[i+4]*a+world[i+5]*b+world[i+6]*c+world[i+7])
     z+=w*(world[i+8]*a+world[i+9]*b+world[i+10]*c+world[i+11])
     nx+=w*(world[i]*u+world[i+1]*s+world[i+2]*t)
     ny+=w*(world[i+4]*u+world[i+5]*s+world[i+6]*t)
     nz+=w*(world[i+8]*u+world[i+9]*s+world[i+10]*t)
    }
    p[v]=x;p[v+1]=y;p[v+2]=z;n[v]=nx;n[v+1]=ny;n[v+2]=nz
   }
   norm.needsUpdate=pos.needsUpdate=true
  }
 }
 return {draw,sample,hit,world}
}
