const key='riding.card.source.v1'

export function validateTemplate(value){
 const text=value.trim()
 if(!text.includes('{id}'))throw Error('请在卡号的位置填入 {id}')
 let url
 try{url=new URL(text)}catch{throw Error('请填写完整的网址')}
 if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)))
  throw Error('请使用 HTTPS 地址，本机测试可用 HTTP')
 if(url.username||url.password||text.includes('#')||/[{}]/.test(url.host)||!/^https?:\/\/[^/{}?]+[/?]/i.test(text))
  throw Error('请把 {id} 放在路径或查询参数里，去掉账号、密码和 # 片段')
 if(/[{}\s\\]/.test(text.replaceAll('{id}','')))throw Error('请检查空格、斜线和占位符')
 return text
}

// Keep user-defined network requests in the browser. The local server only receives image bytes.
export async function fetchCardImage(template,id){
 const limit=5*1024*1024
 const url=template.replaceAll('{id}',String(id))
 const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(15000)})
  .catch(e=>{
   if(e.name==='TimeoutError')throw Error('图源响应超过 15 秒')
   if(globalThis.navigator?.onLine===false)throw Error('当前网络已断开')
   const err=new Error('浏览器无法读取图源 '+new URL(url).hostname+'，可能缺少跨域许可、发生跳转或连接失败',{cause:e})
   err.unreadable=true
   throw err
  })
 if(!res.ok||!res.body||Number(res.headers.get('Content-Length'))>limit){
  await res.body?.cancel()
  throw Error(!res.ok?'图源返回 HTTP '+res.status:res.body?'超过 5 MB':'没有图片内容')
 }
 const chunks=[]
 let size=0
 const reader=res.body.getReader()
 for(;;){
  const {done,value}=await reader.read()
  if(done)break
  if((size+=value.byteLength)>limit){
   await reader.cancel()
   throw Error('超过 5 MB')
  }
  chunks.push(value)
 }
 return new Blob(chunks,{type:res.headers.get('Content-Type')||''})
}

export function mountCardSource(button,serverSource,changed){
 const dialog=document.createElement('dialog')
 dialog.id='cardSourceDialog'
 dialog.setAttribute('aria-labelledby','cardSourceTitle')
 dialog.innerHTML=`<style>
 #cardSourceDialog{color-scheme:dark;box-sizing:border-box;position:fixed;inset:0;width:min(460px,94vw);max-height:92dvh;margin:auto;padding:22px;border-radius:12px;border:1px solid #395669;background:linear-gradient(145deg,#12283b,#091827);color:#eef7ff;text-align:left;font:14px/1.55 "Microsoft YaHei",sans-serif;box-shadow:0 20px 72px #0006}
 #cardSourceDialog::backdrop{background:#020915b8}
 #cardSourceDialog h2{font-size:18px;letter-spacing:1px;margin:0 0 14px;color:#eef7ff}
 #cardSourceDialog label{display:block;margin:14px 0 6px}
 #cardSourceDialog p{margin:6px 0;overflow-wrap:anywhere;color:#abc4d7;font-size:13px}
 #cardSourceDialog code{color:#84efe1}
 #cardSourceDialog input{display:block;box-sizing:border-box;margin:0;width:100%;height:40px;border:1px solid #486982;border-radius:6px;padding:0 10px;background:#061524;color:#e4f7ff;font:14px/1.4 monospace}
 #cardSourceDialog :focus-visible{outline:2px solid #78e7de;outline-offset:2px}
 #cardSourceDialog [role=alert]:not(:empty){margin-top:6px;color:#ffad95;font-size:13px}
 #cardSourceDialog .sourceActions{display:flex;align-items:center;gap:8px;margin-top:20px}
 #cardSourceDialog button{background:#102b40;border:1px solid #425e71;color:#def4ff;font:inherit;cursor:pointer;padding:6px 14px;border-radius:6px}
 #cardSourceDialog button:hover{border-color:#83ede1}
 #cardSourceDialog button:first-child{margin-right:auto;background:transparent;color:#b9cddd;padding-inline:5px;border-color:transparent}
 #cardSourceDialog button:last-child{color:#05222c;background:#76e8d8;font-weight:bold}
 </style><form>
 <h2 id="cardSourceTitle">卡图来源</h2>
 <p>组卡时点击补图才会下载。已有卡图会保留。</p>
 <label for="cardSourceUrl">个人图源地址 · 用 <code>{id}</code> 代表卡号</label>
 <input id="cardSourceUrl" type="text" inputmode="url" autocomplete="off" spellcheck="false" maxlength="2048" placeholder="https://example.org/cards/{id}.jpg" autofocus>
 <div role="alert"></div>
 <p>由本机服务按卡号下载并缓存到本地。个人地址只保存在当前浏览器，请勿填写密钥。</p>
 <p id="sourceDefault"></p>
 <div class="sourceActions"><button type="button">清空地址</button><button type="button">取消</button><button type="submit">保存</button></div>
 </form>`
 document.body.append(dialog)
 const input=dialog.querySelector('input'),error=dialog.querySelector('[role=alert]')
 const [clear,cancel]=dialog.querySelectorAll('button')
 const fallback=serverSource?.packHost?'素材包图源 · '+serverSource.packHost:serverSource?'本机默认图源':'本地文件导入'
 dialog.querySelector('#sourceDefault').textContent='留空并保存后使用'+fallback+'。'
 function read(){
  try{return validateTemplate(localStorage.getItem(key)||'')}catch{return ''}
 }
 function update(){
  const address=read()
  changed(address||!!serverSource,address?'自定义图源 · '+new URL(address).hostname:fallback)
 }
 button.onclick=()=>{
  error.textContent=''
  input.value=read()
  dialog.showModal()
 }
 input.oninput=()=>{error.textContent=''}
 dialog.onkeydown=e=>e.stopPropagation()
 clear.onclick=()=>{input.value='';error.textContent='';input.focus()}
 cancel.onclick=()=>dialog.close()
 dialog.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  let value
  try{value=input.value.trim()?validateTemplate(input.value):''}
  catch(err){error.textContent=err.message;input.focus();return}
  try{if(value)localStorage.setItem(key,value);else localStorage.removeItem(key)}
  catch{error.textContent='浏览器不允许保存，请检查网站存储设置';return}
  update()
  dialog.close()
 }
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null)update()})
 update()
}
