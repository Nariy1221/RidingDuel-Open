# 使用本地素材包

## 安装和切换

1. 先按 [README](README.md) 任选一种方式准备游戏。离线依赖包解压到游戏目录，素材包单独存放。只使用可信且有使用权限的素材包。将素材解压到独立文件夹，不要把文件覆盖到游戏源码。
2. 将含有 local 或 sprint 的文件夹拖到 **StartPack.cmd** 上。也可以把该文件夹命名为 **Pack** 放在 StartPack.cmd 旁边，以后双击即可。
3. 等终端显示读取的文件数量及网址，再打开本次终端打印的游玩链接。默认端口 5211 被占用时会自动换端口。切换素材前用 Ctrl+C 关闭旧的素材版窗口，再启动并刷新页面。
4. 回到默认版只需双击 **Start.cmd**，使用启动窗口里的链接。两个端口的浏览器存档独立，需要时用 YDK 转移自组卡。

不要运行素材包中的脚本或安装器。更新游戏时保留外部素材目录，拖到新版本启动器即可。程序不会主动下载素材，亦不会修改源文件。不要将私人包提交到 Git 或附在发行包中。

想按卡号补图，可以参考[卡图工具说明](tools/README.md)，用 `-o` 指向素材目录下的 `local/pics`。在这里新增、替换或删除卡图都不会改变赛前显示的素材包版本。保留原来的 `pack.json`，重启游戏服务后刷新页面即可加载新图。

## 地图扩展

默认版只提供逐光环道。旧版素材包可继续使用，缺少地图时只开放初始赛道，不会删除浏览器保存的路线。启用匹配版本后，房主可在起跑前切图，也可导入自定义路线。双人房间共用房主的赛道。

可选的 maps 目录与 local、sprint 同级。routes.json 包含路线和默认参数，themes.js 包含浏览器使用的场景绘制代码。二者必须与 server/map-pack.mjs 中审核过的 SHA-256 值完全匹配，改动换行符也会使校验失败。服务端只读取一次文件内容，在内存中校验通过后才将场景模块编入浏览器脚本。不要手动运行包内文件。任一文件缺失或版本不匹配，程序会跳过整组地图，其他合规素材仍可用。

增强地图需要同时保留基础地图包的两个文件。在支持增强地图的版本中，将增量包的 `Pack/maps/enhanced/` 合并到现有素材包的同名位置，用 `StartPack.cmd` 重启。起跑前在设置中可看到 22 个内置选项，包括 6 条反向路线。若仍是 9 个选项，请检查源码版本和增强包是否配套。

增强包中的路线、场景模型及浏览器绘制模块逐项按 `server/course-files.mjs` 的文件长度和 SHA-256 校验。缺失或不匹配时整组增强内容停用，基础地图和其他可用素材保留。服务端只使用校验后的内存副本。增强模块参与浏览器打包，切勿自行执行。

地图扩展与源码分别保存。带包运行的客户端脚本包含额外代码和素材，请勿把运行时脚本、缓存或素材包混入源码发布。自定义路线请用游戏设置里的 JSON 导入功能，不要编辑地图扩展。

## 目录约定 v1

以下项目均可选，文件直接放在对应子目录。已有符合此布局的本地工程也能作为素材目录。仅提供卡图时只需建立 local/pics。

