const pace=[[0,0],[1.78,.84],[2.74,1.46],[3.05,1.78],[3.55,2.08],[4.97,3.15],[5.16,3.29],[6.37,4.12],[6.94,4.33],[7.88,4.68],[8.47,4.90],[10.78,5.76],[12.66,6.46],[15,8.80]]

function map(v,k){
 for(let i=1;i<pace.length;i++){
  const a=pace[i-1],b=pace[i]
  if(v<=b[k])return a[1-k]+(b[1-k]-a[1-k])*Math.max(0,(v-a[k])/(b[k]-a[k]))
 }
 return pace.at(-1)[1-k]
}
// Stretch only the fully formed pillar. Keep the same map for the
// simulation, voice/entry scheduling and sound cue offsets.
const hold=.46,begin=7.29,end=7.87
const original=(r,anime)=>anime?map(r,0):r/2.7
export function elapsed(r,anime){
 return original(r,anime)+hold*Math.max(0,Math.min(1,(r-begin)/(end-begin)))
}
export function frame20(s,anime){
 const start=original(begin,anime),stop=original(end,anime)+hold
 if(s>=start&&s<stop)return begin+(s-start)*(end-begin)/(stop-start)
 const t=s>=stop?s-hold:s
 return anime?map(t,1):t*2.7
}

// The cut follows the same full-width cue on both clocks. Hold in wall
// seconds so changes to either buildup cannot steal the impact frame.
export const fullPillar=7.32
export function pillarCut(lead,anime){
 return lead+elapsed(fullPillar,anime)+.15
}

// The end of the camera move is not the end of the shot. Both inserts
// retain ownership through full beam width and the same wall-clock hold.
export function insertView(choice,time,age,cutAt){
 if(age>=cutAt)return 'ride'
 if(choice==='close'&&time>=2.74)return 'close'
 if(choice==='blue'&&age>=.49)return 'blue'
 return 'ride'
}
