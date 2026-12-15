# 使用本地素材包

## 安装和切换

1. 先按 [README](README.md) 任选一种方式准备游戏。离线依赖包解压到游戏目录，素材包单独存放。只使用可信且有使用权限的素材包。将素材解压到独立文件夹，不要把文件覆盖到游戏源码。
2. 将含有 local 或 sprint 的文件夹拖到 **StartPack.cmd** 上。也可以把该文件夹命名为 **Pack** 放在 StartPack.cmd 旁边，以后双击即可。
3. 等终端显示读取的文件数量及网址，再打开本次终端打印的游玩链接。默认端口 5211 被占用时会自动换端口。切换素材前用 Ctrl+C 关闭旧的素材版窗口，再启动并刷新页面。
4. 回到默认版只需双击 **Start.cmd**，使用启动窗口里的链接。两个端口的浏览器存档独立，需要时用 YDK 转移自组卡。

不要运行素材包中的脚本或安装器。更新游戏时保留外部素材目录，拖到新版本启动器即可。程序不会主动下载素材，亦不会修改源文件。不要将私人包提交到 Git 或附在发行包中。

想按卡号补图，可以参考[卡图工具说明](tools/README.md)，用 `-o` 指向素材目录下的 `local/pics`。

## 目录约定 v1

以下项目均可选，文件直接放在对应子目录。已有符合此布局的本地工程也能作为素材目录。仅提供卡图时只需建立 local/pics。

```text
Pack/
  pack.json                    可选队名
  local/
    pics/                      卡号.jpg、卡号.png、卡号.webp、cover.jpg
    assets/                    语音、扩展模型与备用卡图
    speed-art/                 高速魔法卡号.png
  sprint/
    driving.json               可选驾驶动画，需与两位骑手的关节顺序、绑定姿态匹配
    riders.json                两位骑手及车辆
    rider-joints.json          对应受击骨架，与 riders 成套
    monsters.json              基础怪兽
    portraits.json             怪兽插图数组
    tiles.json                 召唤特效
    joints.json                攻击骨骼，与 attack-tiles 成套
    attack-tiles.json          攻击图集
```

- 可选 pack.json 示例为 `{"names":["晨星","流火"]}`。每个名字最多十个字符。不提供时沿用默认队名。
- 可选 local/cache/cn.json 可带入本地中文卡名及效果缓存，格式与 engine/sync-cn.py 生成的文件一致。仅导入可信的资料。
- 卡号采用十进制，不补前导零。备用卡图为 assets/card加卡号.png，卡背为 assets/cardBack.png。修改图片后重启并刷新。
- WAV 语音按事件名命名，例如 start1.wav 和 start2.wav。其余键见 server/direction.mjs 和 racing/motion.mjs。未提供的键使用合成音。
- 模型和动画沿用项目的专用 JSON 数据结构，读取代码见 effects/pack/。扩展模型使用 local/assets/m 加两位编号及 .json。普通 GLB、FBX 或改后缀的文件不能直接使用。
- 缺少整组数据时保留默认效果。成对数据仅提供一份时跳过该组。格式错误可能导致启动或渲染失败，遇到问题请先切回默认版，再逐组检查文件。素材包不替换程序和卡片规则。`local/cache/cn.json` 可为相同卡号提供优先显示的中文资料。

## 怪兽卡号匹配

[模型对应表](engine/model-cards.mjs) 中，数组下标对应 m00 至 m31，值为游戏卡号。基础五只按 m03、m04、m01、m00、m05 的顺序保存在 `sprint/monsters.json`。其余 27 只放在 `local/assets/mNN.json`。例如黑蔷薇龙为 `m14.json`，青眼白龙为 `m31.json`。文件名区分大小写，编号不足两位时补零。组卡页的「有模型」按启动时发现的文件筛选，增加文件后需重启服务。

支持独立提供扩展模型。游戏在自己的手牌和双方公开怪兽需要时加载对应数据，同一模型在当前页面复用。扩展文件缺失或读取失败时使用通用模型。支持假面骑士 LV3 和 LV7，没有独立 LV5 模型。

## 维护者检查

使用 npm test 检查部分素材、文件筛选、默认回退与决斗流程。发布请从已审核的 Git 提交生成归档，不要对工作目录整体压缩。素材许可与程序许可独立，公开提供包之前需确认每项素材的再分发权。

## 角色专属语音

在 Pack/local/assets 下放入自己有权使用的 WAV 文件，重启素材版。文件名由角色、事件和十进制卡号组成，区分大小写。游星使用 YOU，杰克使用 JAK。事件为 Tune（素材确认后的咏唱）、Summon（公开登场）、Attack（攻击宣言）、Effect（怪兽效果）。例如流星龙使用 YOUSummon24696097.wav，真红莲新星龙使用 JAKSummon97489701.wav。

完整召唤录音建议拆分咏唱和报卡名，Tune 与 Summon 成对提供。只有报卡名时可仅提供 Summon，保留既有前奏。缺少对应录音会沿用现有台词。里侧放置不会读出卡名。
