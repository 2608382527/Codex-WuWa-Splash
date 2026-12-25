# 潮绘 · Codex WuWa Splash

给 Windows 版 Codex 加一段可以跳过的开场。几根线先落在局部，画面慢慢展开，主体和背景依次显色，最后出现 Codex 进度条。客户端同步启动，保留原来的直达入口。

![潮绘的原创灯塔开场，月光下的海面和 Codex 进度](docs/tidelight.jpg)

[下载 Windows 便携版](https://github.com/2608382527/Codex-WuWa-Splash/releases/latest) · [26 支预设及上游链接](docs/SOURCES.md) · [制作 Skill](skills/codex-wuwa-splash/SKILL.md) · [配置文件](Web/presets.json)

## 第一次使用

1. **只看效果**。解压后双击 `Preview.html`，浏览器直接运行原创灯塔动画。按刷新可重播。源码 ZIP 也能这样打开。
2. **预览已配置的开场**。Windows x64 便携版双击 `PlayAll.exe`。空素材目录显示灯塔。Esc 退出预览，不改变日常轮换。
3. **带动画启动**。有 Microsoft Store 版 Codex 和 Edge WebView2 Runtime 时，双击 `CodexSplash.exe`。可手动为它建一个快捷方式。原入口仍可直达，启动器不改 Codex 安装目录、主题或系统音量。

普通开场支持 Esc、空格、回车和单击跳过。切换到其他程序时退出。进度条表示当前演出进度。飞行雪绒沿用自己的交互逻辑。

## 包里有什么

公开版含 **1 支可直接播放的原创无声示例和 26 份开场配置**。角色原图、录音、游戏视频和精细线稿均不随包分发。请使用有权使用的本地素材，出处和预设 ID 见[来源表](docs/SOURCES.md)。

- 14 个常规槽位按轮随机，同一轮不重复，跨轮避开上一支。
- 12 个独立月历槽位按本地时间在 1 至 10 日、11 至 20 日、21 日至月底各触发一次。错过的时段不补播。
- 其中 20 支支持逐笔描线和两句原声。第一句在收笔时开始，第二句按第一句的实际长度和停顿接入。字幕跟随音频时钟。

## 配置一支开场

以嘉年华地图 `map` 为例，先准备符合使用条件的原图和录音。将图片放到 `Web/asset/festival/map.png`。在解压目录中运行以下命令，需要 Python 3.9 或更新版本。将示例压缩包路径换成本机文件。

```powershell
python .\skills\codex-wuwa-splash\scripts\import_voices.py .\voices.zip --root . --only map --check
python .\skills\codex-wuwa-splash\scripts\import_voices.py .\voices.zip --root . --only map
.\PlayAll.exe --one map
```

导入器从兼容目录读取两条 OGG 和元数据，写到 Web/voice。首条命令只检查。再次导入同一 ID 会更新原有文件。若缺少精细的笔画和蒙版，播放器按图像边缘自动描线，主体显色范围使用近似位置。想要更准确的发丝和轮廓，请按[制作说明](skills/codex-wuwa-splash/references/workflow.md)准备 Web/ink 文件。

连播可用 `--ink`、`--festival`、`--calendar`、`--additions` 或 `--demo`。只播放素材齐全的项目。四支直接视频的日常播放还要在程序旁提供兼容的 x64 libmpv-2.dll。仅在信任来源时放入交互程序，启动器会运行配置位置的 FlyingFluff.exe。不要把未知媒体包中的程序或 DLL 覆盖进安装目录。

## 复用 Skill

把 `skills/codex-wuwa-splash` 整个文件夹放到用户的 Codex 技能目录，通常是 `~/.codex/skills`，再用 `$codex-wuwa-splash` 描述图片、音频和预览需求。也可直接读文件里的制作方法。

## 从源码构建

在 Windows x64 上使用 .NET Framework 4.8 和 PowerShell。默认从 NuGet 获取固定版本的 WebView2 SDK。已有三份匹配的 DLL 时可用 `-SdkDir` 指定所在目录离线构建。输出位置使用空目录。

```powershell
.\build.ps1 -OutputFolder dist -Test
```

测试覆盖常规轮换、缺件、旧记录迁移、月历、闰年和预览隔离。公开版的状态与 WebView2 缓存位于 `%LOCALAPPDATA%\CodexWuWaSplash`。卸载时删除自行建立的快捷方式和解压目录即可，个人素材记得另存。

## 许可

本项目原创代码、灯塔示例和 Skill 使用 [MIT](LICENSE)。上游代码与组件保留各自的协议和署名。第三方角色、图片、台词及声音不包含在 MIT 授权范围内。详见[来源及许可](docs/SOURCES.md)。
