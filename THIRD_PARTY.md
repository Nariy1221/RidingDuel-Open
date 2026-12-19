# 依赖与素材说明

本项目按 GNU AGPL 第 3 版发布可授权的自有代码。许可证不授予第三方游戏名称、商标、卡片美术、角色、音乐或数据库的权利。若分发构建产物，请单独核对所有打包内容的许可、版权声明和对应源码义务。

## 运行时依赖

- Windows 启动器可在项目内下载 [Node.js 便携版](https://nodejs.org/dist/v22.24.0/)，源码 ZIP 不包含运行时。依赖可能通过 npmmirror、jsDelivr、gh-proxy.com 镜像下载，详见 README。

- [Three.js](https://github.com/mrdoob/three.js)、[esbuild](https://github.com/evanw/esbuild)、[ws](https://github.com/websockets/ws) 使用 MIT 许可证。具体版本和完整性记录见 package-lock.json。
- [ocgcore-wasm 0.1.7](https://github.com/n1xx1/ocgcore-wasm) 的 npm 包标注 MIT。其包含的 [EDOPro core](https://github.com/edo9300/ygopro-core) 另有 AGPL 要求。此源码包不附带二进制。若另行打包 WASM，请先确认构建它的对应源码及许可，不能仅引用包装层许可证。
- [Project Ignis CardScripts](https://github.com/ProjectIgnis/CardScripts/tree/35c181d29d86d0cb9b457069ba466c88dab3d20f) 由 Project Ignis 贡献者提供，AGPL-3.0-or-later。原始脚本、作者信息与 COPYING 保留于首次下载的 `.runtime/scripts.tar.gz` 中。engine/engine.mjs 在加载时对两张常驻场地添加保护。engine/printed-rules.mjs 针对上述固定版本的高速魔法脚本，在内存中匹配并替换部分 Lua 片段以适配印刷规则。两者均不改磁盘上的上游文件。
- [BabelCDB](https://github.com/ProjectIgnis/BabelCDB/tree/59c0a67a6b774af3bd43e506d31ab6946c01124e) 提供 cards.cdb 和 cards-unofficial.cdb。自动安装时从上游或镜像获取，未随源码仓库提供或另行授予数据库再分发权。
- 卡号和卡名用于与决斗引擎及 YDK 互操作。牌池索引整理自原型阶段的卡片资料，包括百鸽、YGOPRODeck 及 Project Ignis 数据。engine/pool/speed-cn.txt 收录项目整理的高速魔法中文摘要。缺少中文资料时，首次启动默认从[百鸽](https://ygocdb.com/api)同步文字，可设 `RD_CN=0` 关闭同步，缓存不进仓库。大规模再发布前请核对索引数据和各来源的使用条件。

## 本地离线依赖包

独立离线包包含对应架构的 Node.js 22.24.0 可执行文件及其 LICENSE、锁文件指定的运行库（含 esbuild 平台二进制和 ocgcore-wasm）、以上两份数据库、CardScripts 归档及百鸽中文文字缓存。离线包仅供本地测试，未纳入源码 ZIP。各组件保留原有条款，项目的 AGPL 许可不覆盖这些独立数据与依赖。公开提供此包前需核对数据库及文字的再分发许可、二进制对应源码与各项声明。包内的来源链接不能代替该核对。

## 视觉与声音

公开版的车辆、骑手、机械投影、发光纹理及提示音由代码生成。没有附带从 Wii 提取的模型、骨骼轨迹、特效图集、原作卡图、配音、动画片段或剪辑配乐。请只使用你可合法使用的素材。

若修改此程序并向网络用户提供服务，请同时按 LICENSE 第 13 条等适用条款提供相应版本的完整对应源码。
