import {initUI} from './ui.mjs';
import {supported,openSource,storeDraft,loadDraft,clearDraft} from './lib/media.mjs';
import {prepare,suggest,filmFor} from './scene.mjs';
import {encode,makeBundle,installFilm} from './output.mjs';
import {presets} from './styles.mjs';

const $=id=>document.getElementById(id);
const stage=$('stage'),p=stage.getContext('2d',{alpha:false}),drop=$('drop');
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
const basename=name=>name.replace(/\.[^.]*$/,'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').trim().slice(0,56)||'开场';
const nameOf=item=>item.file?basename(item.file.name)+(item.pages>1?' · '+item.page+' 页':''):'我的作品';
const makeItem=f=>({file:f,page:1,pages:1,marks:{},style:styleKey,radius:+$('radius').value});
let styleKey='spring',queue=[],index=0,src,scene,film,marks,activeSource=null,mode='ink';
let photos=false,t=0,tick,playing=false,ac,voiceNode,mix,takes=[null,null],stamp=0;
let address,product,action,refresh,changed=false,processing=false;
// The published examples are finished movies. Only a visitor's own artwork
// enters the renderer, saved draft or export pipeline.
const movie=$('showreel'),gallery=$('gallery'),shelf=$('shelf');
let reel=shelf.querySelector('[aria-pressed="true"]'),generation=0;
function releaseMovie(){
 ++generation;movie.pause();movie.hidden=true;$('listen').hidden=false;
 if(movie.hasAttribute('src')){movie.removeAttribute('src');movie.load()}
 $('filmNotice').hidden=true;
}
function chooseReel(card){
 releaseMovie();reel=card;
 const key=card.dataset.reel,title=card.getAttribute('aria-label');
 $('still').src='./reels/'+key+'.jpg';$('still').alt=title;
 $('title').textContent=title;$('title').title=title;
 $('artist').textContent=card.dataset.voice;$('clipTime').textContent=card.dataset.time+' 秒';
 $('listen').setAttribute('aria-label','播放'+title+'，带原声');
 movie.setAttribute('aria-label',title);
 for(const btn of shelf.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn===card));
}
function movieProblem(){
 if(!movie.hasAttribute('src'))return;
 releaseMovie();$('filmNotice').hidden=false;
 $('filmNotice').textContent='视频未能播放，请检查网络后再点一次封面。';
}
async function listen(){
 if(processing||gallery.hidden)return;
 if(!movie.hidden){if(movie.paused)await movie.play();else movie.pause();return}
 const id=++generation;
 movie.src='./reels/'+reel.dataset.reel+'.mp4';movie.controls=true;
 movie.hidden=false;$('listen').hidden=true;$('filmNotice').hidden=true;
 try{await movie.play()}catch{if(id===generation)movieProblem()}
}
function showGallery(show){
 if(show){stop();chooseReel(reel)}
 else releaseMovie();
 const hasArt=!!src?.file;
 $('player').hidden=show;gallery.hidden=!show;
 document.querySelector('.workspace').dataset.showcase=String(show);
 document.querySelector('.tray').hidden=show;
 $('backEdit').hidden=!hasArt;$('store').hidden=!hasArt;
 $('export').querySelector('span').textContent=hasArt?'一键生成视频':'导入图片开始制作';
 if(show)$('page').hidden=true;
 else if(hasArt)showQueue();
}
function wireGallery(){
 for(const btn of shelf.querySelectorAll('button'))btn.onclick=()=>chooseReel(btn);
 $('listen').onclick=guard(listen);
 movie.addEventListener('ended',releaseMovie);
 movie.addEventListener('error',movieProblem);
 $('backEdit').onclick=()=>showGallery(false);
 $('example').onclick=()=>showGallery(true);
 const box=$('filmBox');
 box.ondragover=e=>{e.preventDefault();box.dataset.drag='true'};
 box.ondragleave=()=>box.dataset.drag='false';
 box.ondrop=guard(e=>{e.preventDefault();box.dataset.drag='false';return add(e.dataTransfer.files)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)movie.pause()});
}
function say(message='',error=false){
 $('message').textContent=message;$('message').hidden=!message;$('message').dataset.error=String(error);
}
function failure(e){if(e?.name!=='AbortError'){say(e?.message||'操作失败，请更换素材重试。',true);console.warn(e)}}
const guard=f=>(...args)=>{try{Promise.resolve(f(...args)).catch(failure)}catch(e){failure(e)}};
function clearProduct(){
 if(address)URL.revokeObjectURL(address);
 address=product=null;$('save').removeAttribute('href');$('save').hidden=$('install').hidden=true;
 if(!action)say();
}
function toggleBusy(on){
 processing=on;document.querySelector('main').inert=on;
 for(const id of ['store','restore','clear','example','images','export','batch'])$(id).disabled=on;
 $('cancel').hidden=$('progress').hidden=!(on&&action);
}
function context(){return ac??=new AudioContext({sampleRate:48000})}
async function decode(file){
 if(file.size>24*1024**2)throw Error('单段声音请控制在 24 MB 内。');
 let buffer;
 try{buffer=await context().decodeAudioData(await file.arrayBuffer())}catch{throw Error('无法读取录音，建议使用 MP3、WAV 或 OGG。')}
 if(buffer.duration<.1||buffer.duration>16)throw Error('请选择 0.1 至 16 秒的短录音。');
 return {file,buffer};
}
function updateTakes(){
 takes.forEach((a,i)=>{
  $('name'+i).textContent=a?a.file.name+' · '+a.buffer.duration.toFixed(1)+'s':'选择录音';
  $('clear'+i).hidden=!a;$('voice'+i).value='';
 });
}
function mixVoice(list,settings){
 if(!list.length)return null;
 const sampleRate=48000,length=Math.floor(settings.end*sampleRate);
 const buffer=new AudioBuffer({length,numberOfChannels:2,sampleRate});
 let cursor=settings.speak;
 for(const {buffer:part} of list){
  const base=Math.round(cursor*sampleRate);
  for(let ch=0;ch<2;ch++){
   const source=part.getChannelData(Math.min(ch,part.numberOfChannels-1)),out=buffer.getChannelData(ch);
   for(let i=0;i<source.length&&base+i<length;i++)out[base+i]=source[i]*.91;
  }
  cursor+=part.duration+settings.gap;
 }
 return buffer;
}
function stop(){
 stamp++;cancelAnimationFrame(tick);playing=false;$('play').setAttribute('aria-pressed','false');
 if(voiceNode){try{voiceNode.stop()}catch{}voiceNode.disconnect();voiceNode=null}
}
function clock(time){
 t=clamp(time,0,film.spec.end);$('now').textContent=t.toFixed(2).padStart(5,'0');$('seek').value=t;
}
function frame(time){
 film.draw(time);p.drawImage(film.out,0,0,stage.width,stage.height);
}
function draw(time){
 if(!film)return;photos=false;$('pin').hidden=true;clock(time);frame(t);
}
function showPin(){
 const point=marks[mode],rect=scene.rect;
 const pin=$('pin');pin.dataset.mode=mode;
 pin.style.left=(rect[0]+rect[2]*point[0])*100+'%';pin.style.top=(rect[1]+rect[3]*point[1])*100+'%';
 drop.dataset.aim=mode;
 drop.style.setProperty('--aim-x',pin.style.left);drop.style.setProperty('--aim-y',pin.style.top);
 drop.style.setProperty('--extent',(+src.radius||115)/9.6+'%');
 pin.hidden=false;
 for(const id of ['ink','subject'])$(id).setAttribute('aria-pressed',String(id===mode));
}
function original(){
 stop();if(!scene)return;
 if(film)clock(0);photos=true;p.drawImage(scene.photo,0,0,stage.width,stage.height);showPin();
}
function setStyle(key){
 if(!Object.hasOwn(presets,key))key='spring';
 styleKey=key;if(src)src.style=key;
 for(const b of $('styles').querySelectorAll('[data-style]'))b.setAttribute('aria-pressed',String(b.dataset.style===key));
}
function rebuild(trace=false,reset=true){
 clearTimeout(refresh);refresh=null;stop();
 if(reset)clearProduct();
 if(!src?.image)return;
 if(!gallery.hidden)showGallery(false);
 if(trace||changed||!scene){
  scene=prepare(src.image,$('size').value,marks);changed=false;
  stage.width=scene.width;stage.height=scene.height;drop.style.aspectRatio=scene.width+'/'+scene.height;
 }
 const enabled=$('audio').checked;
 const entries=enabled?takes.map((a,i)=>a&&({...a,text:$('text'+i).value.trim()})).filter(Boolean):[];
 const lines=entries.map(a=>({seconds:a.buffer.duration,by:$('speaker').value.trim(),text:a.text}));
 if(lines.length===1)lines.push({seconds:0,by:'',text:''});
 film?.dispose?.();film=null;mix=null;
 film=filmFor(scene,styleKey,+$('radius').value,$('side').value,lines);
 mix=mixVoice(entries,film.spec);$('duration').textContent=film.spec.end.toFixed(2);$('seek').max=film.spec.end;
 original();
}
function defer(trace=false){
 stop();clearProduct();clearTimeout(refresh);changed||=trace;
 refresh=setTimeout(guard(()=>rebuild()),240);
}
function flush(){
 if(refresh||changed)rebuild();
 if(!film)throw Error('请先导入一张图片。');
 if($('audio').checked&&!mix)throw Error('请选一段录音，或关闭原声选项。');
}
async function play(restart=false){
 if(processing)return;
 if(playing&&!restart){stop();return}
 flush();stop();const id=stamp;
 if(restart||t>=film.spec.end-.04)t=0;
 if(mix){
  const a=context();await a.resume();if(id!==stamp)return;
  voiceNode=a.createBufferSource();voiceNode.buffer=mix;voiceNode.connect(a.destination);voiceNode.start(0,t);
 }
 const time=()=>mix?ac.currentTime:performance.now()/1000;
 const epoch=time()-t;let previous=-1;
 playing=true;$('play').setAttribute('aria-pressed','true');
 const run=()=>{
  if(id!==stamp||!playing)return;
  try{
   const u=time()-epoch;if(u>=film.spec.end){draw(film.spec.end);stop();return}
   if(u-previous>.014){draw(u);previous=u}
   tick=requestAnimationFrame(run);
  }catch(e){stop();failure(e)}
 };run();
}
function showQueue(){
 $('title').textContent=nameOf(src);$('title').title=src.file?.name||'我的作品';
 const q=$('queue');q.replaceChildren();q.hidden=queue.length<2;
 $('batch').hidden=queue.length<2;$('remove').hidden=!src.file;
 if(queue.length>1)queue.forEach((item,i)=>{
  const btn=document.createElement('button');
  btn.textContent=(i+1)+' · '+nameOf(item);btn.title=item.file.name;
  btn.setAttribute('aria-pressed',String(i===index));btn.onclick=guard(()=>select(i));q.append(btn);
 });
 const selectBox=$('page');selectBox.replaceChildren();selectBox.hidden=src.pages<2;
 if(src.pages>1)for(let i=1;i<=src.pages;i++)selectBox.add(new Option('第 '+i+' / '+src.pages+' 页',i,false,i===src.page));
}
async function select(i,items=queue,n=items[i].page,quiet=false){
 if(!quiet){if(refresh)rebuild();stop();toggleBusy(true);say('正在读取画面…')}
 let fileSource;
 const candidate=items[i];
 try{
  if(candidate.file)fileSource=candidate===src&&activeSource?activeSource:await openSource(candidate.file);
  if(!fileSource)throw Error('请先导入图片。');
  const image=await fileSource.render(n);
  if(activeSource!==fileSource)await activeSource?.dispose();
  if(src)delete src.image;
  queue=items;index=i;src=candidate;src.image=image;src.pages=fileSource?.count||1;src.page=n;activeSource=fileSource;
  marks=src.marks[n]??=suggest(image);
  mode='ink';setStyle(src.style);$('radius').value=src.radius;
  showGallery(false);rebuild(true,!quiet);
 }catch(e){
  if(fileSource&&fileSource!==activeSource)await fileSource.dispose();
  if(src)$('page').value=src.page;
  if(candidate!==src&&queue===items&&items.includes(candidate)&&!quiet){
   queue.splice(i,1);index=queue.indexOf(src);showQueue();
   throw Error(nameOf(candidate)+' 无法读取，已从队列移除。'+e.message);
  }
  throw e;
 }finally{if(!quiet)toggleBusy(false)}
}
async function add(files){
 if(processing||!files.length)return;
 movie.pause();
 let existing=queue.filter(q=>q.file);const next=existing.concat(Array.from(files,makeItem));
 if(next.length>12)throw Error('一次最多保留 12 个文件，请先移除几张。');
 if(next.some(item=>!item.file.size||item.file.size>50*1024**2))throw Error('请使用 50 MB 内的有效文件。');
 if(next.reduce((s,i)=>s+i.file.size,0)>150*1024**2)throw Error('文件合计超出 150 MB，请分批添加。');
 await select(existing.length,next);
 if(next.length>1)say('已加入 '+next.length+' 份素材，可逐张调镜头，也可以批量生成。');
}
function locate(e){
 const r=drop.getBoundingClientRect(),coords=[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];
 marks[mode]=coords.map((v,i)=>clamp((v-scene.rect[i])/scene.rect[i+2],.003,.997));showPin();
}
async function processFilm({batch=false}={}){
 if(processing)return;
 if(!src){$('images').click();return}
 if(!gallery.hidden)showGallery(false);
 stop();flush();clearProduct();
 action=new AbortController();const signal=action.signal;toggleBusy(true);$('progress').value=0;
 const originalIndex=index,zip=$('format').value==='zip',fps=+$('fps').value;
 const total=batch?queue.length:1,base=nameOf(src),files={},list=[];
 let video=null,result=null,bytes=0;
 try{
  for(let i=0;i<total;i++){
   signal.throwIfAborted();
   if(batch&&index!==i)await select(i,queue,queue[i].page,true);
   const title=nameOf(src);
   const progress=u=>{
    const v=(i+u)/total;$('progress').value=v;
    say((batch?'第 '+(i+1)+' / '+total+' 支 · ':'')+'生成中 '+Math.floor(100*v)+'%');
   };
   progress(0);
   video=await encode({canvas:stage,draw:time=>{frame(time);$('pin').hidden=true;photos=false;clock(time)},framesPerSecond:fps,duration:film.spec.end,audio:mix,signal,progress});
   bytes+=video.size;
   if(bytes>184*1024**2)throw Error('批量成片超过 184 MB，请减少数量或选择 30 帧。');
   const meta={title,style:styleKey,width:stage.width,height:stage.height,fps,audio:!!mix,duration:Math.ceil(film.spec.end*fps)/fps,fit:'contain'};
   if(batch){
    const path=String(i+1).padStart(2,'0')+'-'+title+'.mp4';files[path]=new Uint8Array(await video.arrayBuffer());
    list.push({...meta,file:path});
   }else result=zip?await makeBundle(video,meta):video;
  }
  signal.throwIfAborted();
  if(batch){
   const {zipSync,strToU8}=await import('./vendor/zip.mjs');
   files['clips.json']=strToU8(JSON.stringify(list,null,2));
   result=new Blob([zipSync(files,{level:0})],{type:'application/zip'});
   if(index!==originalIndex)await select(originalIndex,queue,queue[originalIndex].page,true);
  }
  signal.throwIfAborted();
  product=batch?null:video;address=URL.createObjectURL(result);
  const link=$('save');link.lastChild.textContent=batch?'下载合集 ZIP':zip?'下载启动包':'下载成片';link.download='潮绘-'+(batch?'批量成片':base)+(batch||zip?'.zip':'.mp4');
  link.href=address;link.hidden=false;
  $('install').hidden=!product||!window.showDirectoryPicker;
  $('progress').value=1;
  say((batch?total+' 支独立视频已打包':zip?'启动包已就绪':'视频已生成')+' · '+(result.size/1024**2).toFixed(1)+' MB');
 }catch(e){
  if(batch&&index!==originalIndex)await select(originalIndex,queue,queue[originalIndex].page,true);
  if(signal.aborted){say('已取消，素材和设置仍在。');original()}
  else throw e;
 }finally{action=null;toggleBusy(false)}
}
async function install(){
 if(!product||processing)return;
 const chosen=product;toggleBusy(true);
 try{
  const slot=await installFilm(chosen);
  if(slot)say('已加入 '+slot+'。通过潮绘入口启动会随机轮换，双击 PlayAll.exe 可预览。');
 }finally{toggleBusy(false)}
}
const fields=['size','fps','side','format','speaker','text0','text1'];
async function store(){
 const materials=queue.map(({image,...item})=>item);
 const controls=Object.fromEntries(fields.map(id=>[id,$(id).value]));
 await storeDraft({ver:1,materials,index,controls,audio:$('audio').checked,sounds:takes.map(a=>a?.file||null)});
 $('cacheInfo').textContent='已暂存 · 24 小时内可恢复';$('restore').disabled=false;say('草稿保存在当前浏览器，已生成的成片请另行下载。');
}
async function restore(){
 if(processing)return;
 const d=await loadDraft();
 if(!d||d.ver!==1){$('cacheInfo').textContent='未暂存';throw Error('没有可恢复的草稿，可能已过期。')}
 if(!confirm('恢复上次暂存的素材和设置？当前未暂存的更改会被替换。'))return;
 toggleBusy(true);stop();
 try{
  const restored=await Promise.all(d.sounds.map(f=>f?decode(f):null));
  for(const id of fields)$(id).value=d.controls[id];
  takes=restored;updateTakes();$('audio').checked=d.audio;
  if(d.materials[d.index]?.file)await select(d.index,d.materials);
  else {if(src)rebuild(true);say('已恢复原声和设置，请导入图片。');return}
  say('已恢复浏览器中的草稿。');
 }finally{toggleBusy(false)}
}
function wire(){
 initUI();$('images').accept=supported;
 $('images').onchange=guard(e=>{const f=Array.from(e.target.files);e.target.value='';return add(f)});
 wireGallery();
 $('page').onchange=guard(()=>select(index,queue,+$('page').value));
 $('remove').onclick=guard(async()=>{
  const left=queue.filter((_,i)=>i!==index);
  if(left.length){await select(Math.max(0,index-1),left);return}
  stop();clearTimeout(refresh);refresh=null;clearProduct();film?.dispose?.();
  activeSource?.dispose();activeSource=null;film=src=scene=marks=mix=null;
  p.clearRect(0,0,stage.width,stage.height);queue=[];index=0;changed=false;
  $('queue').replaceChildren();showGallery(true);
 });
 document.addEventListener('dragover',e=>e.preventDefault());document.addEventListener('drop',e=>e.preventDefault());
 drop.ondragover=e=>{e.preventDefault();drop.dataset.drag='true'};
 drop.ondragleave=()=>{drop.dataset.drag='false'};
 drop.ondrop=guard(e=>{e.preventDefault();drop.dataset.drag='false';return add(e.dataTransfer.files)});
 for(const k of ['ink','subject'])$(k).onclick=()=>{if(!src){$('images').click();return}
  if(!gallery.hidden)showGallery(false);mode=k;original()};
 drop.onpointerdown=e=>{
  if(!scene||processing||e.button!==0||!e.isPrimary)return;
  if(!photos){original();return}
  drop.setPointerCapture(e.pointerId);locate(e);
 };
 drop.onpointermove=e=>{if(drop.hasPointerCapture(e.pointerId))locate(e)};
 drop.onpointerup=guard(e=>{
  if(!drop.hasPointerCapture(e.pointerId))return;
  locate(e);drop.releasePointerCapture(e.pointerId);rebuild(true);
 });
 drop.onpointercancel=guard(()=>{if(!processing)rebuild(true)});
 drop.onkeydown=guard(e=>{
  if(!scene||processing||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();original();
  const axis=['ArrowLeft','ArrowRight'].includes(e.key)?0:1,dir=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
  marks[mode][axis]=clamp(marks[mode][axis]+dir*(e.shiftKey?.03:.005),.003,.997);
  showPin();defer(true);
 });
 $('radius').oninput=()=>{if(!src)return;if(!gallery.hidden)showGallery(false);src.radius=+$('radius').value;mode='ink';original();defer()};
 $('radius').onchange=guard(()=>{rebuild();draw(1.46)});
 $('original').onclick=original;$('play').onclick=guard(()=>play());$('reset').onclick=guard(()=>{stop();draw(0)});
 $('seek').oninput=guard(()=>{const time=+$('seek').value;stop();if(refresh)rebuild();draw(time)});
 for(const b of $('styles').querySelectorAll('[data-style]'))b.onclick=guard(()=>{setStyle(b.dataset.style);if(!src){say("已选"+b.textContent.trim()+"，导入图片后即可制作。");return}rebuild();draw(2.35)});
 $('size').onchange=guard(()=>rebuild(true));
 for(const id of ['fps','format'])$(id).onchange=clearProduct;
 for(const id of ['audio','side'])$(id).onchange=guard(()=>rebuild());
 for(let i=0;i<2;i++){
  $('voice'+i).onchange=guard(async e=>{
   const file=e.target.files[0];e.target.value='';if(!file)return;
   if(refresh)rebuild();toggleBusy(true);stop();try{
    const next=await decode(file);
    if(next.buffer.duration+(takes[1-i]?.buffer.duration||0)>16)throw Error('两段声音合计请控制在 16 秒以内。');
    takes[i]=next;updateTakes();$('audio').checked=true;rebuild();
   }finally{toggleBusy(false)}
  });
  $('clear'+i).onclick=guard(()=>{takes[i]=null;$('text'+i).value='';updateTakes();if(!takes.some(Boolean))$('audio').checked=false;rebuild()});
 }
 for(const id of ['speaker','text0','text1'])$(id).oninput=()=>defer();
 $('export').onclick=guard(()=>processFilm());
 $('batch').onclick=guard(()=>processFilm({batch:true}));
 $('cancel').onclick=()=>action?.abort();
 $('install').onclick=guard(install);
 $('store').onclick=guard(store);$('restore').onclick=guard(restore);
 $('clear').onclick=guard(async()=>{await clearDraft();$('cacheInfo').textContent='未暂存';say('草稿已清空。当前画面仍可编辑。')});
 window.addEventListener('keydown',e=>{
  if(!processing&&e.code==='Space'&&!e.target.closest('input,button,select,a,textarea,dialog,video')){
   e.preventDefault();guard(()=>gallery.hidden?play():listen())()
  }
 });
 window.addEventListener('pagehide',()=>{action?.abort();stop();releaseMovie()});
}
async function start(){
 wire();updateTakes();
 showGallery(true);
 try{if(await loadDraft())$('cacheInfo').textContent='有一份可恢复的草稿'}catch{$('cacheInfo').textContent='当前浏览器未启用存储'}
}
guard(start)();
