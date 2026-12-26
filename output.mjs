// Frames come from the same renderer used by preview, sampled on a fixed clock.
export async function encode({canvas, draw, framesPerSecond, duration, audio, signal, progress}){
 const check=()=>signal.throwIfAborted();
 const fps=framesPerSecond, {width,height}=canvas;
 if(!window.VideoEncoder||!window.VideoFrame)
  throw Error('此浏览器不能编码视频，请用新版桌面 Chrome 或 Edge 生成。');
 if(![30,60].includes(fps)||!Number.isFinite(duration)||duration>22)throw Error('请检查帧率或将录音缩短。');
 const m=await import('./vendor/media.mjs');
 const vid=new m.Quality({bitrate:fps===60?16_000_000:10_000_000});
 const aud=new m.Quality({bitrate:160000});
 const supported=await m.canEncodeVideo('avc',{width,height,frameRate:fps,quality:vid}).catch(()=>false);
 check();
 if(!supported)throw Error('当前设备不支持这个 H.264 画幅。请改为 16∶9、30 帧，或换用新版 Chrome、Edge。');
 if(audio&&(!window.AudioEncoder||!await m.canEncodeAudio('aac',{sampleRate:audio.sampleRate,numberOfChannels:2,quality:aud}).catch(()=>false)))
  throw Error('浏览器不支持 AAC。录音已保留，请换 Windows 新版 Edge、Chrome，或手动关闭声音。');
 const target=new m.BufferTarget();
 const output=new m.Output({format:new m.Mp4OutputFormat({fastStart:'in-memory'}),target});
 const movie=new m.CanvasSource(canvas,{codec:'avc',quality:vid,keyFrameInterval:1});
 output.addVideoTrack(movie,{frameRate:fps});
 const sound=audio?new m.AudioBufferSource({codec:'aac',quality:aud}):null;
 if(sound)output.addAudioTrack(sound);
 const count=Math.ceil(duration*fps);
 try{
  check();await output.start();
  if(sound){await sound.add(audio);sound.close()}
  let last=performance.now();
  for(let i=0;i<count;i++){
   check();draw(i/fps);
   await movie.add(i/fps,1/fps);
   if(performance.now()-last>55||i===count-1){
    progress(.985*(i+1)/count);await new Promise(r=>setTimeout(r,0));last=performance.now();
   }
  }
  movie.close();check();await output.finalize();check();
  if(!target.buffer?.byteLength)throw Error('未收到视频数据，请重试。');
  return new Blob([target.buffer],{type:'video/mp4'});
 }catch(e){if(output.state==='started')await output.cancel().catch(()=>{});throw e}
}

// The v1.2 player only looks up these names for extra ordinary films.
// The manifest and credit sheet may cite source URLs. Archive paths are fixed
// and no source files, scripts, or executable content are bundled.
export function creditText(rows){
 return rows.map(c=>[c.title,c.author,c.source,c.license,c.url,c.notice].filter(Boolean)
  .join('\n')).join('\n\n').replace(/\r?\n/g,'\r\n');
}
const slots=['dawn','summer','twins','fantasy','camera','map','letter','bubble'];
const release='https://github.com/2608382527/Codex-WuWa-Splash/releases/tag/v1.2.0';
export async function makeBundle(blob,metadata){
 const {zipSync,strToU8}=await import('./vendor/zip.mjs');
 const bytes=new Uint8Array(await blob.arrayBuffer());
 const manifest={...metadata,format:'tide-splash/1',file:'Web/shows/dawn.mp4'};
 const note=[
  '潮绘 · Codex 启动动画','',
  '1. 先从 '+release+' 下载 Windows x64 便携版，解压到长期保留的文件夹。',
  '2. 将此包里的 Web/shows/dawn.mp4 复制到便携版的 Web/shows 目录。请勿覆盖已有作品。',
  '3. 如果 dawn 已有作品，在下列名字中选一个完全空闲的文件名，再复制过去。',
  '   '+slots.map(s=>s+'.mp4').join('、'),
  '   也请检查 Web/custom 中没有对应配置，且原始素材槽位空闲。全满时请使用独立的便携版目录。',
  '4. 运行 PlayAll.exe 预览，用 CodexSplash.exe 进入 Codex。启动时会按已有规则轮换。',
  '也可以将 ZIP 和启动器所在目录交给 Codex，让它检查空位后复制，保留原作及直达入口。',
  '本包不含原始图片、声音源文件、脚本、启动器或游戏资源。声音和字幕如已启用，已合入视频。'
 ].join('\r\n');
 const files={'Web/shows/dawn.mp4':bytes,'manifest.json':strToU8(JSON.stringify(manifest,null,2)),'README.txt':strToU8('\ufeff'+note)};
 if(metadata.credits?.length)files['素材出处.txt']=strToU8('\ufeff'+creditText(metadata.credits));
 return new Blob([zipSync(files,{level:0})],{type:'application/zip'});
}
async function lookup(dir,path){
 try{
  const chunks=path.split('/'),name=chunks.pop();for(const part of chunks)dir=await dir.getDirectoryHandle(part);
  return await dir.getFileHandle(name);
 }catch(e){if(e.name==='NotFoundError')return null;throw e}
}
export async function installFilm(blob,target){
 if(!window.showDirectoryPicker)throw Error('此浏览器请用启动包手动导入。');
 const dir=target||await window.showDirectoryPicker({mode:'readwrite',id:'tide-player'});
 if(!(await lookup(dir,'CodexSplash.exe')||await lookup(dir,'Shorekeeper.exe'))||
  !await lookup(dir,'Web/presets.json')||!await lookup(dir,'Web/index.html'))
  throw Error('请选择已解压的潮绘便携版根目录，其中含有 CodexSplash.exe 和 Web 文件夹。');
 const web=await dir.getDirectoryHandle('Web'),shows=await web.getDirectoryHandle('shows');
 for(const id of slots){
  const name=id+'.mp4';
  const occupied=[`custom/${id}/config.json`,`asset/dania-${id}.webp`,`asset/festival/${id}.png`,`voice/${id}.json`,`shows/${name}`];
  if((await Promise.all(occupied.map(p=>lookup(web,p)))).some(Boolean))continue;
  if(!confirm('要加入「'+dir.name+'」的随机轮换吗？将新增 Web/shows/'+name+'，保留已有作品。'))return;
  if(await lookup(shows,name))throw Error('空位已被使用，请重新选择目录。');
  const handle=await shows.getFileHandle(name,{create:true});
  if((await handle.getFile()).size)throw Error('该文件已存在，未覆盖。');
  const stream=await handle.createWritable({mode:'exclusive'});
  try{await stream.write(blob);await stream.close()}catch(e){await stream.abort().catch(()=>{});throw Error("写入失败，请检查授权和磁盘空间。目标位置可能留有空文件 "+name+"。")}
  if((await handle.getFile()).size!==blob.size)throw Error('写入后大小不符，请检查磁盘空间。');
  return name;
 }
 throw Error('当前启动器没有空位。请用另一份解压的便携版，已有作品均已保留。');
}
