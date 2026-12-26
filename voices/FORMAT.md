# 把对白接入潮绘

[打开工坊](https://2608382527.github.io/Codex-WuWa-Splash/) → 声音 → 扩展语音库。默认游戏是《鸣潮》和《崩坏：星穹铁道》。新增库按需使用，浏览器会记住内置扩展的启用状态。自建的远程索引、录音链接和本地库只在本页使用。主动保存草稿会保留当前选中的录音、字幕、时间和相关出处。

## 先试示例

[扩展游戏](https://2608382527.github.io/Codex-WuWa-Splash/#voices) · [在线搜短句](https://2608382527.github.io/Codex-WuWa-Splash/#speech) · [粘贴两句录音](https://2608382527.github.io/Codex-WuWa-Splash/#voice-links) · [在线语音包](https://2608382527.github.io/Codex-WuWa-Splash/#voice-pack)

这些链接只打开对应工具，不包含作品、搜索词、录音地址或授权选择。从链接进入时会跳过二月示例音轨的自动加载，仍可手动载入。

- 直接选「开放普通话」和一个主题。系统根据画面与模板推荐两句，点下拉菜单即可换句。语音来自 [Common Voice 22.0](spoken/SOURCES.md)。
- 想试在线方式，在「添加自己的语音库」切到「在线索引」，点「填入公开示例」。查看[示例索引](https://github.com/2608382527/Codex-WuWa-Splash/blob/gh-pages/voices/spoken/index.json)和许可后，确认自己有权使用并点「读取并添加」。此时仅获取目录，选定主题后才读取推荐录音。
- 想试本地方式，点「下载示例包」。在「添加自己的语音库」输入新名称，选择本地语音包，直接打开刚下载的 ZIP。也可以把整份 ZIP 放到通常的「导入语音包」入口。

## 只有一两句

可在声音面板直接选择本机的录音并填写字幕。也能打开「粘贴 GitHub 录音链接」，依次填写朗读者、字幕、对应录音文件的公开 GitHub 网页或 Raw 地址。确认后按填写顺序替换对白，允许撤销。链接仅用于你有权使用的独立对白。网页链接必须指向文件，不能是目录、分享短链或带访问令牌的地址。

想找普通话旁白，点「在线搜短句」。维基共享资源使用 [Lingua Libre 普通话](https://commons.wikimedia.org/wiki/Category:Lingua_Libre_pronunciation-cmn)的发音文件，按汉字匹配，只展示许可含 CC0 的短录音。也可以切换「日语精选」，从 [Tatoeba](https://en.wiki.tatoeba.org/articles/show/using-the-tatoeba-corpus) 挑一句。两种来源可以混选，点「调换」能改前后顺序。附有署名要求的作品请同时保存「下载署名」里的出处，分享时说明改动。

## 一整套配音

将公开索引和有权分享的纯对白放在同一个 GitHub 目录中。也可以按相同结构压成 ZIP，只在本机使用。以下示例里的文件名、姓名和授权要换成你的实际信息。

```text
my-voice/
  index.json
  spoken/
    dawn.mp3
    ready.wav
```

```json
{
  "author": "录音作者",
  "license": "SELF",
  "lines": [
    {"speaker": "小云", "text": "早安，今天从哪里开始？", "tags": "早晨 见面", "file": "spoken/dawn.mp3"},
    {"speaker": "小云", "text": "我准备好了。", "tags": "出发", "file": "spoken/ready.wav"}
  ]
}
```

- 在线索引最大 256 KiB，包含 1 到 300 行对白。每条都要有 `speaker`（至多 12 字）、`text`（至多 48 字）、`file`。选填的 `tags` 用于推荐，`duration` 以秒计。最终时长以音频解码结果为准。
- `license` 可选 `SELF`（自录）、`AUTHORIZED`（已有使用授权）、`CC0-1.0`、`CC-BY-4.0`。这些字段说明来源，填入字段不会自动授予使用权。不要上传游戏原声库、歌曲、含配乐的剪辑或无权再发布的文件。
- 在线音频限 MP3、WAV、OGG，每个不超过 8 MiB，文件路径相对索引，不能跳到上级目录或其他网站。两段原始录音合计不超过 16 秒。工坊不会替你转发带凭证的请求。
- 如果没有 JSON，可以同时选本地录音与同名 TXT，或配 CSV（文件名、角色、字幕）。本地库的作用域是当前选择的游戏。只有文字而没有对应录音时，使用声音面板的字幕栏。
- 目录不可达或录音无法解码时，请核对分支、相对路径和浏览器支持，或改用自己的本地 ZIP。在线来源随时可能变化，手工选好的两句建议暂存并及时导出。
