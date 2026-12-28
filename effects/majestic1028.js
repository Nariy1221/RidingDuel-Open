const TAU=2*Math.PI
function state(c){
 const {S,t,x,attack,clip,u,idle,turn,speed,accel,magic,hurt,fall,guard,move,put,away}=c
 const w=(a,b,d,e)=>S(a,b,x)*(1-S(d,e,x))
 const back=clip==='Back',r=back?1-S(.11,.92,u):0
 const depart=away?S(.03,.72,u):0
 const pulse=magic
 return {p:put,v:move,w,t,x,run:speed,l:turn*idle,d:speed*idle,a:accel*idle,b:Math.sin(t*2.24)*idle,idle,h:hurt,f:fall,g:guard,m:pulse,r,depart,S}
}
function pair(fn){fn(-1,'_Right');fn(1,'_Left')}
function star(c){
 const {p,v,w,t,x,run,l,d,a,b,idle,h,f,g,m,depart,S}=state(c)
 const rake=w(.012,.241,.305,.484),draw=w(.102,.362,.438,.571),hold=w(.265,.443,.493,.596)
 const launch=w(.416,.56,.678,.867),chest=w(.47,.583,.673,.851),fire=w(.534,.618,.663,.779)
 const recoil=w(.615,.686,.708,.818),catcher=w(.659,.799,.836,.978)
 const phase=t*3.65+.27*Math.sin(t*2),flap=idle*(1-.54*run)
 v[0]+=.055*l-.052*rake+.041*launch
 v[1]+=.019*b+.034*Math.sin(phase-.95)*flap+.071*rake-.069*draw+.087*launch-.041*recoil+.068*m-.103*f
 v[2]+=.153*launch-.086*hold-.064*recoil-.085*h
 p('joint1',8*d+7*a+7*launch-8*recoil+17*f,8*l-11*rake+8*launch,-23*l-13*rake+13*launch-9*catcher+12*h+22*depart)
 p('KOSHI',-7*rake+9*launch-6*m+6*g,-8*draw+7*chest)
 p('MUNE',3*b-9*rake+9*hold+22*chest-12*recoil-14*m-11*h+12*f,9*draw-9*launch,8*h+6*draw)
 p('KUBI1',-6*d-11*draw+23*launch-9*recoil+8*catcher,-5*l+6*rake)
 p('KUBI2',-8*hold+12*fire-11*recoil-6*m+15*h,6*draw-7*fire)
 p('KUBI3',-6*fire+5*hold+13*f,7*l-9*catcher)
 p('ATAMA',-4*d-4*b+8*hold-32*fire+7*recoil-11*catcher+12*f,-10*launch+9*draw+8*l,13*l-8*launch)
 p('SENAKA',11*draw-8*fire)
 pair((s,n)=>{
  p('KATA'+n,7*d-7*rake+13*launch,s*(13*d+15*draw-13*catcher)+9*l,s*(8*m+8*rake-9*hold+11*h))
  p('HANE1'+n,9*b-9*hold+19*recoil,s*(13*d+11*a+22*draw+13*launch-13*catcher+26*depart+15*g),s*(21*Math.sin(phase+s*.12)*flap+18*rake-22*hold+9*launch-23*recoil+17*catcher+21*m-28*f))
  p('HANE2'+n,11*d+12*launch,s*(17*d+11*draw+23*chest-16*catcher+19*g+17*depart),s*(17*Math.sin(phase-.84)*flap-11*draw-12*launch+19*catcher-21*m-13*h))
  p('KAZARI'+n,-9*launch,8*s*m,s*(8*b-7*hold+13*recoil))
  p('ASHI'+n,18*d+13*a-23*draw+31*launch-21*catcher-12*g+8*h,11*s*launch+7*l,s*(8*b+17*draw+14*recoil-12*depart))
 })
 const ext=[0,15,6,-18,-21,-19,-20,-18,-7,-5]
 for(let i=0;i<10;i++){
  const y=x-i*.018,flow=S(.315,.562,y)*(1-S(.655,.87,y))
  p('SIPPO'+(i+1),ext[i]*(flow+.42*d)+3.5*Math.sin(t*3-.51*i)*idle-3*draw-2*m-4*f,
    -5*l-2*a+4*Math.sin(t*2.5-i*.58)*idle+4*draw-4*flow+3*h,3*Math.sin(t*2.1-.41*i)*idle-4*flow)
 }
}
export const dragons={7841112:star}
function red(c){
 const {p,v,w,t,x,l,d,a,b,idle,h,f,g,m,r,depart,S}=state(c)
 const lower=w(.01,.195,.237,.395),rear=w(.126,.338,.407,.559),hold=w(.238,.403,.454,.556)
 const push=w(.397,.538,.714,.907),lash=w(.468,.589,.672,.815),fire=w(.528,.597,.706,.808),shove=w(.586,.675,.693,.84),rise=w(.706,.804,.852,.983)
 const phase=t*3.16,beat=Math.sin(phase)*idle,flight=(1-d*.6)*beat
 v[0]+=-.065*lower+.062*rear-.043*push
 v[1]+=.014*b+.033*flight-.068*lower+.079*rear+.041*push-.052*shove+.071*m-.102*f
 v[2]+=.149*push-.095*hold-.086*shove-.082*h
 p('group2',8*d+6*a+9*lower-14*rear+14*push-9*shove+13*f,9*l-13*lower+11*rear-7*push,-24*l+13*lower-19*rear+9*lash-11*rise+18*h-25*depart)
 p('Pelvis',9*lower-8*rear+7*push,8*hold,-7*hold)
 p('Spine',6*g-9*rear+8*push-7*shove+11*f)
 p('Spine1',3*b-9*hold+9*lash-11*rise-12*h-9*m,9*lower-11*rear)
 p('Spine2',-5*hold+7*push-6*shove-7*m,9*lash)
 p('Neck',-9-9*d-12*rear-15*lash+11*shove,7+11*l-11*hold)
 p('Neck1',-8-9*rear-12*push+14*shove+11*f,7+9*hold-12*rise)
 p('Neck2',-5+8*lower+11*lash-7*shove-9*m,5+9*lower-8*fire)
 p('Neck3',-5-9*hold+12*fire-12*rise,7+6*l)
 p('Neck_4',-4-11*fire+13*shove)
 p('Head',-12-4*b-17*fire-7*shove+14*rise+12*h,-3-6*rear+7*fire,18*l-11*lash)
 p('Head01',4*b+14*rear+21*fire+13*m-4*rise)
 p('Head02',11*rear-7*fire);p('Head03',7*hold-9*rise)
 for(const [s,n] of [[-1,'Right'],[1,'Left']]){
  p(n+'Shoulder',7*d,s*(9*d+17*lower-12*hold+14*push+16*depart),s*(14*flight+19*rear-14*push+16*shove-19*f))
  p(n+'Arm',9*a-12*hold,s*(10*d-11*rear+21*fire-16*rise+17*g),s*(11*Math.sin(phase-.6)*idle+12*hold-12*push+21*m-11*h))
  p(n+'Shoulder1',7*d+17*push,s*(13*d+14*lower-11*rear+17*lash+18*depart),s*(12*Math.sin(phase-.83)*idle-14*rear+11*shove+13*rise-17*f))
  p(n+'Arm_1',10*lash,s*(15*d+19*push-14*shove+14*g),s*(9*Math.sin(phase-1.3)*idle-13*hold-14*fire+18*rise-21*m))
  p(n+'UpLeg',18*d-23*rear+24*push-14*shove+s*(9*lower+11*fire),8*s*hold,s*(12*rear+13*shove-13*g))
  p(n+'Leg',11*d+23*lower-14*push+19*rise+11*g)
  p(n+'Foot',-9*b-16*lower+13*push-17*rise)
  p(n+'ToeBase',-9*hold+17*fire+11*f)
 }
 for(let i=0;i<8;i++){
  const y=x-i*.023,F=S(.35,.56,y)*(1-S(.652,.83,y))
  p('tail0'+(i+1),5*Math.sin(phase-i*.65)*idle+4*lower+rear+3*F-5*rise+3*f,6*Math.sin(t*2.11-.61*i)*idle-7*l-5*rear+6*F+4*h,3*b-6*rear+5*shove)
 }
}
dragons[67030233]=red
function shooting(c){
 const {p,v,w,t,x,run,l,d,a,b,idle,h,f,g,m,r,depart,S}=state(c)
 const intro=c.clip==='Summon',e=intro?c.enter:1,fold=1-S(.05,.436,e),bloom=S(.224,.57,e)*(1-S(.61,.964,e))
 const late=S(.43,.719,e)*(1-S(.72,.989,e)),bank=c.bank??1
 const coil=w(.01,.24,.313,.456),climb=w(.11,.309,.35,.523),compress=w(.173,.355,.401,.541)
 const dive=w(.309,.522,.641,.836),point=w(.411,.557,.634,.741),open=w(.48,.566,.647,.735)
 const impact=w(.561,.631,.663,.792),pull=w(.624,.769,.798,.956),drift=w(.734,.842,.866,.981)
 const flap=t*4.07+.35*Math.sin(1.6*t),lift=idle*(1-.64*run),wave=Math.sin(flap)*lift
 v[0]+=.062*l+bank*(-.129*coil+.091*dive-.052*pull)-.18*fold+.126*r
 v[1]+=.019*b+.041*wave+.113*climb-.061*dive+.074*pull-.071*h-.126*f+.098*m+.164*fold+.076*bloom+.088*r
 v[2]+=.21*dive-.102*compress-.114*impact-.073*h-.41*fold+.11*bloom-.157*r
 p('Root',9*d+7*a+11*dive-9*pull+14*f,11*l+bank*(-14*coil+8*dive)-16*fold+11*r,-24*l+bank*(24*coil-18*dive+14*pull)+52*fold-16*bloom-31*r+23*depart+19*h)
 p('Pelvis',-12*climb+18*dive-7*impact-8*m+12*g+17*fold,bank*(8*compress-8*open),5*b)
 p('Spine',3*b-7*climb+13*dive-12*impact+9*f,7*bank*point,-7*l)
 p('Chest',-9*compress+11*point-8*pull-14*h-13*m-16*bloom,bank*(13*coil-12*point),7*h+13*r)
 p('Neck',-6*d-9*climb-17*dive+13*impact+9*fold,11*l+8*coil*bank)
 p('Neck2',10*compress-12*point+9*impact-6*m+13*f,8*pull*bank)
 p('Nape',8*coil-9*open+9*impact+9*h-8*late)
 p('Head',-3*b-8*open+6*pull+14*f,-16*coil*bank,14*l+bank*(11*dive-9*pull)-17*fold)
 p('Mandible',3+2*b+8*compress+22*open+9*m+13*bloom+11*h)
 for(const [s,n]of [[-1,'.R'],[1,'.L']]){
  p('Shoulder'+n,11*coil+19*dive-18*pull+23*fold,9*s*compress,s*(11*climb+18*dive+14*m+11*bloom-9*g))
  p('UpperArm'+n,-13-28*climb+25*dive-21*impact-21*m,12*s*point,s*(13+14*coil+17*impact+19*bloom))
  p('Forearm'+n,-12-31*compress+14*dive-23*pull-18*fold-12*g+16*f)
  p('Palm'+n,8*b-19*compress+17*impact,14*s*m)
  p('Claw'+n,17*coil-11*open+21*g+14*fold)
  p('Thumb'+n,-13*coil+9*dive)
  p('Thigh'+n,14*d+9*s*bank-18*climb+19*dive-14*impact-23*fold,9*s*pull,s*(8+13*bloom+7*m))
  p('Shin'+n,11+18*climb+15*dive+21*fold-11*pull)
  p('Foot'+n,-13*climb+17*dive-11*pull+12*f)
  p('Toe'+n,7*b+16*compress-13*dive)
  p('Wing'+n,9*d+11*impact,s*(16*d+29*compress-19*dive+23*pull+37*fold-13*bloom+28*r+21*depart)+9*l,
    s*(17*wave+16*climb-21*dive+19*pull+21*bloom-14*f+13*m))
  p('Fan'+n,6*b,s*(11*d+16*compress-11*open+19*fold),s*(11*Math.sin(flap-.75)*lift+13*coil-12*point+16*impact+14*late))
  p('Pinion'+n,7*d,s*(8*climb+11*pull),s*(9*Math.sin(flap-1.49)*lift-13*open+17*pull-14*h))
  p('LowerWing'+n,11*d-8*impact,s*(17*d+23*coil-14*open+23*fold+24*r),s*(13*Math.sin(flap-1.18)*lift-17*coil+15*impact-21*m-16*bloom))
 }
 for(let i=0;i<9;i++){
  const u=x-.019*i,k=S(.26,.496,u)*(1-S(.581,.852,u)),ext=i<3?-12:-7
  p('Tail'+i,ext*(k+.51*d+.59*bloom)+3*Math.sin(t*3.7-.57*i)*idle-3.5*pull+3.5*f,
   5*Math.sin(2.54*t-.54*i)*idle-7*l+bank*(5*climb-5*k)+4*fold-4*depart,3*b+3*impact)
 }
}
dragons[40939228]=shooting

