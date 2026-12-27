export const smooth=(a,b,t)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
export const release=2.38,impact=2.49,cut=3.31,duration=5.45
export const labels=['巡航','锁敌','下沉','托掌蓄力','压住','前推','发射','后坐','顶住','卸力','复稳','巡航']
export const stage=t=>labels[[.46,.94,1.26,1.91,2.1,release,impact,2.72,cut,3.88,4.98].filter(x=>t>=x).length]
export function strike(p,t,aim){
 const S=(a,b,d=0)=>smooth(a+d,b+d,t),sin=Math.sin
 const hold=(a,b,c,d,delay=0)=>S(a,b,delay)*(1-S(c,d,delay))
 const blend=hold(.43,1.18,3.91,5.04),lock=hold(.53,1.35,3.86,4.94)
 const coil=hold(.91,1.36,1.4,1.86),gather=hold(1.15,1.92,2.14,2.39)
 const drive=d=>hold(2.08,2.29,3.32,3.93,d),kick=d=>hold(2.39,2.55,2.55,2.89,d)
 const recoil=kick(.04),press=drive(.04),cast=drive(.103)
 const settle=hold(3.28,3.59,3.59,4.06),recover=hold(3.49,3.94,4.02,4.77)
 const lean=aim*hold(1,2.21,3.45,4.1),wrist=hold(1.93,2.375,3.36,3.84)
 const braceLoad=hold(2.75,3.19,3.25,3.55)
 const hip=6+2.2*braceLoad+14*coil-10*gather+11*drive(0)-15*kick(.075)-10*settle+10*recover
 const spine=6-1.3*braceLoad+6*coil-9*gather+3*drive(.04)-11*kick(.032)-6*settle+lean*.37
 const chest=2+1.7*braceLoad+7*coil-9*gather+3*drive(.067)-8*kick(.009)-5*settle+lean*.63
 const total=hip+spine+chest,swivel=hold(.5,.97,1.04,1.56),twist=swivel*-13+7*gather-3*press
 const R=p.R,mix=(a,b,w)=>a+(b-a)*w
 const set=(name,x,y,z,w=blend)=>{R[name]=[x,y,z].map((v,i)=>mix(R[name]?.[i]||0,v,w))}
 const breath=sin(4.4*t)
 set('Pelvis',hip,-twist*.67,-twist*.52)
 set('Spine',spine,twist*.54,twist*.18)
 set('Chest',chest,twist,twist*.29)
 set('Neck',-.46*total-8*gather+4*recoil+.31*lean,-.62*twist-8*swivel,2*swivel)
 set('Head',-.45*total+8*gather-8*recoil+.5*lean,-.3*twist-12*swivel,twist*.18)
 set('Jaw',3+8*gather+22*hold(2.19,2.39,3.17,3.65)-3*recoil,0,0)
 for(const q of [1,-1]){
 const a=q===1?'.L':'.R',pair=(k,x,y,z)=>set(k+a,x,q*y,q*z)
 const delay=q===1?0:.064
 const raise=hold(1.08,1.83,2.16,2.37,delay),thrust=drive(.089+delay*.18)
 const elbow=drive(.109+delay*.11),shock=kick(-.007+delay*.1)
 const arc=hold(1.25,1.79,2.22,2.44,delay)
 pair('Clavicle',-6-6*thrust-2*braceLoad,1*raise-13*thrust+6*shock,7-3*raise-6*thrust+3*shock)
 pair('Arm',-10+14*coil-8*raise-55*thrust+24*shock+16*recover,2*raise-7*thrust,14+11*raise-12*thrust-10*coil+8*shock)
 pair('Fore',-10+25*raise+56*elbow-30*shock-8*settle,12*raise-18*elbow,3-23*arc-4*elbow-7*recover)
 pair('Palm',19-total*.74-21*raise+62*elbow,-8*elbow,-20+12*raise+15*thrust)
 for(let i=1;i<5;i++)for(let j=1;j<4;j++){
 const curl=(5+14*hold(1.4,2.02,2.1,2.38,.018*(i+j))-6*cast+6*shock+7*recover)*(j===2?1:.68)
 pair('D'+i+j,-curl*.54,0,curl*.84)
 }
 pair('D02',5+9*gather-5*cast,0,-7-7*gather+5*cast)
 const brace=drive(.135+delay),back=kick(.123+delay),step=q*(9*swivel+8*gather+12*brace+6*recover)
 pair('Thigh',-8-26*coil-4*raise+25*brace-25*back+4*braceLoad+step,7+6*coil,8+6*coil+9*gather+6*back)
 pair('Shin',19+34*coil+14*raise+9*brace+14*back-5*braceLoad-step*.6,0,-4-6*gather)
 pair('Ankle',-11-23*coil-13*raise+11*brace-22*back+step*.37,4*raise,4*back)
 pair('Toes',6+13*brace-10*kick(.19+delay)+6*coil,0,0)
 for(const [key,d,f] of [['Dorsal',delay,1],['Ventral',delay+.068,.79]]){
 const open=hold(1.17,1.93,2.14,2.49,d),stroke=drive(.095+d),brake=kick(.042+d)
 const wave=sin(4.9*t-d)*(1-.83*cast)
 pair(key+'1',-total*.58,(22+15*coil-14*open+12*stroke-22*brake+8*recover)*f,(5-13*coil+8*open-9*stroke+23*brake+4*wave)*f)
 pair(key+'2',-total*.16,(8+11*coil-9*open+7*stroke-13*brake)*f,(-5+8*open-14*drive(.16+d)+15*kick(.125+d)+5*wave)*f)
 pair(key+'3',0,6*stroke,(-2+7*open-12*drive(.23+d)+19*kick(.19+d)+6*sin(4.9*t-1.5-d))*f)
 }
 }
 for(let j=0;j<7;j++){
 const lag=.072*j
 set('Tail'+(j+1),(j===0?-hip-4:0)+4*sin(3.4*t-.73*j)-2*hold(1.1,1.6,2.1,2.42,lag)+3*drive(.11+lag)-5*kick(.135+lag)+3*recover,
  6*sin(2.4*t-.75*j)+8*hold(.57,1.24,1.44,2.2,lag)-4*drive(.12+lag),0,hold(.45,1.14,3.89,4.85,lag*.53))
 }
 const move=[-.21*swivel+.1*breath,-.07-.76*coil+.32*gather+.16*press-.22*recoil-.29*recover+.05*breath,-.36*gather+.54*press-.79*recoil-.41*settle]
 p.move=move.map((v,i)=>mix(p.move[i],v,blend))
 return Object.assign(p,{lock,wrist,stage:stage(t),recoil,cast})
}
