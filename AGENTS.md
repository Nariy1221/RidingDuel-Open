# 骑乘决斗专项调试

沿用上级工作区的产品变更、总板、授权和交验规则。本文件适用于带有 tools/dev.mjs 的独立副本。每个专项在自己的 game 目录执行，优先用自己的配对 Pack。不要启动、重载或关闭其他人的服务。不要把 Pack、截图、日志、录像、练习手牌或协作资料提交、打包或上传。

## 专项从复现到交验

接到地图、角色、动作、模型、演出或性能问题时，由开发 Agent 主动调用 Dev。用户只需打开已布置好的链接验收，不要求用户运行命令、抢先手或从头布场。

1. 先读已有截图、诊断包、录像或场景。用 inspect 查报错、最后操作、原验收任务 review 和导出时位置 position（毫秒、选中格、目标格）。有原验收任务时优先 validate 诊断.zip --review。无任务时从 scene 快照补动作；规则问题先试 duel。不要把命令校验通过写成已复现。
2. 在自己配对副本固定地图、车速、双方、镜头和关键毫秒。取得本次浏览器许可后 run 留下修前证据，修后用同一任务重跑 compare，检查对应帧和实际表现。工具保留在命令行和 /dev 内部接口，顶栏只显示人工调试工具。
3. 用 StartDev.cmd 或设置 RD_PACK 和 PORT 后运行 node tools/dev-host.mjs，确认是自己的空闲端口与正确版本。临时测试端口结束后会关闭，不可当作交验地址。以下 21142 换成本专项的验收端口。

```powershell
node tools/dev.mjs link rig --ms 2490 --port 21142
node tools/dev.mjs link ../after/02/result.json --ms 2100 --port 21142
node tools/dev.mjs link ../pair.json --ms 1000 --port 21142
node tools/dev.mjs inspect ../diag.zip
node tools/dev.mjs link ../diag.zip --review --port 21142
node tools/dev.mjs run ../diag.zip --review --browser
```

4. link 检查本机 /dev 的 HTTP 响应，返回 url。预设用短链接，自定义场景保留完整 # 后缀，只含标准化公开布场和镜头动作。默认停在最后采样点，--ms 可选动作范围内的毫秒数（静态场景最多 5000，同调最多 7000）。经授权实际打开同一链接检查首帧、暂停、重播后，把可点击链接和具体观察点直接交给用户，保留本专项验收服务至用户验收。没有本轮浏览器授权时只做非浏览器验证并说明限制。
5. 用户反馈仍有问题，优先接收页面右上角“诊断包”。--review 复用原始验收动作，默认读取当前公开场面。用户拖动时间轴后，可用 --ms 手动指定 position 的第一项。若用户改过场景、镜头或动作，要核对当前快照和操作记录，避免混淆初始任务与后续修改。诊断不包含完整操作电影或隐藏手牌。

## 多场景统一交验

同一专项有两个以上能用 Dev 预览的场景时，给用户一个清单链接。按对象和模式整理观察点，先用本专项端口启动 Dev，再从 game 目录执行下列命令。清单、反馈和验证证据留在副本外的本地任务目录。

```json
{"version":1,"title":"动作验收","items":[
  {"name":"骑手","mode":"骑行","hint":"检查道路位置","scene":"road","ms":2120},
  {"name":"骑手","mode":"抽卡","hint":"观察抽卡动作","scene":"draw","ms":1350}
]}
```

```powershell
node tools/dev.mjs review ../清单.json --port 21142
node tools/dev.mjs inspect ../反馈.zip
node tools/dev.mjs review ../反馈.zip --port 21142
node tools/dev.mjs review ../反馈.zip --step 1 --port 21142
```

每批 1–32 项，对象与模式组合唯一。scene 可填预设名或公开场景对象。普通同调可用 syncRide、syncClose、syncBlue，填 result 卡号和 slots 中同侧的调整与非调整素材。这里只验证演出。清单按顺序连播，切换默认停在 ms。浏览器本机暂存标记，导出反馈包含备注、时间和公开场景，导出前检查备注隐私。inspect 的 batch.marks 可定位各项反馈。review 读取反馈默认回到导出位置，--step 从 0 起指定某项标记。服务重启后重新注册清单。交验前按授权验证实际画面和切换，单项仍可用 link。