function flight(c,root,beat,roll){
 const {p,v,w,t,x,l,d,a,b,idle,h,f,g,m,depart,S}=state(c)
 const fold=w(.014,.28,.37,.58),wind=w(.15,.39,.438,.565),go=w(.414,.555,.656,.83)
 const snap=w(.476,.59,.661,.799),kick=w(.607,.69,.709,.885),brake=w(.69,.84,.869,.996)
 const wave=(lag)=>Math.sin(beat*t-lag)*(idle-.52*d)
 v[0]+=.05*l+roll*(.043*fold-.038*go)
 v[1]+=(c.cruiseManaged?0:.024*wave(.9))+.044*m+.074*fold-.095*wind+.052*go-.05*kick-.148*f
 v[2]+=.136*go-.094*wind-.071*kick-.1*h
 p(root,9*d+6*a-11*fold+13*go-9*kick+7*g+22*f,-8*l+roll*(13*wind-11*go),-25*l+roll*(18*fold-13*go+7*brake)+14*h+19*depart)
 return {...state(c),fold,wind,go,snap,kick,brake,wave}
}
dragons[9012916]=function(c){
 const {p,l,d,h,f,m,fold,wind,go,snap,kick,brake,wave}=flight(c,'ROOT',4.65,-1)
 for(let i=1;i<=6;i++)p('DOU_'+i,1.7*wave(i*.41)+2.5*go-2*kick+2*f,2*l+1.5*wind)
 p('MUNE_LOW',-16*wind+11*go-9*h,-11*wind+10*snap)
 p('MUNE_UP',-14*m+12*snap-14*kick,4*l,7*brake)
 p('KUBI_1',-9*d-12*wind+16*snap-18*kick+9*h,12*wind)
 p('KUBI_2',8*fold-15*snap+13*f,-7*l+5*go)
 p('KUBI_3',-4*wave(1)-11*snap+9*kick,-7*go)
 p('KUBI_4',23*snap+14*wind+12*m+7*h)
 for(const [s,n]of [[1,'Left'],[-1,'Right']]){
  const base='UDE_'+n
  p(base+1,-13*wind+9*go,s*(22*d+32*fold-21*brake+23*f),s*(26*wave(0)+35*wind-41*go+21*brake+23*m-27*h)-19*l)
  p(base+2,8*kick,s*(12*d-20*m+25*f),s*(19*wave(.8)-24*fold+28*snap-26*kick))
  p(base+3,10*go,s*(16*d+23*go),s*(17*wave(.73)+20*wind-25*snap+18*kick-19*f)-10*l)
  p(base+4,9*h,s*13*brake,s*(14*wave(1.43)+18*go-22*brake))
 }
 for(const [s,n]of [[1,'Left'],[-1,'Right'],[0,'Center']])for(let i=1;i<4;i++)
 p('SIPPO_'+n+i,7*wave(i*.73+s*.38)+6*fold-10*snap+9*brake+11*f,11*l+s*(7*m+4*wind-6*go))
}
dragons[25862681]=function(c){
 const {p,l,d,h,f,m,fold,wind,go,snap,kick,brake,wave}=flight(c,'kosi',2.83,1)
 for(let i=2;i<=10;i++)if(i!==4)p('asi'+i,3.4*wave(i*.62)-3*d+5*wind-5*snap+5*brake+4*f,4*l+2.8*wave(i*.56+1.3)+3*kick)
 p('kubi1',-11*d-20*wind+20*go-12*kick+15*f,-12*wind+6*go)
 p('kubi2',-11*m+14*snap-13*kick-10*h,9*l)
 p('atama',4*wave(.7)+9*fold-21*snap+9*brake,-8*go)
 p('ago',14*wind+20*snap+9*m)
 p('kami1',10*d+9*wave(1)+12*kick,17*l);p('kami2',8*wave(2)+15*brake,14*l)
 for(const [s,n]of [[1,'l_'],[-1,'r_']]){
  p(n+'wing',4*wave(1),s*(23*wave(0)+24*d-27*wind+35*go-22*brake+35*f),s*(12*wave(.5)+16*m-15*kick-23*h)-13*l)
  p(n+'jyouwan',-24*wind+33*go+16*m-12*h,s*(25*fold-16*snap),s*(26*m+14*wind-21*snap-22*f))
  p(n+'kawan',22*fold-31*snap+17*kick,s*16*m)
  p(n+'tekubi',11*wave(.7)+19*m-16*go,s*14*brake)
  for(let i=1;i<4;i++)p(n+'o'+(i===1?'':i),8*wave(i+.4*s)+9*brake-8*kick,9*l+s*(6*m+4*go))
 }
}
dragons[2403771]=function(c){
 const {p,l,d,h,f,m,fold,wind,go,snap,kick,brake,wave}=flight(c,'Koshi',3.8,-.73)
 p('Hara',-16*wind+17*go-12*kick+12*f,-21*fold+19*go)
 p('Mune_1',-11*m+13*snap-14*kick-13*h,14*wind-14*snap,9*brake-9*m)
 p('Kubi_1',-11*d+12*wind-18*snap+11*kick,9*l+11*fold)
 p('Atama1',3*wave(.3)-7*wind+11*brake+14*f,-9*go)
 for(const [s,n]of [[1,'Left'],[-1,'Right']]){
  const thrust=s>0?snap:-.47*go
  p('Ude'+n+1,-21*wind+37*thrust+12*kick,s*(18*fold-22*thrust),s*(23*m-15*d+18*wind-17*f))
  p('Ude'+n+2,27*wind-36*thrust+23*kick,s*13*thrust)
  p('Ude'+n+3,-12*wind+19*thrust,s*(11*m+16*brake),s*15*kick)
  p('Ashi'+n+1,-19*d-15*wind+s*13*go+17*h,0,s*(10*brake+14*m))
  p('Ashi'+n+2,17*d+19*fold-23*snap+19*brake,7*l)
  p('Ashi'+n+3,-12*d+14*go+12*f)
 }
 for(let i=1;i<=4;i++)p('Sippo'+i,5*wave(i*.68)-6*wind+9*go-7*brake+6*f,9*l-7*kick)
}
dragons[73580471]=function(c){
 const {p,v,l,a,d,h,f,m,wave,fold,snap,kick,brake}=flight(c,'m14_BlackRD',3.55,.47)
 p('Lumbar1',-8*m-7*h+6*kick,4*l,7*h)
 p('UpperBody',-8*d-9*m+6*snap,5*l)
 p('Neck1',-4*d+7*m+8*h,-9*l)
 p('Head',6*m-5*snap-8*h,-5*l)
 p('Jaw',11*m+6*snap)
 p('petal_B',-13*m+6*fold+9*h);p('petal_F',16*m-8*kick)
 for(const [s,n] of [[1,'L'],[-1,'R']]){
  p('Wing'+n+'1',5*wave(0),s*(11*d+9*fold),s*(9*wave(.2)+14*m-12*h)-11*l)
  p('Wing'+n+'2',0,s*8*d,s*(7*wave(1)+11*m-7*kick))
  p(n+'Thigh',-11*d+8*brake+9*h,0,s*8*m)
  for(let j=1;j<=3;j++)for(const z of ['F','B'])p('Vine'+z+'_'+n+j,5*wave(j*.56+s*.4)+5*kick,6*l+s*(6*m-4*fold))
 }
 for(let i=1;i<=5;i++)p('Tail'+i,4*wave(i*.7)-5*snap+5*brake,6*l+4*kick)
}

