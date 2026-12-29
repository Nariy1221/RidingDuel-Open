// Seconds before contact, shared with the two breath interpolators.
export const breathLead=.15,pairedLead=.16

// A compressed pursuit maps clip seconds back onto the strike clock.
// Dedicated projectile drivers own their timing. Leave unknown paths unset.
export function cueStrike(d,o,scale,lead=breathLead){
 if(d.shotCue||!(d.impact>0))return
 const punch=o.junk?.thrustLead
 if(!punch&&(!o.muzzle||o.dual||o.perform983?.axis))return
 d.shotCue={kind:punch?'melee':'beam',release:Math.max(0,d.impact-(punch||lead)*scale)}
}