## 赛局录像与问题定位

正式完赛后 /replays 提供本机只读播放。自动存档默认在用户主目录 .ridingduel/movies；独立副本用环境变量 RD_MOVIE_DIR 指定协作区内的绝对路径。验收副本使用同级 movies。该目录与 RD_REPLAY_DIR 的规则复盘分开，不能混用。不要复制私人录像到仓库、发行包或上传。

```powershell
node tools/dev.mjs replay --port 21142
node tools/dev.mjs inspect ../movie.zip
node tools/dev.mjs replay ../movie.zip --port 21142
node tools/dev.mjs replay ../movie.zip --port 21142 --seat 1 --step 30 --ms 2100
node tests/movie-test.mjs
```

先用 inspect 看 movie，检查是否为当前或上次会话（--previous）。replay 接受诊断包或录像编号，需指向拥有原录像的服务。返回 url 定位只读演出，devUrl 在开发服务恢复公开布场。CLI 步骤从 0 起算，界面 31/43 对应 --step 30。ms 为步骤内模拟毫秒，受浏览器帧间隔、素材加载与演出时长影响。实际对局导出可按服务器 seq 对应到录像，完赛前无法读取。录像不存在时仍可使用公开场景快照。用户另行授权后才能在独立浏览器访问上述地址。

攻击优先取伤害前的场面，登场取当步结果。其他步骤仅恢复公开怪兽布场；缺失赛道或临时自定义路线需另行核对。可用调试台导出的诊断包配合 run --review --browser 批量采样。核验时区分录播、规则复盘和调试场景。二期录像从倒计时起记录双车采样和决策时间，前 3 步为倒计时、起跑、过线前，只有决斗步骤可用 devUrl。诊断中 at 是局内毫秒，ms 为步骤内偏移。录制只保存语音标识和时间，缺少记录或终局演出时使用本机演出逻辑。旧录像按一期方式重建行驶，无起跑或实测轨迹。

## 先查再跑

先确认当前副本与素材来源。默认依次查 RD_PACK、game/Pack、同级 Pack。显式指定可用 --pack ../Pack，纯代码环境用 --bare。命令行使用 Node 22，标准输出为一份 JSON，其他启动信息走标准错误。检查 ok 及进程退出码，失败返回 1。

```powershell
node tools/dev.mjs help
node tools/dev.mjs list
node tools/dev.mjs list --find 星尘龙
node tools/dev.mjs presets
node tools/dev.mjs validate attack rig draw full road
node tests/agent-task-test.mjs
```

list 返回赛道、卡号和素材索引。models 表示原有模型映射，actorFiles 与 finishFiles 表示独立文件，monsters 为卡库命中前 100 条。单有索引不能证明实战动作有效。确认 skipped、missingVoice 和实际采样。无包可先跑 road。

## 无需浏览器的任务

```powershell
node tools/dev.mjs scene --track classic --meters 280 --speed 220 --at 0,500,1000 --out ../road.json
node tools/dev.mjs scene --code 44508094 --target-code 99585850 --action attack --camera side --at 0,1000,2100,2300 --checks actor,target,bones,socket,impact --out ../pair.json
node tools/dev.mjs validate ../pair.json
node tools/dev.mjs inspect ../diag.zip
node tools/dev.mjs inspect ../diag.zip --previous
node tools/dev.mjs scene ../diag.zip --previous --out ../previous.json
node tools/dev.mjs duel sample --out ../trial.json
node tools/dev.mjs duel ../trial.json
```

- 诊断包只读固定 JSON 条目，不解压到磁盘。先看版本、错误栈坐标、事件和操作。--previous 读取上次会话。无公开场景时只能检查记录。场景恢复赛道、里程、车速和可见布场，无法重建隐藏手牌、随机历史或完整连锁。复现报错还要补齐触发步骤。
- 练习局 sample 直接调用真实决斗内核。按示例编辑双方手牌等区域，可加入 `"answers":[{"seat":0,"choice":0}]`，最多 100 步，choice 为选项下标或多选下标数组。无效应答会指出步骤，从 0 开始。输出仅用于核对公开场面与内核状态。内核测试不能证明演出正确。
- 同名输出不覆盖。场景 JSON 也可以从调试台的场景页导出。旧场景仅恢复画面相关参数，练习局数据单独管理。

