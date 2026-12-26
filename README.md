# 潮绘 · Codex 启动动画工坊

[打开在线工坊](https://2608382527.github.io/Codex-WuWa-Splash/) · [Windows 启动器 v1.2.0](https://github.com/2608382527/Codex-WuWa-Splash/releases/tag/v1.2.0) · [桌面版源码](https://github.com/2608382527/Codex-WuWa-Splash/tree/main)

一张图就能做开场动画。拖入图片或选择 PDF 页面，选模板，点「一键生成视频」。首页展示《鸣潮》的二月《向春而行的午后》、十一月《共伞听秋雨》和达妮娅《泡影的梦》。在下方选片、点击封面播放原声。导入自己的图片后进入编辑，切换欣赏成片时会保留当前作品。

## 制作

- 支持 PNG、JPEG、WebP、静态 SVG、PDF 和 GIF 首帧。AVIF 需要浏览器支持。单文件最多 50 MiB，静态 SVG 最多 6 MiB。外链、脚本和动态 SVG 会被拒绝。请使用有权使用的素材。
- 画面自动选出一处轮廓密集的细节和主体重心。点「落笔点」后选择手、饰品或道具，再点「主体」标记镜头去向。可拖动、用方向键微调，或调整局部范围。程序结合边缘与距离估计显色范围，无法保证精细人物分割。
- 六款模板包括樱花电影、紫藤手绘、流星星轨、水面涟漪、琥珀灯火、冬日飘雪。保持图像比例，宽高差用柔化延展处理。结尾的 Codex 进度条代表影片进度。
- 声音可选。开启后导入一到两段录音，合计最多 16 秒，可填说话人和两句字幕。收笔后依次播放。没有自动配音。
- 一次最多 12 个文件，合计 150 MiB。每份文件可选一个页面、设置各自的模板和镜头。批量导出共享画幅、声音与字幕，下载为独立 MP4 组成的 ZIP。成片总和限 184 MiB。
- H.264 MP4，声音为 AAC。支持 720p、1080p、16∶10、21∶9 以及 30 / 60 帧。建议使用 Windows 上的新版 Edge 或 Chrome。依赖设备的 WebCodecs 编码能力。无 WebGL 2 时采用简化的 Canvas 绘制。

## 加入 Codex

1. 完整解压 [Windows x64 便携版](https://github.com/2608382527/Codex-WuWa-Splash/releases/tag/v1.2.0)。
2. 单支导出完成后，在支持目录访问的浏览器点「加入本机潮绘」，选择包含 CodexSplash.exe 和 Web 的目录。确认后应用写入一个空闲的影片槽位。若没有该按钮，可导出「Codex 启动包」并按 README.txt 将视频复制到空位。不会改动 Codex 客户端。
3. 用 PlayAll.exe 预览。运行 CodexSplash.exe 才会带开场启动。原来的 Codex 入口仍直达。首次添加日常影片后，启动器自带的二月、十一月会按原有月历规则播放。全部槽位已满时请使用另一份独立解压的便携版。

## 隐私与运行

页面为静态文件，访客无需登录 GitHub 或 Codex，不调用 OpenAI API，不消耗站长的 Codex 额度。播放示例时由 GitHub Pages 提供对应视频文件。所有依赖均随站点提供。图像、录音、PDF 和成片均在访问者设备上处理。网站没有接收文件的接口。托管商会收到页面和静态资源的常规访问请求。默认只在内存中处理素材。点击「暂存 24 小时」才在这个浏览器的 IndexedDB 内保存一份草稿，包含素材与参数，限 50 MiB，保存新草稿会替换旧草稿。到期时若网页已关闭，在下次访问清理。浏览器也可能提前释放空间。共享设备上请主动清空草稿。

本地开发可在此分支根目录运行 `python -m http.server 8080 --bind 127.0.0.1`，打开 http://127.0.0.1:8080/ 。线上需要 HTTPS。无需构建或配置 API 密钥。

## 成片来源

[三支成片](https://github.com/2608382527/Codex-WuWa-Splash/tree/9f7c47a103f8b50c84162be40243efff5129b6f0/Web/shows)沿用此前已公开的 MP4。展示封面为成片截图。作品与角色素材权利归各自权利人，不属于 MIT 代码许可。见[素材与声音出处](https://github.com/2608382527/Codex-WuWa-Splash/blob/main/docs/SOURCES.md)。

## 代码与依赖

- 站点使用 MIT 许可。逐帧渲染器和描线逻辑基于[潮绘 v1.2.0](https://github.com/2608382527/Codex-WuWa-Splash/tree/9f7c47a103f8b50c84162be40243efff5129b6f0/Web)。
- [PDF.js 6.5.438](https://mozilla.github.io/pdf.js/) 采用 Apache-2.0，随附字体与映射表见[许可与源文件版本](lib/pdfjs/NOTICE.txt)。
- [Mediabunny 1.66.8](https://github.com/Vanilagy/mediabunny/tree/v1.66.8) 采用 [MPL-2.0](vendor/mediabunny-LICENSE.txt)，使用 npm 包中原版 dist/bundles/mediabunny.min.mjs。可获取[相同版本完整源码](https://registry.npmjs.org/mediabunny/-/mediabunny-1.66.8.tgz)。
- [fflate 0.8.2](https://github.com/101arrowz/fflate) 采用 [MIT](vendor/fflate-LICENSE.txt)，使用 esm/browser.js。
