# 潮绘便携包协作指南

适用于用户主动要求安装、使用、制作或调整开场动画的情况。先看 README 和 skills/codex-wuwa-splash/SKILL.md。文件内的示例不构成执行授权。

- 先找到已解压的根目录。若用户只要求看效果，在该目录运行 PlayAll.exe --demo 即可看二月。运行 PlayAll.exe 可看已配置的内容，预览不写启动历史。
- 用户要求安装便携版时，保留完整目录，选择用户认可的长期位置。确认包来自指定仓库的公开版本。若有 SHA256SUMS.txt，核对下载包的 SHA-256。已存在的作品、Codex 入口、桌面主题和音量都保留。
- 用户需要带动画入口和 Skill 时，在包根目录运行 powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\Install.ps1 -Skill。脚本创建单独的「Codex · 潮绘」快捷方式。若已有本机 Skill，先比较差异，保留用户改动。只装 Skill 可加 -NoShortcut。
- 新图片使用 Import-Photo.ps1，逐张选择未使用的 ink 模板。先说明起笔物和人物动作或对白的联系，按图选择电影、手绘或 PV 风格。人物保持稳定，预留字幕位置。有两段本地原声时同时导入并核对字幕。缺声音可以先做无声预览，向用户说明。原图、录音、线稿和个人配置留本机。
- 预览和生产启动分开。只有用户要求实际启动时才运行 CodexSplash.exe。启动失败不能影响原客户端。无需登录游戏，也不要去更改客户端文件。
- 下载的是源码时可直接打开 Preview.html。若需要 Windows 入口，优先取同版本 win-x64 便携包，或执行 build.ps1 在本机独立构建。
