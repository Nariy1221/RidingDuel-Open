// Boundaries in the extracted episode150.wav. One opening strike followed by seven sweeps.
export function cutRing(ctx,source,level){
 if(!Number.isInteger(level)||level<1||level>12)throw RangeError('环数应为 1 到 12')
 if(level===8)return source
 const sr=source.sampleRate,pcm=source.getChannelData(0)
 const at=ms=>Math.round(ms*sr/1000)
 const cuts=[0,191,294,414,535,645,757,870,980].map(at)
 let out=pcm.slice(0,cuts[Math.min(level,8)])
 function join(start,end,overlap){
  const n=at(overlap),shift=out.length-n
  const next=new Float32Array(shift+end-start)
  next.set(out)
  for(let i=0;i<n;i++){
   const k=i/(n-1)*Math.PI/2
   next[shift+i]=Math.cos(k)*out[shift+i]+Math.sin(k)*pcm[start+i]
  }
  next.set(pcm.subarray(start+n,end),out.length)
  out=next
 }
 if(level<8)join(at(984),pcm.length,25)
 else{
  for(let i=8;i<level;i++){
   const index=4+i-8
   join(cuts[index]-at(9),index===7?pcm.length:cuts[index+1],9)
  }
  if(level<12)join(at(984),pcm.length,22)
 }
 const peak=out.reduce((v,x)=>Math.max(v,Math.abs(x)),0)
 if(peak>.98)for(let i=0;i<out.length;i++)out[i]*=.98/peak
 const wav=ctx.createBuffer(1,out.length,sr)
 wav.copyToChannel(out,0)
 return wav
}
