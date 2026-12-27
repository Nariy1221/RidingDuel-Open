// Preserve the exact bytes. Avoid building a boxed number array for every pose.
export function decodeBuffer(text){
 if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(text).buffer
 const raw=atob(text),out=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i)
 return out.buffer
}