## 获得本轮明确浏览器授权后再渲染

每次操作桌面或浏览器都要先获得用户对本次范围的明确授权。--browser 仅表示执行开关，不能代替授权。需 Python、Playwright Python 包和本机 Edge。默认一次启动一个临时本地服务，每项使用独立页面，完成后关闭服务与无头浏览器。不要连接用户已有窗口。--port 仅用于本专项已启动的同一版本同一 Pack 调试服务，不负责关闭该服务。

```powershell
node tools/dev.mjs run road attack rig draw full --browser --label 基线 --out ../before
node tools/dev.mjs run ../pair.json ../previous.json --browser
node tools/dev.mjs run road --track earthbound-hummingbird --meters 400 --frames 120 --browser
node tools/dev.mjs run draw --rider 1 --camera other --browser
node tools/dev.mjs run full --frames 120 --max-p95 50 --max-calls 3000 --no-images --browser
node tools/dev.mjs run road attack rig draw full --browser --label 候选 --out ../after
node tools/dev.mjs compare ../before/02/result.json ../after/02/result.json
```

1. 每次最多 32 项。输出到新目录，默认 ../agent-runs/时间戳-进程号。summary.json 列出各项结果路径，01、02 等目录按传入顺序包含 result.json 与毫秒命名的 PNG。失败先看 failures、basicAppearance、fallbacks、build 与截图。--no-images 仍运行浏览器。捕获的是游戏画面，骨架叠层随 overlay 开关。
2. 地图专项用 road，模型和特效用 attack、rig，动作专项用 draw，性能用 full。抽卡预设只测动作，静音。阈值为示例，按专项基线设置。不能把模拟命中标记当成肉眼命中或音画同步。
3. 比版本时两个副本运行相同任务与窗口。compare 拒绝任务、视口、采样点不一致的结果。差值为后一次减前一次，含绘制、三角面、纹理、挂点距离、命中时间和帧间隔。imageChanged 只比较 PNG 字节。ok 表示两次检查均通过，差异由专项判断。性能在截图完成后另预热 12 帧再计时，P95 为浏览器帧间隔，cpuP95 为模拟与绘制提交耗时，均为毫秒。避免并行压测，保持浏览器、硬件与负载可比。
4. 普通 /dev 保留手动布置入口。验收直达链接自动恢复并暂停，可重播、继续、单帧或拖动时间轴。授权范围内的独立自动化页面可调用 `await window.rdAgent.run(task)`，或 start(task) 后按 captureMs 逐次 await next() 并截图，最后 await finish()。单页面串行，推荐直接用命令行。普通对局没有此接口。

## 任务格式

- version 为 1。track 用 list 中的精确 ID。meters 为米，speed 为 0 至 400 km/h，rider 为 0 或 1。slots 十格按己方、对方各五格排列，0 为空，正数攻击、负数守备。也可用 monsters 数组，每项含 code、slot 和可选 defense。slot 选中操作对象，target 为对方槽位或 -1 直击。
- action 支持 idle、attack、entry、exit、draw、cast、hurt、fall。camera 支持 game、road、bike、other、object、front、side。tools 可传 yaw、pitch、dist、height、lens。overlay 开启骨架和挂点。
- captureMs 是从动作开始计的模拟毫秒，严格递增，最多 48 项。固定推进步长上限 1/60 秒，rate 仅影响恢复后人工播放。frames 额外采样 0 至 600 帧。可设 maxP95 和 maxCalls。默认检查 finite、noErrors，按需加 actor、target、visible、bones、socket、impact、empty、noFallback。impact 需包含命中时或命中后仍在动作内的采样点。visible 检查对象可见标记，构图、遮挡和穿模仍需核对截图。
