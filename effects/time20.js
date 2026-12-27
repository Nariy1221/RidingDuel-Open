const pace=[[0,0],[1.78,.84],[2.74,1.46],[3.05,1.78],[3.55,2.08],[4.97,3.15],[5.16,3.29],[6.37,4.12],[6.94,4.33],[7.88,4.68],[8.47,4.90],[10.78,5.76],[12.66,6.46],[15,8.80]]

function map(v,k){
 for(let i=1;i<pace.length;i++){
  const a=pace[i-1],b=pace[i]
  if(v<=b[k])return a[1-k]+(b[1-k]-a[1-k])*Math.max(0,(v-a[k])/(b[k]-a[k]))
 }
 return pace.at(-1)[1-k]
}
export const elapsed=(r,anime)=>anime?map(r,0):r/2.7
export const frame20=(s,anime)=>anime?map(s,1):s*2.7
