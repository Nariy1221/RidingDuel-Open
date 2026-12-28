import assert from 'node:assert/strict'
import {dialSound,numberRoll,mute,reset} from '../client/duel-audio.js'
globalThis.document={hidden:false}
const events=[]
const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}})
const audio={state:'running',currentTime:0,destination:{},createGain:()=>({gain:param(),connect(){}}),
 createOscillator:()=>({context:audio,frequency:param(),connect(dest){return dest},
 start(){events.push(this.frequency.value)},stop(){}})}
const lp={},group={}
dialSound(audio,'panel')
numberRoll(lp,true,false,audio)
numberRoll(group,true,false,audio)
numberRoll(group,true,false,audio)
numberRoll(lp,false,true,audio)
assert.deepEqual(events,[880,2150])
numberRoll(group,false,true,audio)
assert.deepEqual(events,[880,2150,1290])
numberRoll(group,true,false,audio)
numberRoll(group,false,false,audio)
assert.equal(events.at(-1),2150)
mute(true)
dialSound(audio,'panel')
numberRoll(group,true,false,audio)
mute(false)
document.hidden=true
dialSound(audio,'panel')
numberRoll(group,true,false,audio)
assert.equal(events.length,4)
document.hidden=false
numberRoll(group,true,false,audio)
reset()
numberRoll(group,false,true,audio)
assert.deepEqual(events,[880,2150,1290,2150,2150])
console.log('PASS one roll and stop across LP and monster group, interruption, mute, hidden and reset')
