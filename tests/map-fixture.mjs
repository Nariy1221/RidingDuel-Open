import {currentPack} from '../server/pack.mjs'

// Synthetic routes exercise room sync without shipping optional maps.
currentPack.catalog={
 ...currentPack.catalog,defaultTheme:'sample',
 routes:['test-a','test-b','test-c'].map((id,i)=>({
  id,name:id,theme:i?'sample':'other',targetLength:4800+600*i,
  points:[[0,0],[0,90],[140,180],[300,140],[300,-90],[120,-130]]
 }))
}
