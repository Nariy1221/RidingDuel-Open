import {strike,smooth as S} from './strike900.mjs'
const H=(t,a,b,c,d)=>S(a,b,t)*(1-S(c,d,t))
const mix=(a,b,w)=>a+(b-a)*w
export function perform(p,{summon,skill,away,back,gun,death,hit,side},aim){
 const fatal=death>=0
 let stage='随车巡航',flame=1,vis=true
 p.lock=p.wrist=0
 const set=(n,x,y,z,w=1)=>{p.R[n]=[x,y,z].map((value,i)=>mix(p.R[n][i],value,w))}
 const add=(n,x,y,z)=>{const r=p.R[n];r[0]+=x;r[1]+=y;r[2]+=z}
 const move=(x,y,z,w)=>{p.move=p.move.map((v,i)=>mix(v,[x,y,z][i],w))}
 const both=fn=>{for(const q of [1,-1]){
 const suffix=q>0?'.L':'.R'
 fn(q,(n,x,y,z,w)=>set(n+suffix,x,y*q,z*q,w),(n,x,y,z)=>add(n+suffix,x,y*q,z*q),q>0?0:.054)
 }}
 const tail=(fn)=>{for(let j=0;j<7;j++){const v=fn(j,j*.068);add('Tail'+(j+1),v[0],v[1],v[2]||0)}}
 // Fly through the gate. Shoulder blades open before the distal wing joints.
 if(summon>=0&&summon<4.34||back>=-.52&&back<2.48){
 const re=back>=-.52,x=re?1.42+back*1.25:summon
 const open=S(1.69,2.17,x),catchAir=H(x,2.04,2.42,2.45,2.94),rise=H(x,1.53,2.09,2.16,2.68),weight=(1-S(3.01,4.27,x))*(re?S(-.52,-.05,back):1)
 const wind=S(.1,1.43,x),fold=(1-open)*(.56+.44*wind),brace=H(x,1.93,2.46,2.62,3.34)
 stage=re?(back<.46?'④ 回场显形':'④ 展翼复稳'):x<1.42?'同调收束':x<1.85?'贯穿光柱':x<2.47?'破光展翼':x<3.19?'托焰制动':'接入巡航'
 vis=true;flame=S(2.07,2.64,x)
 set('Pelvis',8+18*fold-15*brace,5*fold,5*rise,weight)
 set('Spine',5+12*fold-13*brace,-8*fold,-4*rise,weight)
 set('Chest',1+11*fold-14*brace+9*catchAir,6*rise,-2*rise,weight)
 set('Neck',-6-15*open+24*brace-7*rise,0,0,weight)
 set('Head',-2-11*open+20*brace,0,0,weight)
 set('Jaw',2+27*H(x,1.86,2.25,2.52,3.22),0,0,weight)
 move(-.26*fold,-.56*fold+.42*rise-.46*catchAir,-(4.2-2.02*wind)*fold+.69*rise,weight)
 both((q,pair,plus,d)=>{
 const fan=H(x-d,1.82,2.32,2.71,3.27)
 pair('Clavicle',-7,-7*fold,4+12*fan,weight)
 pair('Arm',25*fold-13*fan,12*fold,7+28*fan-17*fold,weight)
 pair('Fore',-5-19*fold+13*fan,-23*fold+7*fan,4-13*fan,weight)
 pair('Palm',-14*fold+9*fan,0,-8-23*fan,weight)
 pair('Thigh',25*fold-25*brace+q*11*rise,5*fold,4+10*brace,weight)
 pair('Shin',35-12*fold+14*brace-9*q*rise,0,-7*brace,weight)
 pair('Ankle',-20*brace-11*fold+7*catchAir,0,0,weight)
 pair('Toes',8+15*fold-10*catchAir,0,0,weight)
 for(const [row,lag,f] of [['Dorsal',0,1],['Ventral',.086,.84]])for(let j=0;j<3;j++){
 const k=x-lag-d-.085*j,b=(.57+.43*wind)*(1-S(1.68,2.06,k)),up=H(k,1.65,2.02,2.02,2.38),down=H(k,2.03,2.38,2.42,2.91)
 pair(row+(j+1),(-21*b+11*brace)/(j+1),f*([46,22,11][j]*b-9*up+9*down),f*([-13,-6,-3][j]*b+[22,9,6][j]*up-[20,12,7][j]*down),weight)
 }
 })
 for(let j=0;j<7;j++){
 const y=x-j*.068
 set('Tail'+(j+1),(j===0?-7-15*fold+14*brace:0)+2.8*Math.sin(4*y)+2*H(y,1.68,2.12,2.23,2.77)-1.6*H(y,2.26,2.68,2.78,3.53),4*Math.sin(2.7*y)+3*rise,0,weight)
 }
 }
 // Effect 3 gathers inward, then spreads radially from the chest.
 if(skill>=0&&skill<3.61&&back<-.52){
 const x=skill,w=H(x,0,.56,2.33,3.53),bow=1-S(1.18,1.58,x),spread=H(x,1.17,1.59,1.87,2.62),curl=H(x,.12,1.03,1.21,1.51),brake=H(x,1.62,2.08,2.11,2.61)
 stage=x<.78?'③ 内收蓄势':x<1.28?'③ 胸前凝聚':x<2.16?'③ 展臂释放':'卸力复稳'
 set('Pelvis',8+6*curl-10*spread,-14*bow+9*spread,4*bow,w)
 set('Spine',3+8*curl-10*spread,12*bow-6*spread,-3*bow,w)
 set('Chest',2+9*curl-16*spread+7*brake,8*bow-8*spread,-5*bow,w)
 set('Neck',-10-7*curl+12*spread,-8*bow,0,w)
 set('Head',-5-5*curl+7*spread,-5*bow,0,w)
 set('Jaw',3+27*spread,0,0,w)
 move(.22*bow,-.54*curl+.56*spread-.18*brake,-.31*curl+.14*spread,w)
 both((q,pair,plus,d)=>{
 const reach=H(x-d,1.21,1.6,1.86,2.65)
 pair('Clavicle',-10,-12*curl+12*reach,5+13*curl+10*reach,w)
 pair('Arm',-53*curl-5*reach,-11*curl+17*reach,-6*curl+50*reach,w)
 pair('Fore',8*curl+9*reach,-22*curl+5*reach,16*curl-18*reach,w)
 pair('Palm',7*curl+15*reach,18*curl,-6-37*reach,w)
 pair('Thigh',-21*curl-6*reach+q*12*bow,8,4+9*reach,w)
 pair('Shin',16+26*curl+14*reach-q*6*bow,0,-6*reach,w)
 pair('Ankle',-21*curl-8*reach,0,3*reach,w)
 pair('Toes',7+12*reach,0,0,w)
 for(const [r,f] of [['Dorsal',1],['Ventral',.79]])for(let j=0;j<3;j++){
 const k=x-d-j*.087,open=H(k,1.17,1.58,1.73,2.5),closed=H(k,0,.92,1.17,1.52)
 pair(r+(j+1),(-23*closed+19*open)/(1+j),f*(11+closed*26-open*13)/(j+1),f*(-21*closed+21*open-15*brake)/(1+j*.6),w)
 }
 })
 for(let j=0;j<7;j++){
 const y=x-j*.068
 set('Tail'+(j+1),(j===0?-8-6*curl+10*spread:0)+2.9*Math.cos(4*y),7*H(y,.07,.87,1.09,1.72)-6*H(y,1.21,1.83,2.02,2.89),0,w)
 }
 }
 if(away>=0){

 if(back<0){
 stage=away<.68?'除外离场':'已除外'
 flame=1-S(.06,.52,away);vis=away<.67
 }
 }
 if(gun>=0&&gun<5.46){
 const live=1-S(.024,.92,hit)
 if(live>0){
 const a=strike({...p,R:{...p.R}},gun,aim)
 for(const [k,r] of Object.entries(a.R))set(k,...r,live)
 move(...a.move,live);p.lock=a.lock*live;p.wrist=a.wrist*live;stage=a.stage
 }
 }
 // Propagate one impact through the current pose. The lethal branch never returns to rest.
 if(hit>=0&&hit<2.59||fatal){
 const x=hit,k=(d=0)=>H(x-d,0,.135,.17,.76)-.32*H(x-d,.34,.65,.72,1.29)
 const force=fatal?1.08:1,a=k(.022)*force,h=k(.13)*force,b=k(.07)*force
 stage=fatal?'战斗重击':x<.4?'受击偏转':x<1.1?'反向配重':'回到巡航'
 add('Chest',-14*a,-15*a*side,16*side*a);add('Spine',-9*b,-8*side*b,8*side*b)
 add('Pelvis',6*h,6*side*h,7*side*h)
 add('Neck',10*k(.09),13*side*k(.1),-7*side*k(.07))
 add('Head',7*k(.14),6*side*k(.15),-7*side*k(.15));add('Jaw',7*Math.max(0,a),0,0)
 p.move[0]-=.31*h*side;p.move[1]-=.19*h;p.move[2]-=.24*b
 both((q,pair,plus)=>{
 const near=q===side,lag=near?0:.115,l=k(lag),z=near?1:-1
 plus('Clavicle',9*l,14*l,10*l*z)
 plus('Arm',19*l,9*l*z,16*l*z)
 plus('Fore',-15*k(.055+lag),4*l,-8*l*z)
 plus('Palm',6*k(.1+lag),0,6*l*z)
 plus('Thigh',16*h*z,7*h,9*h*z)
 plus('Shin',-15*k(.21+lag)*z,0,4*h);plus('Ankle',11*k(.27+lag)*z,0,0)
 plus('Toes',-10*k(.29+lag),0,0)
 for(const row of ['Dorsal','Ventral'])for(let j=0;j<3;j++){
 const lift=k(.065+lag+j*.083)
 plus(row+(j+1),4*lift,9*lift,(-19+4*j)*lift*z)
 }
 })
 tail((j,d)=>[3*k(.2+d),7*side*k(.18+d),0])
 }
 if(fatal){
 const x=death,drop=S(.39,1.39,x),stun=S(.145,.65,x),w=S(.14,.63,x)
 stage=x<.26?'战斗重击':x<.76?'失衡':x<1.45?'失力坠落':x<2.46?'战破解体':'退场'
 set('Pelvis',-7+34*drop,-17,-21*stun,w)
 set('Spine',-9+27*drop,8,-13,w)
 set('Chest',-12+27*drop,-8,-7,w)
 set('Neck',11+4*drop,8,5,w)
 set('Head',3+8*drop,8,-4,w)
 set('Jaw',22-17*drop,0,0,w)
 move(.42*stun,.25-1.63*drop,-.38*stun,w)
 both((q,pair,plus,d)=>{
 const limp=S(.49+d*3,1.4+d,x)
 pair('Clavicle',-5+12*limp,0,6-18*limp,w)
 pair('Arm',9+14*limp,8,26-39*limp+q*9,w)
 pair('Fore',6+28*limp,4,-7-15*limp,w)
 pair('Palm',-18+28*limp,-4,-13*limp,w)
 pair('Thigh',-15+17*limp+12*q,4,8*stun,w)
 pair('Shin',32-21*limp,0,2*q,w);pair('Ankle',-16+22*limp,0,0,w)
 pair('Toes',14*limp,0,0,w)
 for(const row of ['Dorsal','Ventral'])for(let j=0;j<3;j++){
 const f=S(.35+.09*j+d*4,1.45+.1*j,x)
 pair(row+(j+1),-30*f/(1+j),8+21*f,(19+10*q-45*f)/(1+j*.6),w)
 }
 })
 for(let j=0;j<7;j++)set('Tail'+(j+1),j===0?-21*drop:1-2*drop,4*Math.sin(x*3-j*.65),0,S(.24+j*.064,1.6+j*.06,x))
 flame=1-S(.28,1.12,x);vis=x<2.41
 }
 const n=Math.hypot(...p.R.Tail1)
 if(n>30)p.R.Tail1=p.R.Tail1.map(v=>v*(30+2.9*Math.tanh((n-30)/2.9))/n)
 return Object.assign(p,{stage,visible:vis,flame,gun,hit,side,skill,summon,death,away,back,fatal})
}
