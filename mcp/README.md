# 潮绘 2.0 的本机 MCP

这是手写开场的本机工具。只想在浏览器里使用时，运行项目根目录下的 `node mcp/site.mjs` 就够了。它与 MCP 各自独立，网页没有执行本机命令的接口。

## 安装

准备 Node.js 20 或更新版本、含 libx264 的 FFmpeg 和 Codex CLI。在项目根目录执行以下 PowerShell 命令。注册命令会把当前路径写入 Codex，请保留此目录。已有同名服务时请先核对 `codex mcp get tide-splash`。

```powershell
npm ci --prefix mcp --ignore-scripts
$node = (Get-Command node.exe).Source
$ff = (Get-Command ffmpeg.exe).Source
$server = (Resolve-Path .\mcp\server.mjs).Path
$studio = Join-Path $HOME 'TideSplash'
codex mcp add tide-splash --env "TIDE_HOME=$studio" --env "TIDE_FFMPEG=$ff" --env "TIDE_ECO=1" -- $node $server
codex mcp get tide-splash
```

新建会话并让 Codex 调用 `tide_catalog`。若工具还没列出，重新打开客户端。移除连接可用 `codex mcp remove tide-splash`。详见 [Codex 的 MCP 说明](https://developers.openai.com/codex/mcp/)。

## 一句话开始

> 用潮绘的 tide-splash 做 hello world 一笔入夜，先给我看六格分镜，停在夜色里的图标。

> 签名改成「菲比」，配色用星砂，镜头选星轨穿行。保存一份网页能接着编辑的方案。

> 用 input 里的 my.tide.json 导出 4K、60 帧的 MP4 和启动包，保留已有的桌面快捷方式。

| 工具 | 用途 |
| --- | --- |
| `tide_catalog` | 查看镜头、落款、预设、画幅和目录。传入 `includeFiles: true` 才返回可选的素材文件名。 |
| `tide_plan` | 在 input 创建可编辑的方案。可从已有 draft 开始，覆盖选项，不覆盖原文件。 |
| `tide_preview` | 返回六幅静态分镜。传入秒数 at 则只看指定时刻。 |
| `tide_export` | 在 renders 新目录生成 splash.mp4、plan.tide.json 和 codex.zip。可用 `bundle: false` 跳过 ZIP，或 `checkOnly: true` 检查参数、素材文件和入点，不编码。 |

六种一镜到底分别为 `night` 追笔勾勒、`astral` 穿越星环、`sea` 俯冲入水、`petals` 追蝶花开、`signal` 旋退翻片、`summit` 升空月蚀。[查看分镜](../README.md)。

默认的 `hold` 保留各自的图标场景，也可接 `dark`、`light` 或 `photo`。每款的签名完成和镜头出发时间各有区别。用 `cue` 选择 `write` 或 `turn` 时，声音会跟随当前镜头。完整参数见 [方案定义](../ink/recipe.mjs) 和 [工具定义](server.mjs)。

在网页保存 .tide.json，把方案放入 `TIDE_HOME/input`。只填写文件名。自选图片、录音也放在同一文件夹。签名可以用 text、signature 或 signatureImage。照片和签名图片支持 PNG、JPEG、WebP，单张限 50 MiB 和 6400 万像素。声音支持 WAV、MP3、M4A、AAC、OGG、Opus、FLAC，限 12 MiB。推荐两端共同使用不超过 60 秒的音频。要用 SVG、PDF 收尾，请在网页中导出。网页导入含图片或声音的方案时，重新选择媒体文件。示例文件见 [hello-world.tide.json](hello-world.tide.json)。

## 本机边界

- MCP 通过 stdio 连接，CPU 绘制和编码。默认 `TIDE_ECO=1` 时使用较低优先级和一个视频编码线程。同一进程一次只执行一个渲染任务。需要加快编码可指定 `TIDE_ECO=0`。部分设备在 4K 长片超时时，可在该服务的 Codex 配置段设置更长的 `tool_timeout_sec`。
- 工具只接收 input 内的普通文件，拒绝路径和链接。不自动安装启动器。导出 ZIP 使用与网站相同的文件结构，含视频、清单与安装说明。
- 方案可包含手写笔迹和素材文件名。分镜、结果路径和显式请求的文件名会返回给所连接的客户端。注意不要公开私密内容。
- 网页和本机按同一份镜头时间表渲染。字体、抗锯齿和编码器可能让像素存在细微差异。

## 验证

```powershell
$tests = (Get-ChildItem -LiteralPath tests -Filter '*.test.mjs').FullName
node --test --test-concurrency=1 $tests
npm test --prefix mcp
$env:TIDE_RENDER_TEST = '1'
npm test --prefix mcp
```

最后一项需要 FFmpeg，实际导出一个五秒的 1080p 视频和 ZIP。测试只使用自己的临时目录。

实现使用 [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)、[Node Canvas](https://github.com/Brooooooklyn/canvas)、[image-size](https://github.com/image-size/image-size) 和 [Zod](https://github.com/colinhacks/zod)。[FFmpeg](https://ffmpeg.org/) 由使用者自行安装。依赖遵循各自许可。
