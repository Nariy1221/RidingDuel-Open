const zones={1:'卡组',2:'手牌',4:'怪兽区',8:'后场',16:'墓地',32:'除外区',64:'额外卡组'}
export const lane=i=>['最左','左侧','中央','右侧','最右'][i]||''
export const origin=r=>(r.enemy?'对方':'我方')+(zones[r.zone]||'场上')
export function source(r,rows){
 const same=rows.some(x=>x!==r&&!!x.enemy===!!r.enemy&&x.zone===r.zone&&x.code===r.code&&x.slot!==r.slot)
 return origin(r)+(same&&[4,8].includes(r.zone)?' · '+lane(r.slot):'')
}
// The engine also supplies complete labels for placement and hidden targets.
export function actionLabel(r){
 return r.label.replace(/(怪兽区|后场|魔陷区) ([1-5])(?= |$)/g,(_,area,n)=>area+' · '+lane(n-1))
}