dragons[61257789]=function(c){
 const {p,v,l,d,a,b,h,f,m,w,go,fold,wind,snap,kick,brake,wave,r,depart}=flight(c,'world_root',4.26,1)
 const dive=w(.397,.536,.58,.77),rise=w(.62,.72,.8,.986)
 v[1]+=.12*fold-.018*dive+.06*rise+.22*r-.064*depart
 v[2]+=.128*dive-.12*r
 p('waist_shita',-6*d-10*a+13*go-6*brake,11*l+9*wind,13*m-19*r)
 p('waist_ue',-14*wind+15*dive-9*rise,-12*fold+10*snap,-8*l+11*depart)
 p('chest',-11*m+8*wind+4*snap-18*kick-11*h+18*f,9*wind-11*dive,12*r)
 for(const [s,n] of [[1,'L_'],[-1,'R_']]){
  p(n+'hip01',-23*d-15*wind+s*17*go+14*brake+14*r,9*l,s*(14*fold+12*m-16*f))
  p(n+'nee',21*d+18*wind-19*dive+11*kick+14*r)
  p(n+'ankle',-12*d-7*wave(.8)+21*go-13*rise)
  p(n+'shoulder',-14*d-21*wind+21*snap+26*m-17*kick,s*(24*fold-12*go),s*(18*wind+22*m-18*f))
  p(n+'elbow',26*fold-22*dive+11*brake,s*(14*m+13*r))
  p(n+'hand',9*wave(.4)+16*wind-19*go,0,s*19*m)
  p(n+'wing01',9*fold-13*dive,s*(27*d+34*wind+19*dive-26*rise+18*r),s*(21*wave(0)+19*fold-34*dive+22*rise+26*m-18*h-29*f)-17*l)
  p(n+'wing02',-11*brake,s*(18*d+24*dive-21*m+28*f),s*(16*wave(.59)-17*wind+19*snap-18*brake)-9*l)
  p(n+'wing03',13*kick,s*(11*d+19*go),s*(10*wave(1.15)+13*wind-15*rise))
 }
 for(let i=1;i<=7;i++){
  p('tail0'+i,4*wave(i*.58)-3*d+5*wind-6*dive+6*rise+4*f,6*l+2.5*wave(i*.64+1)+3*go+2*r)
  if(i<7)p('neck0'+i,-1.8*d-4.3*wind+1.1*dive-3.8*kick-2*m+3*h+3*f,-1.4*l+2*fold-1.7*snap)
 }
 p('neck08',4*b+7*wind-19*snap+14*kick-12*m,9*l)
}
dragons[77336644]=function(c){
 const {p,v,l,d,a,h,f,m,w,fold,wind,go,snap,kick,brake,wave}=flight(c,'world_root',3.28,-.74)
 const slam=w(.475,.606,.694,.81),shake=w(.611,.681,.71,.798)
 v[1]+=.034*fold-.071*wind+.089*slam-.061*shake
 v[2]+=.092*slam-.071*shake
 p('Hips',-7*fold+11*go-7*brake-6*a,9*l,7*h)
 p('Pelvis',12*wind-7*go+13*f,10*wind-15*snap)
 p('Spine',-14*fold+21*go-17*shake-16*m,-17*wind+11*go)
 p('Spine2',8*wind+11*slam-17*kick+19*f-13*h,9*wind-14*snap,10*m)
 for(const [s,n] of [[1,'Left'],[-1,'Reft']]){
  const leg=s>0?'Leg':'Reg'
  p(n+'Up'+leg,-15*d+23*wind+s*18*go-15*kick,6*l,s*(12*wind+17*m-9*f))
  p(n+leg,21*d+16*fold-18*slam+15*brake)
  p(n+'Foot',-6*wave(.95)+19*go-11*kick+17*f)
  p(n+'Arm',-16*d-24*wind+21*go+18*m-15*h,s*(19*fold-22*slam),s*(18*wind+27*m-13*go-18*f))
  p(n+'Forearm',28*fold-23*slam+16*brake,s*18*m)
  p(n+'Hand',19*wind-16*snap+11*shake,s*(9*wave(.5)+15*m))
  for(let j=1;j<=4;j++)p(n+'_wing0'+j,3*wind+4*slam,s*(1/j)*(17*d+25*fold-22*brake-9*slam+24*f),s*(17*wave(.52*j)+19*wind-10*slam+14*brake+13*m-17*h-18*f)/Math.sqrt(j)-9*l/j)
 }
 for(let j=2;j<=6;j++)p('neck0'+j,-2*d-4.6*wind+5*slam-3.8*kick+3*h+3*f,2*l+2*fold-2*snap)
 p('jowl01',10*wind+16*slam+9*m);p('jowl02',8*wind+12*slam)
 for(const j of [1,2,3,4,6,7])p('tail0'+j,4.5*wave(.62*j)+6*fold-6*go+4*brake+5*f,7*l-3*wind+3*slam)
}
dragons[91262474]=function(c){
 const {p,v,l,d,h,f,m,wind,fold,snap,go,kick,brake,wave,depart}=flight(c,'Root',6.14,-1)
 const inAir=c.clip==='Summon'?1-c.enter:0
 const dive=Math.min(1,d*.62+go+.45*inAir)
 v[0]+=.14*inAir
 v[1]+=.28*inAir-.075*go+.04*wave(.34)
 v[2]+=.134*go-.24*inAir
 p('Root',14*dive-8*fold+6*brake,-21*inAir,27*inAir)
 p('Chest',-10*wind+8*go-15*m+18*f,-12*fold+8*snap)
 p('Neck1',-5*d-14*wind+11*snap-8*kick,6*l+6*fold)
 p('Neck2',-17*dive-7*m+12*h,7*wind)
 p('Neck3',5*wave(.75)-6*kick+8*f,-8*go)
 p('Head',-11*dive+7*wind-9*brake,-4*l+14*inAir)
 p('Jaw',9*wind+15*go+7*m)
 for(const [s,n]of [[1,'.L'],[-1,'.R']]){
  p('Wing'+n,7*wave(.8),s*(30*wave(0)+27*dive-24*wind-32*brake+35*inAir+21*f),s*(-16*wave(.1)+12*wind-12*h-21*m)-13*l)
  p('Elbow'+n,0,s*(14*wave(.52)+12*dive+14*depart),s*(8*wave(.42)+8*go))
  p('Fan'+n,0,s*(9*wave(1.02)+7*dive),s*13*brake)
  p('Hook'+n,s*7*wave(1.3),0,s*9*kick)
 }
 for(let i=0;i<12;i++){
  const lag=.012*i,q=c.S(.378+lag,.531+lag,c.x)*(1-c.S(.66+lag,.843+lag,c.x))
  const stream=Math.min(.78,.58*d+.77*q+.33*inAir)
  p('Tail'+i,(i<3?-18*stream:0)+2.4*wave(.53*i)+2*m+2*h,(i>=2?-13*stream:0)+3*l+1.8*wave(.65*i+.6))
 }
}
dragons[25165047]=function(c){
 const {p,v,l,d,a,h,f,m,wind,fold,snap,go,kick,brake,wave,S}=flight(c,'Root',3.33,1)
 const z=c.clip==='Summon'?c.enter:1
 const shell=1-S(.22,.54,z),burst=S(.23,.47,z)*(1-S(.52,.72,z)),reveal=S(.32,.56,z)*(1-S(.75,.99,z))
 const open=Math.max(reveal,m*.78)
 v[0]*=.67;v[2]=v[2]*.63-.31*shell
 v[1]=v[1]*.55+.18*shell+.08*burst-.025*reveal
 p('Root',24*shell-8*burst,15*shell,-17*shell)
 p('Pelvis',-9*a+9*wind-11*go+13*brake+19*f,9*l)
 p('Spine',-14*wind+12*go-11*kick+10*h,-9*wind+8*go)
 p('Chest',-7*open+9*(snap*.83+go*.17)-10*kick-13*h+13*f,7*wind-8*snap)

 p('Neck1',-9*d-16*wind+9*go-14*kick+14*h+6*shell,8*l)
 p('Neck2',-9*wind+13*snap-8*kick+16*shell-8*reveal,6*wind-4*go)
 p('Neck3',-6*open+7*snap-11*kick+7*brake+10*f,4*wave(.8))
 p('Head',4*wave(.6)+8*wind-13*snap+7*open,9*l-7*go)
 p('Jaw',8*wind+18*snap+12*burst+9*m)
 for(const [s,n]of [[1,'.L'],[-1,'.R']]){
  const claw=s<0?1:0
  p('Arm'+n,-17*shell+7*open-14*wind+16*snap-9*h,s*(9*wind-8*snap),s*(13*shell+3*open+9*wind-11*f))
  p('Forearm'+n,-21*shell-(claw?24:17)*open+13*wind-12*snap,s*(-19*shell+1*open+12*go),s*(11*shell+(claw?41:31)*open+17*wind-13*go+9*brake))
  p('Palm'+n,-10*shell+14*open+6*wave(.56),s*(9*open-9*go),s*(12*shell-32*open-10*kick))
  p('Digits'+n,claw?18*open+9*wind:4*open,0,s*6*h)
  p('Thigh'+n,-20*d-17*shell+10*open+14*s*go-11*kick,0,s*(8*wind+13*reveal))
  p('Shin'+n,21*d+16*wind-17*snap+13*reveal+11*brake)
  p('Foot'+n,-9*d+12*go+11*burst+14*f)
  p('Wing'+n,8*wind-7*go,s*(45*shell+24*d+17*wind-26*brake-8*reveal),s*(17*wave(.14)+14*wind-19*go+13*brake+6*reveal-17*h-21*f)-13*l)
  p('WingFan'+n,8*kick,s*(28*shell+16*go-9*m),s*(13*wave(.76)-9*shell-12*wind+14*kick))
  p('Lower'+n,-6*wind,s*(39*shell+11*d+21*go-16*brake),s*(12*wave(.68)+9*wind-12*go-11*open-16*f)-7*l)
  p('LowerFan'+n,5*go,s*(21*shell+12*d),s*(9*wave(1.1)-7*brake-6*reveal))
  p('Tassel'+n,10*wave(1.81)+12*brake-16*d,9*l)
 }
 for(let i=0;i<=10;i++)p('Tail'+i,3*wave(.58*i)-3*d+4*wind-5*snap+4*brake+2*f,4.5*l+2*wave(.58*i+1.2)+3*shell)
}

