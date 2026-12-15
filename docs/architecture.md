# 代码目录与运行流程

| 目录 | 入口与职责 |
| --- | --- |
| client | client.js 管理房间状态与输入。interaction.js 管理选牌，hud.js 管理仪表与声音。 |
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

新版沿用 [Pack v1](../PACKS.md) 的 local 和 sprint 数据路径。请勿按源码新目录改动素材包。默认端口 5210，素材版端口 5211，测试房间端口 5197。
