import {Texture,SRGBColorSpace} from 'three'

// A decoded card can replace the placeholder after the first GPU upload.
export function printMap(source){
 const map=new Texture(source)
 map.needsUpdate=true
 map.colorSpace=SRGBColorSpace
 if(source.tagName==='CANVAS')source.addEventListener('printready',()=>{map.needsUpdate=true},{once:true})
 return map
}
