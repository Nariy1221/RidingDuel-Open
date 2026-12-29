import {startClient} from './startup.js'

// esbuild keeps this import in client.js. Defer evaluation, not downloading.
startClient(async (prints,openingCards)=>{
 const {launch}=await import('./client.js')
 return launch(prints,openingCards)
},parent!==window&&location.pathname==='/play'?()=>parent.waitForInitialPrints?.(window):null).catch(error=>{
 window.stageCurtain.hide()
 console.error('游戏启动失败',error)
 const msg=document.getElementById('msg')
 if(msg)msg.textContent='游戏启动失败，请刷新重试'
 if(location.pathname==='/watch')parent.movieError?.(window,'游戏启动失败')
})
