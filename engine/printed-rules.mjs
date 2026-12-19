// WC2011 printed Speed Spells. Adapt the pinned scripts in memory only.
// A changed upstream script must be reviewed before applying a substitution.
// Choose once, before the opponent responds. Never substitute a surviving monster.
function attackTarget(star=false){
 const player=star?'e:GetHandler():GetControler()':'tp'
 return [
  ['e1:SetCost(s.cost)',`e1:SetCost(s.cost)
  e1:SetProperty(e1:GetProperty()|EFFECT_FLAG_CARD_TARGET)
  e1:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
   if chkc then return chkc:IsLocation(LOCATION_MZONE) and chkc:IsControler(tp) and chkc:IsFaceup() end
   if chk==0 then return Duel.IsExistingTarget(Card.IsFaceup,tp,LOCATION_MZONE,0,1,nil) end
   Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_FACEUP)
   Duel.SelectTarget(tp,Card.IsFaceup,tp,LOCATION_MZONE,0,1,1,nil)
  end)`],
  ...(star?[['Duel.IsExistingMatchingCard(Card.IsFaceup,c:GetControler()','Duel.IsExistingTarget(Card.IsFaceup,c:GetControler()']]:[['e1:SetTarget(s.target)','']]),
  [`local dg=Duel.GetMatchingGroup(Card.IsFaceup,${player},LOCATION_MZONE,0,nil)
\tDuel.Hint(HINT_SELECTMSG,${player},HINTMSG_FACEUP)
\tlocal tdg=dg:Select(${player},1,1,nil)
\tlocal tc=tdg:GetFirst()
\tif tc:IsFaceup() then`,`local tc=Duel.GetFirstTarget()
  if tc and tc:IsRelateToEffect(e) and tc:IsFaceup() then`]
 ]
}
const changes={
 'c100100110.lua':attackTarget(),
 'c100100115.lua':attackTarget(true),
 'c100100127.lua':[['tc:GetBaseAttack()','tc:GetAttack()']],
 'c100100503.lua':[
  ['e1:SetTarget(s.target)',`e1:SetCost(function(e,tp,eg,ep,ev,re,r,rp,chk)
   local f=Duel.GetFieldCard(tp,LOCATION_FZONE,0)
   if chk==0 then return f and f:IsCanRemoveCounter(tp,0x91,2,REASON_COST) end
   f:RemoveCounter(tp,0x91,2,REASON_COST)
  end)
  e1:SetTarget(s.target)`],
  ['local td=Duel.GetFieldCard(tp,LOCATION_FZONE,0)',''],
  [' and s.filter(chk)',' and s.filter(chkc)'],
  ['and td and td:GetCounter(0x91)>1 end','end']
 ],
 'c100100106.lua':[
  ['local tc=Duel.GetFieldCard(tp,LOCATION_FZONE,0)\n\tif chkc','if chkc'],
  ['and tc and tc:GetCounter(0x91)>1 end','end'],
  [' and chkc:IsControler(tp)',''],
  ['Card.IsFaceup,tp,LOCATION_MZONE,0,1,nil','Card.IsFaceup,tp,LOCATION_MZONE,LOCATION_MZONE,1,nil'],
  ['Card.IsFaceup,tp,LOCATION_MZONE,0,1,1,nil','Card.IsFaceup,tp,LOCATION_MZONE,LOCATION_MZONE,1,1,nil']
 ],
 'c100100116.lua':[[' and c:IsReason(REASON_EFFECT)',''],['local tc=g:GetFirst()','local tc=g:GetFirst()\n\tif not tc then return end']],
 'c100100120.lua':[...attackTarget(),
  ['EFFECT_SET_ATTACK','EFFECT_UPDATE_ATTACK'],
  ['tc:GetBaseAttack()*2','tc:GetAttack()']
 ],
 'c100100121.lua':[['e1:SetValue(atk)','e1:SetValue(math.floor(atk/2))']],
 'c100100507.lua':[['e1:SetCost(Cost.PayLP(500))','']],
 'c100100122.lua':[
  ['tc and tc:GetCounter(0x91)<7 and not','tc and not'],
  ['else\n\t\ttc:AddCounter(0x91,12-tc:GetCounter(0x91))','elseif tc:GetCounter(0x91)<12 then\n\t\ttc:AddCounter(0x91,12-tc:GetCounter(0x91))']
 ],
 'c100100103.lua':[
  [' and tc:GetCounter(0x91)<12',''],
  ['if d<=0 or','if d<=0 or tc:GetCounter(0x91)>=12 or']
 ]
}
export function printedRules(name,source){
 if(!Object.hasOwn(changes,name))return source
 for(const [from,to] of changes[name]){
  if(source.split(from).length!==2)throw Error('高速魔法脚本版本不匹配 '+name+' '+from)
  source=source.replace(from,to)
 }
 return source
}
