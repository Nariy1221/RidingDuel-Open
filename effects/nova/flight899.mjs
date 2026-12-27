const sin=Math.sin,cos=Math.cos,clip=x=>Math.max(-1,Math.min(1,x)),unit=x=>Math.max(0,clip(x))
const smooth=x=>unit(x)**2*(3-2*unit(x))
export function flight(){
 let t=0,phase=0,prev,filters={},lag=[],pulse=0,last=0
 return function step(dt,v,k,ahead,steer,tuck){
 const raw=dt?clip((v-(prev??v))/dt/65):last
 prev=v;last=raw
 const n=Math.max(1,Math.ceil(dt*120)),h=dt/n
 const f=(key,target,r)=>filters[key]=(filters[key]??0)+(target-(filters[key]??0))*(1-Math.exp(-h*r))
 let fast,thrust,hips,turn,look,bank,leg,wing,fold,beat,glide
 for(let i=0;i<n;i++){
 t+=h
 fast=f('fast',smooth((v-34)/181),4)
 thrust=f('thrust',raw,9)
 if(thrust>.27&&!filters.fired){pulse=1;filters.fired=true}
 if(thrust<.06)filters.fired=false
 pulse*=Math.exp(-h*3.3)
 beat=f('impulse',pulse,13)
 hips=f('hips',thrust,5.4)
 leg=f('leg',hips,5)
 const lane=f('lane',steer,9)
 const speed=smooth(v/112)
 look=f('look',clip(Math.tanh(ahead*112)*speed+lane*.59),14)
 turn=f('turn',clip(Math.tanh(k*108)*speed+lane*.73),7)
 bank=f('bank',turn,5.5)
 fold=f('fold',smooth(tuck),9)
 glide=smooth((v-76)/112)*smooth((sin(t*1.32-.7)+.52)*1.4)
 wing=f('amp',(1-.94*glide)*(1-.54*fast)+.65*Math.max(0,thrust)+beat*.72,6)
 phase+=h*(4.15+1.6*thrust+beat*3.8-.95*fast)
 for(let j=0;j<7;j++){
 const p=lag[j-1]
 lag[j]=[f('y'+j,p?p[0]:bank,8),f('x'+j,p?p[1]:hips,8)]
 }
 }
 const R={},add=(key,x=0,y=0,z=0)=>R[key]=[x,y,z]
 const b=sin(t*2.07),shift=sin(t*1.26+.8),load=Math.max(0,-thrust),drive=Math.max(0,thrust)
 const flap=(d)=>wing*(sin(phase-d)+.19*sin(phase*2-2*d+.6))*(1-fold*.93)
 const lift=flap(1.8),sway=shift*(1-.7*fast)
 const hip=3+fast*13+8*hips-2*lift
 const back=2+fast*7+6*hips-4*load-1.8*b
 const chest=fast*6+8*thrust-6*load-10*beat-2*b-1.5*flap(.42)
 const pitch=hip+back+chest
 add('Pelvis',hip,-3*bank,10*bank+2*sway)
 add('Spine',back,-4*turn,6*turn-1.6*sway)
 add('Chest',chest,-5*turn,4*turn+1.4*b)
 add('Neck',-pitch*.46-3+2*sin(t*2.07-.55),-10*look+3*turn,-6*turn)
 add('Head',-pitch*.48+3+2*sin(t*1.37-.8),-12*look+6*turn+3*shift,-9*bank-1.1*b)
 add('Jaw',2+1.6*sin(t*2.07-1)+2*drive)
 for(const side of [1,-1]){
 const suffix=side===1?'.L':'.R'
 const pair=(name,x,y,z)=>add(name+suffix,x,side*y,side*z)
 const offset=side*.35,inner=-side*turn
 const breath=sin(2.07*t-offset*.6),scoop=sin(2.07*t-.9-offset)
 const clav=3*breath-3*inner+2*flap(.6),arm=10+5*scoop+9*load-5*drive+3*inner
 const fore=-4-3*sin(2.07*t-1.4-offset)+4*load
 pair('Clavicle',-2*b,3*fast,clav)
 pair('Arm',-9+13*fast+9*hips,-4+8*fast,arm)
 pair('Fore',-4-8*fast-5*scoop,-3*fast,fore)
 pair('Palm',11-.88*pitch+4*scoop-6*hips,3*inner,-clav-arm-fore+3*inner-5*side*bank)
 for(let j=1;j<=4;j++)for(let l=1;l<=3;l++){
 const c=(3+2.7*sin(2.07*t-j*.25-l*.19-offset)+5*drive)*(l===2?1:.7)
 pair('D'+j+l,-c*.54,0,c*.84)
 }
 pair('D02',3+2*scoop,0,-3-3*scoop)
 const stride=sin(t*2.04-1.1+side*1.23)
 pair('Thigh',-8+24*fast+17*leg-9*load+6*stride-10*inner,5+4*stride,6-6*fast+4*inner)
 pair('Shin',16+11*fast+4*leg-8*sin(t*2.04-1.65+side*1.23)+7*inner,0,-3*inner)
 pair('Ankle',-11+7*fast-7*leg+6*sin(t*2.04-2+side*1.23),3*inner,2*stride)
 pair('Toes',5+12*fast+5*sin(t*2.04-2.6+side*1.23),0,0)
 for(const [row,d,w] of [['Dorsal',0,1],['Ventral',.45,.76]]){
 const sweep=7+fast*17+6*drive-17*load+fold*18+inner*6
 pair(row+'1',-pitch*.62+6*load,sweep*w,(14*flap(d)-8*beat-6-7*inner+11*load-8*fold)*w)
 pair(row+'2',-pitch*.19,(sweep*.47+6*flap(d+.85))*w,(10*flap(d+.71)-4+6*load)*w)
 pair(row+'3',1.8*flap(d+1.15),(sweep*.22-3*flap(d))*w,(9*flap(d+1.36)+2)*w)
 }
 }
 for(let j=0;j<7;j++){
 const [yaw,acc]=lag[j],wave=t*1.86-j*.72
 add('Tail'+(j+1),-(j===0?hip*.94+6:0)+3.25*sin(wave-.9)+acc*(j<3?3:-3)-1.2*flap(1.5+.35*j),
  (5.3-2.1*fast)*sin(wave+.6)+yaw*(j<4?-4.6:3.3)+2.8*(yaw-bank),1.2*cos(wave))
 }
 return {R,move:[.14*sway,.19*b+.31*lift+.23*fast+.16*load,.11*sin(t*2.07-.68)],turn,look,thrust,fast,glide,fold}
 }
}
