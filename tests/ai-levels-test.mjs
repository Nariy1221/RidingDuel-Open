import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadout} from '../client/loadout.js'

// Exercise the real ready payload and lock cycle without creating a renderer.
const html=readFileSync(new URL('../client/lobby.html',import.meta.url),'utf8')
const select=html.match(/<select id="cpuLevel" disabled>(.*?)<\/select>/)[1]
assert.deepEqual(Array.from(select.matchAll(/value="(.*?)"/g),m=>m[1]),['easy','normal','hard'])
assert.match(select,/value="normal" selected/)
Object.assign(globalThis,{
 PACK_NAMES:['A','B'],LOBBY_MEDIA:{},location:{search:''},
 MutationObserver:class{observe(){}},
 sessionStorage:new Map()
})
sessionStorage.getItem=sessionStorage.get.bind(sessionStorage)
sessionStorage.setItem=sessionStorage.set.bind(sessionStorage)
const node=()=>({dataset:{},classList:{toggle(){}},append(){},replaceChildren(){},prepend(){},setAttribute(){},blur(){},addEventListener(){},options:[{cloneNode(){}}]})
function prepare(solo,seat=0,classic=false){
 const els={cpuLevel:{...node(),disabled:true,value:'normal'},cpuLevelLabel:{hidden:true}}
 globalThis.CLASSIC_ONLY=classic
 globalThis.document={createElement:node,getElementById:id=>els[id]??=node(),querySelector:node}
 const ui=loadout(seat,solo)
 ui.init({presets:['junkplus','redplus'].map(id=>({id,name:id})),catalog:{}})
 ui.lock(false,2,null,[true,true])
 assert.equal(els.cpuLevelLabel.hidden,!solo)
 assert.equal(els.cpuLevel.disabled,!solo||classic)
 return {ui,select:els.cpuLevel}
}
sessionStorage.setItem('solo-difficulty','invalid')
assert.equal(prepare(true).ui.options().difficulty,'normal')
for(const level of ['hard','easy','normal','hard']){
 const {ui,select}=prepare(true)
 select.value=level;select.onchange()
 ui.lock(true,2,null,[true,true]);assert(select.disabled)
 assert.deepEqual(ui.options(),{choice:'junkplus',opponent:'redplus',difficulty:level})
 ui.lock(false,2,null,[true,true]);assert(!select.disabled)
 assert.deepEqual(prepare(true,1).ui.options(),{choice:'redplus',opponent:'junkplus',difficulty:level})
 assert.deepEqual(prepare(false).ui.options(),{choice:'junkplus'})
 assert.equal(prepare(true,0,true).ui.options().difficulty,'easy')
}
console.log('PASS lobby difficulty: default, ready, unlock, seat change, multiplayer, classic')
