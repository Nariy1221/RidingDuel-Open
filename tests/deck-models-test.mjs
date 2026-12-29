import assert from 'node:assert/strict'
import {deckModels,coverage} from '../editor/deck-format.mjs'

const catalog={
 1:{type:1},2:{type:8193},3:{type:4097},4:{type:2},5:{type:4},
 6:{type:16385},7:{type:1},8:{type:1},9:{type:1}
}
const ids=deckModels({catalog,actors:[2,3,4,6,10],models:{1:0,2:2,5:4,8:null},finishes:[7]})
assert.deepEqual([...ids].sort(),[1,2,3])
assert.equal(deckModels({catalog}).size,0)
assert.deepEqual(coverage([1,1,1,2,3,4,5,6,7,8,9,10],catalog,ids),{covered:5,total:8})
assert.deepEqual(coverage([4,5],catalog,ids),{covered:0,total:0})
console.log('PASS actor/legacy union, zero slot, excluded tokens, missing models and copies')
