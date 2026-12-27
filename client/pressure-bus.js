// A stereo ceiling only on environmental wind. Quiet samples stay linear.
export function pressureBus(ctx,drive){
 const limiter=ctx.createWaveShaper()
 const knee=.075,ceiling=.155,curve=new Float32Array(8193)
 for(let i=0;i<curve.length;i++){
  const x=2*i/(curve.length-1)-1
  const over=Math.abs(x)-knee
  curve[i]=over<=0?x:Math.sign(x)*(knee+(ceiling-knee)*Math.tanh(over/(ceiling-knee)))
 }
 limiter.curve=curve
 limiter.connect(drive)
 return limiter
}
