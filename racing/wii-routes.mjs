import data from './map-data.mjs'
import {finishRoad} from './route.mjs'

const {packed=[],headroom=[]}=data.courses??{}
const places=[['stadium','体育场'],['pipeline','输送管道'],['city','城市'],['detention','收容所'],['satellite','卫星区'],['mountain','山道'],['tops','顶级区']]
function decode(raw){
 const str=atob(raw),road=[],values=Array(9).fill(0)
 for(let i=0;i<str.length;){
  const row=[]
  for(let j=0;j<9;j++){
   let word=0,bits=0,byte
   do{
    if(i===str.length||bits>28)throw Error('无效的路线数据')
    byte=str.charCodeAt(i++);word|=(byte&127)<<bits;bits+=7
   }while(byte&128)
   values[j]+=(word>>>1)^-(word&1)
   row.push(values[j]/1000)
  }
  road.push(row)
 }
 return road
}
export const layouts=new Map()
export const wiiTracks=packed.map((data,index)=>{
 const slot=index+1,rev=slot>7,number=rev?slot-6:slot
 const [slug,title]=places[number-1],stage='Stage0'+number+(rev?'rev':'')
 const key=slug+(rev?'-rev':''),label=title+(rev?' · 反向':''),width=number===1?156:number===6?270:150
 const road=decode(data.packed)
 const id='wii-'+key,name='Wii · '+label,unit=width/16.75,theme='wii'
 const {marks,length:L}=data,N=road.length,length=L/unit
 const count=Math.round(length/2),step=length/count
 const wrap=s=>((s%L)+L)%L
 function along(m){
  const s=wrap(m*unit)
  let lo=0,hi=N
  while(hi-lo>1){const mid=(lo+hi)>>1;if(road[mid][8]<=s)lo=mid;else hi=mid}
  return lo+(s-road[lo][8])/((hi===N?L:road[hi][8])-road[lo][8])
 }
 function at(m){
  const f=along(m),j=Math.floor(f)%N,a=road[j],b=road[(j+1)%N],t=f-Math.floor(f)
  const val=k=>(a[k]+(b[k]-a[k])*t)/unit
  return {x:val(0),z:val(1),y:val(4),slope:(val(6)-val(2))*unit/(2*data.radius),j}
 }
 const pts=Array.from({length:count},(_,i)=>{const v=at(i*step);return [v.x,-v.z]})
 const zones=marks.map(([j,label],i)=>({from:road[j][8]/L,to:i===marks.length-1?1:road[marks[i+1][0]][8]/L,id:key+'-'+i,label}))
 const route=finishRoad({id,name,theme,zones},pts,step)
 function clearance(m,field=false){
  const values=headroom[index][field?1:0],n=values.length,t=wrap(m*unit)/L*n
  const j=Math.floor(t),k=t-j
  return ((1-k)*values[j%n]+k*values[(j+1)%n])*.01
 }
 layouts.set(id,{at,number,stage,slot,rev,unit,length,road,marks,clearance})
 return {id,name,theme,route}
})
