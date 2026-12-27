import {createInk,defaultText,supports} from './pen.mjs?v=2.0';
import {limit} from './hand.mjs?v=2';
import {palettes,ornaments,suggestions} from './library.mjs?v=2';
import {defaultTurn,timeline,transitions} from './turns.mjs?v=2.0';
import {isTravel,travelling} from './travel.mjs?v=2.0';
import {recipe,readRecipe,maxDraftBytes} from './recipe.mjs?v=2.0';
import {autograph,names} from './autographs.mjs?v=2';
import {encode,makeBundle} from '../output.mjs?v=anime1';
import {openSource} from '../lib/media.mjs?v=anime1';

const $=id=>document.getElementById(id);
const canvas=$('screen'),pen=$('sign'),ctx=pen.getContext('2d');
let mode='typed',palette=0,picture=null,rawSound=null,free=[],pointer,draw,clock=.567,
    raf=0,start=0,fresh=true,job=null,url=null,context,voice,available=false;
const params=new URLSearchParams(location.search);
const first=params.get('turn');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let eco=params.get('eco')==='1'||reduced.matches||navigator.connection?.saveData===true,lastPaint=-Infinity;
let reel=null;
let pictureName='',expectedSound='';
let turn=transitions.some(([id])=>id===first)?first:defaultTurn,ornament='none',custom=[...palettes[0][1]],single='#ade5ff',solid=false;
let study='',imported=[],mask=null,tracer,traceError='',frameJob=0;
const base=()=>Number($('duration').value);
const seconds=()=>base()+($('ending').value==='photo'?Number($('linger').value):0);
const offset=()=>rawSound?base()*timeline(turn).cues[$('cue').value]:0;
function frames(){
 const {shots}=timeline(turn);
 if(isTravel(turn)&&$('ending').value==='hold')shots[2]=.777;
 return shots
}
const jump=i=>frames()[i]*base()/seconds();
const dimensions=()=>$('format').value.split('x').map(Number);
const colors=()=>palette>=0?palettes[palette][1]:solid?[single,single]:custom;
const pressed=(el,yes)=>el.setAttribute('aria-pressed',String(yes));
function button(parent,text,name,click){
 const b=document.createElement('button');
 b.textContent=text;b.title=name;b.setAttribute('aria-label',name);b.onclick=click;
 parent.append(b);return b
}
function config(){
 return {text:$('words').value.trim(),free:mode==='typed'?null:mode==='written'?free:study?autograph(study):imported,
   weight:+$('weight').value/100,scale:+$('size').value/100,turn,ornament,paper:$('paper').value,
   duration:base(),colors:colors(),ending:$('ending').value,picture}
}
function tell(message,fail=false){
 $('message').textContent=message;
 $('message').classList.toggle('error',fail)
}
function invalidate(){
 if(url)URL.revokeObjectURL(url);
 url=null;$('download').hidden=true;$('download').removeAttribute('href');
 tell('不需要底图。启动包用于 Windows 潮绘启动器。')
}
function at(pos){
 clock=Math.min(1,Math.max(0,pos));draw?.(clock*seconds());
 $('seek').value=String(Math.round(clock*1000));
 $('time').value=(clock*seconds()).toFixed(1)+' / '+seconds().toFixed(1)+' s';
 const sections=timeline(turn).cuts;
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
 const position=(t-start)/(seconds()*1000);
 const step=1000/(eco?24:60);
 if(position>=1||t-lastPaint>=step-.5){
  at(position);
  lastPaint=Number.isFinite(lastPaint)?Math.min(t,lastPaint+step*Math.max(1,Math.floor((t-lastPaint+.5)/step))):t
 }
 if(clock<1)raf=requestAnimationFrame(frame);
 else if(reel)compareAt(reel.i+1);
 else stop()
}
function startPreview(from=0){
 if(job||!available||$('settings').disabled)return;
 stop();fresh=false;at(from);
 if(rawSound&&rawSound.duration+offset()>clock*seconds()){
  context.resume().catch(()=>{});
  voice=scheduleAudio(context,clock*seconds())
 }
 lastPaint=-Infinity;playIcon(true);start=performance.now()-clock*seconds()*1000;raf=requestAnimationFrame(frame)
}
const toggle=()=>raf?stop():startPreview((fresh||clock>=.999)?0:clock);
$('play').onclick=canvas.onclick=toggle;$('restart').onclick=()=>startPreview();
$('seek').oninput=()=>{stop();fresh=false;at(+$('seek').value/1000)};
$('expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('stage').requestFullscreen()}catch{tell('当前浏览器不支持全屏，请横屏预览。')}};
document.addEventListener('keydown',e=>{
 if(reel&&e.code==='Escape'){e.preventDefault();finishComparison();return}
 if(reel&&['ArrowLeft','ArrowRight'].includes(e.code)&&e.target!==$('seek')){
  e.preventDefault();compareAt(Math.max(0,reel.i+(e.code==='ArrowLeft'?-1:1)));return
 }
 if(e.code==='Space'&&!e.repeat&&!e.target.closest('input,textarea,select,button,a')){e.preventDefault();toggle()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});

function playTail(){
 if(!available||job)return;
 startPreview(isTravel(turn) ? .411*base()/seconds():jump(1))
}
$('tail').onclick=playTail;
pressed($('eco'),eco);
$('eco').onclick=()=>{
 if(job||$('settings').disabled)return;
 const running=!!raf,pos=clock,wasFresh=fresh;
 eco=!eco;pressed($('eco'),eco);
 render(pos*seconds()/base(),true);fresh=wasFresh;
 if(running)startPreview(pos)
};
for(let i=0;i<4;i++){
 const b=button($('shots'),'','',()=>{stop();fresh=false;at(jump(i))});
 const thumb=document.createElement('canvas'),caption=document.createElement('span');
 caption.append(document.createTextNode(''),document.createElement('small'));
 b.append(thumb,caption)
}
function checkInput(conf){
 const bad=mode==='typed'&&(!conf.text||!supports(conf.text)||conf.text.length>limit);
 $('words').setAttribute('aria-invalid',String(bad));
 $('count').textContent=$('words').value.length+' / '+limit;
 $('hint').textContent=bad?'请输入英文、数字或常用标点，中文请用亲笔签名':
  conf.text.length>36?'长句建议用 10 或 12 秒，留出阅读时间。':'长句自动换行，也可以按回车分行';
 $('hint').classList.toggle('error',bad);
 const blank=mode!=='typed'&&!conf.free?.length,noImage=conf.ending==='photo'&&!picture;
 $('pictureBox').hidden=$('lingerBox').hidden=conf.ending!=='photo';
 $('cueBox').hidden=!rawSound&&!expectedSound;
 $('cue').options[2].textContent=isTravel(turn)?'镜头向右':turn==='loop'?'图标出现':turn==='page'?'开始翻页':'开始转场';
 $('cue').options[3].textContent=conf.ending==='hold'?'图标定格':'下一页显现';
 if(rawSound)tell('原声在 '+offset().toFixed(2)+' 秒进入。'+(offset()+rawSound.duration>seconds()?'超过片长的部分会截短并淡出。':''));
 for(const key of ['size','weight'])$(key+'Val').value=$(key).value+'%';
 available=!bad&&!blank&&!noImage;
 $('shots').inert=!available;
 for(const id of ['play','make','pack','restart','tail','seek','playSix'])$(id).disabled=!available;
 if(expectedSound){
  $('make').disabled=$('pack').disabled=true;
  tell('预览暂时静音。请补选 '+expectedSound+'，或移除原声再导出。',true)
 }
 let prompt='';
 if(bad)prompt='输入英文，或切换到亲笔签名';
 if(blank)prompt=mode==='written'?'在签名板上写一笔':traceError||'选择一张签名图片';
 if(!available)tell(prompt||'请先选择收尾图片。',true);
 return prompt
}
function render(position=timeline(turn).shots[isTravel(turn)?0:1],preserve=false){
 cancelAnimationFrame(frameJob);frameJob=0;
 stop();fresh=true;if(!preserve)invalidate();
 const conf=config(),[w,h]=dimensions(),scale=Math.min(1,(eco?960:1680)/Math.max(w,h));
 const prompt=checkInput(conf);
 const shots=frames(),{labels}=timeline(turn);
 if(isTravel(turn)&&conf.ending==='hold')labels[2]='勾勒';
 if(conf.ending==='hold')labels[3]='定格';
 if(!isTravel(turn)&&turn!=='page'&&turn!=='loop')labels[2]='转场';
 if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
 }
 draw=prompt?null:createInk(canvas,conf);
 for(const [i,b] of Array.from($('shots').children).entries()){
  const thumb=b.firstChild,width=Math.min(352,Math.round(192*w/h));
  if(thumb.width!==width||thumb.height!==Math.round(width*h/w)){
   thumb.width=width;thumb.height=Math.round(width*h/w)
  }
  const t=shots[i]*base();
  b.querySelector('span').firstChild.nodeValue=labels[i];
  b.querySelector('small').textContent=t.toFixed(1)+' s';
  b.setAttribute('aria-label',b.textContent);b.title=labels[i];
  const g=thumb.getContext('2d');
  if(draw){draw(t);g.imageSmoothingQuality='high';g.drawImage(canvas,0,0,thumb.width,thumb.height)}
  else{g.fillStyle='#10121d';g.fillRect(0,0,thumb.width,thumb.height)}
 }
 if(!draw){
  const g=canvas.getContext('2d');g.fillStyle='#090a14';g.fillRect(0,0,canvas.width,canvas.height);
  g.fillStyle='#b8c5d8';g.textAlign='center';g.font='500 '+Math.round(canvas.width*.036)+'px sans-serif';
  g.fillText(prompt,canvas.width/2,canvas.height*.51,canvas.width*.89)
 }
 at(position*base()/seconds())
}
function queueRender(){
 if(frameJob)return;
 stop();invalidate();
 frameJob=requestAnimationFrame(()=>render())
}

// The miniature previews are rendered by the actual transitions. Picking a
// card replays the last part without making people watch the greeting again.
const lastPick={modern:defaultTurn,classic:'page'};
function syncTurn(){
 const modern=isTravel(turn),group=modern?'modern':'classic';
 lastPick[group]=turn;$('turns').dataset.group=group;
 pressed($('modern'),modern);pressed($('classic'),!modern);
 for(const [i,[key,name,hint]] of transitions.entries()){
  const card=$('turns').children[i];card.hidden=isTravel(key)!==modern;
  pressed(card,turn===key);
  if(turn===key){$('turnName').textContent=name;$('turnInfo').textContent=hint}
 }
}
// A comparison borrows the stage. Restore the editor, including its
// download, playhead, and active tab, even if the preview is interrupted.
function freezeComparison(on){
 for(const el of [document.querySelector('.panel'),document.querySelector('.family'),$('turns')])el.inert=on;
 pressed($('playSix'),on)
}
function finishComparison(){
 if(!reel)return;
 const back=reel;reel=null;stop();freezeComparison(false);
 $('playSix').textContent='连播六款';
 turn=back.turn;lastPick.modern=back.modern;syncTurn();
 render(back.clock*seconds()/base(),true);fresh=back.fresh;
 tell(back.message,back.error)
}
function compareAt(i){
 if(i>=travelling.length){finishComparison();return}
 reel.i=i;turn=travelling[i][0];syncTurn();
 $('playSix').textContent='停止 '+(i+1)+' / '+travelling.length;
 render(0,true);startPreview()
}
$('playSix').onclick=()=>{
 if(reel){finishComparison();return}
 if(frameJob)render();
 if(job||!available||$('settings').disabled)return;
 reel={turn,clock,modern:lastPick.modern,fresh,message:$('message').textContent,error:$('message').classList.contains('error')};
 freezeComparison(true);compareAt(0)
};
function pickTurn(key){
 if(job||$('settings').disabled)return;
 turn=key;syncTurn();render(timeline(turn).shots[isTravel(turn)?1:2]);
 if(!reduced.matches&&!eco)playTail()
}
for(const family of ['modern','classic'])$(family).onclick=()=>pickTurn(lastPick[family]);
for(const [key,name,hint] of transitions){
 const b=button($('turns'),'',name,()=>pickTurn(key));
 b.title=hint;
 const thumb=document.createElement('canvas');thumb.width=256;thumb.height=138;
 const preview=createInk(thumb,{text:'hello',turn:key,duration:1,ending:'hold'});
 preview(({night:.531,astral:.652,sea:.626,petals:.646,signal:.654,summit:.646,
   loop:.827,orbit:.746,manga:.754,dissolve:.718})[key]??.759);
 const label=document.createElement('span');label.textContent=name;
 b.append(thumb,label)
}

function selectMark(key){
 ornament=key;$('ornamentName').textContent=ornaments[key][0];
 for(const b of $('ornaments').children)pressed(b,b.dataset.key===key)
}
for(const [key,[name,path]] of Object.entries(ornaments)){
 const b=button($('ornaments'),'',name,()=>{selectMark(key);render()});b.dataset.key=key;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','-14 -108 138 118');svg.setAttribute('aria-hidden','true');
 const p=document.createElementNS(svg.namespaceURI,'path');
 p.setAttribute('d',path||'M12 -48 L96 -48');svg.append(p);b.append(svg)
}
function openIdeas(yes){
 $('suggestions').hidden=!yes;$('ideas').setAttribute('aria-expanded',String(yes))
}
$('ideas').onclick=()=>openIdeas($('suggestions').hidden);
function applyPhrase([text,,mark]){
 $('words').value=text;selectMark(mark);openIdeas(false);render()
}
function chooseStudy(name){
 study=name;openIdeas(false);selectMark('none');
 for(const [i,b] of Array.from($('tracings').children).entries())pressed(b,names[i]===name);
 $('useTrace').hidden=!name||!mask;
 $('traceBox').hidden=!!name||!mask;
 $('traceHint').hidden=!!name;
 pickMode('imported')
}
function studies(dest){
 for(const name of names){
  const b=button(dest,name,'套用'+name,()=>chooseStudy(name));b.className='autograph';
  const thumb=document.createElement('canvas');thumb.width=200;thumb.height=88;
  const g=thumb.getContext('2d'),paths=autograph(name);
  g.translate(name==='猫咪'||name==='兔子'?41:22,6);g.scale(.56,.56);
  g.lineWidth=7;g.lineJoin=g.lineCap='round';g.strokeStyle='#19574f';
  g.beginPath();
  for(const path of paths){g.moveTo(...path[0]);for(const p of path)g.lineTo(...p)}
  g.stroke();b.prepend(thumb)
 }
}
studies($('tracings'));
$('useTrace').onclick=()=>chooseStudy('');
function group(i){
 for(const [n,b] of Array.from($('groups').children).entries())pressed(b,n===i);
 $('phrases').replaceChildren();
 if(i===suggestions.length){studies($('phrases'));return}
 for(const entry of suggestions[i][1]){
  const [text,desc,mark]=entry;
  const b=button($('phrases'),text,text+' · '+desc,()=>applyPhrase(entry));
  b.title=desc+' · '+ornaments[mark][0];const about=document.createElement('small');about.textContent=desc;b.append(about)
 }
}
for(const [i,[name]] of suggestions.entries())button($('groups'),name,name,()=>group(i));
button($('groups'),'手写笔迹','手写笔迹',()=>group(suggestions.length));
for(const entry of [suggestions[0][1][3],suggestions[1][1][1]]){
 button($('quickPicks'),entry[0],entry[0],()=>applyPhrase(entry))
}

function swatches(){
 for(const [i,b] of Array.from($('palette').children).entries())pressed(b,i===palette);
 $('paletteName').textContent=palette<0?solid?'自选单色':'自选渐变':palettes[palette][0];
 $('customize').setAttribute('aria-expanded',String(!$('customBox').hidden));
 $('customize').classList.toggle('selected',palette<0||$('paper').value!=='auto');
}
for(const [i,[name,inks]] of palettes.entries()){
 const b=button($('palette'),'',name,()=>{palette=i;$('customBox').hidden=true;$('paper').value='auto';swatches();render()});
 b.style.background='linear-gradient(110deg,'+inks.join(',')+')'
}
function syncStops(){
 $('stops').replaceChildren();pressed($('solid'),solid);pressed($('blend'),!solid);
 $('reverse').hidden=$('more').hidden=$('fewer').hidden=solid;
 $('more').disabled=custom.length>=7;$('fewer').disabled=custom.length<=2;
 const inks=solid?[single]:custom;
 for(const [i,hex] of inks.entries()){
  const input=document.createElement('input');input.type='color';input.value=hex;
  input.setAttribute('aria-label',solid?'自选单色':'渐变色 '+(i+1));
  input.oninput=()=>{
   if(solid)single=input.value;else custom[i]=input.value;
   palette=-1;swatches();queueRender()
  };
  $('stops').append(input)
 }
 swatches()
}
$('customize').onclick=()=>{
 $('customBox').hidden=!$('customBox').hidden;
 if(!$('customBox').hidden&&palette>=0){
  custom=[...colors()];solid=false;single=custom[0];
 }
 syncStops()
};
function changeStops(fn){
 fn();palette=-1;syncStops();render()
}
$('solid').onclick=()=>changeStops(()=>{solid=true});
$('blend').onclick=()=>changeStops(()=>{solid=false});
$('more').onclick=()=>changeStops(()=>custom.push(custom[0]));
$('fewer').onclick=()=>changeStops(()=>custom.pop());
$('reverse').onclick=()=>changeStops(()=>custom.reverse());
function pickMode(key){
 mode=key;
 for(const [name,id] of [['typed','typeBox'],['written','signBox'],['imported','importBox']]){
  pressed($(name),key===name);$(id).hidden=key!==name
 }
 render()
}
for(const k of ['typed','written','imported'])$(k).onclick=()=>pickMode(k);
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

$('words').oninput=queueRender;
$('words').onkeydown=e=>{
 if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing){e.preventDefault();startPreview()}
};
for(const id of ['weight','size'])$(id).oninput=queueRender;
for(const id of ['fps','duration','format','cue','linger'])$(id).onchange=()=>render();
$('ending').onchange=()=>{render(.99);if($('ending').value==='photo'&&!picture)$('pictureChoose').focus({preventScroll:true})};

