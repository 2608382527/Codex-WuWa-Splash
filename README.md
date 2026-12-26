# 潮绘 · Codex 启动动画工坊

[打开在线工坊](https://2608382527.github.io/Codex-WuWa-Splash/) · [Windows 启动器 v1.2.0](https://github.com/2608382527/Codex-WuWa-Splash/releases/tag/v1.2.0) · [桌面版源码](https://github.com/2608382527/Codex-WuWa-Splash/tree/main)

打开工坊即可试用二月《向春而行的午后》，不需要登录或准备文件。画面来自公开封面局部。默认在浏览器读取同一支公开成片的两句原声，约 19 MiB，省流量模式可手动载入。导入个人图片后自动移除示例原声。通过「作品展映」可以看二月、十一月《共伞听秋雨》和达妮娅《泡影的梦》的有声原片。切换欣赏成片时会保留当前作品。作品片库可套用模板，也提供流萤、三月七、黄泉的模板与对白搭配和[流萤短片原项目](https://github.com/xtdf0224-boop/firefly-harness/tree/main/public/boot)入口。本地放映支持多支 MP4 或 WebM，关掉片库即释放文件。

## 试做一个开场

1. 在「方案」里从三组构图中挑一个，点「试看方案」。想从其他位置开场，直接点画面，或在「镜头」里选择起笔和主体。按住「看原图」对比画面。专业模式可改运镜速度和粒子密度。
2. 左栏显示 12 个实际渲染的分镜。点击画面跳转，勾选多个片段连看，按 Shift 选择连续范围，按 Ctrl 或 ⌘ 追加。多选只影响预览，导出始终保留完整影片。
3. 拖动对白时间轴上的波形，录音和字幕同步移动。起点会吸附在收笔处。方向键微调 0.05 秒，按 Shift 微调 0.25 秒。没有录音的台词会标为「仅字幕」。
4. 在「导出」查看画幅、音轨、字幕和时长。可选裁去原图中检测到的成对黑边，按「还原完整画面」恢复。点击「生成完整视频」后下载 MP4 或 Codex 启动包。

## 制作

- 支持 PNG、JPEG、WebP、静态 SVG、PDF 和 GIF 首帧。AVIF 需要浏览器支持。单文件最多 50 MiB，静态 SVG 最多 6 MiB。外链、脚本和动态 SVG 会被拒绝。请使用有权使用的素材。
- 本地小图分析会寻找粉色花簇、星点和长斜线。特征不明显时，使用轮廓密度和主体重心。这些是构图建议，无法确认人物或物品身份。点「落笔点」后选择手、饰品或道具，再点「主体」标记镜头去向。可拖动、用方向键微调，或调整局部范围。可从不同局部建议中切换，检查画面色调后选择推荐的模板。按 Ctrl+Z 撤销镜头或模板，Ctrl+Shift+Z 重做。
- 20 款模板分成花木、自然、光影、创意四组。鼠标悬停、键盘聚焦或触屏选择可看短动效，系统开启减少动态效果时禁用自动预演。可收藏模板、跟随原画配色或循环播放。保持图像比例，宽高差用柔化延展处理。结尾的 Codex 进度条代表影片进度。
- [AI 分离主体](ai/README.md)按需下载约 27 MB 的 U²-NetP 模型与 ONNX Runtime Web 组件。推理在访客浏览器的 Worker 中执行，优先使用 WebGPU。无法使用显卡时切换到 WebAssembly。复杂画面可能带入背景或漏掉发丝，在「查看蒙版 → 修边」里补画和擦除，可另存透明 PNG。关闭分层可恢复轮廓方案。
- 支持粘贴图片。可以用模板和镜头自由设计，收笔后接两句字幕，最后走完 Codex 进度条。
- 一次最多 12 个文件，合计 150 MiB。每份文件可选一个页面、设置各自的模板和镜头。批量导出共享画幅、声音与字幕，下载为独立 MP4 组成的 ZIP。成片总和限 184 MiB。
- H.264 MP4，声音为 AAC。支持 720p、1080p、16∶10、21∶9 以及 30 / 60 帧。建议使用 Windows 上的新版 Edge 或 Chrome。依赖设备的 WebCodecs 编码能力。无 WebGL 2 时采用简化的 Canvas 绘制。

## 角色与两句原声

开启「声音与字幕」，先选游戏和角色，再选两句台词。推荐器在本地按模板、画面色调、词义标签和时长排序。手选或编辑的句子会锁定，点击「重新推荐」可以换一组。可以只用字幕，也可以导入有权使用的录音。原声从收笔开始，跟随文件的实际时长播放，两段录音合计不超过 16 秒。

- [鸣潮语音项目 0.1](https://github.com/xiyunyun/wuwa_full_character_voice_share/releases/tag/0.1)的 59 个角色条目。提供源站下载，支持直接导入原始 voices.zip，兼容中文目录。只解压需要的录音。
- [星穹铁道开拓者笔记](https://www.miyoushe.com/sr/wiki/content/2674/detail)的 97 个中文语音条目，包含不同形态。点击两句旁的 ↗ 前往原声，先在本机保存获准使用的文件，保留文件名后一起导入。也可选好角色后多选该角色原文件批量匹配。不提供游戏全量录音镜像。
- 自带音频可以配同名 TXT 或 CSV 索引（文件名、角色、字幕），也可手填。浏览器直接从原站获取所选角色的台词和试听音频，在线音频不会自动进入成片。原站内容会变化，无法访问时可以使用本地文件。未提供配音的句子会以纯字幕显示。

## 加入 Codex

1. 完整解压 [Windows x64 便携版](https://github.com/2608382527/Codex-WuWa-Splash/releases/tag/v1.2.0)。
2. 在支持目录访问的浏览器中，可选「生成并加入本机潮绘」，或单支生成后点「加入本机潮绘」，选择包含 CodexSplash.exe 和 Web 的目录。确认后应用写入一个空闲的影片槽位。若没有该按钮，可导出「Codex 启动包」并按 README.txt 将视频复制到空位。不会改动 Codex 客户端。
3. 用 PlayAll.exe 预览。运行 CodexSplash.exe 才会带开场启动。原来的 Codex 入口仍直达。首次添加日常影片后，启动器自带的二月、十一月会按原有月历规则播放。全部槽位已满时请使用另一份独立解压的便携版。

## 隐私与运行

页面为静态文件，访客无需登录 GitHub 或 Codex，不调用 OpenAI API，不消耗站长的 Codex 额度。播放示例时由 GitHub Pages 提供对应视频文件。推理和编码依赖随站点提供。选择在线台词或试听会访问 GitHub 和相应的米游社数据源，发送对应角色或录音请求，不发送导入的素材。浏览器在本机记录收藏的模板和编辑模式。图像、录音、PDF 和成片均在访问者设备上处理。网站没有接收文件的接口。托管商会收到页面和静态资源的常规访问请求。默认只在内存中处理素材。点击「暂存 24 小时」才在这个浏览器的 IndexedDB 内保存最近 3 份草稿，包含素材、参数和对白时间。每份限 50 MiB，保留 24 小时，第 4 次暂存将替换最早一份。可单独删除或清空。到期时若网页已关闭，在下次访问清理。浏览器也可能提前释放空间。共享设备上请主动清空草稿。

布局和交互参考 [Penpot 工作区](https://help.penpot.app/user-guide/first-steps/the-interface/)、[Kdenlive 时间线](https://docs.kdenlive.org/en/user_interface/timeline.html) 和 [Audacity 片段操作](https://manual.audacityteam.org/man/audacity_tracks_and_clips.html)，相关编辑控件在本站独立实现。

本地开发可在此分支根目录运行 `python -m http.server 8080 --bind 127.0.0.1`，打开 http://127.0.0.1:8080/ 。线上需要 HTTPS。无需构建或配置 API 密钥。

## 成片来源

[三支成片](https://github.com/2608382527/Codex-WuWa-Splash/tree/9f7c47a103f8b50c84162be40243efff5129b6f0/Web/shows)沿用此前已公开的 MP4。展示封面为成片截图。作品与角色素材权利归各自权利人，不属于 MIT 代码许可。见[素材与声音出处](https://github.com/2608382527/Codex-WuWa-Splash/blob/main/docs/SOURCES.md)。

## 实现参考

图片留在浏览器内处理的交互参考 [Squoosh](https://github.com/GoogleChromeLabs/squoosh)。本地编辑、快捷键和撤销操作参考 [Excalidraw](https://github.com/excalidraw/excalidraw)。显卡推理参考 [ONNX Runtime Web](https://onnxruntime.ai/docs/tutorials/web/)，目录授权参考 [File System Access API](https://developer.chrome.com/docs/capabilities/web-apis/file-system-access)。这些站点无需作为后台服务运行。

## 代码与依赖

- 原创站点代码使用 MIT 许可。成片与其中的美术、配音归各自权利方，不包含在代码许可内。逐帧渲染器和描线逻辑基于[潮绘 v1.2.0](https://github.com/2608382527/Codex-WuWa-Splash/tree/9f7c47a103f8b50c84162be40243efff5129b6f0/Web)。
- [PDF.js 6.5.438](https://mozilla.github.io/pdf.js/) 采用 Apache-2.0，随附字体与映射表见[许可与源文件版本](lib/pdfjs/NOTICE.txt)。
- [Mediabunny 1.66.8](https://github.com/Vanilagy/mediabunny/tree/v1.66.8) 采用 [MPL-2.0](vendor/mediabunny-LICENSE.txt)，使用 npm 包中原版 dist/bundles/mediabunny.min.mjs。可获取[相同版本完整源码](https://registry.npmjs.org/mediabunny/-/mediabunny-1.66.8.tgz)。
- [fflate 0.8.2](https://github.com/101arrowz/fflate) 采用 [MIT](vendor/fflate-LICENSE.txt)，使用 esm/browser.js。
