import assert from 'node:assert/strict'
import {modelCards,modelIndex,baseCodes} from '../engine/model-cards.mjs'
import {catalog,resolveChoice} from '../engine/decks.mjs'
import {readFileSync} from 'node:fs'
import {category,parseYdk} from '../editor/deck-format.mjs'
import {Duel} from '../engine/engine.mjs'

const files=new Map()
assert.equal(new Set(modelCards).size,32)
assert.deepEqual(modelIndex({files,embeddedCount:0},catalog),{})
for(const [n,id] of modelCards.entries()){
 assert.ok(category(catalog[id]),'Missing '+id)
 if(!baseCodes.includes(id))files.set('assets/m'+String(n).padStart(2,'0')+'.json',true)
}
const map=modelIndex({files,embeddedCount:5},catalog)
for(const [n,id] of modelCards.entries())assert.equal(map[id],n)
files.delete('assets/m31.json')
assert.equal(modelIndex({files,embeddedCount:5},catalog)[89631139],undefined)
const choice=resolveChoice(parseYdk(readFileSync(new URL('../engine/pool/怪兽模型展示.ydk',import.meta.url),'utf8')))
assert(modelCards.every(code=>choice.main.includes(code)||choice.extra.includes(code)))
assert(choice.main.includes(100004002))
const duel=new Duel(0,2,false,[choice,choice])
assert.deepEqual(duel.errors,[])
duel.destroy()
console.log('PASS 32 model passwords, partial packs, custom deck and engine initialization')
