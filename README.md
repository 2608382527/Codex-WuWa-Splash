# 潮绘 · Codex WuWa Splash

**把喜欢的图片做成 Windows 版 Codex 的有声启动动画。** 爱弥斯挥手，樱花沿着手势飞到同伴身边。伞沿的雨滴落到水面，涟漪带出一整个秋天。每张画都从能讲故事的局部开始。收笔时响起第一句对白，第二句保留角色自己的停顿。

[**下载 Windows x64 便携包**](https://github.com/2608382527/Codex-WuWa-Splash/releases/download/v1.2.0/Codex-WuWa-Splash-v1.2.0-win-x64.zip)　·　[版本与校验文件](https://github.com/2608382527/Codex-WuWa-Splash/releases/tag/v1.2.0)　·　[素材和录音出处](docs/SOURCES.md)　·　[制作 Skill](skills/codex-wuwa-splash/SKILL.md)

[![二月 · 向春而行的午后，爱弥斯挥手，花瓣随人物和背景依次显现](docs/cal02.webp)](Web/shows/cal02.mp4)

**二月 · 向春而行的午后**　爱弥斯　[播放有声成片](Web/shows/cal02.mp4)　·　10.15 秒

| [十一月 · 共伞听秋雨](Web/shows/cal11.mp4) | [达妮娅 · 泡影的梦](Web/shows/bubble.mp4) |
| --- | --- |
| [![从伞骨开始，雨滴沿伞沿下落](docs/cal11.webp)](Web/shows/cal11.mp4) | [![球面星芒起笔，粉蓝泡影浮起](docs/bubble.webp)](Web/shows/bubble.mp4) |
| 锁暝 · 伞骨、雨线与红枫 · 9.55 秒 | 达妮娅 · 折射、涟漪与泡泡 · 9.67 秒 |

首页动图无声。点击片名可打开 MP4 文件页。**下载包内含这三支 1080p 60 帧有声成片**，每支都有两句中文原声、同步字幕和 Codex 进度条。另附 26 个预设的配置与出处。其余作品的原始素材需自行准备。

## v1.2.0 · 逐镜手记

解压后打开 **`Preview.html`**，点选「落笔、显色、引镜、收笔、转景、全景」任一格，即可停在对应画面。每支片附有起笔的理由，勾选连播即可连续观看三支有声演示。

[![二月的六帧分镜，从挥手到樱花路](docs/cal02-strip.jpg)](Web/shows/cal02.mp4)

20 个绘图预设分成三种风格。电影式用视线和动作引导镜头，手绘式顺着笔触和颜色铺开，PV 式用光影与轮廓转场。镜头移动时，人物保持稳定。可以在[逐支设计说明](docs/SOURCES.md#逐镜设计)里对照每张画的起笔与转场。

## 下载后告诉 Codex

下载上面的 **win-x64.zip**，完整解压到想保留的位置。在 Codex 中选中解压的文件夹，或者把 ZIP 的本地路径发给 Codex，然后复制这句话。

> 请帮我配置这个潮绘启动动画包。若还在 ZIP 里，先完整解压到我的用户目录长期保存。看一下 README 和包里的 Skill，保留我原来的 Codex 快捷方式与已有作品，另建一个带动画的入口，安装配套 Skill，先给我播放二月的有声预览。不要修改客户端或系统音量。

- **想先看看**　双击 `Preview.html`，在浏览器里点播或连播。也可以运行 `PlayAll.exe`。预览不计入轮换。
- **想直接用**　双击 `CodexSplash.exe`。客户端同步打开，按 Esc、空格、回车或单击可跳过普通开场，切到别的程序也会结束。进度条显示动画播放进度。
- **想手动安装**　在解压目录运行下方命令。新入口叫“Codex · 潮绘”，指向当前文件夹，请保留该目录。系统需要 Windows x64、Store 版 Codex 和 Edge WebView2 Runtime。未安装游戏也能用。

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\Install.ps1 -Skill -Preview
```

只装 Skill 可以加 `-NoShortcut`。安装脚本会保留已存在的同名 Skill 和指向其他位置的同名快捷方式。移除时先备份自己的作品，再移走新增入口和解压目录。轮换记录和播放缓存位于 `%LOCALAPPDATA%\CodexWuWaSplash`。

## 用自己的图片制作开场

把图片和已有录音交给 Codex，告诉它你希望从哪里落笔。只有一张图也可以先做无声预览。

> 用 $codex-wuwa-splash 把这张图做成一支开场。先勾勒手里的相机，镜头对焦后拉远，把四个人收入同一张合影，让背景随光圈打开。用我附的两段录音，字幕靠左，在收笔时开口。先预览，保留原图和原来的作品。

也可以用包里的导入工具。这个例子从16:9 画布宽度的 72%、高度的 68% 处起笔。将路径和文字换成自己的内容。省略配音及字幕参数即可制作无声版。

```powershell
.\Import-Photo.ps1 -Image .\photo.png -Preset camera -X 0.72 -Y 0.68 -Side left -Voice1 .\first.wav -Voice2 .\second.ogg -Speaker '旅人' -Line1 '准备好了吗？' -Line2 '一起出发吧。'
.\PlayAll.exe --one camera
```

导入支持 PNG、JPG、WebP 和成对的 WAV、OGG、MP3、M4A。每段录音须在 0.15 至 12 秒之间，两段合计不超过 17 秒。图片等比放入画面。程序按指定位置寻找附近的轮廓，自动提取线条并估计主体范围。新图使用所选预设的节奏与配色，精修演示另有逐张绘制的笔触。要细致分离发丝、伞骨和背景人物，可按[制作说明](skills/codex-wuwa-splash/references/workflow.md)添加手工路径和蒙版。

个人作品保存在 `Web/custom/预设名/`。每个预设一个位置，重复导入会保留旧作。同一位置优先播放个人作品，其次是 `Web/shows` 的成片，最后使用源图配音方案。把对应的个人作品目录移出即可恢复。可选模板和声音索引见[预设清单](Web/presets.json)。已有兼容的语音库 ZIP 时，使用[本地配音导入器](skills/codex-wuwa-splash/scripts/import_voices.py)检查和导入，录音不会上传。

## 播放规则

| 模式 | 行为 |
| --- | --- |
| 刚解压的三支示例 | 三支一起随机，每轮各播一次，跨轮避开上一支 |
| 配置自己的作品后 | 常规区最多 14 支，按轮随机。当月月历独立计次，在 1–10 日、11–20 日和 21 日至月底首次启动时插播一次。没有当月素材就跳过 |
| 原片与交互 | 20 个绘图预设以外，还有 4 个直接视频、1 个归档视频和 1 个交互入口。素材齐全才会进入轮换 |

`PlayAll.exe --demo` 点播二月，`--one cal11` 点播十一月。可用 `--ink`、`--calendar`、`--festival` 分组预览。重复的月历会顺延到下一次机会，错过的时段不补播。原图里的日历年份保持不变。

## 从源码构建

Windows x64、PowerShell、.NET Framework 4.8。运行 `.\build.ps1 -OutputFolder dist -Test`。默认从 NuGet 获取锁定版本的 WebView2 SDK。已有三个匹配 DLL 时传入 `-SdkDir` 可以离线构建。源码 ZIP 可直接打开 Preview.html，Windows 可执行程序请用便携包或自行构建。

原片播放可选用兼容的 x64 libmpv。飞行雪绒需要单独准备上游交互程序。请只使用可信的可执行文件和 DLL。

## 许可与致谢

非官方同人项目。原创代码和 Skill 使用 [MIT](LICENSE)。三支演示成片及其预览图用于展示效果，角色、画面和声音归相应权利人所有，均不在 MIT 授权范围内。请勿拆分或单独再分发其中的素材。原图、独立音轨、语音库和精细线稿未随包发布。详见[素材来源与授权说明](docs/SOURCES.md)。
