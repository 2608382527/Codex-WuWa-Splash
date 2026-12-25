# 制作与验收

## 为一张新图选择位置

在启动器根目录查看 `Web/presets.json`。含 20 个 ink 预设、4 个直接视频、1 个归档视频和 1 个交互入口。个人图优先于同名成片，成片优先于源图方案。为新图选空闲的 ink 预设，月历用 cal01 至 cal12。要扩展数量，保持旧索引不变，同步 Source/Rotation.cs、PlayAll.cs 和状态迁移测试。

```powershell
.\Import-Photo.ps1 -Image .\art.png -Preset camera -X 0.72 -Y 0.68 -Side left -Voice1 .\a.wav -Voice2 .\b.ogg -Speaker '旅人' -Line1 '准备好了吗？' -Line2 '一起出发吧。'
.\PlayAll.exe --one camera
```

X、Y 相对 16:9 演出画布归一化，非宽屏图要计入居中留边。去掉全部录音和台词参数可看无声版。原件不变。导入器写入 Web/custom/ID/config.json 及本地素材，不覆盖同名作品。移动这个子目录即可还原。

## 精调分层

个人导入默认用 Web/trace.js 自动提取轮廓并估计主体。精修时使用单独的工作副本，将图放到 files[0] 指定路径，在 Web/voice 备好两条录音与字幕，将该位置的 custom 目录、同名 Web/shows/ID.mp4 移出工作副本，令源图方案生效。

- Web/presets.json 中的 direction 依次保存风格、起笔物、选取理由、起笔区域 [x,y,半宽,半高]、引镜点、取景中心、镜头参数 [初始倍率,时刻一,倍率一,时刻二,倍率二,拉远时刻]、纸色与墨色及强调色。以宽 1920 像素为基准。order 关联背景效果，frames 决定源图模式的参考时长。配音较长时按实际录音延长。motion.penEnd 决定收笔开口时刻，side 选择字幕一侧。个人照片以导入时的 X、Y 为准。
- Web/ink/ID.json 中 w、h 为描线底图尺寸，x、y 是锚点。first 是按宽 1920 绘制的多条折线，每条由 [x,y] 组成。lines 每项依次为强度、起点距离、长度及展平的坐标数组，使用 w、h 对应的像素。每笔至少两点。可在本地描线 JSON 添加 silhouette 与 gesture。两者均为相对起笔点的 SVG 路径，前者圈定局部显色范围，后者用竖线分隔逐笔路径。省略时根据椭圆和 first 自动生成。
- 同比例 Web/ink/ID.png 的红通道为主体软蒙版。保留源工程的绿蓝通道。换图时同步更换这两个文件。检查透明缝、发梢和手指，防止出现漏边、双轮廓、远景被带起。
- 建议节奏为前 1.2 秒逐笔描线，约 1.1 至 2.1 秒局部显色，1.6 至 3.9 秒拉远并完成主体，约 3.7 至 3.9 秒开口，4.5 至 6.9 秒从背后展开环境。各段交叠，避免逐段等停。按故事点选择光圈、雨幕、星迹、花枝等，细调 Web/kinetic.js。浅底加深字幕衬影，深底避免光斑盖住文字。

## 配音与字幕

普通两句录音直接用 Import-Photo.ps1。每段解码后 0.15 至 12 秒，合计最多 17 秒。使用兼容语音库时按 meta.json 核实 voice 和 lines[].file，先检查，再去掉 --check 写入。已有文件先备份。

```powershell
python .\skills\codex-wuwa-splash\scripts\import_voices.py .\voices.zip --root . --only map cal11 --check
```

Web/voice 下每个 ID 对应 ID-1.ogg、ID-2.ogg 和 ID.json。后者是含两项的数组，每项含 file、by、text、seconds。音频原件保持不变。Web/dania.js 用 AudioContext 对齐笔触、对白和字幕。核对静音尾巴后可用 end 控制终点，volume 调整增益，gap 留 0.25 至 0.45 秒换气。预渲染时按解码长度排第二句，保证尾字完整。

## 验收与排期

- 检查起笔、局部显色、引镜、背景铺开、换句和结尾。人物保持稳定，避免整层弹跳。16:9、16:10 与窄窗保持比例。需要预渲染时推荐 H.264、恒定 60 帧和 AAC。逐帧离线渲染按帧号计时，避免机器繁忙导致变速。成片已有字幕和进度条时只显示一层。
- 在便携包运行 PlayAll.exe --one cal11 或 --ink。用 CodexSplash.exe --check-skip cal02 tall 查看 16:10 与跳过。预览不写启动历史。音频检查区分解码验证和真实外放。
- 只有三支内置示例时三支合并随机。完整个人版常规 14 支整轮随机，跨轮避开上一支。月历在 1 至 10 日、11 至 20 日和 21 日至月底首次符合条件时优先。上次刚显示同一张月历则顺延，错过的时段不补播。只在窗口显示后记账。
