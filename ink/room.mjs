import {createInk,palettes,defaultText,supports,sections} from './pen.mjs?v=1';
import {encode,makeBundle} from '../output.mjs?v=anime1';
import {openSource} from '../lib/media.mjs?v=anime1';

const $=id=>document.getElementById(id);
const canvas=$('screen'),pen=$('sign'),ctx=pen.getContext('2d');
const stages=['写字','收笔','成标','揭幕'],frames=[.553,.661,.855,.98];
let mode='typed',palette=0,picture=null,rawSound=null,free=[],pointer,draw,clock=.553,
    raf=0,start=0,job=null,url=null,context,voice,available=false;
const base=()=>Number($('duration').value);
const seconds=()=>base()+($('ending').value==='photo'?Number($('linger').value):0);
const offset=()=>rawSound?base()*Number($('cue').value):0;
const jump=i=>frames[i]*base()/seconds();
const dimensions=()=>$('format').value.split('x').map(Number);
function tell(message,fail=false){
 $('message').textContent=message;
 $('message').classList.toggle('error',fail)
}
function invalidate(){
 if(url)URL.revokeObjectURL(url);
 url=null;$('download').hidden=true;$('download').removeAttribute('href');
 tell('不需要底图。启动包用于 Windows 潮绘启动器。')
}
function config(){
 return {text:$('words').value.trim(),free:mode==='written'?free:null,weight:+$('weight').value/100,
  duration:base(),colors:palettes[palette][1],ending:$('ending').value,picture}
}
function at(pos){
 clock=Math.min(1,Math.max(0,pos));draw?.(clock*seconds());
 $('seek').value=String(Math.round(clock*1000));
 $('time').value=(clock*seconds()).toFixed(1)+' / '+seconds().toFixed(1)+' s';
 for(let i=0;i<4;i++)$('shots').children[i].setAttribute('aria-current',String(clock*seconds()>=sections[i]*base()&&(clock*seconds()<sections[i+1]*base()||i===3)))
}
function playIcon(on){
 $('play').setAttribute('aria-label',on?'暂停':'播放');
 $('play').firstElementChild.firstElementChild.setAttribute('d',on?'M4 3H8V17H4Z M12 3H16V17H12Z':'M5 3L17 10 5 17Z')
}
function stop(){
 cancelAnimationFrame(raf);raf=0;playIcon(false);
 if(voice){voice.stop();voice.disconnect();voice=null}
}
function frame(t){
 at((t-start)/(seconds()*1000));
 if(clock<1)raf=requestAnimationFrame(frame);else stop()
}
function startPreview(from=0){
 if(job||!available)return;
 stop();at(from);
 if(rawSound&&rawSound.duration+offset()>clock*seconds()){
  context.resume().catch(()=>{});
  voice=scheduleAudio(context,clock*seconds())
 }
 playIcon(true);start=performance.now()-clock*seconds()*1000;raf=requestAnimationFrame(frame)
}
const toggle=()=>raf?stop():startPreview(clock>=.999?0:clock);
$('play').onclick=canvas.onclick=toggle;$('restart').onclick=()=>startPreview();
$('seek').oninput=()=>{stop();at(+$('seek').value/1000)};
$('expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('stage').requestFullscreen()}catch{tell('当前浏览器不支持全屏，请横屏预览。')}};
document.addEventListener('keydown',e=>{
 if(e.code==='Space'&&!e.repeat&&!e.target.closest('input,select,button,a')){e.preventDefault();toggle()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
for(const [i,label] of stages.entries()){
 const b=document.createElement('button'),thumb=document.createElement('canvas');
 b.append(thumb);const caption=document.createElement('span');caption.textContent=label;caption.append(document.createElement('small'));b.append(caption);
 b.onclick=()=>{stop();at(jump(i))};$('shots').append(b)
}
function render(position=.553){
 stop();invalidate();
 const conf=config(),[w,h]=dimensions(),scale=Math.min(1,1680/Math.max(w,h));
 const bad=mode==='typed'&&(!conf.text||!supports(conf.text));
 $('words').setAttribute('aria-invalid',String(bad));
 $('count').textContent=$('words').value.length+' / 32';
 $('hint').textContent=bad?'请输入英文或数字，中文请用亲笔签名':'英文、数字和常用标点';
 $('hint').classList.toggle('error',bad);
 const blank=mode==='written'&&!free.length,noImage=conf.ending==='photo'&&!picture;
 $('pictureBox').hidden=$('lingerBox').hidden=conf.ending!=='photo';
 $('cueBox').hidden=!rawSound;
 if(rawSound)tell('原声在 '+offset().toFixed(2)+' 秒进入。'+(offset()+rawSound.duration>seconds()?'超过片长的部分会截短并淡出。':''));
 $('weightVal').value=$('weight').value+'%';
 $('shots').children[3].querySelector('span').firstChild.nodeValue=conf.ending==='hold'?'定格':'揭幕';
 available=!bad&&!blank&&!noImage;
 for(const id of ['play','make','pack','restart','seek','shots'])$(id).inert=!available;
 for(const id of ['play','make','pack','restart'])$(id).disabled=!available;
 if(!available)tell(blank?'在签名板上写下你的名字。':bad?'请更换文字，或用手写板写下中文。':'请先选择要展开的图片。',true);
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
 draw=null;
 if(!bad&&!blank)draw=createInk(canvas,conf);
 for(const [i,b] of Array.from($('shots').children).entries()){
  const thumb=b.firstChild;thumb.width=Math.min(384,Math.round(240*w/h));thumb.height=Math.round(thumb.width*h/w);
  const t=frames[i]*base();
  b.querySelector('small').textContent=t.toFixed(1)+' s';
  b.setAttribute('aria-label',b.textContent);
  if(draw){draw(t);const g=thumb.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(canvas,0,0,thumb.width,thumb.height)}
  else{const g=thumb.getContext('2d');g.fillStyle='#10121d';g.fillRect(0,0,thumb.width,thumb.height)}
 }
 if(!draw){
  const g=canvas.getContext('2d');g.fillStyle='#090a14';g.fillRect(0,0,canvas.width,canvas.height);
  g.fillStyle='#b8c5d8';g.textAlign='center';g.font='500 '+Math.round(canvas.width*.036)+'px sans-serif';g.fillText(blank?'在签名板上写一笔':'输入英文，或切换到亲笔签名',canvas.width/2,canvas.height*.51)
 }
 at(position*base()/seconds())
}

palettes.push(['自选',['#a999ff','#a999ff']]);
function swatches(){
 for(const [i,b] of Array.from($('palette').children).entries()){
  b.style.background='linear-gradient(110deg,'+palettes[i][1].join(',')+')';
  b.setAttribute('aria-pressed',String(i===palette))
 }
 $('paletteName').textContent=palettes[palette][0];
}
for(const [i,[name]] of palettes.entries()){
 const custom=i===palettes.length-1;
 const b=document.createElement(custom?'label':'button');b.title=name;
 if(custom){
  const input=document.createElement('input');input.type='color';input.value=palettes[i][1][0];input.setAttribute('aria-label','自选单色');
  input.oninput=()=>{palette=i;palettes[i][1].fill(input.value);swatches();render()};
  input.onchange=input.oninput;
  const dot=document.createElement('span');dot.textContent='＋';b.append(input,dot)
 }else{
  b.setAttribute('aria-label',name);
  b.onclick=()=>{palette=i;swatches();render()}
 }
 $('palette').append(b)
}

function pickMode(key){
 mode=key;
 $('typed').setAttribute('aria-pressed',String(key==='typed'));
 $('written').setAttribute('aria-pressed',String(key==='written'));
 $('typeBox').hidden=key!=='typed';$('signBox').hidden=key!=='written';render()
}
for(const k of ['typed','written'])$(k).onclick=()=>pickMode(k);
function newPoint(e){
 const r=pen.getBoundingClientRect(),x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*540,y=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))*195;
 const line=free.at(-1),last=line.at(-1);
 if(!last||Math.hypot(last[0]-x,last[1]-y)>1.08)line.push([x,y])
}
function sketch(){
 ctx.clearRect(0,0,pen.width,pen.height);ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=12;ctx.strokeStyle='#19574f';
 for(const p of free){
  ctx.beginPath();ctx.moveTo(p[0][0]*2,p[0][1]*2);
  for(const [x,y] of p)ctx.lineTo(x*2,y*2);
  if(p.length===1)ctx.lineTo(p[0][0]*2+.1,p[0][1]*2);
  ctx.stroke()
 }
}
pen.onpointerdown=e=>{
 if(pointer!=null||e.button!==0||job)return;
 stop();pointer=e.pointerId;pen.setPointerCapture(pointer);free.push([]);newPoint(e);sketch()
};
pen.onpointermove=e=>{if(e.pointerId===pointer){newPoint(e);sketch()}};
pen.onlostpointercapture=e=>{if(e.pointerId===pointer){pointer=null;render()}};
$('undo').onclick=()=>{free.pop();sketch();render()};$('clear').onclick=()=>{free=[];sketch();render()};
$('words').oninput=()=>render();$('words').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)startPreview()};
$('weight').oninput=()=>render();
for(const id of ['fps','duration','format','cue','linger'])$(id).onchange=()=>render();
$('ending').onchange=()=>{render(.98);if($('ending').value==='photo'&&!picture)$('picture').click()};
$('pictureChoose').onclick=()=>$('picture').click();
$('picture').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 e.target.value='';$('settings').disabled=true;stop();let media;
 try{media=await openSource(file);picture=await media.render(1);$('picName').textContent=file.name+(media.count>1?' · 第一页':'');render(.98)}
 catch(err){tell(err.message,true)}
 finally{$('settings').disabled=false;await media?.dispose()}
};
$('addSound').onclick=()=>$('sound').click();
$('sound').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 e.target.value='';stop();$('settings').disabled=true;
 try{
  if(f.size>12*1024*1024)throw Error('请使用 12 MB 以内的声音片段。');
  context??=new AudioContext({sampleRate:48000});
  const a=await context.decodeAudioData(await f.arrayBuffer());
  if(a.duration>60||a.duration<.1)throw Error('请选 0.1 至 60 秒的音频。');
  if(!rawSound)$('cue').value=$('ending').value==='photo'?'.90':'0';
  rawSound=a;$('audioName').textContent=f.name;$('silent').hidden=false;render();

 }catch(err){tell(err.name==='EncodingError'?'音频无法解码，请换 MP3、WAV 或 M4A。':err.message,true)}
 finally{$('settings').disabled=false}
};
function clearSound(){rawSound=null;$('audioName').textContent='默认静音';$('silent').hidden=true}
$('silent').onclick=()=>{clearSound();render()};
$('reset').onclick=()=>{
 clearSound();free=[];sketch();palette=0;swatches();picture=null;$('picName').textContent='等比铺满，边缘可能裁切';
 for(const [k,v] of Object.entries({words:defaultText,weight:100,duration:8,linger:2,cue:0,ending:'light',format:'1920x1080',fps:60}))$(k).value=v;
 pickMode('typed')
};
function scheduleAudio(ac,from){
 const node=ac.createBufferSource(),level=ac.createGain(),now=ac.currentTime;
 const length=seconds()-from,until=now+length;
 node.buffer=rawSound;
 level.gain.setValueAtTime(Math.min(1,length/.22),Math.max(now,until-.22));
 level.gain.linearRampToValueAtTime(0,until);
 node.connect(level);level.connect(ac.destination);
 node.start(now+Math.max(0,offset()-from),Math.max(0,from-offset()));
 return node
}
async function mix(length){
 if(!rawSound)return null;
 const offline=new OfflineAudioContext(2,Math.round(48000*length),48000);
 scheduleAudio(offline,0);
 return offline.startRendering()
}
async function save(pack){
 if(job||!available||$('settings').disabled)return;
 stop();invalidate();const conf=config(),duration=seconds(),[width,height]=dimensions(),fps=+$('fps').value;
 job=new AbortController();const signal=job.signal;
 $('busy').hidden=false;$('settings').disabled=true;$('busy').firstElementChild.value=0;
 const target=document.createElement('canvas');target.width=width;target.height=height;
 try{
  const paint=createInk(target,conf),audio=await mix(duration);
  const progress=p=>{$('busy').firstElementChild.value=p;tell('正在本机合成 '+Math.round(100*p)+'% · '+width+' × '+height)};
  progress(0);
  const video=await encode({canvas:target,draw:paint,duration,framesPerSecond:fps,audio,signal,progress});
  const title=mode==='typed'?conf.text:'手写签名';
  const file=pack?await makeBundle(video,{title,style:'ink',width,height,fps,duration,story:'signature',fit:'contain',audio:!!audio}):video;
  signal.throwIfAborted();url=URL.createObjectURL(file);
  const a=$('download');a.href=url;a.download='潮绘-'+title.replace(/[^a-z0-9一-龥._-]+/gi,'-')+(pack?'.zip':'.mp4');
  a.textContent='下载 '+(pack?'启动包':'MP4')+' · '+(file.size/1048576).toFixed(1)+' MB';a.hidden=false;
  tell(pack?'解压后查看 README.txt。仅使用空闲槽位，保留已有作品。':'已完成 · '+width+' × '+height+' · '+fps+' 帧 / 秒');
  a.focus({preventScroll:true})
 }catch(err){tell(signal.aborted?'已取消。可以继续编辑。':err.message,!signal.aborted)}
 finally{job=null;$('busy').hidden=true;$('settings').disabled=false;target.width=1}
}
$('make').onclick=()=>save(false);$('pack').onclick=()=>save(true);$('cancel').onclick=()=>job?.abort();
swatches();render();
