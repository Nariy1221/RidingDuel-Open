# 安装与进阶设置

[返回游戏首页](../README.md) · [素材包目录与地图校验](../PACKS.md)

## 启动排查

| 遇到的情况 | 可以这样做 |
| --- | --- |
| 找不到 `StartPack.cmd` | 确认解压的是玩家包或源码包。单独的素材包和依赖包都不能启动游戏。 |
| 提示「未找到可用素材」或找不到路径 | 检查 `Pack/local` 或 `Pack/sprint` 是否直接在游戏文件夹下。也可以先用 `Start.cmd` 试玩。 |
| 装了素材仍是基础模型 | 关掉旧窗口，用 `StartPack.cmd` 重开。看到「已启用本地素材」后，打开这次给出的网址。 |
| 网页打不开，或又回到上一次的游戏 | 检查黑色窗口还在，复制这次显示的完整网址。端口可能变化，不要沿用旧书签。 |
| 首次下载很慢 | 直接使用首页列出的旧版玩家包（不支持地图扩展）。已有源码包也可以按下文补装离线依赖。 |
| 窗口提示启动失败 | 截图保留最后几行提示，说明双击了哪个文件，方便排查。 |

## 只有源码包怎么办

已经用玩家包进入游戏的可以跳过本节。把下载的源码压缩包解压到可写目录。下文的「游戏根目录」就是能看到 `Start.cmd`、`StartPack.cmd` 和 `package.json` 的那一层。

**最省事的方式是联网双击脚本，等它自动准备好。** 如果下载慢或需要断网玩，可以用离线依赖包。依赖包负责让游戏运行，素材包负责改变画面和声音，两者可以一起用。

### 方式一 · 离线依赖包

1. 已有 v0.4.9 离线依赖包时，请以启动器的版本和架构检查结果为准。在 Windows 的「设置 → 系统 → 系统信息 → 系统类型」查看处理器。Intel 和 AMD 的 64 位电脑用 `RidingDuel-Dependencies-v0.4.9-win-x64.zip`，Windows ARM 电脑用 `RidingDuel-Dependencies-v0.4.9-win-arm64.zip`。只需要其中一个。
2. **将依赖 ZIP 解压到游戏根目录**，允许合并文件夹。如果解压工具额外创建了与 ZIP 同名的文件夹，把里面的 `.runtime`、`node_modules`、`engine` 三个目录一起复制到游戏根目录。保留源码里的 `engine` 文件。
3. 双击 `Start.cmd`，加载素材时改用 `StartPack.cmd`。看到 `Using local offline dependencies` 表示已使用离线包。无需预装 Node.js、npm 或 Python。出现「游戏已就绪」后，使用窗口内的单人或双人链接。

```text
RidingDuel-Open/
├── Start.cmd
├── StartPack.cmd
├── package.json
├── .runtime/
│   ├── offline-win-x64/node.exe     ARM64 版为 offline-win-arm64/node.exe
│   ├── cards.cdb
│   ├── cards-unofficial.cdb
│   └── scripts.tar.gz
├── node_modules/
└── engine/
    ├── engine.mjs
    └── cache/cn.json
```

离线包带便携 Node.js、运行库、主卡库、扩展卡库、规则脚本和中文资料。游戏仍需支持 WebGL 2 的浏览器。离线模式不主动联网补文件。提示版本不匹配或校验失败时，重新解压同版本、同架构的依赖包。想改用自动下载，可把源码解压到新目录后直接启动。

### 方式二 · 自动下载

只解压源码 ZIP，双击 `Start.cmd`。系统有 Node.js 22.22 以上版本和 npm 时会直接使用。否则通过 Windows 自带的 curl、PowerShell 和 tar 在项目内准备便携环境，不修改系统环境变量。等待四个步骤走完，出现「游戏已就绪」再打开链接。完成后，同一目录可以离线重启。

### 方式三 · 单独下载

在根目录新建 `.runtime`，已有则直接使用。可任选下表中下载慢的文件手动补齐。浏览器可能自动改名，请按表格重命名，注意不要重复扩展名。**规则压缩包原样放入，不要解压，也不要把旧的 ZIP 改名为 tar.gz。**

