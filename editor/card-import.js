import {mountCardSource} from './card-source.js'

export function cardImport({$,pool,modeled,images,name,source:serverSource,deck,refresh,single,focus,finished}){
 const dialog=$('artBox'),bar=$('artProgress'),result=$('artResult'),picker=$('artFiles')
 const options=[...dialog.querySelectorAll('input[type=radio]')]
 const start=$('artOpen'),retry=$('artRetry'),stop=$('artStop'),failures=$('artFailures')
 const allowed=new Set(pool),later=$('artLater'),file=$('singleFile')
 let running=false,stopped=false,failed=[],requested=[]
 let source,sourceLabel
 const selected=()=>options.find(input=>input.checked).value
 function missing(scope){
  const ids=scope==='deck'?new Set(deck()):scope==='model'?modeled:pool
  return [...ids].filter(id=>allowed.has(id)&&!images[id]?.length)
 }
 function counts(){
  $('sourceTop').disabled=$('pictureConfig').disabled=running
  if(!running){
   $('pictureMode').textContent=sourceLabel
   $('artHelp').textContent=source?'按卡号下载并缓存到本地，每张不超过 5 MB。':'选择包含卡号命名图片的文件夹，例如 44508094.jpg。支持 JPG、PNG、WebP，每张不超过 5 MB。'
  }
  for(const input of options){
   input.disabled=running
   input.nextElementSibling.textContent='缺 '+missing(input.value).length+' 张'
  }
  const count=missing(selected()).length
  start.disabled=running||!count
  start.textContent=running?'正在补图…':count?(source?'补齐 '+count+' 张':'选择卡图文件夹'):'已补齐'
  retry.hidden=running||!failed.length
  stop.hidden=!running
  $('localArt').hidden=!source
  $('localArt').disabled=running
  $('localBatch').hidden=!source||running||!count
  single.disabled=running
 }
 function reset(){
  failed=[]
  failures.hidden=bar.hidden=true
  result.textContent=''
  counts()
 }
 options[1].parentElement.hidden=!modeled.size
 for(const input of options)input.onchange=reset
 mountCardSource($('pictureConfig'),serverSource,(value,label)=>{
  source=value
  sourceLabel=label
  $('sourceTop').dataset.online=String(!!value)
  $('sourceTop').title=label
  if(!running)counts()
 })
 $('sourceTop').onclick=()=>$('pictureConfig').click()
 $('getArt').onclick=()=>{
  if(!running&&!failed.length)reset()
  else counts()
  dialog.showModal()
 }
 $('artClose').onclick=later.onclick=()=>dialog.close()
 dialog.onclose=()=>later.hidden=true
 // Offer help once per browser origin. Opening the dialog never starts a transfer.
 const welcome='riding.deck.artPrompt.v1'
 if(missing('pool').length){
  let seen=true
  try{seen=!!localStorage.getItem(welcome);localStorage.setItem(welcome,'1')}catch{}
  if(!seen){
   options.find(input=>missing(input.value).length).checked=true
   later.hidden=false
   $('getArt').click()
  }
 }
 stop.onclick=()=>{stopped=true;stop.disabled=true}
 function request(action,id,body,headers={}){
  return fetch('/api/card-art/'+action+'/'+id,{method:'POST',headers:{'X-Card-Import':'1',...headers},body,signal:AbortSignal.timeout(25000)})
 }
 async function save(id,files,origin){
  let blob
  if(files)blob=files.get(id)
  else{
   const res=await request('source',id,undefined,typeof origin==='string'?{'X-Card-Source':origin}:{})
   if(res.status===409)return (await request('save',id)).json()
   if(!res.ok){
    const status=res.headers.get('X-Image-Status')
    const message={403:'图源地址不可用或被拒绝',404:'没有配置图源，请刷新组卡页',413:'超过 5 MB',415:'图源返回的内容不是支持的图片',429:'正在补图，请稍后重试',504:'图源响应超过 15 秒'}
    const error=new Error(status?'图源返回 HTTP '+status:message[res.status]||'本机服务无法连接图源')
    error.unreadable=!status&&[403,404,502,504].includes(res.status)
    throw error
   }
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
  later.hidden=true
  running=true;stopped=false;stop.disabled=false
  failed=[]
  failures.hidden=true;failures.replaceChildren()
  bar.max=ids.length;bar.value=0;bar.hidden=false
  counts()
  const batchSource=source
  let done=0
  const report=()=>result.textContent=(stopped?'已停止':done===ids.length?'完成':'进度')+' '+done+' / '+ids.length+'　已补 '+(done-failed.length)+'　失败 '+failed.length
  report()
  for(const id of ids){
   if(stopped)break
   try{
    images[id]=await save(id,files,batchSource)
    refresh(id)
   }catch(e){
    failed.push(id)
    const line=document.createElement('div')
    line.dataset.id=id
    line.textContent=name(id)+' · '+id+'　'+e.message
    failures.append(line)
    failures.hidden=false
    if(e.unreadable){
     stopped=true
     line.textContent+='。已停止批量请求，剩余卡片仍可从文件夹导入。'
    }
   }
   bar.value=++done
   report()
   if(done%30===0)await new Promise(resolve=>setTimeout(resolve,0))
  }
  running=false
  counts();report();finished()
  if(!dialog.open)$('toast').textContent='补图'+result.textContent
 }
 let target
 async function one(id,files){
  if(running||!allowed.has(id)||images[id]?.length)return
  running=true
  counts()
  single.textContent='正在补图…'
  $('toast').textContent=''
  try{
   images[id]=await save(id,files,source)
   failed=failed.filter(item=>item!==id)
   failures.querySelector('[data-id="'+id+'"]')?.remove()
   if(failures.hidden===false)result.textContent='剩余失败 '+failed.length+' 张'
   refresh(id)
   $('toast').textContent='已补齐「'+name(id)+'」'
  }catch(e){$('toast').textContent=name(id)+' · '+id+' · '+e.message+(e.unreadable?'。可从本地选择图片。':'')}
  finally{
   running=false
   single.disabled=false
   single.textContent='补这张卡图'
   counts();finished()
  }
 }
 single.onclick=()=>source?one(focus()):chooseFile()
 $('localArt').onclick=chooseFile
 function chooseFile(){
  target=focus()
  file.value=''
  file.click()
 }
 file.onchange=()=>{
  const input=file.files[0]
  if(!input)return
  const num=/^(\d+)\./.exec(input.name)
  if(num&&Number(num[1])!==target){
   $('toast').textContent='文件卡号与「'+name(target)+'」不符，请重新选择'
   return
  }
  one(target,new Map([[target,input]]))
 }
 function begin(ids,local=false){
  if(running)return
  if(source&&!local)return run(ids)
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
 $('localBatch').onclick=()=>begin(missing(selected()),true)
 start.onclick=()=>begin(missing(selected()))
 retry.onclick=()=>begin([...failed])
}
