// Frozen adapter for packs predating the voice manifest. Numbered WAVs
// have no semantic names. Never overlay these defaults on a declared profile.
export function legacyVoices(sounds){
 return ['YOU','JAK'].map((prefix,p)=>{
  const id=n=>prefix+String(n).padStart(2,'0')
  const list=(...ns)=>ns.map(id)
  const cards={}
  const card=code=>cards[code]??={}
  for(const key of sounds){
   if(!key.startsWith(prefix))continue
   const m=/^(Summon|Attack|Tune|SpellEffect|TrapEffect|Spell|Trap|GraveEffect|Effect(?:MaterialShort|Material|OnSummon|Hand|Grave|Field|Banished|(?:Slot|Hand|Grave|Field|Banished)\d+For)?)(\d+)$/.exec(key.slice(prefix.length))
   if(m)card(m[2])[m[1]]=key
  }
  for(const [code,take] of Object.entries(p?{70902743:24,97021916:27,25247218:25,94664694:26}:
   {44508094:24,60800381:25,63977008:27,9365703:28,36472900:26}))card(code).namedSummon=id(take)
  for(const [code,take] of Object.entries(p?{70902743:30}:{44508094:30,60800381:29,9365703:31}))card(code).namedAttack=id(take)
  for(const code of [44508094,60800381,70902743])card(code).allowTune=true
  for(const code of [11069680,53855409])card(code).materialSlot=1
  card(63184227).materialSlot=null
  card(511600374).fallbackEffect=id(p?54:14)
  if(p){
   Object.assign(card(70902743),{outsideEndSlot0:id(60),fallbackTune:id(20),quietArrival:true})
   Object.assign(card(97489701),{shortTune:id(51),quietArrival:true})
  }else{
   Object.assign(card(63977008),{shortSummon:id(27),shortField:id('fx3')})
   Object.assign(card(44508094),{fallbackEffect:id(15),fallbackGrave:id(61),fallbackTune:list(20,22)})
   Object.assign(card(60800381),{materials:[63977008,9365703],comboTune:id(21),fallbackTune:list(20,23)})
   card(24696097).shortTune=id(62)
  }
  return {version:1,cards,events:{
   draw:id(13),battle:id(59),end:list('end1','end2'),set:id(33),normal:list(16,17,18),
   special:id(19),extra:id(20),attack:id(32),trap:list(37,38,39),magic:list(34,35,36),
   monster:p?id('fx1'):list('fx1','fx2','fx3'),danger:list(44,46,p?43:48),
   hit:p?list(44,45):list(44,45,46),block:list(45,47,p?58:46),destroy:p?list(45,47):list(43,45,47),
   loss:list(4,5,6),victory:p?list(1,2,3,8,9):list(1,2,3,7,8,9,51,60),
   ...(p?{endDanger:id('end3'),victoryHigh:list(1,7,40,48,53),pass:list(50,11,14,15,49,12,9,10),
    bump:list('Bump1','Bump2','Bump3','Bump4')}:
    {pass:list(14,49,11,12,51),passReply:list(14,49,11,12,51,50),support:list(63,10),strike:sounds.includes(id(40))?id(40):undefined,opponentExtra:sounds.includes(id(58))?id(58):undefined})
  },chainMs:p?{JAKfx1:1770}:{YOUfx1:875,YOUfx2:1290,YOUfx3:780},
  tuningMs:p?{JAK51:2280,JAK20:90}:{YOU63:1690,YOU10:2110,YOU62:3950,YOU21:1300,YOU22:3160,YOU23:3170}}
 })
}
