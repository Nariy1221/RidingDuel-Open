export const deck=[
 ['废品同调士',1300,500,3,'#ffad57','调整。通常召唤时，可从墓地拉回高速战士守备。'],
 ['高速战士',900,400,2,'#62e5ff','通常召唤的当回合攻击力翻倍。'],
 ['废品战士',2300,1300,5,'#ffedba','同调 · 废品同调士＋高速战士。'],
 ['星尘龙',2500,2000,8,'#a6fcff','同调 · 3 星调整＋5 星怪兽。'],
 ['红莲魔龙',3000,2000,8,'#ff8969','同调 · 橙队的 8 星王牌。'],
 ['棱镜守卫',1700,2000,4,'#8ff2ca','通常召唤。守备表示时可抵挡低攻怪兽。'],
 ['焰翼先锋',2000,1600,5,'#ffa968','我方空场且对方有怪兽时可特殊召唤，否则解放己方首只怪兽通常召唤。'],
 ['高速魔法 · 超频',0,0,0,'#54efbc','至少 2 SPC。己方首只攻击怪兽本回合 +700，不扣 SPC。'],
 ['折光屏障',0,0,0,'#ff83cf','盖放。受到攻击时自动翻开，抵消一次攻击。'],
 ['深潜检索',0,0,0,'#f6c978','普通魔法。发动时自己先受 2000 伤害，存活后抽 2 张。']
]
export const attackAt=(s,p,i)=>deck[s.fields[p][i]][1]+s.buffs[p][i]
export function standby(sp,turn){return sp.map(v=>Math.min(12,v+(turn>1?1:0)))}
export function damage(s,p,n){
 s.lp[p]=Math.max(0,s.lp[p]-n)
 if(s.world===1)s.sp[p]=Math.max(0,s.sp[p]-Math.floor(n/1000))
}
export function battle(a,b,def){
 const diff=a-b
 return {killTarget:diff>0||!def&&diff===0,killSelf:!def&&diff<=0,loss:def&&diff>0?0:Math.abs(diff),self:diff<0}
}
export {firstBend,raceStep} from '../racing/race.mjs'
