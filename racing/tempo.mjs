// Unscaled duration of one exit. Front-row models play their hit pose
// through dissolution, while a set card shatters on a separate clock.
export function destructionMs(slot,model=false,guard=false){
 return slot>=5?1180:!model?910:guard?1460:1620
}
export const tempos={
 full:{gate:1,ring:1,chain:1.2,release:1.25,hold:1.24},
 standard:{gate:.77,ring:.77,chain:1,release:1,hold:1},
 fast:{gate:.52,ring:.52,chain:.65,release:.64,hold:.68}
}
export function tempo(mode){
 return Object.hasOwn(tempos,mode)?tempos[mode]:tempos.standard
}
// Only the lead-in and the time until interaction resumes vary. Native
// poses continue alongside play on their own source clock in all modes.
export function entrance(mode,sync,red=false){
 const pace=tempo(mode)
 const rate=sync?pace.gate:pace.ring
 const start=(sync?(red?1.39:1.74):.88)*rate
 return {rate,start,after:mode==='full'?1:mode==='fast'?.59:.86,voice:Math.round(1490*pace.gate),
  duration:Math.round((sync?3300:2010)*rate),title:Math.round(start*1000)}
}
