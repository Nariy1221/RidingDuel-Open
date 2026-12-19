// SELECT_SUM packs an optional second level in the upper 16 bits.
export function levels(amount){
 const a=amount&65535,b=amount>>>16
 return b&&b!==a?[a,b]:[a]
}
export function validSum(m,indices){
 if(!m.sum)return indices.length>=m.min
 if(indices.length<m.min||indices.length>m.max)return false
 let totals=new Set([0])
 for(const value of [...m.required,...indices.map(i=>m.values[i])]){
  const next=new Set()
  for(const n of totals)for(const v of levels(value))if(n+v<=m.sum)next.add(n+v)
  totals=next
 }
 return totals.has(m.sum)
}
// Find one legal reply without enumerating every equivalent set of materials.
export function sumChoice(m){
 const seen=new Set(),path=[]
 function visit(i,left){
  if(!left&&path.length>=m.min)return [...path]
  if(left<=0||i===m.count||path.length===m.max)return
  const key=[i,left,path.length].join('/')
  if(seen.has(key))return
  seen.add(key)
  path.push(i)
  for(const v of levels(m.values[i])){
   const result=visit(i+1,left-v)
   if(result)return result
  }
  path.pop()
  return visit(i+1,left)
 }
 let start=[m.sum]
 for(const v of m.required)start=[...new Set(start.flatMap(n=>levels(v).map(k=>n-k)))]
 for(const n of start){
  const result=visit(0,n)
  if(result)return result
 }
 throw Error('没有符合等级合计的素材')
}
