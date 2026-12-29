import {category} from '../editor/deck-format.mjs'
let sources
export function setCardSources(index){sources=index}
const ready=new Map()
const pending=new Map()
export async function loadCards(ids=[]){
 const keys=new Set(['back','76103675','60800381','63977008',...ids.map(String)])

 await Promise.all(Object.entries(sources??CARD_SOURCES).map(async ([key,urls])=>{
  if(!keys.has(key))return
  await fetchPrint(key)
 }))
}
function fetchPrint(key){
 if(!pending.has(key))pending.set(key,(async()=>{
  const urls=(sources??CARD_SOURCES)[key]
  for(const url of urls){
   const im=new Image()
   im.src=url
   try{
    let timer
    try{
     await Promise.race([im.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>{im.removeAttribute('src');reject(Error('图片超时'))},4000)})])
    }finally{clearTimeout(timer)}
    if(im.naturalWidth<32||im.naturalHeight<=im.naturalWidth)continue
    ready.set(key,im)
    break
   }catch{ /* A missing or damaged image must not block the room. */ }
  }
 })())
 return pending.get(key)
}
function paintPrint(canvas,im,key){
 const g=canvas.getContext('2d')
 // The fallback frame draws in 160 x 232 coordinates. Replace it in device pixels.
 g.resetTransform()
 g.clearRect(0,0,canvas.width,canvas.height)
 g.imageSmoothingQuality='high'
 g.drawImage(im,0,0,canvas.width,canvas.height)
 canvas.dataset.print=key
 canvas.dispatchEvent(new Event('printready'))
}
// WebGL can upload the decoded image directly. DOM previews need a separate node.
export function decodedPrint(code){
 return ready.get(code?String(code):'back')
}
export function printedCard(code){
 const im=ready.get(code?String(code):'back')
 if(!im)return null
 // Each DOM location needs its own canvas. Reuse decoded source pixels.
 const canvas=document.createElement('canvas')
 canvas.width=300;canvas.height=420
 paintPrint(canvas,im,code?String(code):'back')
 return canvas
}
// Keep missing prints identifiable without borrowing another monster's illustration.
export function frameFallback(icon,d){
 if(d.type&4)return icon
 const spell=!!(d.type&2),normal=!!(d.type&16),synchro=!!(d.type&8192)
 const ref=ready.get(spell?'76103675':synchro?'60800381':'63977008')
 if(!ref||ref.naturalWidth!==160||ref.naturalHeight!==232)return icon
 const canvas=document.createElement('canvas')
 canvas.width=300;canvas.height=420;canvas.dataset.print='fallback'
 const g=canvas.getContext('2d')
 g.scale(300/160,420/232)
 // Take only the side margins of the disc texture. Rebuild all variable text.
 g.drawImage(ref,0,0,10,232,0,0,10,232)
 g.drawImage(ref,150,0,10,232,150,0,10,232)
 g.drawImage(ref,10,0,2,232,10,0,140,232)
 if(normal){
  g.fillStyle='#ffe56266';g.fillRect(5,5,150,222)
 }
 const ink=spell?'#f5fff5':'#1e1612'
 g.strokeStyle='#24180d88';g.lineWidth=.75;g.strokeRect(12,11,136,20)
 g.fillStyle=ink;g.font='bold 10px Microsoft YaHei';g.fillText(d.name,16,24.5,128)
 if(spell){
  g.font='bold 7px Microsoft YaHei';g.textAlign='right'
  g.fillText(d.type&0x80000?'【场地魔法】':'【'+(category(d)||'魔法卡')+'】',144,42)
 }else{
  for(let j=0;j<d.level;j++)g.drawImage(ref,130,33,11,12,130-j*11,33,11,12)
 }
 g.fillStyle='#272131';g.fillRect(19,47,122,123)
 g.fillStyle='#908a88';g.fillRect(20,48,120,121)
 g.drawImage(icon,17,61,266,248,22,50,116,117)
 g.fillStyle=normal?'#f5e6bb':spell?'#cee8d9':synchro?'#f1f1ed':'#e5cfaf'
 g.fillRect(13,176,134,45);g.strokeStyle='#724329';g.strokeRect(13,176,134,45)
 g.fillStyle='#281b13';g.textAlign='left';g.font='bold 7px Microsoft YaHei'
 const type=spell?'魔法':synchro?'同调':d.type&4096?'调整':normal?'通常怪兽':'效果怪兽'
 g.fillText('【'+type+'】',15,185)
 g.font='6.5px Microsoft YaHei'
 const lines=(d.desc||'').match(/.{1,19}/gu)||[]
 lines.slice(0,spell?4:3).forEach((line,i)=>g.fillText(line,16,194+i*7,127))
 if(!spell){
  g.fillRect(16,210,128,.5)
  g.textAlign='right';g.font='bold 7px Arial'
  g.fillText('ATK / '+d.attack+'    DEF / '+d.defense,143,218)
 }
 return canvas
}

export function fillLater(code,canvas){
 const key=String(code)
 if((sources??CARD_SOURCES)[key])fetchPrint(key).then(()=>{
  const im=ready.get(key)
  if(im)paintPrint(canvas,im,key)
 })
 return canvas
}
