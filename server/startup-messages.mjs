import {original} from './diagnostics.mjs'

// Keep display hints scoped to the same Pack as its skip list. Multiple Pack
// loads in tools or tests must not contaminate the next launch.
const hints=new WeakMap()
export function packWarning(skipped,hint,...raw){
 original(...raw)
 if(!hint)return
 if(!hints.has(skipped))hints.set(skipped,new Set())
 hints.get(skipped).add(hint)
}

const effects={
 pack:'本次使用内置资源',cn:'部分卡片可能显示英文',art:'已改用基础画面',coast:'海湾场景沿用原版',
 maps:'地图包未加载',enhanced:'Wii 赛道未加载', 'wrgp-anime':'动画版 WRGP 不可选',
 tracks:'无法读取自定义赛道目录','tracks-limit':'自定义赛道超出数量限制',
 track:'部分赛道配置未加载',preview:'部分赛道封面改用默认图',
 voices:'角色语音配置未加载',riders:'车手改用基础模型',driving:'部分驾驶动作不可用',
 monsters:'部分怪兽改用基础模型',portraits:'角色头像未加载',
 tiles:'部分召唤特效不可用',joints:'部分攻击特效不可用'
}

// Only print playability after the server has bound its port. Report actual
// choices, not an assumed total for a particular edition of the pack.
export function startupMessages(status,pack,routeCount){
 const {game,label,wrongGame,wrongPack,basicModels,targetGame}=status
 const lines=['游戏本体 '+game+'  |  素材包 '+label+'  |  可选路线 '+routeCount+' 个']
 if(label==='未启用')lines.push('【可继续游玩】基础模式。要使用素材包，请改用 StartPack.cmd。')
 const skipped=new Set(),groups=new Map()
 for(const key of pack.skipped??[]){
  if(key.startsWith('track:wii-')&&pack.skipped.includes('enhanced'))continue
  const [type,id]=key.split(':')
  skipped.add(type)
  if(id){
   if(!groups.has(type))groups.set(type,new Set())
   groups.get(type).add(id)
  }
 }
 if(skipped.has('pack')){
  lines.push('【问题】'+pack.packIssue+'。','【影响】已切换为基础模式，可以继续游玩。',
   '【建议】将完整素材包解压到游戏目录，确认 Pack 与 StartPack.cmd 同级后重启。')
  return lines
 }
 if(basicModels&&!wrongPack)lines.push('【可继续游玩】素材包版本偏旧，原配游戏 '+targetGame+'。部分怪兽使用基础模型，可换用配套完整包查看精修效果。')
 const issues=[...skipped].map(k=>effects[k]??'部分扩展素材未加载')
 if(wrongGame||wrongPack||issues.length){
  const reason=wrongGame?'游戏本体版本偏旧':wrongPack?'素材包版本偏旧':'部分素材缺失或未通过校验'
  const origin=wrongPack&&targetGame?'此包适用于游戏 '+targetGame+'。':''
  if(wrongPack)issues.push('部分精修模型可能改用基础模型')
  if(wrongGame&&!issues.length)issues.push('部分素材可能无法显示')
  lines.push('【问题】'+reason+'。'+origin,'【影响】可以继续对战。'+issues.join('，')+'。')
  const files=[...(hints.get(pack.skipped)??[])]
  if(pack.voices?.missing)files.push(pack.voices.missing)
  for(const [type,ids] of groups)files.push((type==='preview'?'赛道封面':'赛道配置')+'（'+ids.size+'） '+[...ids].join('、'))
  if(files.length)lines.push('【错误详情】',...files)
  lines.push('【建议】'+(wrongGame?'请更新游戏本体或使用配套素材包。':wrongPack?'请换用与当前游戏配套的完整素材包。':'请检查解压结果，重新解压配套素材包后重启。'))
 }else if(label==='未知')lines.push('【可继续游玩】未识别到素材包版本，已按实际文件加载。自定义素材可不标版本。')
 return lines
}
