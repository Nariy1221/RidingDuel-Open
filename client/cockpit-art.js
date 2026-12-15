const deck=[
 ['辉光隼',1800,'#41e7ff','机翼展开，进入攻击表示。'],
 ['赤焰狼',1600,'#ff6346','进入攻击表示。'],
 ['极昼鲸',2100,'#aa96ff','进入攻击表示。'],
 ['磁轨加速',0,'#55ffaf','高速魔法 · 消耗 2 SPC，使首只怪兽本回合攻击力增加 600。'],
 ['折光屏障',0,'#ff7eda','陷阱 · 盖放后自动抵消一次对方攻击。'],
 ['暮色鸦',1400,'#ffa74f','进入攻击表示。']]
function art(id){
 const el=document.createElement('canvas');el.width=300;el.height=420
 const c=el.getContext('2d'),[name,atk,col]=deck[Math.abs(id)]
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function line(pts,color){c.fillStyle=color;c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fill()}
 rect(0,0,300,420,id<0?'#71cffa':col);rect(7,7,286,406,'#0b1122')
 if(id<0){for(let i=0;i<14;i++){c.strokeStyle=i%3?'#3780ab':'#7dcdff';c.strokeRect(21+i*9,22+i*13,258-i*18,376-i*26)}line([150,97,234,210,150,323,66,210],'#4ea7d8');line([150,117,210,210,150,303,90,210],'#0d203b');return el}
 const grad=c.createLinearGradient(0,55,200,316);grad.addColorStop(0,col);grad.addColorStop(.6,'#1e2857');grad.addColorStop(1,col)
 rect(16,60,268,250,grad)
 c.save();c.beginPath();c.rect(16,60,268,250);c.clip()
 for(let i=0;i<24;i++)line([150,185,i*43-400,60,i*43-390,60],'#ffffff55')
 c.translate(150,185);c.rotate(id===3?-.55:0)
 for(let k of [-1,1]){
 c.save();c.scale(k,1)
 const shapes=[
 [0,43,42,-56,142,-115,98,-31,128,-50,80,18,101,9,37,61,22,108],
 [0,95,86,22,68,-17,95,-109,29,-59,0,-72],
 [0,109,80,13,140,-14,55,-28,27,-60,56,-110,0,-78],
 [0,103,80,-25,30,-9,62,-107,0,-63],
 [0,102,79,25,93,-70,0,-101],
 [0,93,35,22,134,-16,87,-29,123,-77,27,-54,0,-109]]
 line(shapes[id],'#0b1230');line([0,-40,58,-60,38,-14,77,-30,22,25,0,69],col)
 line([0,60,11,-12,54,-23,18,19],'#efffff')
 line([0,47,16,-28,0,-56],'#131935');c.restore()
 }
 c.restore()
 c.fillStyle='white';c.font='bold 31px sans-serif';c.fillText(name,18,43)
 c.fillStyle=col;c.font='bold 21px sans-serif';c.fillText(atk?'机兽　 /　攻击':id===3?'高速魔法':'陷阱',18,345)
 c.font='bold 37px Arial';c.fillText(atk?'ATK  '+atk:id===3?'SP   −2':'GUARD',18,395)
 return el
}
export {art,deck}
