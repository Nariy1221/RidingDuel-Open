# 代码目录与运行流程

| 目录 | 入口与职责 |
| --- | --- |
| client | client.js 管理房间状态与输入。room-connection.js 管理入座、重连、回答回执和连接提示。track-picker.js 管理赛道选择、自定义导入与房间赛道确认。presentation.js 调度决斗演出和中断恢复。interaction.js 管理选牌，hud.js 管理仪表与声音。 |
| server | server.mjs 提供本机 HTTP、WebSocket 和房间服务，pack.mjs 读取外部素材。 |
| engine | engine.mjs 对接决斗内核，decks.mjs 管理牌组，chinese.mjs 处理中文文本，field.mjs 提供场上显示数据。 |
| racing | road.js 驱动三维场景。race.mjs 负责抢先，pace.mjs 计算追赶与碰撞，motion.mjs 处理表现，quality.js 控制分辨率。 |
| effects | formation.js 管理站位，project.js 与 strike.js 负责召唤和攻击。pack 子目录是可选渲染代码。 |
| ai | bot.mjs 决定电脑操作。 |
| editor | editor.html、editor.js 提供组卡界面，deck-format.mjs 负责 YDK 及校验。 |
| assets | 默认媒体与图片扩展目录，私人素材保持在仓库外。内置图形由 client、racing 和 effects 生成。 |
| tests | npm test 运行本地自动化测试。 |
| docs | 开发文档与预览图。 |

从仓库根目录执行 npm start。setup.mjs 校验依赖，服务器按选用的素材编译客户端。浏览器发送输入，服务器运行规则与电脑决策，再将可见状态和演出事件发给两个座位。渲染模块不决定对局结果。

新版沿用 [Pack v1](../PACKS.md) 的 local 和 sprint 数据路径。可选 maps 目录独立提供路线和场景。server/map-pack.mjs 校验整组文件，服务端与客户端共享同一份路线目录，场景仅编入带包客户端。默认端口 5210，素材版端口 5211，测试房间由系统分配临时端口。

## 故障定位与复盘

客户端以房间序号和请求编号跟踪回答。四秒没有回执时只查询状态，收到拒绝后交回手动选择。旧演出失效后不能解除新演出的输入锁。渲染连续三帧出错后暂停，可手动恢复画面。

普通诊断只在浏览器内保存最近 400 条事件。复盘是单独的服务器选项，包含双方隐藏信息，使用方法和验证范围见[本机检查](local-checks.md)。

## 随行和演出稳定性回归

在仓库根目录运行 `npm run test:stability`。同一入口已接入 `npm test` 和 `npm run check`。各组以独立 Node 进程串行运行，必需文件缺失、异常退出或断言失败均会阻止通过。公开版使用合成数据即可执行。设置 `RD_PACK` 后，原随行测试还会抽查可用的本地动作资源。

- `material-stability`、`dial-stability`、`terrain-stability`、`flight-stability` 分别覆盖材质状态过渡、圆盘连续布局、路面变化和跨事件限高。新增场景应同时检查进入、持续和退出阶段，包含允许发生变化的对照。
- `escort`、`choreography`、`dial-layout` 保留既有巡航、登场、攻击回切及双席布局基线。
- `shot-cue`、`remote-combat`、`remote-lens` 联合检查出手节拍、真实车距和受攻分镜。静止远端主体要看清蓄力及发射，前冲近战可交给守方镜头完成出拳。逐帧检查主体投影、机位、命中和取消，保留近距追车与我方选取。14% 是合成远距攻击者在画面中的最低投影高度比例，实际辨识度还要看带包画面。
- `stability-route` 用正反向合成隧道串联顶棚采样、里程、限高、躯干投影和圆盘。相机随坡移动，躯干持续做局部动作，姿势在隧道内开始又结束。检查高度补偿、锚点、逐帧位移、遮挡和离场清理。单帧位移限值只适用于该固定步长、无镜头切换的场景。

修改真实材质和跟拍时还需在带包环境复验画面。合成测试不衡量设备帧率或 GPU 色彩输出。