| 用途 | 放入游戏根目录的相对路径 | 下载来源 |
|---|---|---|
| 主卡库 | `.runtime/cards.cdb` | [上游](https://raw.githubusercontent.com/ProjectIgnis/BabelCDB/59c0a67a6b774af3bd43e506d31ab6946c01124e/cards.cdb) · [镜像](https://fastly.jsdelivr.net/gh/ProjectIgnis/BabelCDB@59c0a67a6b774af3bd43e506d31ab6946c01124e/cards.cdb) |
| 扩展卡库，含高速世界和高速魔法 | `.runtime/cards-unofficial.cdb` | [上游](https://raw.githubusercontent.com/ProjectIgnis/BabelCDB/59c0a67a6b774af3bd43e506d31ab6946c01124e/cards-unofficial.cdb) · [镜像](https://fastly.jsdelivr.net/gh/ProjectIgnis/BabelCDB@59c0a67a6b774af3bd43e506d31ab6946c01124e/cards-unofficial.cdb) |
| 规则脚本，约 8.06 MiB | `.runtime/scripts.tar.gz` | [上游](https://codeload.github.com/ProjectIgnis/CardScripts/tar.gz/35c181d29d86d0cb9b457069ba466c88dab3d20f) · [镜像](https://gh-proxy.com/https://github.com/ProjectIgnis/CardScripts/archive/35c181d29d86d0cb9b457069ba466c88dab3d20f.tar.gz) |
| 便携 Node.js，按架构二选一 | `.runtime/node-v22.24.0-win-x64.zip` 或 `.runtime/node-v22.24.0-win-arm64.zip` | [x64](https://nodejs.org/dist/v22.24.0/node-v22.24.0-win-x64.zip) · [ARM64](https://nodejs.org/dist/v22.24.0/node-v22.24.0-win-arm64.zip) |

双击 `Start.cmd`。启动脚本校验本地文件，缺少系统 Node.js 时会尝试校验并解压本地 Node.js ZIP。npm 运行库和中文文字仍会按需联网下载。有现成的兼容中文缓存也可以复制到 `engine/cache/cn.json`。完全断网请用方式一。

## 可选素材包

放置、启动与地图扩展见 [素材包说明](../PACKS.md)。配套的 `Pack/sprint/driving.json` 可提供起步、转弯、制动和巡航动作，旧包缺少该文件时沿用基础骑姿。

### 使用有独立模型的怪兽

用 `StartPack.cmd` 加载含怪兽的素材包，点「组卡 ↗」→「有模型」。标有 **3D** 的卡已在当前包中找到对应模型，筛选结果随包变化。普通版或没有怪兽模型的包不显示该筛选。模型与卡图分开加载，缺卡图也能显示模型。

想直接试用，在组卡页点「导入 YDK」，选择 [怪兽模型展示.ydk](../engine/pool/怪兽模型展示.ydk)，再点「单人试玩」。这套展示牌组含 40 张主卡、6 张额外卡，覆盖完整素材包的 32 种怪兽。它依然随机洗牌，部分怪兽有特殊召唤条件。假面骑士 LV5 用于连接 LV3 和 LV7，沿用通用外观。六套原预组不变。

### 扩充角色专属语音

只想让游星在流星龙登场时喊出卡名？把有权使用的录音导出为 WAV，命名为 `YOUSummon24696097.wav`，直接放进 `Pack/local/assets/`。目录不存在时可自行创建。使用外置素材包时，放在该素材包的 `local/assets/` 下。

文件名按 **角色代号 + 事件 + 十进制卡号 + .wav** 拼接。游星用 `YOU`，杰克用 `JAK`。卡号可从 YDK 卡组文件中查找，不补前导零。请保留示例中的大小写，不加空格或下划线。

| 触发时机 | 游星 · 流星龙 | 杰克 · 真红莲新星龙 |
| --- | --- | --- |
| 确认同调素材后咏唱 | `YOUTune24696097.wav` | `JAKTune97489701.wav` |
| 公开登场时报卡名 | `YOUSummon24696097.wav` | `JAKSummon97489701.wav` |
| 宣言攻击 | `YOUAttack24696097.wav` | `JAKAttack97489701.wav` |
| 发动怪兽效果 | `YOUEffect24696097.wav` | `JAKEffect97489701.wav` |

可以只加需要的台词。给这两只怪兽加咏唱时，请把前奏和报卡名拆成 `Tune` 和 `Summon` 两段，成对放入。单独放 `Tune` 不会触发自定义咏唱。缺少录音时沿用原有语音逻辑，里侧放置时不会报卡名。

**试听**时先关闭旧的服务窗口，重新运行 `StartPack.cmd`，打开新窗口显示的游戏网址并开启音效。选择对应角色，在对局中触发相应动作。若没有听到新台词，请检查加载的素材包路径、文件名和扩展名，尤其留意 Windows 隐藏扩展名造成的 `.wav.wav`。

## 卡图与卡背（可选）

- 普通版把图片放进 `assets/pics/`，素材版优先读取 `Pack/local/pics/`。用十进制卡号命名，如 `44508094.jpg`。卡背用 `cover.jpg`。支持 JPG、JPEG、PNG、WebP。高速魔法也可放入 `assets/speed-art/卡号.png` 或素材包的 `local/speed-art/卡号.png`。
- 添加图片后重启服务并刷新网页。缺图时会使用程序绘制的卡面。
- 需要批量检查预组、YDK 或 TXT 的卡号时，可在根目录运行 `python -X utf8 tools/fetch_card_images.py --dry-run`。仅此可选工具需要 Python 3.10 以上版本。工具不内置图源，配置有权使用的图源和保存目录请看 [卡图脚本说明](../tools/README.md)。

## 背景音乐（可选）

把自己的 MP3 文件直接放进 [assets/music](../assets/music/) 目录，刷新游戏页面后点击「准备起跑」。例如放入 `01 开场.mp3`、`02 追逐.mp3`，游戏会按文件名的数字顺序播放，最后一首结束后回到第一首。只有一首时会单曲循环。

- 右上角「设置」中的「背景音乐」可单独暂停或继续，拖动旁边的滑块可实时调整背景音乐音量（默认 30%，范围 0–100%）。音量和开关状态保存在当前浏览器。同屏双人共用一个播放器。语音与音效由「语音与音效」控制。
- 空目录会隐藏音乐按钮。只读取当前目录，不扫描子目录。损坏的曲目会跳过，全部无法播放时自动暂停。
- 普通版和本地素材包版共用这个目录。音乐由本机游戏服务提供，能连接该服务的人也能访问这些曲目。发行包不含音乐，Git 默认忽略该目录中的个人文件。

## 下载与中文资料

决斗数据库优先请求压缩传输，进度与速度按解压后的数据量显示。每 3 秒检查一次，平均速度低于 512 KiB/s 时会同时尝试下一来源，采用最先通过校验的文件。首选节点支持压缩时，7.63 MiB 的主库实际传输约 1.77 MiB。

规则脚本使用 8.06 MiB 的完整 `scripts.tar.gz`，慢源切换方式与卡库相同。启动时在内存读取脚本，无需逐个解压到磁盘。已有完整解压目录的旧版可继续离线使用。

Windows 默认在 `%LOCALAPPDATA%\RidingDuel-Open` 下的 `databases` 和 `scripts` 分别缓存数据库与规则压缩包。解压新版时，同一用户可直接复用通过 SHA-256 校验的相同版本文件。清理共享缓存不影响项目内已有的文件。

启动脚本依次检查 Node.js、npm 包、决斗依赖，再加载引擎。便携版 Node.js 使用 curl 进度表，npm 显示各包的请求耗时。卡库和规则脚本显示百分比、已下载大小、总大小和速度。中文资料包大小不固定，下载中显示已下载大小和速度。100% 表示文件传输结束，还要等待校验、解压和服务启动。

- 默认先试镜像，失败后自动尝试上游。Node.js 和 npm 包优先走 npmmirror，决斗数据库优先使用 Fastly 的 jsDelivr 节点，规则脚本优先走 gh-proxy.com。Node.js、数据库和脚本按固定 SHA-256 校验，npm 包按锁文件校验。要优先走上游，在项目目录的命令提示符中先执行 `set RD_SOURCE=official`，再运行 `Start.cmd`。
- 首次缺少中文资料时会尝试从百鸽同步卡名和说明，不含卡图。已有素材包中文资料时跳过。缓存位于 `engine/cache/cn.json`。如需跳过同步，启动前执行 `set RD_CN=0`。
- 同步失败也能玩，六套预组内置中文摘要。自组卡中未收录的效果可能显示英文。可在游戏关闭后运行 `node engine/sync-cn.mjs` 重试。使用便携版时，也可在 PowerShell 中运行 `& (Get-ChildItem .runtime/node-*/node.exe | Select-Object -First 1).FullName engine/sync-cn.mjs`。重启游戏服务后生效。

## 画质与性能

准备界面和对局中，点击右上角的「设置」可调整画质、快捷出牌、语音与音效、背景音乐及音量。设置即时生效，按 Esc 或点击窗口外即可关闭。打开设置不会暂停对局。默认使用「自动」，按窗口大小、设备像素比和近期帧率升降 3D 分辨率。显示的数字是渲染高度。开场硬件渲染最高 540p，软件渲染最高 450p。准备、倒计时和争夺先攻期间只降档，进入决斗后持续流畅才逐级升至匹配窗口的档位。低于 30 FPS 时最低可降至 640×360。固定档位从 540p 到 4K，切换不打断对局，同一浏览器和端口会记住选择。手牌和文字独立渲染。

启动时向浏览器请求高性能 WebGL 2，硬件渲染优先开启抗锯齿。浏览器和操作系统决定实际显卡。检测到软件渲染时尝试关闭抗锯齿，自动档最高 720p。网址参数可临时指定画质，例如 `&quality=auto`、`&quality=high`（900p）或 `&quality=ultra`（1440p）。在下拉框重新选择会移除画质参数。

### F3 性能面板

对局中按 F3 显示或收起面板，双屏下可同时查看两侧。每次打开页面默认隐藏，旧链接中的 perf 参数也不会自动开启。用相同的窗口大小和画质做对比，避免把动态降分辨率当成优化收益。

- FPS 和帧耗时按最近 3 秒的动画回调统计，屏幕实际呈现的帧数可能更少。最低 FPS 来自最慢一帧。P95 表示 95% 的帧不超过该耗时。60 FPS 的每帧预算约 16.7 毫秒，120 FPS 约 8.3 毫秒。
- CPU 显示每帧主循环回调的平均耗时，包含 Three.js 提交时间，不含服务器、其他事件和浏览器合成。GPU 显示最近一次异步测得的 3D 渲染耗时，不含 HUD。两项可以重叠。部分浏览器会限制计时或显卡信息。
- 绘制次数、三角形、纹理和几何体按 WebGL 渲染器统计。JS 堆为浏览器提供的近似值，不代表显存。开局前会预编译常用演出材质。
- 报告卡顿时请记录出现的动作、当前分辨率、显卡、P95 和峰值。若显卡行显示 SwiftShader，则当前页面正在使用软件渲染。

## 开发与测试

先看[代码目录与运行流程](architecture.md)。

在仓库根目录运行以下命令。非 Windows 环境需要 curl 和 unzip，当前实测平台为 Windows。

```sh
npm ci
npm start
```

- npm test 会执行引擎、驾驶、场地保护、随机起手和双人房间测试，测试房间由系统分配临时端口。
- 运行 `npm run check` 做完整检查，运行 `npm run stress` 做切图与对战压力测试。详见[本地备份、诊断和复盘](local-checks.md)。
- npm start 默认绑定 127.0.0.1:5210。可在启动前设置 PORT。注意不要使用旧演示版端口。
- 首次启动根据 [setup.mjs](../setup.mjs) 中的固定版本以及 [规则包校验信息](../tools/scripts.mjs) 校验依赖，存入 .runtime。之后可离线启动。如果下载失败请检查网络并重试。校验失败时请先核对上游，勿跳过校验。
- 不含公网服务、账号或匹配系统。卡池没有逐卡验证，副卡仅随 YDK 保存，部分特殊选择及规则仍待完善。
