export function cardImport({$,pool,modeled,images,name,source,deck,refresh}){
 const dialog=$('artBox'),bar=$('artProgress'),result=$('artResult'),picker=$('artFiles')
 const options=[...dialog.querySelectorAll('input[type=radio]')]
 const start=$('artOpen'),retry=$('artRetry'),stop=$('artStop'),failures=$('artFailures')
 const allowed=new Set(pool)
 let running=false,stopped=false,failed=[],requested=[]
 const selected=()=>options.find(input=>input.checked).value
 function missing(scope){
  const ids=scope==='deck'?new Set(deck()):scope==='model'?modeled:pool
  return [...ids].filter(id=>allowed.has(id)&&!images[id]?.length)
 }
 function counts(){
  for(const input of options){
   input.disabled=running
   input.nextElementSibling.textContent='缺 '+missing(input.value).length+' 张'
  }
  const count=missing(selected()).length
  start.disabled=running||!count
  start.textContent=running?'正在补图…':count?(source?'补齐 '+count+' 张':'选择卡图文件夹'):'已补齐'
  retry.hidden=running||!failed.length
  stop.hidden=!running
 }
 function reset(){
  failed=[]
  failures.hidden=bar.hidden=true
  result.textContent=''
  counts()
 }
 options[1].parentElement.hidden=!modeled.size
 for(const input of options)input.onchange=reset
 $('artHelp').textContent=source?'使用本机配置的图源，完成后自动更新卡图。':'选择包含卡号命名图片的文件夹，例如 44508094.jpg。支持 JPG、PNG、WebP，每张不超过 5 MB。'
 $('getArt').onclick=()=>{
  if(!running&&!failed.length)reset()
  else counts()
  dialog.showModal()
 }
 $('artClose').onclick=()=>dialog.close()
 stop.onclick=()=>{stopped=true;stop.disabled=true}
 function request(action,id,body){
  return fetch('/api/card-art/'+action+'/'+id,{method:'POST',headers:{'X-Card-Import':'1'},body,signal:AbortSignal.timeout(25000)})
 }
 async function save(id,files){
  let blob
  if(files)blob=files.get(id)
  else{
   const res=await request('source',id)
   if(res.status===409)return (await request('save',id)).json()
   if(!res.ok)throw Error('图源暂不可用')
   blob=await res.blob()
  }
  if(!blob)throw Error('未找到文件')
  if(blob.size>5*1024*1024)throw Error('超过 5 MB')
  const image=await createImageBitmap(blob).catch(()=>{throw Error('图片无法解码')})
  const valid=image.width>=32&&image.height>image.width
  image.close()
  if(!valid)throw Error('需要竖版卡图')
  const res=await request('save',id,blob)
  if(!res.ok)throw Error(res.status===409?'已存在同号文件':'保存失败')
  return res.json()
 }
 async function run(ids,files){
  if(running||!ids.length)return
  running=true;stopped=false;stop.disabled=false
  failed=[]
  failures.hidden=true;failures.replaceChildren()
  bar.max=ids.length;bar.value=0;bar.hidden=false
  counts()
  let done=0
  const report=()=>result.textContent=(stopped?'已停止':done===ids.length?'完成':'进度')+' '+done+' / '+ids.length+'　已补 '+(done-failed.length)+'　失败 '+failed.length
  report()
  for(const id of ids){
   if(stopped)break
   try{
    images[id]=await save(id,files)
    refresh(id)
   }catch(e){
    failed.push(id)
    const line=document.createElement('div')
    line.textContent=name(id)+' · '+id+'　'+e.message
    failures.append(line)
    failures.hidden=false
   }
   bar.value=++done
   report()
   if(done%30===0)await new Promise(resolve=>setTimeout(resolve,0))
  }
  running=false
  counts();report()
  if(!dialog.open)$('toast').textContent='补图'+result.textContent
 }
 function begin(ids){
  if(running)return
  if(source)return run(ids)
  requested=ids
  picker.value=''
  picker.click()
 }
 picker.onchange=()=>{
  const files=new Map()
  for(const file of picker.files){
   const match=/^(\d+)\.(?:jpe?g|png|webp)$/i.exec(file.name)
   if(match)files.set(+match[1],file)
  }
  run(requested,files)
 }
 start.onclick=()=>begin(missing(selected()))
 retry.onclick=()=>begin([...failed])
}
