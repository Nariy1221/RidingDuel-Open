const places=[['stadium','体育场'],['pipeline','输送管道'],['city','城市'],['detention','收容所'],['satellite','卫星区'],['mountain','山道'],['tops','顶级区']]
export function wiiIdentity(index){
 const slot=index+1,rev=slot>7,number=rev?slot-6:slot
 const [slug,title]=places[number-1]
 const key=slug+(rev?'-rev':'')
 return {slot,rev,number,key,id:'wii-'+key,name:'Wii · '+title+(rev?' · 反向':'')}
}

export function courseCover(id){
 const i=places.findIndex(([slug])=>id==='wii-'+slug||id==='wii-'+slug+'-rev')
 if(i>=0)return 'Stage0'+(i+1)+(id.endsWith('-rev')?'rev':'')
 return ({'wrgp-circuit':'GrandPrix','earthbound-condor':'Condor'})[id]||id
}
