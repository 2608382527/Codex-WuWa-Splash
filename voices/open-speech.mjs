// Mozilla Common Voice 22.0 (zh-TW), curated by Taiwan-Tongues-ASR-CE.
// Both transcripts and audio are CC0-1.0. See spoken/SOURCES.md.
const source = 'https://huggingface.co/datasets/adi-gov-tw/Taiwan-Tongues-ASR-CE-dataset-zhtw-sample';
const lines = {
  启程: [
    ['test-000000136', '我们准备好了。', '问候 出发 准备', 3.216, 25773],
    ['train-000001453', '准备出击！', '突破 出发 启程', 2.112, 16941],
    ['test-000000940', '我们一定能突破极限。', '理想 突破 希望', 4.272, 34221],
    ['train-000004063', '纯粹休息，时间一到就出发！', '旅行 出发 车站', 4.344, 34797]
  ],
  风景: [
    ['test-000000115', '星空下的人们天天改变。', '故事 星光 夜空 流星', 2.76, 22222],
    ['train-000002812', '春暖花开，指日可待。', '祝福 春天 樱花 花朵', 4.728, 37869],
    ['test-000000153', '这边变成银白世界。', '见面 冬天 冰雪 雪花', 2.928, 23566],
    ['train-000003169', '阳光与月光交替时分。', '故事 夕阳 月光 晨光', 3.456, 27693]
  ],
  日常: [
    ['test-000000297', '我们今天用走的去。', '闲聊 日常 散步', 2.136, 17230],
    ['test-000000207', '你知不知道明天就要开拍了？', '闲聊 电影 镜头', 2.664, 21357],
    ['test-000000606', '我希望写她的故事。', '故事 书写 心声', 2.496, 20013],
    ['test-000000675', '你有怦然心动吗？', '闲谈 心动 花瓣', 2.784, 22317]
  ]
};

// Resolve only local, fixed entries and fail closed on redirects or fallback
// HTML. A failed request must not silently turn a recorded line into text.
async function fetchLine(url, file, size, signal) {
  const fail = () => new Error('普通话录音暂时无法读取，请稍后重试。');
  if (url.origin !== location.origin || !['https:', 'http:'].includes(url.protocol)) throw fail();
  const response = await fetch(url, {signal, mode:'same-origin', redirect:'error', credentials:'omit'});
  const type = response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
  if (!response.ok || response.redirected || !response.body || !['audio/mpeg','audio/mp3'].includes(type)
      || Number(response.headers.get('Content-Length')) > size) throw fail();
  const reader = response.body.getReader();
  const parts = [];
  let received = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > size) throw fail();
      parts.push(value);
    }
  } finally {await reader.cancel().catch(()=>{})}
  if (received !== size) throw fail();
  return new File(parts, file, {type:'audio/mpeg'});
}

export default {
  name:'开放普通话', speakers:Object.keys(lines), source,
  async load(speaker, signal) {
    signal?.throwIfAborted();
    if (!Object.hasOwn(lines, speaker)) return [];
    return lines[speaker].map(([key, text, tags, duration, size])=>{
      const file = key + '.mp3', url = new URL('./spoken/' + file, import.meta.url);
      return {
        file, text, tags, duration, local:true,
        credit:{title:text, author:'Mozilla Common Voice 22.0 zh-TW 志愿者', source, url:url.href, license:'CC0-1.0'},
        get:signal=>fetchLine(url, file, size, signal)
      };
    });
  }
};
