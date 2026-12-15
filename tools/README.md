# 按卡号补充卡图

这是可选的命令行工具，游戏启动和对局都不会调用它。需要 Python 3.10 或更新版本，仅使用标准库。以下命令在项目根目录运行。Windows 上如果找不到 python，可以用 py -3 替换。

## 先看看缺哪些图

```powershell
python -X utf8 tools/fetch_card_images.py --dry-run
```

默认读取 engine/pool 下的废二强化和红莲魔强化两套 YDK，包含主卡组、额外卡组和副卡组。当前两套合计 70 个不同卡号。预览只检查选定输出目录的同名非空图片，不会访问网络或创建文件。它不会检查其他目录里的备用图，所以待下载数量可能多于游戏里实际显示的占位图数量。

## 选择图源和保存位置

工具不内置图源。请使用你有权访问和保存的图片服务，遵守该服务的使用条件与频率限制。示例中的 example.org 仅用于展示格式，请把整个地址替换成你自己的模板，保留 `{id}`。它会被替换为十进制卡号。

**默认版**使用 assets/pics，直接运行下面的命令。

```powershell
python -X utf8 tools/fetch_card_images.py --url "https://example.org/cards/{id}.webp"
```

**素材版**建议写到使用中的 Pack/local/pics。若 Pack 放在项目外，请将路径换成实际目录。先预览，再下载。

```powershell
python -X utf8 tools/fetch_card_images.py -o "Pack/local/pics" --dry-run
python -X utf8 tools/fetch_card_images.py -o "Pack/local/pics" --url "https://example.org/cards/{id}.webp"
```

完成后关闭原来的游戏服务，重新启动 Start.cmd 或 StartPack.cmd，再刷新网页。Pack/local/pics 优先于 Pack 的备用图。只需换图时也可以手动放入卡号命名的完整竖版图片，如 `44508094.jpg`。卡背请手动保存为 `cover.jpg`。请勿将私人图片或含访问凭据的地址提交到仓库。

## 自己选卡

支持同时传入多个 YDK、UTF-8 TXT 或目录。目录只读取第一层 TXT 和 YDK。TXT 每行一个数字卡号，空行、以 # 或 ! 开头的行会被忽略。重复卡号只处理一次。

```powershell
python -X utf8 tools/fetch_card_images.py "我的卡组.ydk" "补图.txt" --dry-run
python -X utf8 tools/fetch_card_images.py "我的卡组.ydk" "补图.txt" --url "https://example.org/cards/{id}.png" -j 1
```

## 失败和重试

下载结果按文件头保存为 WebP、JPEG 或 PNG。默认跳过已有的同卡号非空图片。若图源没有高速魔法等卡片，游戏仍可使用备用图或占位图。下载图片不会添加新卡或修改规则。

本次有失败时，工具将失败卡号写入输出目录的 failed.txt，并返回退出码 1。成功时返回 0，不会清掉以前的失败清单。下面以默认版为例，Pack 用户还需指定相同的 -o 目录。

```powershell
python -X utf8 tools/fetch_card_images.py "assets/pics/failed.txt" --url "https://example.org/cards/{id}.webp" --retries 2
```

| 参数 | 用途 |
| --- | --- |
| --dry-run | 预览，配合 -o 检查指定目录 |
| --url | 包含 {id} 的 HTTP 或 HTTPS 模板 |
| -o / --out | 自定义输出目录 |
| -j / --jobs | 并发数，默认 2 |
| --timeout | 单次请求超时秒数，默认 20 |
| --retries | 每张图最多尝试次数，含第一次，默认 3 |
| --referer | 图源文档要求时设置请求来源 |
| --force | 忽略已有图片重新下载，会替换同名文件。若新旧扩展名不同，旧图会保留，请手动确认只留需要的版本。 |