dragons[30983281]=function(c){
 const {p,v,w,l,d,a,h,f,m,fold,wind,go,snap,kick,brake,wave,depart}=flight(c,'GlobalSRT',4.87,1)
 const line=w(.34,.535,.648,.803),catchWing=w(.621,.745,.84,.96)
 v[1]+=.042*fold+.017*line+.044*brake
 v[2]+=.112*line-.078*fold
 p('GlobalSRT',-24*line,0,7*line)
 p('Lumbar1',7*d-9*wind+6*go-9*kick+12*f,9*l-10*fold)
 p('Lumbar2',4*a+7*snap-8*kick,9*wind-9*line)
 p('UpperBody',-11*m-10*h+7*line,9*fold-8*line,11*depart)
 p('Neck',-6*d-8*wind+5*line+6*h,-8*l)
 p('Neck1',-7*m-6*wind+7*go-8*kick)
 p('Neck2',-4*d+5*snap-6*brake,-8*fold+6*go)
 p('Neck3',-9*line+9*brake)
 p('Neck4',-9*line+6*wind+9*kick)
 p('Head',-9*d-18*line+9*kick+8*wind+9*f,7*l-6*go)
 p('Jaw',6*line+6*m)
 for(const [s,n]of [[1,'L'],[-1,'R']]){
  p(n+'Shoulder',-12*line,s*(14*d+19*go),s*(12*m-9*wind))
  p(n+'Bicep',-13*d+17*fold,s*(27*line+10*wind),s*(-14*line+19*brake-14*f))
  p(n+'Forearm',13*fold-9*line,s*12*m,-s*(19*line+11*d))
  p(n+'Hand',12*line+8*kick,0,-s*10*line)
  p('Wing'+n+'1',-22*line+7*brake,s*(18*d+23*line-16*brake+19*f),s*(14*wave(0)+16*fold-22*line+19*catchWing+18*m-13*h)-14*l)
  p('Wing'+n+'2',-6*go,s*(11*d+23*line-9*catchWing),s*(9*wave(.66)-9*wind+8*kick))
  p('Wing'+n+'3',0,s*(8*line+12*depart),s*(7*wave(1.1)+11*line-9*brake))
  p(n+'Thigh',-18*d+13*wind-17*line+9*kick,8*l,s*(9*m+12*f))
  p(n+'Shin',14*d+17*fold-13*line+12*h)
  p(n+'FootBone1',11*line-6*wave(.7))
 }
 for(let i=1;i<=5;i++)p('Tail'+i,4*wave(.73*i)-6*d-14*line+4*catchWing+3*f,7*l+4*wind-5*go)
}
dragons[87451661]=function(c){
 const {p,v,w,l,d,a,h,f,m,fold,wind,go,snap,kick,brake,wave,depart}=flight(c,'GlobalSRT',3.21,-1)
 const turn=w(.27,.45,.505,.62),swipe=w(.47,.601,.652,.797),follow=w(.58,.7,.735,.903)
 v[0]+=.05*turn-.061*swipe
 v[1]+=.045*fold-.041*wind+.058*swipe
 v[2]+=.068*swipe-.038*turn
 p('GlobalSRT',-16*swipe-12*follow,0,5*turn)
 p('Lumbar1',7*d+6*a-4*swipe-10*kick+12*f,11*turn-17*go)
 p('Lumbar2',5*wind+8*snap-9*kick,12*turn-16*swipe)
 p('UpperBody',-7*m+9*swipe-7*h,13*turn-19*swipe-12*follow,13*swipe-10*turn)
 p('Neck1',-5*d-8*turn-8*swipe+8*h,11*swipe-9*turn)
 p('Neck2',-9*snap+9*brake,9*swipe)
 p('Neck4',6*wind-8*swipe,9*swipe+7*follow-8*turn)
 p('Head',-5*d-14*swipe+8*kick,12*swipe-7*turn+7*l)
 for(const [s,n]of [[1,'L'],[-1,'R']]){
  const reach=s>0?swipe:-.47*swipe
  p(n+'Shoulder',-9*wind+12*reach,-s*19*reach,s*(8*wind+14*m))
  p(n+'Bicep',-11*d+12*fold+11*reach,s*(19*turn-30*reach),s*(23*turn-29*reach-14*follow-16*f))
  p(n+'Forearm',17*wind-15*reach+14*kick,s*(17*turn-16*reach),s*(11*turn-25*reach+9*brake))
  p(n+'Hand',18*reach-14*kick,-s*18*follow,s*(13*m-14*swipe))
  p('Wing'+n+'1',-9*swipe,s*(14*d+23*turn-17*brake+22*f),s*(13*wave(.12)+18*wind-12*swipe+12*brake+16*m-14*h)-14*l-13*reach)
  p('Wing'+n+'2',0,s*(11*d+16*swipe),s*(9*wave(.84)-8*fold+12*follow))
  p('Wing'+n+'3',0,s*13*depart,s*(8*wave(1.3)+7*swipe-11*brake))
  p(n+'Thigh',-12*d+11*wind+s*18*swipe+9*h,8*l,s*(9*m+12*f))
  p(n+'Shin',14*d+12*fold-16*reach+12*kick)
  p(n+'FootBone1',15*swipe-6*wave(.6))
 }
 for(let i=1;i<=5;i++)p('Tail'+i,4*wave(.67*i)-6*d-6*wind-12*swipe+4*brake+4*f,8*l-7*turn+8*swipe+4*follow)
}
dragons[291414]=function(c){
 const {p,v,l,d,a,m,f,h,fold,wind,go,snap,kick,brake,wave,S,depart}=flight(c,'Root',5.9,-.61)
 const arrive=c.clip==='Summon'?1-c.enter:0
 const spread=S(.25,.52,c.enter)*(1-S(.64,.96,c.enter))
 const dive=Math.min(1,.52*d+go+.72*arrive)
 v[1]+=.143*arrive+.09*spread-.04*go+.031*wave(.3)
 v[2]+=.151*go-.38*arrive
 v[0]+=.17*arrive
 p('Root',22*dive-8*fold-16*brake,-20*arrive,39*arrive-21*spread)
 p('Chest',-9*wind+8*snap-12*m-8*h+19*f,-7*l+8*fold)
 p('Head',-31*dive-6*m+4*wave(.22)+8*kick+16*f,6*l-8*go)
 p('Beak',6*wind+9*snap)
 for(const [sign,n]of [[1,'.L'],[-1,'.R']]){
  p('Wing'+n,-28*dive+5*wave(.2),sign*(23*wave(.15)+34*dive+17*wind-25*brake-21*spread+31*f),sign*(14*wave(.5)-14*dive+19*m+12*spread-14*h)-11*l)
  for(let i=0;i<4;i++){
   const q=S(.36+i*.026,.491+i*.028,c.x)*(1-S(.69+i*.019,.84+i*.023,c.x))
   p('Feather'+i+n,3*wave(i*.47),sign*(9*wave(.57+i*.23)+5*i*q+11*depart),sign*((1.5-i)*(4+5*spread+7*m-4*wind)+6*wave(.36*i)-9*kick))
  }
  for(let i=0;i<6;i++){
   const t=i*.021,delay=S(.387+t,.529+t,c.x)*(1-S(.678+t,.837+t,c.x))
   p('Ribbon'+i+n,5*wave(i*.72+.3*sign)+5*d+6*delay-5*kick,sign*(4.5*delay+4*wind)+6*l,sign*(i<3?1:-1)*(4*wave(i*.52)+4*m+5*delay))
  }
 }
 p('Tail0',7*d+12*go-8*brake,8*l)
 p('Tail1',3*wave(1.6)+4*kick,4*l)
 p('Tail2',4*wave(2.1),3*l)
}
dragons[88643579]=function(c){
 const {p,v,l,d,a,m,h,f,wind,fold,go,snap,kick,brake,wave,S,depart}=flight(c,'Root',3.04,-.82)
 const rise=c.clip==='Summon'?1-c.enter:0,bloom=4*rise*(1-rise)
 v[1]+=.13*bloom-.12*rise-.05*m
 p('Hips',7*d+10*go-9*wind-8*m+12*rise,11*wind-7*go,5*l)
 p('Spine',-5*wind+5*go-11*kick+12*f,-9*wind+7*go,-6*h)
 p('Chest',-12*m-10*bloom-6*fold+6*go-8*h,-10*wind+7*go,8*l)
 p('Maw',29*m+9*bloom+6*h+3*wave(.5))
 for(let i=0;i<4;i++)p('Neck'+i,3*wind-4*d-3*go+3*m+5*f+2*wave(.36*i),-4*l+2*wind,2*wave(.5*i))
 p('Head',-8*d-17*snap-10*wind+10*kick+12*m+7*h,-5*l,-6*fold)
 p('Jaw',25*snap+12*wind+13*bloom+11*h)
 for(const z of [-1,1]){
  const n=z>0?'.L':'.R',flap=wave(z*.16)
  p('Wing'+n,-14*go+6*flap,z*(45*rise-19*bloom+26*go+15*d-15*wind-24*m+18*f+12*flap),z*(19*flap+13*m+9*brake-15*h)-13*l)
  p('Fan'+n,0,z*(16*rise+11*go+7*wave(.72)),z*(-9*rise+9*wave(.81)-11*kick))
  p('Arm'+n,15*d+19*wind-32*go+21*kick-18*m+16*f+6*flap,z*(6*wind-10*m),z*(9+17*wind+11*bloom+14*m-7*rise)-6*l)
  p('Forearm'+n,-24*wind-19*rise-14*m-10*kick+8*snap,z*(-12*fold-15*go),z*7*go)
  p('Palm'+n,-13*wind+13*snap-14*m,z*9*snap,z*13*m)
  for(let i=-1;i<=1;i++){
   p('Finger'+i+n,-12*wind-10*m+9*go,i*7*go)
   p('Hook'+i+n,19*wind+16*kick+21*m-8*snap)
  }
  p('Thigh'+n,16*d+16*go-19*wind-17*rise+15*f+z*(7*flap+13*l),0,z*9*wind)
  p('Shin'+n,17*wind+14*rise-8*kick+6*wave(.7))
  p('Foot'+n,-13*wind+11*d+9*brake)
 }
 for(let i=0;i<11;i++){
  const j=.019*i,q=S(.411+j,.59+j,c.x)*(1-S(.674+j,.789+j,c.x))
  p('Tail'+i,3*wave(.4*i)+3*q-2*wind+2*m,4*wave(.43*i+1)+5*l-3*q+2*depart)
 }
}