function runTrace(){
 if(!mask)return;
 tracer?.terminate();imported=[];traceError='正在提取签名…';
 const adjustment=+$('threshold').value;
 $('thresholdVal').value=adjustment;$('traceHint').textContent=traceError;
 render();
 const done=({paths,error})=>{
  tracer?.terminate();tracer=null;imported=paths||[];traceError=error||'';
  $('traceHint').textContent=error||'已提取 '+paths.length+' 笔，按图片估算笔顺。可拖动滑块调整。';
  if(mode==='imported'&&!study&&!job)render()
 };
 try{
  tracer=new Worker(new URL('./trace.mjs?v=2',import.meta.url),{type:'module'});
  tracer.onmessage=e=>done(e.data);
  tracer.onerror=()=>done({error:'无法载入提取工具，请刷新后重试。'});
  tracer.postMessage({...mask,adjustment})
 }catch{done({error:'当前浏览器无法提取笔迹，请使用亲笔签名。'})}
}
$('paper').onchange=()=>{swatches();render()};
$('threshold').oninput=()=>{$('thresholdVal').value=$('threshold').value};
$('threshold').onchange=runTrace;
$('signChoose').onclick=()=>$('signature').click();
$('signature').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 e.target.value='';$('settings').disabled=true;stop();let media;
 try{
  media=await openSource(file);
  const source=await media.render(1),scale=Math.min(780/source.width,420/source.height);
  const w=Math.round(source.width*scale)+4,h=Math.round(source.height*scale)+4;
  const bmp=document.createElement('canvas');bmp.width=w;bmp.height=h;
  const g=bmp.getContext('2d',{willReadFrequently:true});
  g.imageSmoothingQuality='high';g.drawImage(source,0,0,w,h);
  mask={w,h,rgba:g.getImageData(0,0,w,h).data};bmp.width=1;
  chooseStudy('');$('threshold').value=0;$('traceBox').hidden=false;$('signChoose').textContent='更换 · '+file.name;
  runTrace()
 }catch(err){tell(err.message,true)}
 finally{$('settings').disabled=false;await media?.dispose()}
};
$('pictureChoose').onclick=()=>$('picture').click();
$('picture').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 e.target.value='';$('settings').disabled=true;stop();let media;
 try{media=await openSource(file);picture=await media.render(1);pictureName=file.name;$('picName').textContent=file.name+(media.count>1?' · 第一页':'');render(.98)}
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
  if(!rawSound&&!expectedSound)$('cue').value=$('ending').value==='photo'?'show':'start';
  expectedSound='';rawSound=a;$('audioName').textContent=f.name;$('silent').hidden=false;render();

 }catch(err){tell(err.name==='EncodingError'?'音频无法解码，请换 MP3、WAV 或 M4A。':err.message,true)}
 finally{$('settings').disabled=false}
};
function clearSound(){expectedSound='';rawSound=null;$('audioName').textContent='默认静音';$('silent').hidden=true}
$('silent').onclick=()=>{clearSound();render()};
$('reset').onclick=()=>{
 clearSound();free=[];sketch();palette=0;picture=null;pictureName='';
 turn=defaultTurn;syncTurn();selectMark('none');group(0);openIdeas(false);
 custom=[...palettes[0][1]];solid=false;single='#ade5ff';$('customBox').hidden=true;syncStops();
 study='';$('useTrace').hidden=true;$('traceHint').hidden=false;
 for(const b of $('tracings').children)pressed(b,false);
 tracer?.terminate();tracer=null;mask=null;imported=[];traceError='';$('traceBox').hidden=true;
 $('signChoose').textContent='＋ 选择签名图片';$('traceHint').textContent='支持 PNG、JPG、WebP、SVG。推荐白底黑字或透明底，按轮廓估算笔顺。';
 $('picName').textContent='等比铺满，边缘可能裁切';
 for(const [k,v] of Object.entries({words:defaultText,paper:'auto',size:100,weight:100,duration:8,linger:2,cue:'start',ending:'hold',format:'1920x1080',fps:60}))$(k).value=v;
 pickMode('typed')
};