```text
Pack/
  pack.json                    可选队名与语音配置
  maps/                        可选的配套扩展
    routes.json
    themes.js
  local/
    pics/                      卡号.jpg、卡号.png、卡号.webp、cover.jpg
    voices/                    两个座位的语音配置（可选）
    assets/                    语音、扩展模型与备用卡图
    speed-art/                 高速魔法和高速世界（511600373、511600374）的卡号.webp 或卡号.png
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

- 高速魔法优先使用 `local/speed-art/卡号.webp`。同号的 `local/pics` 图片和旧版 `speed-art` PNG 依次作为备用。换包时先将旧 Pack 文件夹移到别处备份，再将含 Pack 文件夹的压缩包解压到游戏根目录，避免旧文件占用空间。只识别 speed-art PNG 的旧版游戏需要更新后再用独立目录中的 WebP。
- 可选 pack.json 示例为 `{"names":["晨星","流火"]}`。每个名字最多十个字符。不提供时沿用默认队名。
- 可在 pack.json 中增加 `"release":{"version":"1.2.0","minGame":"0.13.0","maxGame":"0.13.9"}`，分别表示素材包版本、最低和最高本体版本（含边界，最高版本可省略）。赛前顶栏按适配范围标红需要更新的一侧。
- 可选 local/cache/cn.json 可带入本地中文卡名及效果缓存，格式与 engine/sync-cn.py 生成的文件一致。仅导入可信的资料。
- 卡号采用十进制，不补前导零。备用卡图为 assets/card加卡号.png，卡背为 assets/cardBack.png。修改图片后重启并刷新。
- WAV 语音按事件名命名，例如 start1.wav 和 start2.wav。角色台词按下方配置选择。
- 模型和动画沿用项目的专用 JSON 数据结构，读取代码见 effects/pack/。扩展模型使用 local/assets/m 加两位编号及 .json。普通 GLB、FBX 或改后缀的文件不能直接使用。
- 缺少整组数据时保留默认效果。成对数据仅提供一份时跳过该组。格式错误可能导致启动或渲染失败，遇到问题请先切回默认版，再逐组检查文件。素材包不替换程序和卡片规则。`local/cache/cn.json` 可为相同卡号提供优先显示的中文资料。

## 怪兽卡号匹配

[模型对应表](engine/model-cards.mjs) 中，数组下标对应 m00 至 m31，值为游戏卡号。基础五只按 m03、m04、m01、m00、m05 的顺序保存在 `sprint/monsters.json`。其余 27 只放在 `local/assets/mNN.json`。例如黑蔷薇龙为 `m14.json`，青眼白龙为 `m31.json`。文件名区分大小写，编号不足两位时补零。组卡页的「有模型」按启动时发现的文件筛选，增加文件后需重启服务。

支持独立提供扩展模型。游戏在自己的手牌和双方公开怪兽需要时加载对应数据，同一模型在当前页面复用。扩展文件缺失或读取失败时使用通用模型。支持假面骑士 LV3 和 LV7，没有独立 LV5 模型。

救世星龙的登场粒子随 `local/assets/actor7841112.json.gz` 提供。可选字段 `entryParticles` 包含 18 组起始帧和第 99 至 179 帧的顶点坐标。旧包缺少此字段时，登场动作和翼光照常播放，仅省略粒子。

## 维护者检查

使用 npm test 检查部分素材、文件筛选、默认回退与决斗流程。发布请从已审核的 Git 提交生成归档，不要对工作目录整体压缩。素材许可与程序许可独立，公开提供包之前需确认每项素材的再分发权。

## 角色专属语音

在 `Pack/pack.json` 增加 `"voices":["first","second"]`，依次读取 `local/voices/first.json` 和 `local/voices/second.json`。每份文件最多 1 MiB。录音键对应 `local/assets/` 下有权使用的 WAV 文件名，省略扩展名，只用英文字母与数字，区分大小写。更换后重启。最小示例用以下结构。

```json
{
  "version": 1,
  "events": {"normal": ["normalA","normalB"], "special": "specialA", "monster": "effectA"},
  "cards": {"123": {"Summon":"nameA","Tune":"chantA","Attack":"attackA","EffectField1For":"secondA"}},
  "chainMs": {"effectA": 900},
  "tuningMs": {"chantA": 1300}
}
```

- `events` 支持单条或轮换列表。通用场景有 draw、battle、end、endDanger、set、normal、special、extra、attack、strike、magic、trap、monster、danger、hit、block、destroy、support、opponentExtra、loss、victory、victoryHigh、pass、passReply。bump 按轻碰两条、重碰两条提供。chainMs 和 tuningMs 用毫秒指定效果节拍、咏唱后下一步的额外等待。
- `cards` 按游戏实际十进制卡号索引。Tune 和 Summon 配对提供，只有报卡名可仅提供 Summon。里侧放置不读卡名。Attack 用于攻击宣言。Spell、Trap 对应首次发动，SpellEffect、TrapEffect 对应表侧留场再发动，GraveEffect 对应魔陷墓地发动。结算和被无效时不重复。
- 怪兽优先匹配 EffectOnSummon、素材效果 EffectMaterialShort 或 EffectMaterial，再按区域和序号、仅序号、仅区域、通用 Effect 依次查找。区域用 Hand、Field、Grave、Banished。序号从 0 开始，例如 EffectField1For、EffectSlot0For。materialSlot 指定墓地素材效果序号，无描述时填 null。
- 可选的 shortSummon、shortField 优先使用短句，namedSummon、namedAttack、fallbackGrave、fallbackEffect、outsideEndSlot0 提供备选台词。allowTune 允许单独咏唱，shortTune、配合 materials 的 comboTune 和 fallbackTune 依次补位。quietArrival 可关闭对手登场反应。
- 没有 voices 字段的旧包沿用原先的编号和文件名约定，见 `server/legacy-voices.mjs`。声明 voices 后只用配置中的映射。配置损坏或引用不存在的音频会跳过角色语音组并报告 voices，保留其他素材。
