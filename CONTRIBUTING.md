# 参与逐光环道

第一次提交建议先跑 README 的随机对战。复现问题时写清骑手、世界、牌组、回合、操作顺序和实际结果。随机起手请附手牌和场面。附日志前请去掉本机用户名和私人路径。

## 从哪里改

- server/server.mjs 管理房间和连接，engine/engine.mjs 处理决斗引擎交互。规则改动应在服务端验证。电脑决策在 ai/bot.mjs。
- client/client.js 与 interaction.js 处理输入和选择，hud.js 呈现场上信息。组卡界面从 editor/editor.js 开始，YDK 读写见 deck-format.mjs。
- racing/rider.js 和 effects/monster.js 生成模型，formation.js 控制站位，strike.js 负责攻击表现。调视觉时请同时查看双车并排和高速超车。
- 首次启动依赖由 setup.mjs 准备。升级上游时记录来源、版本和校验值，并在干净目录验证。

## 提交前

1. 执行 npm test。涉及界面时再手动走一遍准备、抢弯、召唤和回合结束。双人改动请检查两侧视角及刷新重连。
2. 用 git diff --cached --stat 核对文件。不要提交 .runtime、卡图、缓存、密钥、抓取文件或商业游戏提取物。
3. 说明改动、测试和已知问题。提交自有代码前请确认有权按 AGPL-3.0-only 提供。新增依赖或素材请在 THIRD_PARTY.md 写明作者、来源和许可。
