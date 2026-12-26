import openSpeech from './open-speech.mjs';
import {mountSpokenSearch} from './commons.mjs?v=anime1';
import {community} from './community.mjs?v=anime1';

// This module never evaluates a catalog as markup or follows metadata URLs.
// A custom manifest is only fetched after explicit opt-in, and its speech
// files must be relative paths in the same public GitHub repository folder.
const textOf = (value,max) => typeof value==='string' && value.trim().length<=max &&
 !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/u.test(value) ? value.trim() : '';
const music=/唱歌|哼歌|哼唱|歌唱|演唱|歌词|儿歌|歌曲|歌谣|伴奏|配乐|音乐|音轨|BGM|(?:^|[^a-z])OST(?:$|[^a-z])|music|song|♪|♫/i;
const MiB=1024**2;

async function read(url,limit,accept,signal){
 const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal});
 if(!response.ok||response.redirected||!response.body)throw Error('目录或录音不可用，请核对地址。');
 const reader=response.body.getReader();
 const type=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
 const chunks=[];
 let total=0;
 try{
  if(!accept.includes(type))throw Error('文件类型不符合要求。');
  if(Number(response.headers.get('content-length'))>limit)throw Error('文件过大。');
  while(true){
   const {value,done}=await reader.read();
   if(done)break;
   total+=value.byteLength;
   if(total>limit)throw Error('文件过大。');
   chunks.push(value);
  }
  return new Blob(chunks,{type});
 }finally{await reader.cancel().catch(()=>{});}
}
async function json(url,limit,signal){
 const file=await read(url,limit,['application/json','text/plain'],signal);
 try{return JSON.parse(await file.text())}
 catch{throw Error('无法解析 JSON 索引。')}
}

// Official HoYo player wiki. Only use Mandarin text fields, never import its
// HTML into the DOM, retain audio URLs, or fetch any game audio or artwork.
const ids={雷电将军:2404,八重神子:3564,胡桃:1627,纳西妲:5111,甘雨:1433,刻晴:1058,神里绫华:2123,钟离:1290,枫原万叶:2142,魈:1498,温迪:57,申鹤:3386,可莉:55,宵宫:2124,夜兰:4081,珊瑚宫心海:2403};
const tables=new Map();
const genshin={
 name:'原神',speakers:Object.keys(ids),kind:'caption',
 source:s=>'https://baike.mihoyo.com/ys/obc/'+(Object.hasOwn(ids,s)?'content/'+ids[s]+'/detail':''),
 async load(speaker,signal){
  if(!Object.hasOwn(ids,speaker))throw Error('请检查角色。');
  if(tables.has(speaker))return tables.get(speaker);
  const data=await json('https://act-api-takumi-static.mihoyo.com/common/blackboard/ys_obc/v1/content/info?app_sn=ys_obc&content_id='+ids[speaker],3*MiB,signal);
  const c=data?.data?.content;
  if(c?.title!==speaker||!Array.isArray(c.contents))throw Error('角色页面暂不可用，可改为手填字幕。');
  const lines=[],seen=new Set();
  for(const page of c.contents){
   if(typeof page.text!=='string')continue;
   for(const [_,raw] of page.text.matchAll(/data-data="([^"]*)"/g)){
    if(!raw.includes('voiceTab'))continue;
    let section;
    try{section=JSON.parse(decodeURIComponent(raw))}catch{continue}
    if(!Array.isArray(section))continue;
    const group=section.find(r=>r?.partKey==='voiceTab')?.data?.attr;
    const items=Array.isArray(group)&&group.find(t=>t?.name_==='汉语')?.items;
    if(!Array.isArray(items))continue;
    for(const item of items){
     const tags=textOf(item?.name,60),text=textOf(item?.content,48);
     if(!text||seen.has(text)||music.test(tags+text))continue;
     seen.add(text);
     lines.push({text,tags});
    }
   }
  }
  if(!lines.length)throw Error('未读到中文短句，可直接使用本地录音。');
  tables.set(speaker,lines);
  return lines;
 }
};

export const additions={
 speech:{...openSpeech,kind:'open'},
 genshin,
 ...community(json)
};