// A draft is data. Loading one never fetches a URL or tries to read a local file.
function captureDraft(){
 const conf=config();
 const input=mode==='typed'?{text:conf.text}:mode==='imported'&&study?{signature:study}:{strokes:conf.free};
 return recipe({...input,...(palette<0?{colors:conf.colors}:{palette:palettes[palette][0]}),
  ornament,turn,weight:+$('weight').value,size:+$('size').value,paper:conf.paper,
  duration:base(),ending:conf.ending,linger:+$('linger').value,cue:$('cue').value,
  resolution:$('format').value,fps:+$('fps').value,
  ...(conf.ending==='photo'&&pictureName?{image:pictureName}:{}),
  ...(rawSound||expectedSound?{audio:expectedSound||$('audioName').textContent}:{})})
}
function importDraft(r){
 stop();clearSound();picture=null;pictureName=r.image||'';
 expectedSound=r.audio||'';free=[];imported=[];mask=null;traceError='';tracer?.terminate();tracer=null;
 study=r.signature||'';turn=r.turn;syncTurn();
 const values={words:r.text||defaultText,paper:r.paper,size:r.size,weight:r.weight,
  duration:r.duration,linger:r.ending==='photo'?r.linger:2,ending:r.ending,format:r.resolution,fps:r.fps,cue:r.cue};
 for(const [key,value] of Object.entries(values))$(key).value=value;
 palette=palettes.findIndex(([name])=>name===r.palette);
 custom=[...(r.colors||palettes[palette][1])];single=custom[0];solid=palette<0&&custom.every(c=>c===single);
 $('customBox').hidden=palette>=0&&r.paper==='auto';syncStops();selectMark(r.ornament);openIdeas(false);
 $('signChoose').textContent='＋ 选择签名图片';$('traceBox').hidden=$('useTrace').hidden=true;
 $('traceHint').hidden=!!study;
 $('traceHint').textContent=r.strokes?'已导入方案中的笔迹，可重新选择签名图片。':'可以直接选择模板，或导入一张签名图片。';
 for(const [i,b] of Array.from($('tracings').children).entries())pressed(b,names[i]===study);
 // Points imported from a raster may exceed the tablet bounds: preserve
 // their original coordinate space for the lettering engine.
 const onPad=r.strokes?.every(line=>line.every(([x,y])=>x>=0&&y>=0&&x<=540&&y<=195));
 if(onPad)free=r.strokes;else if(r.strokes)imported=r.strokes;
 sketch();
 $('picName').textContent=pictureName?'重新选择 '+pictureName:'等比铺满，边缘可能裁切';
 if(expectedSound){$('audioName').textContent='重新选择 '+expectedSound;$('silent').hidden=false}
 pickMode(onPad?'written':study||r.strokes?'imported':'typed');
 if(available&&!expectedSound)tell('方案已导入，点击播放即可查看。')
}
$('saveDraft').onclick=()=>{
 if(job||$('settings').disabled)return;
 try{
  const r=captureDraft(),blob=new Blob([JSON.stringify(r)],{type:'application/json'});
  if(blob.size>maxDraftBytes)throw Error('方案超过 1 MB，请精简签名。');
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='tide-'+r.turn+'.tide.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  tell('已保存方案'+(r.strokes?'，包含你的笔迹':'')+'。'+(r.image||r.audio?'素材请另行保留。':'可在网页或本机 MCP 中打开。'))
 }catch(e){tell(e.message,true)}
};
$('openDraft').onclick=()=>{if(!job&&!$('settings').disabled)$('draft').click()};
$('draft').onchange=async e=>{
 const file=e.target.files[0];if(!file||job||$('settings').disabled)return;
 e.target.value='';stop();$('settings').disabled=true;
 try{
  if(file.size>maxDraftBytes)throw Error('请选择 1 MB 以内的方案。');
  const r=readRecipe(await file.text());importDraft(r)
 }catch(e){tell(e.message,true)}finally{$('settings').disabled=false}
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
 if(frameJob)render();
 if(job||!available||$('settings').disabled)return;
 if(expectedSound)return;
 stop();invalidate();$('looks').inert=true;document.querySelector('.handoff').inert=true;const conf=config(),duration=seconds(),[width,height]=dimensions(),fps=+$('fps').value;
 job=new AbortController();const signal=job.signal;
 $('busy').hidden=false;$('settings').disabled=true;$('busy').firstElementChild.value=0;
 const target=document.createElement('canvas');target.width=width;target.height=height;
 try{
  const paint=createInk(target,conf),audio=await mix(duration);
  const progress=p=>{$('busy').firstElementChild.value=p;tell('正在本机合成 '+Math.round(100*p)+'% · '+width+' × '+height)};
  progress(0);
  const video=await encode({canvas:target,draw:paint,duration,framesPerSecond:fps,audio,signal,progress});
  const title=mode==='typed'?conf.text.replace(/\s+/g,' '):mode==='imported'&&study?study:'手写签名';
  const file=pack?await makeBundle(video,{title,style:'ink',turn:conf.turn,width,height,fps,duration,story:'signature',fit:'contain',audio:!!audio}):video;
  signal.throwIfAborted();url=URL.createObjectURL(file);
  const a=$('download');a.href=url;a.download='潮绘-'+title.replace(/[^a-z0-9一-龥._-]+/gi,'-')+(pack?'.zip':'.mp4');
  a.textContent='下载 '+(pack?'启动包':'MP4')+' · '+(file.size/1048576).toFixed(1)+' MB';a.hidden=false;
  tell(pack?'解压后查看 README.txt。仅使用空闲槽位，保留已有作品。':'已完成 · '+width+' × '+height+' · '+fps+' 帧 / 秒');
  a.focus({preventScroll:true})
 }catch(err){tell(signal.aborted?'已取消。可以继续编辑。':err.message,!signal.aborted)}
 finally{job=null;$('looks').inert=false;document.querySelector('.handoff').inert=false;$('busy').hidden=true;$('settings').disabled=false;target.width=1}
}
$('make').onclick=()=>save(false);$('pack').onclick=()=>save(true);$('cancel').onclick=()=>job?.abort();
syncTurn();selectMark('none');group(0);swatches();render();
