# 社区方案对照与设计取舍

潮绘服务于几秒到十几秒的启动动画。第一次使用应当能直接选图、听声音、生成成片。精调时，用户可以只处理一段，保留已经满意的部分。

## 从哪里取图

| 方式 | 在潮绘里的做法 | 使用边界 |
| --- | --- | --- |
| 随站精选 | 取自[大都会开放馆藏](https://www.metmuseum.org/hubs/open-access)的三张公版作品。先载入缩略图，点选时再取大图。 | 无需外部检索，收录的每张都有专门设计的开场 |
| 检索多个开放库 | 通过 [Openverse](https://docs.openverse.org/api/) 查询，筛选允许的图片格式、来源、CC0 或公有领域标记，提供原站链接。 | 搜索时向提供方发送关键词。点使用时直接取文件，服务限流或原站拒绝跨域时可换一张 |
| 机构原站 | 向[大都会馆藏 API](https://metmuseum.github.io/)查找作品与作者，保留馆藏页和来源信息。 | 返回的馆藏要有可用图像和公版标记 |
| 公开链接 | 支持 GitHub 图片文件页及受支持站点的 HTTPS 图片直链。先核对域名、文件类型、大小和授权确认。 | 不使用公共代理。无法在浏览器读取时，改用获授权的本地文件 |
| 本地、粘贴和叠图 | 参考 [Squoosh](https://github.com/GoogleChromeLabs/squoosh) 的本机处理方式。进入同一套取景、分层、分镜和导出流程。 | 本地作品不发送给图源。图层可以来自另一张已导入的图，也可以是提取的透明主体 |

## 有哪些操作值得借鉴

| 社区实践 | 对启动动画有用的地方 | 当前可用的操作 |
| --- | --- | --- |
| [Kdenlive 在线资源](https://docs.kdenlive.org/en/project_and_asset_management/project_bin/online_resources.html) | 在编辑器内浏览、预览、保留出处，减少窗口切换 | 搜图、筛选、收藏、叠图。真人旁白可跨搜索选两句，导出随附出处 |
| [Kdenlive 监视器](https://docs.kdenlive.org/en/user_interface/monitors/project_monitor.html) 与[字幕](https://docs.kdenlive.org/en/effects_and_filters/subtitles.html) | 修改前可检查镜头与台词的落点 | 三分线与字幕安全区、单帧 PNG、多镜联系表、独立 SRT |
| [Audacity 音频片段](https://manual.audacityteam.org/man/audacity_tracks_and_clips.html)和[混音](https://manual.audacityteam.org/man/mixing.html) | 录音在同一时间发声仍能单独调整 | 波形拖动、独听、叠音、增益、淡入淡出、字幕错位、自动错开、跳过首尾空白 |
| [Theatre.js 关键帧与速度曲线](https://www.theatrejs.com/docs/latest/manual/sequences) | 给图片设置两个有明确意义的位置 | 图片层支持起止位置、宽度、旋转和四种速度曲线，动作随所选片段播放 |
| [Motion Canvas 镜头](https://motioncanvas.io/docs/camera/) | 选择主体与两个有联系的细节，决定观众先看哪里 | 手动机位、局部显色、连续运镜、双窗合并、光圈。三套设计同步看 12 镜 |
| [OpenCut](https://github.com/OpenCut-app/OpenCut) 和 [Excalidraw](https://github.com/excalidraw/excalidraw) | 低门槛试做，有撤销也有复用 | 本地草稿、按图撤销重做、锁住分镜的附加层、个人模板 JSON |

这里列的是交互参考，工坊自身的实现和依赖见 [README](README.md)。

## 下一步构思

优先尝试**由对白组织镜头的多图短片**。例如把雨伞、站台、人影三张图放入同一支片子。开场只听第一句，画面跟随伞沿的水滴。停顿时切到站台，第二句出现时镜头才落到人影。让用户替换任一画面、锁定满意的动作、拖动两句对白，其他镜头随时间重新分配。当前批量生成仍然是每张图独立导出。

下一步可参考 [DepthFlow](https://github.com/BrokenSource/DepthFlow) 的深度视差，先用已有主体蒙版区分近景和远景，再让支持显卡的设备按需计算深度。边缘露底、透明头发和文字区域应先做检查，失败时保留普通运镜。这部分尚未上线。