// Accept raw.githubusercontent.com only, with a literal owner/repo/ref and a
// small relative filename alphabet. Path separators and dots never come from
// double decoding. The URL supplied by a manifest is never passed to fetch.
const segment=/^[\p{Letter}\p{Number}_-][\p{Letter}\p{Number}_. -]{0,94}$/u;
function filePath(raw,format){
 if(typeof raw!=='string'||raw.length>340||!format.test(raw))throw Error('索引或录音文件路径不正确。');
 const pieces=raw.split('/');
 if(pieces.length>7||pieces.some(p=>!segment.test(p)))throw Error('只接受当前目录内的相对路径。');
 return pieces.map(encodeURIComponent).join('/');
}
function githubURL(input,extension){
 // The human-facing blob URL is only parsed locally. No request ever goes to
 // an arbitrary origin, and a GitHub HTML response cannot become an audio file.
 if(typeof input==='string')input=input.replace(/^https:\/\/github\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+)\/blob\//,'https://raw.githubusercontent.com/$1/$2/').replace(/\?raw=(?:true|1)$/,'');
 const match=typeof input==='string'&&input.length<850&&input.match(/^https:\/\/raw\.githubusercontent\.com\/([A-Za-z0-9-]{1,39})\/([A-Za-z0-9_-][A-Za-z0-9._-]{0,99})\/([A-Za-z0-9_-][A-Za-z0-9._-]{0,99})\/([^?#]+)$/);
 if(!match)throw Error('请使用 GitHub 的公开文件页面或 Raw 直链，不能含令牌。');
 let raw;
 try{raw=decodeURIComponent(match[4])}catch{throw Error('请检查文件地址的编码。')}
 return 'https://raw.githubusercontent.com/'+match.slice(1,4).join('/')+'/'+filePath(raw,extension);
}
export const indexURL=input=>githubURL(input,/\.json$/i);
const types={wav:'audio/wav',mp3:'audio/mpeg',ogg:'audio/ogg'};
async function audioFile(url,signal,name=decodeURIComponent(url.split('/').at(-1))){
 const ext=name.split('.').at(-1).toLowerCase();
 const file=await read(url,8*MiB,[...Object.values(types),'audio/x-wav','audio/mp3','application/octet-stream','application/ogg'],signal);
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
 const head=String.fromCharCode(...bytes);
 const ok=ext==='wav'?head.startsWith('RIFF')&&head.endsWith('WAVE')
  :ext==='ogg'?head.startsWith('OggS')
  :head.startsWith('ID3')||(bytes[0]===255&&(bytes[1]&0xe6)===0xe2);
 if(!ok||file.size<64)throw Error('录音内容与文件类型不符。');
 return new File([file],name,{type:types[ext]});
}
export async function remoteLibrary(name,address,signal){
 const source=indexURL(address);
 const base=source.slice(0,source.lastIndexOf('/')+1);
 const data=await json(source,256*1024,signal);
 const license=textOf(data?.license,24),author=textOf(data?.author,60);
 if(!author||!['CC0-1.0','CC-BY-4.0','SELF','AUTHORIZED'].includes(license))throw Error('请在索引标明作者和许可，格式可参考示例。');
 if(!Array.isArray(data.lines)||!data.lines.length||data.lines.length>300)throw Error('每份索引需含 1 至 300 句纯对白。');
 const bank=new Map();
 for(const [i,r] of data.lines.entries()){
  const speaker=textOf(r?.speaker,12),text=textOf(r?.text,48),tags=textOf(r?.tags,64);
  if(!speaker||!text||music.test(text+tags+r?.file)||r?.url!=null)throw Error('第 '+(i+1)+' 项需提供角色、短句与相对录音路径，只限纯对白。');
  const file=filePath(r.file,/\.(?:mp3|wav|ogg)$/i);
  const duration=r.duration??0;
  if(!Number.isFinite(duration)||duration<0||duration>16)throw Error('单句时长需在 16 秒以内。');
  if(!bank.has(speaker))bank.set(speaker,[]);
  const url=base+file;
  bank.get(speaker).push({text,tags,file:r.file,duration,local:true,
   credit:{title:text,author,source,url,license},get:signal=>audioFile(url,signal)});
 }
 return {name,kind:'remote',source,speakers:[...bank.keys()],load:speaker=>bank.get(speaker)||[]};
}

function directLibrary({name,speaker,lines}){
 speaker=textOf(speaker,12);
 if(!speaker)throw Error('请提供角色名或朗读者名称。');
 const used=new Set(),rows=[];
 for(const [i,line] of lines.entries()){
  if(i&&!line.text&&!line.address)continue;
  const text=textOf(line.text,48);
  if(!text||!line.address)throw Error('请填写第 '+(i+1)+' 句的字幕和录音地址。');
  const url=githubURL(line.address,/\.(?:mp3|wav|ogg)$/i);
  const file=decodeURIComponent(url.slice(url.lastIndexOf('/')+1));
  if(music.test(text+' '+decodeURIComponent(url))||/wuwa_full_character_voice_share|genshin|wuthering.?waves|honkai|star.?rail|arknights|原神|鸣潮|明日方舟|崩坏|绝区零|游戏提取/i.test(decodeURIComponent(url)))throw Error('仅接受获授权的独立对白录音，不提供游戏音频提取或音乐导入。');
  if(used.has(url))throw Error('两句请使用不同的录音链接。');
  used.add(url);
  const source=url.replace(/^https:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\//,'https://github.com/$1/$2/blob/');
  rows.push({file,text,local:true,get:signal=>audioFile(url,signal),credit:{title:text,author:speaker,source,url,license:'AUTHORIZED'}});
 }
 return {name,kind:'direct',source:rows[0].credit.source,speakers:[speaker],load:()=>rows};
}

// The same file layout works with the existing offline ZIP importer and the
// optional public index. The small pack is assembled only after a user click.
async function samplePack(signal){
 const {zipSync,strToU8}=await import('../vendor/zip.mjs');
 const files={}, lines=[];
 for(const speaker of openSpeech.speakers){
  const rows=await openSpeech.load(speaker,signal);
  for(const row of rows){
   const file='spoken/'+row.file;
   files[file]=new Uint8Array(await (await row.get(signal)).arrayBuffer());
   lines.push({speaker,text:row.text,file,duration:row.duration,tags:row.tags});
  }
 }
 signal.throwIfAborted();
 const manifest={name:openSpeech.name,author:'Mozilla Common Voice 22.0 zh-TW 志愿者',license:'CC0-1.0',source:openSpeech.source,lines};
 files['index.json']=strToU8(JSON.stringify(manifest,null,2));
 files['README.txt']=strToU8('\ufeff潮绘 · 开放普通话示例包\r\n\r\n将整个 ZIP 交给「声音与字幕 → 导入语音包」即可使用，无需解压。录音放在 spoken 目录，index.json 按角色或主题对应文件、字幕和标签。\r\n\r\n制作自己的包时，请把 author、license、source 和每条录音、字幕替换成你有权使用的内容，文件路径相对于 index.json。用 GitHub 在线索引时，只需提供公开 index.json 文件的 GitHub 页面或 Raw 链接。\r\n\r\n示例含 Mozilla Common Voice 22.0 zh-TW 志愿者录音，字幕已转简体并调整标点。每组有不同朗读者，请勿尝试辨认个人或暗示代言。\r\n许可 CC0 1.0 https://creativecommons.org/publicdomain/zero/1.0/\r\n来源 '+openSpeech.source);
 return new Blob([zipSync(files,{level:1})],{type:'application/zip'});
}

export function mountLibraries({button,find,games,accepts,use,remove,pause,search}){
 const dialog=document.createElement('dialog');
 dialog.id='voiceLibraries';
 dialog.setAttribute('aria-labelledby','libraryTitle');
 dialog.innerHTML=`
  <div class="line"><h2 id="libraryTitle">扩展语音库</h2><button type="button" aria-label="关闭扩展语音库">✕</button></div>
  <div id="voicesMode" role="group" aria-label="选择扩展方式">
   <button type="button" aria-pressed="true">扩展与导入</button>
   <button type="button" aria-pressed="false">在线搜短句</button>
  </div>
  <section class="talk-panel" hidden>
   <div id="talkLanguage" role="group" aria-label="短句来源"><button type="button" aria-pressed="true">角色原声</button><button type="button" aria-pressed="false">真人普通话</button><button type="button" aria-pressed="false">日语精选</button></div>
   <div id="animeSearch"></div>
   <div id="talkHuman" hidden>
   <div id="talkChinese">
   <p>从 <a href="https://commons.wikimedia.org/wiki/Category:Lingua_Libre_pronunciation-cmn" target="_blank" rel="noreferrer">维基共享资源 ↗</a> 查找真人普通话词句。只发送搜索词，仅展示含 CC0 许可的 Lingua Libre 录音。</p>
   <div id="talkForm"><input type="text" aria-label="搜索真人普通话短句" id="talkTerm" maxlength="16" placeholder="搜汉字，如「欢迎」" autocomplete="off"><button id="talkGo" type="button">搜索</button></div>
   <div id="talkPrompts"></div>
   </div>
   <p id="talkJapanese" hidden>按需从 <a href="https://en.wiki.tatoeba.org/articles/show/using-the-tatoeba-corpus" target="_blank" rel="noreferrer">Tatoeba ↗</a> 核对 4 句真人录音。录音 CC BY 4.0，文字 CC BY 2.0 FR。中文释义仅供挑选。发布时请附「素材出处」并注明改动。</p>
   <p id="talkNote" role="status">试试上面的词，点击试听后再选。</p>
   <div id="talkResults"></div>
   <div class="talk-footer"><div id="talkSelection"></div><button type="button" id="talkReverse">调换</button><button id="talkAppend" type="button">追加对白</button><button id="talkApply" type="button">使用录音</button></div>
   <p>使用录音会替换当前两句配音和字幕，可以撤销。各条可能来自不同的朗读者。</p>
   </div>
  </section>
  <div class="lib-body">
   <p>默认提供鸣潮和崩坏：星穹铁道。浏览器只记住内置扩展的启用状态，自定义库仅在本页有效。</p>
   <div class="lib-grid"></div>
   <div class="lib-pack">
    <span>12 句开放普通话 · 含录音、索引和使用说明</span>
    <button type="button" id="libExample">下载示例包</button>
    <p id="libExampleNote" role="status"></p>
   </div>
   <details class="lib-direct">
    <summary>粘贴 GitHub 录音链接</summary>
    <p>可直接粘贴公开文件页面或 Raw 直链。确认后立即读取并替换当前对白，可试听和导出。每条不超过 8 MiB，两句合计最多 16 秒。</p>
    <label>角色名 / 朗读者<input type="text" id="directSpeaker" maxlength="12" autocomplete="off" placeholder="例如  小云"></label>
    <label>第一句字幕<input type="text" id="directCaption0" maxlength="48" autocomplete="off"></label>
    <label>录音链接<input id="directAddress0" type="url" maxlength="850" autocomplete="off" placeholder="https://github.com/作者/仓库/blob/main/a.mp3"></label>
    <details>
     <summary>添加第二句（可选）</summary>
     <label>第二句字幕<input type="text" id="directCaption1" maxlength="48" autocomplete="off"></label>
     <label>录音链接<input id="directAddress1" type="url" maxlength="850" autocomplete="off" placeholder="同样支持 WAV 和 OGG"></label>
    </details>
    <label class="lib-confirm"><input type="checkbox" id="directConfirm">我有权使用这些纯对白，不含音乐或游戏提取录音。</label>
    <button type="button" id="directLoad">添加并配音</button>
    <p class="lib-message" role="status"></p>
   </details>
   <details class="lib-custom">
    <summary>添加自己的语音库</summary>
    <label>游戏或语音库名称<input type="text" maxlength="24" placeholder="例如  幻想旅程" id="libName"></label>
    <div class="lib-switch" role="group" aria-label="语音库来源">
     <button type="button" aria-pressed="true">本地语音包</button><button type="button" aria-pressed="false">在线索引</button>
    </div>
    <div id="libFromDisk">
     <p>支持 ZIP、录音与同名 TXT，也可用 CSV 或 meta.json 标注文件名、角色和字幕。文件只在设备上读取。</p>
     <label class="lib-import">选择文件并添加<input id="libFiles" aria-label="选择本地语音库文件" type="file" multiple></label>
    </div>
    <div id="libFromWeb" hidden>
     <label>GitHub 公开索引地址<input id="libAddress" type="url" inputmode="url" maxlength="850" autocomplete="off" placeholder="支持 GitHub 文件页面或 Raw 直链"></label>
     <p>先读取 JSON，选角色后下载推荐的两句。只接受索引同目录或子目录内的 WAV、MP3、OGG。单条最多 8 MiB。</p>
     <button type="button" id="fillVoiceSample">填入公开示例</button> · <a target="_blank" rel="noreferrer" href="https://github.com/2608382527/Codex-WuWa-Splash/blob/gh-pages/voices/spoken/index.json">查看索引 ↗</a>
     <details><summary>索引格式示例</summary>
      <pre>{
  "author": "作者",
  "license": "SELF",
  "lines": [
    {"speaker": "小云", "text": "你好", "file": "voice/a.wav"}
  ]
}</pre>
      <p>许可可填 SELF（自录）、AUTHORIZED（已获授权）、CC0-1.0 或 CC-BY-4.0。上限 256 KiB、300 句，每句最多 48 字。请使用公开地址，勿填写令牌。</p>
     </details>
     <label class="lib-confirm"><input type="checkbox" id="libConfirm">我确认有权使用索引内的纯对白，不含音乐。</label>
     <button id="libLoad" type="button">读取并添加</button>
    </div>
   </details>
   <p class="lib-message" role="status" aria-live="polite"></p>
  </div>`;
 document.body.append(dialog);
 const q=sel=>dialog.querySelector(sel), status=q('.lib-body>.lib-message'), grid=q('.lib-grid');
 let next=0,request=null;
 const presets={
  speech:['开放普通话','可用于成片','12 句真人朗读，按主题选择。CC0 许可。'],
  genshin:['原神','在线字幕','16 位角色。按需读取观测枢中文台词，配音需授权导入。'],
  zzz:['绝区零','部分字幕','星见雅可查社区台词。其余 10 位可手填或导入。'],
  arknights:['明日方舟','在线字幕','12 位干员。按需读取 PRTS 中文语音记录。'],
  zspms:['战双帕弥什','在线字幕','12 款机体。按需读取 BWIKI 中文语音文本。'],
  reverse1999:['重返未来：1999','在线字幕','12 位角色。按需读取 BWIKI 中文台词。'],
  blhx:['碧蓝航线','在线字幕','12 位角色。按需读取 BWIKI 中文台词。']
 };
 function stop(){
  request?.abort();request=null;
  q('#libLoad').disabled=false;
  status.textContent='';
 }
 function add(key,lib,files,select){
  stop();
  dialog.close();
  use(key,lib,files,select);
 }
 function update(){
  grid.replaceChildren();
  const all={...presets};
  for(const key of Object.keys(games).filter(k=>k.startsWith('user-'))){
   const lib=games[key];
   all[key]=[lib.name,lib.kind==='remote'?'授权索引':lib.kind==='direct'?'授权录音':'本地导入','自定义语音库'];
  }
  for(const [key,[title,badge,help]] of Object.entries(all)){
   const card=document.createElement('article'),lib=games[key]||additions[key];
   card.innerHTML='<div><strong></strong><small></small></div><p></p><footer><a target="_blank" rel="noreferrer">来源 ↗</a><button type="button" class="lib-remove">移除</button><button type="button" class="lib-use"></button></footer>';
   card.querySelector('strong').textContent=title;
   card.querySelector('small').textContent=badge;
   card.querySelector('p').textContent=help;
   const source=card.querySelector('a'),discard=card.querySelector('.lib-remove'),choose=card.querySelector('.lib-use');
   const url=typeof lib?.source==='function'?lib.source(''):lib?.source;
   if(url)source.href=url;
   else source.hidden=true;
   discard.hidden=!games[key];
   discard.onclick=()=>{stop();remove(key);update()};
   choose.textContent=games[key]?'使用':'添加并使用';
   choose.onclick=()=>add(key,lib);
   grid.append(card);
  }
 }
 mountSpokenSearch({dialog,add:lib=>add('user-'+(++next),lib,null,'旁白'),games,json,audioFile,pause,search,accepts,additions});
 find.onclick=()=>{
  button.click();
  q('#voicesMode button:last-child').click();
 };
 q('#fillVoiceSample').onclick=()=>{
  stop();q('#libConfirm').checked=false;
  q('#libName').value='示例 · 普通话索引';
  q('#libAddress').value='https://github.com/2608382527/Codex-WuWa-Splash/blob/gh-pages/voices/spoken/index.json';
 };
 button.onclick=()=>{
  pause();
  update();
  q('#libConfirm').checked=false;
  q('#directConfirm').checked=false;
  q('.lib-direct .lib-message').textContent='';
  dialog.showModal();
  dialog.scrollTop=0;
 };
 q('.line button').onclick=()=>dialog.close();
 let pack;
 dialog.onclose=()=>{stop();pack?.abort()};
 q('#libExample').onclick=async()=>{
  if(pack)return;
  const job=pack=new AbortController();
  const button=q('#libExample'),note=q('#libExampleNote');
  button.disabled=true;button.textContent='打包中…';note.textContent='';
  const timer=setTimeout(()=>job.abort(),30000);
  try{
   const blob=await samplePack(job.signal);
   const a=document.createElement('a');
   a.download='潮绘-开放普通话示例包.zip';
   a.href=URL.createObjectURL(blob);
   dialog.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(a.href),60000);
   note.textContent='下载后可直接导入 ZIP，无需解压。';
  }catch{
   note.textContent=dialog.open?'未能打包，请检查网络后重试。':'';
  }finally{clearTimeout(timer);pack=null;button.disabled=false;button.textContent='下载示例包'}
 };
 q('#directLoad').onclick=()=>{
  try{
   if(!q('#directConfirm').checked)throw Error('请先确认录音授权。');
   if(Object.keys(games).length>=24)throw Error('请先移除暂时不用的库。');
   const speaker=q('#directSpeaker').value.trim();
   const slots=q('.lib-direct details').open?[0,1]:[0];
   const lines=slots.map(i=>({text:q('#directCaption'+i).value.trim(),address:q('#directAddress'+i).value.trim()}));
   const lib=directLibrary({name:speaker+' · 录音 '+(next+1),speaker,lines});
   add('user-'+(++next),lib,null,speaker);
   for(const input of dialog.querySelectorAll('.lib-direct input'))input.value='';
  }catch(e){q('.lib-direct .lib-message').textContent=e.message}
 };
 const tabs=[...dialog.querySelectorAll('.lib-switch button')];
 tabs.forEach((btn,i)=>btn.onclick=()=>{
  stop();
  tabs.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  q('#libFromDisk').hidden=!!i;
  q('#libFromWeb').hidden=!i;
 });
 function newName(){
  const name=textOf(q('#libName').value,24);
  if(!name)throw Error('请先填写游戏或语音库名称。');
  if(Object.values(games).some(g=>g.name===name)||Object.values(presets).some(([label])=>label===name))
   throw Error('同名语音库已存在，可直接在原库中导入文件。');
  if(Object.keys(games).length>=24)throw Error('请先移除暂时不用的库。');
  return name;
 }
 const files=q('#libFiles');
 files.accept=accepts;
 files.onclick=e=>{try{newName()}catch(err){e.preventDefault();status.textContent=err.message;q('#libName').focus()}};
 files.onchange=()=>{
  const selected=[...files.files];files.value='';
  if(!selected.length)return;
  try{add('user-'+(++next),{name:newName(),kind:'local',speakers:[]},selected)}
  catch(e){status.textContent=e.message}
 };
 q('#libLoad').onclick=async()=>{
  stop();
  const job=request=new AbortController();
  const timer=setTimeout(()=>job.abort(),16000);
  try{
   const name=newName();
   if(!q('#libConfirm').checked)throw Error('请先确认对白来源和使用许可。');
   q('#libLoad').disabled=true;
   status.textContent='正在读取索引…';
   const lib=await remoteLibrary(name,q('#libAddress').value.trim(),job.signal);
   if(job===request&&dialog.open)add('user-'+(++next),lib);
  }catch(e){
   if(request===job)status.textContent=job.signal.aborted?'读取超时，请重试。':e instanceof TypeError?'无法连接 GitHub，请检查网络和索引地址。':e.message;
  }finally{
   clearTimeout(timer);
   if(request===job){request=null;q('#libLoad').disabled=false;}
  }
 };
 for(const field of ['#libName','#libAddress','#libConfirm'])q(field).oninput=stop;
}
