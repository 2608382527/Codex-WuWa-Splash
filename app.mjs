import {buildMethod,buildMethods} from './surfaces.mjs?v=anime1';
import {demoConstruction,inferStructure,posterConstruction,matchConstruction} from './construction.mjs?v=anime1';
import {mountCompanion} from './companion.mjs?v=anime1';
import {mountSequence} from './short-film.mjs?v=anime2';
import {mountConcept,conceptLayers} from './concept.mjs?v=anime1';
import {mountWall} from './reels/wall.mjs?v=anime1';
import {works} from './reels/catalog.mjs?v=anime1';
import {workSpeech} from './reels/speech.mjs?v=anime1';
import {visualSignals} from './visual-signals.mjs?v=anime1';
import {mountBoard,shotsFor,reviewRanges} from './storyboard.mjs?v=anime1';
import {mountTimeline,planDialogue} from './timeline.mjs?v=anime1';
import {mountRecent} from './recent.mjs?v=anime1';
import {mountMotion} from './motion-preview.mjs?v=anime1';
import {exampleMark,exampleFile,exampleWindow,sampleLines,sampleSeconds,demoTakes,mountIdeas} from './inspiration.mjs?v=anime1';
import {inspect,applyRepair,cropped} from './quality.mjs?v=anime1';
import {openRetouch} from './matte-edit.mjs';
import {initUI} from './ui.mjs?v=single3';
import {supported,openSource,storeDraft,loadDraft,clearDraft} from './lib/media.mjs?v=anime1';
import {prepare,suggest,filmFor} from './scene.mjs?v=anime1';
import {encode,makeBundle,installFilm,creditText,exportProfile} from './output.mjs?v=anime1';
import {presets} from './styles.mjs?v=anime1';
import {mountVoices} from './voices/picker.mjs?v=anime1';
import {isolate,applySubject,cutout} from './ai/index.mjs';
import {composition,stories} from './direction.mjs?v=anime1';
import {mountLayers} from './layers.mjs?v=anime1';
import {mountSources,localCoverCredit} from './sources.mjs?v=anime2';
import {stickerSites} from './sticker-layout.mjs?v=anime2';
import {mountComparison} from './comparison.mjs?v=anime1';
import {allShots,prepareLayers,newLayer} from './overlays.mjs?v=anime1';
import {mountRecipes,download,toSRT} from './recipes.mjs?v=anime1';
import {mixVoice,trimSpeech} from './mix.mjs?v=anime1';
import {templateStrip,survey,plans,helpers} from './creative.mjs?v=anime1';

const $=id=>document.getElementById(id);
const stage=$('stage'),p=stage.getContext('2d',{alpha:false}),drop=$('drop');
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
const basename=name=>name.replace(/\.[^.]*$/,'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').trim().slice(0,56)||'开场';
const nameOf=item=>item.file?basename(item.file.name)+(item.pages>1?' · '+item.page+' 页':''):'我的作品';
const makeItem=f=>({file:f,page:1,pages:1,marks:{},style:styleKey,radius:+$('radius').value,autoStyle:!stylePinned});
let stylePinned=false;
const visuals=new WeakMap();
function features(image){
 if(!visuals.has(image)){
  const basic=suggest(image),signal=visualSignals(image);
  const primary=signal?{ink:signal.point,subject:basic.subject}:basic;
  visuals.set(image,{primary,signal});
 }
 return visuals.get(image);
}
let styleKey='spring',queue=[],index=0,src,scene,film,marks,activeSource=null,mode='ink';
let photos=false,t=0,tick,playing=false,ac,voiceNode,mix,takes=[null,null],stamp=0;
let address,product,action,refresh,changed=false,processing=false;
let board,track,recent,ideas,colors,plan,cueTimes=null,compare=false,voiceLoad,issues=[],previousProject;
let sampleMode=false,manualLook=false;
const movie=$('showreel'),gallery=$('gallery'),shelf=$('shelf');
let reel=shelf.querySelector('[aria-pressed="true"]'),generation=0;
let sequence,wall,picker,selectStyle,advice,currentMarks,thinking,previewMask=false,loop=false;
let layerUI,sources,variants,recipes,placing=false,filmKey,filmScene,frameRequest;
const history=new WeakMap();
function initMarks(m){
 m.layers??=[];m.locked??=[];m.story??='build';m.strength??=58;m.route??='auto';m.formation??='auto';
 return m;
}
const cloneLayers=layers=>layers.map(l=>({...l,shots:[...l.shots]}));
function editorState(){
 const {matte,off,ink,subject,secondary,story,layers,locked,manual}=marks;
 const settings={
  ink:[...ink],subject:[...subject],secondary:secondary&&[...secondary],story,
  layers:cloneLayers(layers),locked:[...locked],manual:!!manual,off:!!off,
  style:styleKey,radius:src.radius,rate:$('rate').value,density:$('density').value,side:$('side').value,
  match:$('matchColor').checked,dimensions:$('size').value,enabled:$('audio').checked,trim:$('trimSilence').checked,speaker:$('speaker').value,
  lines:lineSettings(),bridge:marks.bridge&&[...marks.bridge],formation:marks.formation,route:marks.route,voiceCut:!!marks.voiceCut,strength:marks.strength,timing:cueTimes&&structuredClone(cueTimes),sampleMode
 };
 return {settings,matte,takes:[...takes],library:picker?.snapshot?.(),tag:JSON.stringify(settings)};
}
function capture(){
 if(!marks)return;
 const state=editorState(),h=history.get(marks)||{steps:[],index:-1},last=h.steps[h.index];
 if(!last||last.tag!==state.tag||last.matte!==state.matte||state.takes.some((v,i)=>v!==last.takes[i])){
  h.steps.splice(h.index+1);h.steps.push(state);h.index=h.steps.length-1;
  // Share media by reference and bound undo RAM, even for repeated import/delete.
  const refs=new Set();let bytes=0;
  for(let i=h.steps.length-1;i>=0;i--){
   const row=h.steps[i];
   for(const f of [...row.takes.map(v=>v?.buffer),...row.settings.layers.map(v=>v.file),row.matte?.alpha]){
    if(f&&!refs.has(f)){refs.add(f);bytes+=f.size||f.byteLength||f.length*f.numberOfChannels*4||0}
   }
   if(i< h.steps.length-2&&(bytes>86*1024**2||h.steps.length-i>32)){h.steps.splice(0,i+1);break}
  }
  h.index=h.steps.length-1;history.set(marks,h);
 }
 $('undo').disabled=h.index<=0;$('redo').disabled=h.index===h.steps.length-1;
}
function stepHistory(dir){
 if(!marks||processing||!gallery.hidden)return;
 if(refresh)rebuild();
 const h=history.get(marks),step=h?.steps[h.index+dir];if(!step)return;
 stopAI();layerUI.stopPlacement();stop();
 const at=t,s=step.settings;
 h.index+=dir;
 Object.assign(marks,{ink:[...s.ink],subject:[...s.subject],secondary:s.secondary&&[...s.secondary],matte:step.matte,
  story:s.story,manual:s.manual,off:s.off,layers:cloneLayers(s.layers),locked:[...s.locked]});
 src.radius=s.radius;$('radius').value=s.radius;
 $('side').value=s.side;$('rate').value=s.rate;$('density').value=s.density;
 $('matchColor').checked=s.match;$('size').value=s.dimensions;
 marks.strength=s.strength??58;marks.bridge=s.bridge&&[...s.bridge];marks.route=s.route||'auto';marks.formation=s.formation||'auto';marks.voiceCut=s.voiceCut;
 if(step.takes.length!==takes.length||step.takes.some((a,i)=>a!==takes[i])||s.speaker!==$('speaker').value||JSON.stringify(lineSettings())!==JSON.stringify(s.lines)){
  takes=[...step.takes];$('speaker').value=s.speaker;updateTakes(s.lines);
  if(step.library&&picker.restore)picker.restore(step.library);else picker.manual();
 }
 if(sampleMode!==s.sampleMode){endSampleAudio();sampleMode=s.sampleMode;$('demoAudio').hidden=!sampleMode}
 cueTimes=s.timing&&structuredClone(s.timing);$('audio').checked=s.enabled;$('trimSilence').checked=s.trim;
 mode='ink';setStyle(s.style);rebuild(true);draw(at||1.7);
}
function analyzeLayout(){return describeFrame(src,marks)}
function describeFrame(src,marks){
 const matte=marks.matte;
 const {primary:auto,signal}=src.demo?{primary:exampleMark}:features(src.image);
 const primary=matte&&!marks.off?matte:auto;
 const advice={...survey(src.image,primary,matte&&!marks.off?matte:null),primary,mask:matte,off:marks.off};
 if(src.demo){
  advice.key='spring';advice.name='春日樱花';
  if(primary===exampleMark)advice.spots=[exampleMark.ink,[.612,.5],[.279,.4],[.745,.795]];
 }else if(signal){
  advice.key=signal.key;advice.name=signal.name;
 }
 const layout=advice.composition=composition(src.image,advice,src.demo,src.credit);
 const curated=src.demo?demoConstruction:!src.crops?.[src.page]&&(posterConstruction(src.credit)||matchConstruction(src.image));
 const route=advice.route=curated||inferStructure(src.image,layout,matte&&!marks.off?matte:null);
 if(curated){
  layout.subject=[...route.points[2]];layout.spots=[...route.points,...layout.spots].slice(0,6);
  layout.story='build';layout.layout=src.demo?'双人构图':curated.work.title;
  layout.why='先勾出'+route.labels[0]+'，沿'+route.labels[1]+'上色，再带出'+route.labels[2]+'和'+route.labels[3]+'。';
  if(curated.work){layout.key=curated.work.style;layout.name=presets[layout.key]?.name||curated.work.speaker}
 }else if(layout.story==='ink')layout.story='build';
 if(layout.key){advice.key=layout.key;advice.name=layout.name}
 advice.spots=layout.spots;
 return advice;
}
function samePoint(a,b){return a&&b&&Math.abs(a[0]-b[0])<.0001&&Math.abs(a[1]-b[1])<.0001}
function connectDetail(ink,subject){
 if(samePoint(ink,advice.route.points[0]))return advice.route.points[1];
 const route=inferStructure(src.image,{...advice.composition,spots:[ink],subject},marks.matte&&!marks.off?marks.matte:null);
 return route.points[1];
}
function routeLabels(){
 const pts=[marks.ink,marks.bridge,marks.subject];
 return advice.route.labels.map((label,i)=>i===3||samePoint(pts[i],advice.route.points[i])?label:['自选细节','衔接轮廓','主体显色'][i]);
}
function cameraInfo(){
 if(!marks)return;
 const matte=marks.matte;
 if(currentMarks!==marks||advice?.mask!==matte||advice?.off!==marks.off){
  currentMarks=marks;
  advice=analyzeLayout();
  const layout=advice.composition;
  marks.secondary??=[...layout.secondary];marks.bridge??=[...advice.route.points[1]];
  $('layoutType').textContent=layout.layout;
  $('layoutHint').textContent=layout.why;
  $('composeTitle').textContent=layout.layout+' · '+advice.name;
  $('composeBody').textContent=layout.why;$('composeInfo').textContent=layout.details;
  $('inspectMore').hidden=!!matte;
  picker.setScene?.(advice.key);
  $('tone').textContent=src.demo?'春日樱花':advice.name;
  $('useTip').textContent='试试'+presets[advice.key].name;
  $('altShot').disabled=advice.spots.length<2;
  colors=ideas.set({...advice,image:src.image,demo:src.demo},{ink:marks.ink,style:styleKey,radius:src.radius,story:marks.story});
 }
 ideas.update({ink:marks.ink,style:styleKey,radius:src.radius,story:marks.story});
 $('maskActions').hidden=!matte;
 $('retouchOpen').hidden=!matte;
 $('maskSwitch').textContent=marks.off?'启用分层':'关闭分层';
 $('maskSwitch').setAttribute('aria-pressed',!marks.off);
 if(!thinking){
  $('segment').disabled=!!matte;
  $('aiStatus').textContent=matte?(matte.backend==='webgpu'?'本机显卡':'本机 CPU')+(marks.off?' · 已切回轮廓模式':' · 主体已分离，可检查蒙版或另存透明图。'):'首次按需下载约 27 MB，在本机运行，优先使用显卡。';
 }
 for(const b of $('storyChoice').children)b.setAttribute('aria-pressed',String(marks.story===b.dataset.story));
 $('secondary').hidden=!['split','cue','manga','filmstrip','slats'].includes(marks.story)&&!marks.voiceCut;
  updateDirector();
 if($('secondary').hidden&&mode==='secondary')mode='ink';
 $('ink').lastChild.textContent=['ink','build'].includes(marks.story)?'落笔点':'起点';
 capture();
}
function maskOff(){previewMask=false;$('maskView').setAttribute('aria-pressed','false')}
function seeMask(){
 if(!marks?.matte)return;
 if(previewMask){original();return}
 original();previewMask=true;photos=false;$('pin').hidden=true;$('maskView').setAttribute('aria-pressed','true');
 const {alpha,width,height}=marks.matte;
 const layer=document.createElement('canvas');layer.width=width;layer.height=height;
 const ctx=layer.getContext('2d'),map=ctx.createImageData(width,height);
 for(let i=0;i<width*height;i++){
  map.data[i*4]=8;map.data[i*4+1]=46;map.data[i*4+2]=51;map.data[i*4+3]=Math.round((255-alpha[i])*.78);
 }
 ctx.putImageData(map,0,0);
 const [x,y,w,h]=scene.rect;
 p.drawImage(layer,x*stage.width,y*stage.height,w*stage.width,h*stage.height);
}
function stopAI(){
 if(!thinking)return;
 thinking.abort();thinking=null;
 $('segment').innerHTML=segmentLabel;$('segment').disabled=false;
 $('aiStatus').textContent='分离已取消，可继续使用原来的镜头。';
}
const segmentLabel=$('segment').innerHTML;
async function segment(){
 if(thinking){stopAI();return}
 if(!src)return startExample();
 if(!gallery.hidden)showGallery(false);
 if(refresh)rebuild();
 if(marks.matte)return;
 original();
 const request=thinking=new AbortController(),start=marks,first=String(marks.ink),center=String(marks.subject);
 $('segment').textContent='取消分析';
 const report=msg=>{if(thinking===request)$('aiStatus').textContent=msg};
 report('正在准备本机分层…');
 try{
  const result=await isolate(src.image,{point:marks.subject,signal:request.signal,onProgress:report});
  if(request!==thinking||marks!==start||processing)return;
  marks.matte=result;marks.off=false;thinking=null;
  if(!marks.manual&&String(marks.ink)===first&&String(marks.subject)===center){
   const selected=analyzeLayout().route.points;
   [marks.ink,marks.bridge,marks.subject]=selected.map(pt=>[...pt]);
  }
  $('segment').innerHTML=segmentLabel;rebuild(true);seeMask();
 }catch(e){
  if(thinking===request){
   report((e.name==='AbortError'?'已取消分析。':(e.message||'设备无法运行模型。'))+' 原镜头仍可用。');
   thinking=null;$('segment').innerHTML=segmentLabel;
  }
 }
}
async function applyStyle(key){
 if(processing)return;
 stylePinned=true;
 if(marks){
  if(presets[key].opening){marks.story=presets[key].opening;sequence?.updateOpen(marks.story,index)}
  else if(presets[styleKey]?.opening&&marks.story===presets[styleKey].opening)marks.story='build';
 }
 setStyle(key);
 if(!src){say('已选'+presets[key].name+'，导入图片后即可制作。');return}
 if(!gallery.hidden)showGallery(false);
 const item=src;
 await picker.ready();
 if(!processing&&item===src&&styleKey===key&&gallery.hidden){rebuild();draw(2.35);if(innerWidth<=940)revealStage()}
}
function wireWorkspace(){
 selectStyle=templateStrip(guard(applyStyle));
 picker=mountVoices({decode,validateTakes:next=>verifyLength([...next.slice(0,2),...takes.slice(2)]),getTakes:()=>takes.slice(0,2),appendSpeech:rows=>appendSpeech(rows),onChange:next=>{endSampleAudio();const all=[next[0]||null,next[1]||null,...takes.slice(2)];verifyLength(all);takes=all;$('by0').value=$('by1').value='';updateTakes();defer()},stop:()=>{stop();movie.pause()},busy:()=>processing,onSample:i=>{const c=plan?.clips.find(c=>c.index===i);if(c)review([[c.start,c.start+c.seconds]],i)}});
 helpers({pick:()=>{},show:card=>{showGallery(true);chooseReel(card)},pause:()=>{stop();movie.pause();picker.stop()},apply:guard(applyStyle)});
 wireStudio();
 for(const card of $('railIdeas').children)card.onclick=guard(async()=>{
  if(processing)return;
  if((takes.some(Boolean)||$('text0').value||$('text1').value)&&!confirm('换成这位角色的推荐台词？当前配音与字幕会被替换。'))return;
  $('library').close();
  if(!$('audio').checked)$('audio').click();
  $('voiceGame').value='hsr';$('voiceGame').dispatchEvent(new Event('change'));
  await applyStyle(card.dataset.key);
  $('voiceSpeaker').value=card.dataset.speaker;$('voiceSpeaker').dispatchEvent(new Event('change'));
  panel('sound',true);
  await picker.ready();
  if(!src)say('已选'+presets[styleKey].name+' · 导入图片开始制作。');
 });
 $('sameStyle').onclick=guard(async()=>{if(!src)await startExample();panel('looks');await applyStyle(plans[reel.dataset.reel][0])});
 $('segment').onclick=guard(segment);
 $('maskView').onclick=guard(seeMask);
 $('maskSwitch').onclick=guard(()=>{if(!marks?.matte)return;marks.off=!marks.off;rebuild(true)});
 $('retouchOpen').onclick=guard(()=>{
  if(!marks?.matte||processing)return;
  stop();picker.stop();movie.pause();const item=marks;
  openRetouch(src.image,item.matte,guard(matte=>{
   if(marks!==item||processing)return;
   marks.matte=matte;marks.off=false;rebuild(true);seeMask();
  }));
 });
 $('maskSave').onclick=guard(async()=>{
  if(!marks?.matte)return;
  const a=document.createElement('a');a.download=nameOf(src)+'-主体.png';
  const blob=await cutout(src.image,marks.matte);a.href=URL.createObjectURL(blob);a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 });
 $('autoPoint').onclick=guard(()=>{
  if(!src)return startExample();
  if(!gallery.hidden)showGallery(false);
  manualLook=true;marks.manual=false;marks.ink=[...advice.spots[0]];marks.subject=[...advice.composition.subject];
  marks.secondary=[...advice.composition.secondary];marks.bridge=[...advice.route.points[1]];
  mode='ink';rebuild(true);
 });
 $('altShot').onclick=guard(()=>{
  manualLook=true;marks.manual=true;const spots=advice.spots,at=spots.findIndex(pt=>String(pt)===String(marks.ink));
  marks.ink=[...spots[(at+1)%spots.length]];marks.bridge=[...connectDetail(marks.ink,marks.subject)];mode='ink';rebuild(true);
 });
 $('useTip').onclick=guard(()=>applyStyle(advice.key));
 $('undo').onclick=guard(()=>stepHistory(-1));$('redo').onclick=guard(()=>stepHistory(1));
 $('loop').onclick=()=>{$('loop').setAttribute('aria-pressed',loop=!loop)};
 window.addEventListener('paste',guard(e=>{
  if(processing||document.querySelector('dialog[open]')||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
  const f=Array.from(e.clipboardData?.files||[]).filter(a=>a.type.startsWith('image/'));
  if(f.length){e.preventDefault();return add(f)}
 }));
 window.addEventListener('keydown',guard(e=>{
  if(!src||!gallery.hidden||document.querySelector('dialog[open]')||!(e.ctrlKey||e.metaKey)||e.altKey||e.target.closest?.('input,select,textarea,dialog,[contenteditable]'))return;
  if(['z','y'].includes(e.key.toLowerCase())){e.preventDefault();stepHistory(e.shiftKey||e.key.toLowerCase()==='y'?1:-1)}
 }));
 $('localOption').hidden=!window.showDirectoryPicker;
 $('format').addEventListener('change',formatHelp);
}
function formatHelp(){
 $('formatNote').textContent=({mp4:'导出 H.264 视频，配音会合成到成片里。',zip:'下载成片和使用说明，可把压缩包交给 Codex 安装。',local:'先选择潮绘目录，成片会加入空位。批量仍导出 ZIP。'})[$('format').value];
}

function releaseMovie(){
 ++generation;movie.pause();movie.hidden=true;$('listen').hidden=false;
 if(movie.hasAttribute('src')){movie.removeAttribute('src');movie.load()}
 $('filmNotice').hidden=true;
}
function chooseReel(card){
 releaseMovie();reel=card;
 const key=card.dataset.reel,title=card.getAttribute('aria-label');
 $('filmBox').style.aspectRatio=key==='fantasy'?'1920/1280':key==='letter'?'1920/1094':'16/9';
 $('filmIdea').textContent=plans[key][1];$('still').src='./reels/'+key+'.jpg';$('still').alt=title;
 $('title').textContent=title;$('title').title=title;
 $('artist').textContent=card.dataset.voice;$('clipTime').textContent=card.dataset.time+' 秒';
 $('listen').setAttribute('aria-label','播放'+title+'，带原声');
 movie.setAttribute('aria-label',title);
 for(const btn of shelf.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn.dataset.reel===key));
}
function movieProblem(){
 if(!movie.hasAttribute('src'))return;
 releaseMovie();$('filmNotice').hidden=false;
 $('filmNotice').textContent='视频未能播放，请检查网络后再点一次封面。';
}
async function listen(){
 if(processing||gallery.hidden)return;
 picker?.stop();
 if(!movie.hidden){if(movie.paused)await movie.play();else movie.pause();return}
 const id=++generation;
 movie.src='./reels/'+reel.dataset.reel+'.mp4';movie.controls=true;
 movie.hidden=false;$('listen').hidden=true;$('filmNotice').hidden=true;
 try{await movie.play()}catch{if(id===generation)movieProblem()}
}
function showGallery(show){
 if(show)layerUI?.stopPlacement();
 if(show){stopAI();picker?.stop();stop();chooseReel(reel)}
 else releaseMovie();
 const hasArt=!!src?.file;
 $('timeline').hidden=show;$('player').hidden=show;gallery.hidden=!show;
 document.querySelector('.workspace').dataset.showcase=String(show);
 document.querySelector('.tray').hidden=show;
 $('backEdit').hidden=!hasArt;$('store').hidden=!hasArt||src.demo||show;
 $('export').querySelector('span').textContent=hasArt?'生成完整视频':'开始体验';
 $('demoTag').hidden=show||!src?.demo;
 $('watchReels').textContent=show&&hasArt?'返回编辑':'作品展映';
 $('formatSummary').disabled=!hasArt;
 if(show&&hasArt)document.querySelector('.workspace').scrollIntoView({block:'start'});
 if(show)$('page').hidden=true;
 else if(hasArt)showQueue();
}
function wireGallery(){
 for(const btn of shelf.querySelectorAll('button'))btn.onclick=()=>chooseReel(btn);
 $('listen').onclick=guard(listen);
 movie.addEventListener('ended',releaseMovie);
 movie.addEventListener('error',movieProblem);
 $('backEdit').onclick=()=>showGallery(false);
 $('watchReels').onclick=()=>{if(!processing)showGallery(!gallery.hidden&&src?false:true)};
 $('example').onclick=guard(()=>src?.demo&&previousProject?backToProject():startExample());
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
 processing=on;document.querySelector('main').inert=on;document.querySelector('aside').inert=on;
 $('watchReels').disabled=on;$('formatSummary').disabled=on||!src;
 for(const id of ['store','example','images','export','batch','fastCreate'])$(id).disabled=on;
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
const ordinal=i=>'第'+'一二三四五六七八'[i]+'句';
const lineSettings=()=>takes.map((a,i)=>({speaker:$('by'+i)?.value||'',text:$('text'+i)?.value||''}));
function hasLine(i){return takes[i]||$('text'+i)?.value.trim()}
function voiceSlot(row,i){
 const field=row.querySelector('.take-input'),text=row.querySelector('[id^="text"]');
 const input=field.querySelector('input'),label=field.querySelector('span'),clear=field.querySelector('button');
 input.id='voice'+i;label.id='name'+i;clear.id='clear'+i;text.id='text'+i;
 input.setAttribute('aria-label',ordinal(i)+'录音');text.setAttribute('aria-label',ordinal(i)+'字幕');
 clear.setAttribute('aria-label',i>1?'删除'+ordinal(i):'清空'+ordinal(i));
 clear.title=clear.getAttribute('aria-label');
 const by=document.createElement('input');by.id='by'+i;by.type='text';by.maxLength=12;
 by.placeholder=i<2?'同上':'角色名';by.setAttribute('aria-label',ordinal(i)+'角色');
 const wrap=document.createElement('div');wrap.className='caption-pair';
 text.before(wrap);wrap.append(by,text);
 text.placeholder=ordinal(i)+'字幕（可选）';text.value='';
 for(const f of [text,by])f.oninput=()=>{clear.hidden=i<2&&!hasLine(i);defer()};
 input.onchange=guard(async()=>{
  const file=input.files[0];input.value='';if(!file||processing)return;
  flush();toggleBusy(true);stop();
  try{
   const next=await decode(file),copy=takes.slice();copy[i]=next;verifyLength(copy);
   if(i<2){endSampleAudio();picker.manual(i)}
   takes=copy;updateTakes();$('audio').checked=true;rebuild();
  }finally{toggleBusy(false)}
 });
 clear.onclick=guard(()=>{
  flush();stop();
  const settings=lineSettings();
  if(i>1){
   takes.splice(i,1);settings.splice(i,1);
   if(cueTimes?.clips)cueTimes={...cueTimes,clips:cueTimes.clips.filter(c=>c.index!==i).map(c=>({...c,index:c.index>i?c.index-1:c.index}))};
  }else{
   endSampleAudio();takes[i]=null;settings[i]={speaker:'',text:''};picker.manual(i);
   if(cueTimes?.clips)cueTimes={...cueTimes,clips:cueTimes.clips.filter(c=>c.index!==i)};
  }
  updateTakes(settings);
  if(!takes.some((v,j)=>hasLine(j)))$('audio').checked=false;
  rebuild();
 });
}
let emptyRow;
function verifyLength(tracks){
 if(tracks.length>8)throw Error('每支最多 8 句，可先移除不用的对白。');
 if(tracks.reduce((n,a)=>n+(a?.buffer.duration||0),0)>40)throw Error('录音合计最长 40 秒，请换一段短录音。');
}
function updateTakes(settings){
 const node=$('extraLines');
 while(node.childElementCount>takes.length-2)node.lastElementChild.remove();
 while(node.childElementCount<takes.length-2){
  const row=emptyRow.cloneNode(true);voiceSlot(row,node.childElementCount+2);node.append(row);
 }
 takes.forEach((a,i)=>{
  if(settings?.[i]){
   $('text'+i).value=settings[i].text||'';$('by'+i).value=settings[i].speaker||'';
  }
  $('name'+i).textContent=ordinal(i)+' · '+(a?(a.sample?'示例原声':a.file?.name||'角色原声')+' · '+a.buffer.duration.toFixed(1)+'s':'选择录音');
  $('clear'+i).hidden=i<2&&!hasLine(i);$('voice'+i).value='';
 });
 $('moreDialogue').disabled=takes.length>=8;
 $('moreDialogue').textContent=takes.length>=8?'已添加 8 句':'＋ 添加一句';
}
function focusVoice(i){
 panel('sound',true);
 $('audio').checked=true;
 const control=$('text'+i);control?.focus({preventScroll:true});control?.scrollIntoView({block:'nearest'});
}
function addRow(){
 if(processing||!src)return;
 flush();stop();
 if(takes.length>=8){focusVoice(7);return}
 takes.push(null);$('audio').checked=true;updateTakes();rebuild();focusVoice(takes.length-1);
}
function appendSpeech(rows,filesOnly=false){
 if(!src||!rows?.length)return;
 flush();stop();
 const copy=takes.slice(),settings=lineSettings();
 let at=0,start=-1;
 for(const row of rows){
  while(at<copy.length&&(copy[at]||(!filesOnly&&settings[at]?.text.trim())))at++;
  if(at>7)throw Error('剩余位置不足，一支最多 8 句。可先清空或删除几句。');
  copy[at]=row.take||null;
  if(!filesOnly||!settings[at])settings[at]={speaker:row.speaker||'',text:row.text||''};
  if(start<0)start=at;at++;
 }
 verifyLength(copy);
 if(start<2){endSampleAudio();picker.manual()}
 takes=copy;updateTakes(settings);$('audio').checked=true;rebuild();focusVoice(start);
}
function wireDialogue(){
 const [a,b]=document.querySelectorAll('#sound .take');
 emptyRow=b.cloneNode(true);voiceSlot(a,0);voiceSlot(b,1);
 $('speaker').oninput=()=>defer();
 $('moreDialogue').onclick=guard(addRow);
 $('multiVoice').onchange=guard(async e=>{
  const files=[...e.target.files];e.target.value='';
  if(!files.length||processing)return;
  if(files.length>8||files.length+takes.filter(Boolean).length>8)throw Error('请选不超过剩余位置的录音，一支最多 8 句。');
  toggleBusy(true);stop();
  try{
   const rows=[];
   for(const f of files)rows.push({take:await decode(f)});
   appendSpeech(rows,true);
  }finally{toggleBusy(false)}
 });
}
function stop(){
 cancelAnimationFrame(frameRequest);
 if(playing)$('tip').textContent='点画面选起笔位置 · 空格继续';
 stamp++;cancelAnimationFrame(tick);playing=false;board?.sync(t,false);$('play').setAttribute('aria-pressed','false');
 if(voiceNode){try{voiceNode.stop()}catch{}voiceNode.disconnect();voiceNode=null}
}
function clock(time){
 t=clamp(time,0,film.spec.end);board?.sync(t,playing);track?.clock(t);$('now').textContent=t.toFixed(2).padStart(5,'0');$('seek').value=t;
}
function frame(time){
 film.draw(time);if(compare)return;p.drawImage(film.out,0,0,stage.width,stage.height);
}
function draw(time){
 if(!film)return;if(previewMask)maskOff();photos=false;$('lens').hidden=true;$('pin').hidden=true;clock(time);frame(t);
}
function showPin(){
 const point=marks[mode],rect=scene.rect;
 $('tip').textContent=(mode==='ink'?marks.story==='ink'?'点画面选起笔位置':'点选起始特写':mode==='bridge'?'点选接笔位置':mode==='secondary'?'点选第二个细节':'点选人物或主体')+' · 方向键微调';
 const pin=$('pin');pin.dataset.mode=mode;pin.dataset.story=marks.story;
 pin.style.left=(rect[0]+rect[2]*point[0])*100+'%';pin.style.top=(rect[1]+rect[3]*point[1])*100+'%';
 drop.dataset.aim=mode;
 drop.style.setProperty('--aim-x',pin.style.left);drop.style.setProperty('--aim-y',pin.style.top);
 drop.style.setProperty('--extent',(+src.radius||115)/9.6+'%');
 pin.hidden=false;
 for(const id of ['ink','subject','secondary','bridge'])$(id).setAttribute('aria-pressed',String(id===mode));
}
function original(){
 layerUI?.stopPlacement();stop();maskOff();if(!scene)return;compare=false;$('original').setAttribute('aria-pressed','false');$('lens').hidden=true;
 if(film)clock(0);photos=true;p.drawImage(scene.photo,0,0,stage.width,stage.height);
 if(manualLook)showPin();else{$('pin').hidden=true; $('tip').textContent='点画面选起笔位置 · 空格播放'}
}
function setStyle(key){
 if(!Object.hasOwn(presets,key))key='spring';
 styleKey=key;if(src)src.style=key;
 selectStyle?.(key);picker?.setStyle(key);
}
function knownMotif(m){
 return samePoint(m.ink,advice.route.points[0])?advice.route.work?.id||(src.demo?'cal02':null):null;
}
function filmOptions(m,sc,currentPlan){
 const q=m.secondary||m.subject,bridge=m.bridge||m.ink;
 return {bridge:[sc.w*(sc.rect[0]+bridge[0]*sc.rect[2]),sc.h*(sc.rect[1]+bridge[1]*sc.rect[3])],
  sequence:m===marks?sequence?.preview(stage.width,stage.height):null,
  motif:knownMotif(m),formation:m.formation,
  segmented:!!m.matte&&!m.off,route:m.route,voiceCut:m.voiceCut,end:currentPlan.end,rhythm:currentPlan.rhythm,story:m.story,layers:m.layers,cues:currentPlan.clips.map(a=>a.start),strength:m.strength,
  secondary:[sc.w*(sc.rect[0]+q[0]*sc.rect[2]),sc.h*(sc.rect[1]+q[1]*sc.rect[3])]};
}
function voiceLines(currentPlan){
 return currentPlan.clips.map(a=>({start:a.captionStart,seconds:a.seconds,by:a.speaker||$('speaker').value.trim(),text:a.text}));
}
function filmArgs(sc,style,radius,currentPlan){
 return [sc,style,radius,$('side').value,voiceLines(currentPlan),$('matchColor').checked&&colors,
  +$('rate').value/100,+$('density').value/100];
}
function redrawBoard(){
 const counts=allShots.map(i=>marks.layers.filter(l=>!l.hidden&&l.shots.includes(i)).length);
 const reel=sequence?.preview(stage.width,stage.height);
 const labels=routeLabels();
 const stepLabels=marks.story==='build'?[labels[0],'轮廓描绘',labels[1],'局部显色',labels[2],'主体成形',labels[3],'全景合焦','原声停留','光影呼吸','画面落定','启动完成']:[];
 const names=reel?shotsFor(plan.end,plan.penEnd).map(q=>reel.label(q.frame)):stepLabels;
 board.update({shotNames:names,end:plan.end,speak:plan.penEnd,starts:plan.starts,story:marks.story,counts,locked:marks.locked,ratio:stage.width/stage.height,render:(time,canvas)=>{
  film.draw(time);canvas.getContext('2d').drawImage(film.out,0,0,canvas.width,canvas.height);
 }});
}
function layerPanel(){
 if(!marks)return;
 layerUI?.update(marks,queue.map((item,i)=>[i,nameOf(item)]).filter(([i])=>i!==index));
}
function rebuild(trace=false,reset=true){
 clearTimeout(refresh);refresh=null;stop();
 if(reset)clearProduct();
 if(!src?.image)return;
 if(!gallery.hidden)showGallery(false);
 if(trace||changed||!scene){
  scene=prepare(src.image,$('size').value,marks);changed=false;
  if(marks.matte&&!marks.off)applySubject(scene,marks.matte);
  const scale=Math.min(1,1920/Math.max(scene.width,scene.height));
  stage.width=Math.round(scene.width*scale);stage.height=Math.round(scene.height*scale);drop.style.aspectRatio=scene.width+'/'+scene.height;drop.style.setProperty('--ratio',scene.width/scene.height);
 }
 cameraInfo();
 const trim=$('trimSilence').checked;
 let skipped=0;
 const entries=$('audio').checked?takes.map((a,i)=>{
  const text=$('text'+i).value.trim();
  const buffer=trim&&a?trimSpeech(a.buffer):a?.buffer;
  if(a)skipped+=a.buffer.duration-buffer.duration;
  return (a||text)?{index:i,buffer,speaker:$('by'+i).value.trim(),seconds:buffer?.duration??(sampleMode&&i<2?sampleSeconds[i]:clamp(text.length*.17,1.95,5.6)),text}:null;
 }).filter(Boolean):[];
 $('trimInfo').textContent=trim&&entries.some(e=>e.buffer)?skipped?'已跳过 '+skipped.toFixed(2)+' 秒':'无明显留白':'';
 const recorded=entries.reduce((n,a)=>n+(a.buffer?.duration||0),0);
 const captionTime=entries.reduce((sum,a)=>sum+(a.buffer?0:a.seconds),0);
 if(captionTime>0)for(const a of entries)if(!a.buffer)a.seconds*=Math.min(1,(41.8-recorded)/captionTime);
 const rate=+$('rate').value/100;
 plan=planDialogue(entries,presets[styleKey].motion.penEnd/rate,cueTimes);
 sequence?.layout(plan);
 $('rateLabel').value=rate.toFixed(2)+'×';$('densityLabel').value=$('density').value+'%';
 const options=filmOptions(marks,scene,plan);
 const key=[options.sequence?.version,styleKey,marks.story,marks.bridge,marks.route,marks.formation,marks.strength,src.radius,$('side').value,$('matchColor').checked,rate,$('density').value].join('/');
 if(film&&filmScene===scene&&key===filmKey){
  film.configure(voiceLines(plan),options);
 }else{
  film?.dispose?.();film=null;
  film=filmFor(...filmArgs(scene,styleKey,src.radius,plan),options);filmScene=scene;filmKey=key;
 }
 mix=mixVoice(plan.clips,film.spec);$('duration').textContent=film.spec.end.toFixed(2);$('seek').max=film.spec.end;
 track.update(plan);layerPanel();redrawBoard();original();check();
}
function defer(trace=false){
 stop();clearProduct();clearTimeout(refresh);changed||=trace;
 refresh=setTimeout(guard(()=>rebuild()),240);
}
function flush(){
 if(refresh||changed)rebuild();
 if(!film)throw Error('请先导入一张图片。');
}
function jump(s){
 if(!src||processing)return;
 if(!gallery.hidden)showGallery(false);
 if(refresh)rebuild();
 stop();picker.stop();draw(s);
 const bounds=drop.getBoundingClientRect();
 if(bounds.bottom<bounds.height*.65)revealStage();
}
function review(ranges,solo){
 revealStage();return play(true,ranges,solo).catch(e=>{stop();failure(e)});
}
async function play(restart=false,ranges=null,solo=null){
 layerUI?.stopPlacement();
 if(processing||!src)return;
 if(!gallery.hidden)showGallery(false);
 if(playing&&!restart){stop();return}
 const startContext=context();
 const unlock=startContext.state==='suspended'?startContext.resume().catch(()=>{}):Promise.resolve();
 picker.stop();await picker.ready();if(processing||!gallery.hidden)return;
 flush();stop();const id=stamp;
 if(restart||t>=film.spec.end-.04)t=0;
 const spans=ranges?.length?ranges:[[t,film.spec.end]];
 let part=0,offset=spans[0][0],epoch=0,previous=-1;
 const one=plan.clips.find(c=>c.index===solo);
 const sound=one?mixVoice([one],film.spec):mix;
 const time=()=>sound?ac.currentTime:performance.now()/1000;
 function begin(){
  if(voiceNode){try{voiceNode.stop()}catch{}voiceNode.disconnect();voiceNode=null}
  const [start,end]=spans[part];
  offset=start;previous=-1;
  if(sound&&end>start){
   voiceNode=ac.createBufferSource();voiceNode.buffer=sound;voiceNode.connect(ac.destination);voiceNode.start(0,start,end-start);
  }
  epoch=time();
 }
 await unlock;if(id!==stamp)return;
 if(sound&&startContext.state!=='running')throw Error('浏览器暂停了音频，请再次点击播放。');
 playing=true;$('play').setAttribute('aria-pressed','true');board.sync(offset,true);
 $('tip').textContent=ranges?'正在预览所选片段 · 导出保留全片':(sampleMode&&voiceLoad&&!mix?'正在载入原声 · 本次先预览画面':'播放中 · 空格暂停');
 begin();
 const run=()=>{
  if(id!==stamp||!playing)return;
  try{
   const u=time()-epoch+offset;
   if(u>=spans[part][1]){
    if(part+1<spans.length){part++;begin();draw(offset)}
    else{
     draw(spans[part][1]);stop();
     if(loop&&!document.hidden)guard(play)(true,ranges);return;
    }
   }else if(u-previous>.014){draw(u);previous=u}
   tick=requestAnimationFrame(run);
  }catch(e){stop();failure(e)}
 };run();
}
function showQueue(){
 sequence?.reset();
 $('demoTag').hidden=!src.demo;
 $('example').hidden=!!src.demo&&!previousProject;
 $('example').textContent=src.demo?'返回我的作品':'试用二月示例';
 $('title').textContent=nameOf(src);$('title').title=src.file?.name||'我的作品';
 const q=$('queue');q.replaceChildren();q.hidden=queue.length<2;
 $('batch').hidden=queue.length<2||sequence?.enabled();$('remove').hidden=!src.file||src.demo;
 if(queue.length>1)queue.forEach((item,i)=>{
  const btn=document.createElement('button');
  btn.textContent=(i+1)+' · '+nameOf(item);btn.title=item.file.name;
  btn.setAttribute('aria-pressed',String(i===index));btn.onclick=guard(()=>select(i));q.append(btn);
 });
 const selectBox=$('page');selectBox.replaceChildren();selectBox.hidden=src.pages<2;
 if(src.pages>1)for(let i=1;i<=src.pages;i++)selectBox.add(new Option('第 '+i+' / '+src.pages+' 页',i,false,i===src.page));
}
async function select(i,items=queue,n=items[i].page,quiet=false){
 if(!quiet){stopAI();picker.stop();if(refresh)rebuild();stop();toggleBusy(true);say('正在读取画面…')}
 let fileSource;
 const candidate=items[i];
 if(candidate===src&&sequence?.enabled()&&(n!==src.page||items===queue))sequence.load(null);
 try{
  if(candidate.file)fileSource=candidate===src&&activeSource?activeSource:await openSource(candidate.file);
  if(!fileSource)throw Error('请先导入图片。');
  const raw=await fileSource.render(n),image=candidate.demo?exampleWindow(raw):cropped(raw,candidate.crops?.[n]||posterConstruction(candidate.credit)?.rect);
  if(src!==candidate||src.page!==n){
   manualLook=false;board.clear();
   if(!candidate.demo&&(sampleMode||takes.some(a=>a?.sample)))dropDemoAudio();
   if(!quiet&&!candidate.demo&&takes.length===2&&takes.every((a,i)=>a?.autoSource&&a.caption===$('text'+i).value)&&!sequence?.enabled()){
    takes=[null,null];cueTimes=null;$('speaker').value='';$('audio').checked=false;updateTakes([{},{}]);picker.manual();
   }
  }
  await prepareLayers(candidate.marks?.[n]?.layers);
  if(activeSource!==fileSource)await activeSource?.dispose();
  if(src)delete src.image;
  queue=items;index=i;src=candidate;src.image=image;src.pages=fileSource?.count||1;src.page=n;activeSource=fileSource;
  const fresh=!src.marks[n];
  marks=initMarks(src.marks[n]??=structuredClone(src.demo?exampleMark:features(image).primary));
  currentMarks=null;
  if(fresh&&!src.demo){
   const info=analyzeLayout(),c=info.composition;
   marks.ink=[...c.spots[0]];marks.subject=[...c.subject];marks.secondary=[...c.secondary];marks.bridge=[...info.route.points[1]];marks.story=presets[src.style]?.opening&&!src.autoStyle?presets[src.style].opening:c.story;
   if(src.autoStyle){src.style=info.key;src.radius=c.radius||95;src.autoStyle=false;$('side').value=c.side}
  }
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
 }finally{if(!quiet){toggleBusy(false);if(src)picker.setStyle(src.style)}}
}
async function add(files,credit=null){
 if(processing||!files.length)return;
 movie.pause();
 let existing=src?.demo&&previousProject?previousProject.items:queue.filter(q=>q.file&&!q.demo);const next=existing.concat(Array.from(files,makeItem));
 if(next.length>12)throw Error('一次最多保留 12 个文件，请先移除几张。');
 if(next.some(item=>!item.file.size||item.file.size>50*1024**2))throw Error('请使用 50 MB 内的有效文件。');
 if(next.reduce((s,i)=>s+i.file.size,0)>150*1024**2)throw Error('文件合计超出 150 MB，请分批添加。');
 if(credit)next[existing.length].credit=credit;
 else await Promise.all(next.slice(existing.length).map(async item=>{
  const saved=await localCoverCredit(item.file);
  if(saved)item.credit=saved;
 }));
 const saved=previousProject;
 await select(existing.length,next);
 if(saved){previousProject=null;resumeSnapshot(saved);rebuild(true);showQueue()}
 panel('looks');
 if(next.length>1)say('已加入 '+next.length+' 份素材。在分镜下方点「合成一支短片」可编排多幕，也可以逐张导出。');
}
function locate(e){
 const r=drop.getBoundingClientRect(),coords=[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];
 marks.manual=true;marks[mode]=coords.map((v,i)=>clamp((v-scene.rect[i])/scene.rect[i+2],.003,.997));showPin();
}
async function processFilm({batch=false,quick=false}={}){
 if(processing)return;
 if(!src)return startExample();
 if(!gallery.hidden)showGallery(false);
 compareWithArt(false);stopAI();stop();picker.stop();
 await picker.ready();if(processing||!src)return;
 flush();check();
 if(batch&&sequence?.enabled())throw Error('请先点「回到单图」再批量生成。');
 if(!batch&&$('format').value!=='mp4'&&plan.end>19.5){panel('output',true);throw Error('启动器限时约 20 秒。请缩短对白或选 MP4 保留全片。')}
 if(!quick&&!await confirmChecks(batch))return;
 const direct=!batch&&$('format').value==='local'&&window.showDirectoryPicker;
 const target=direct?await window.showDirectoryPicker({mode:'readwrite',id:'tide-player'}):null;
 await picker.ready();if(processing||!src)return;
 flush();clearProduct();
 action=new AbortController();const signal=action.signal;toggleBusy(true);$('progress').value=0;
 const originalIndex=index,zip=$('format').value==='zip',fps=+$('fps').value;
 const total=batch?queue.length:1,base=sequence?.enabled()?'多图故事-'+queue.length+'幕':nameOf(src),files={},list=[];
 let video=null,result=null,bytes=0;
 try{
  for(let i=0;i<total;i++){
   signal.throwIfAborted();
   if(batch&&index!==i)await select(i,queue,queue[i].page,true);
   const title=nameOf(src);
   const progress=u=>{
    const v=(i+u)/total;$('progress').value=v;
    if(quick)quickState('04 · 合成 MP4 · '+Math.floor(v*100)+'%',scene.width+' × '+scene.height+' · '+fps+' 帧 · 本机生成，请保持此页打开。',v);
    say((batch?'第 '+(i+1)+' / '+total+' 支 · ':'')+'生成中 '+Math.floor(100*v)+'%');
   };
   progress(0);
   const joined=sequence?.export(scene.width,scene.height);
   const large=!!joined||scene.width!==stage.width||scene.height!==stage.height||scene.width>scene.w;
   const targetFilm=large?filmFor(...filmArgs(scene,styleKey,src.radius,plan),{...filmOptions(marks,scene,plan),sequence:joined,outputSize:[scene.width,scene.height]}):film;
   let nextFrame=0;
   try{
    video=await encode({canvas:large?targetFilm.out:stage,size:$('size').value,draw:async time=>{
     if(joined)await joined.prime(time,signal);
     if(!large)frame(time);
     else targetFilm.draw(time);
     if(time>=nextFrame){
      if(large)p.drawImage(targetFilm.out,0,0,stage.width,stage.height);
      $('pin').hidden=true;photos=false;clock(time);nextFrame=time+.15;
     }
    },framesPerSecond:fps,duration:film.spec.end,audio:mix,signal,progress});
   }finally{if(large)targetFilm.dispose();joined?.dispose()}
   bytes+=video.size;
   if(batch&&bytes>184*1024**2)throw Error('批量成片超过 184 MB，请减少数量或选择 30 帧。');
   const meta={title,style:styleKey,width:scene.width,height:scene.height,fps,audio:!!mix,duration:Math.ceil(film.spec.end*fps)/fps,fit:'contain',story:marks.story,credits:credits()};
   if(batch){
    const path=String(i+1).padStart(2,'0')+'-'+title+'.mp4';files[path]=new Uint8Array(await video.arrayBuffer());
    list.push({...meta,file:path});
   }else result=zip?await makeBundle(video,meta):video;
  }
  signal.throwIfAborted();
  if(batch){
   const {zipSync,strToU8}=await import('./vendor/zip.mjs');
   files['clips.json']=strToU8(JSON.stringify(list,null,2));
   const cited=list.filter(m=>m.credits?.length);
   if(cited.length)files['素材出处.txt']=strToU8('\ufeff'+cited.map(m=>m.file+'\r\n'+creditText(m.credits)).join('\r\n\r\n'));
   result=new Blob([zipSync(files,{level:0})],{type:'application/zip'});
   if(index!==originalIndex)await select(originalIndex,queue,queue[originalIndex].page,true);
  }
  signal.throwIfAborted();
  product=batch?null:video;address=URL.createObjectURL(result);
  const link=$('save');link.lastChild.textContent=batch?'下载合集 ZIP':zip?'下载启动包':'下载成片';link.download='潮绘-'+(batch?'批量成片':base)+(batch||zip?'.zip':'.mp4');
  link.href=address;link.hidden=false;
  $('install').hidden=!product||!window.showDirectoryPicker||plan.end>19.5;
  $('progress').value=1;
  const silent=$('audio').checked&&takes.some((a,i)=>!a&&$('text'+i).value.trim());
  say((batch?total+' 支独立视频已打包':zip?'启动包已就绪':'视频已生成')+' · '+(result.size/1024**2).toFixed(1)+' MB'+(silent?' · 未配录音的台词仅显示字幕':''));
  if(target){
   $('cancel').hidden=true;
   const slot=await installFilm(product,target);
   if(slot)say('已加入 '+slot+' · 用潮绘入口启动即可参与随机轮换。');
  }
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
const fields=['size','fps','side','format','speaker','text0','text1','rate','density'];
async function cacheCount(){
 const n=await recent.refresh();
 $('cacheInfo').textContent=n?'可恢复 '+n+' 份暂存':'未暂存';
 $('restore').disabled=$('clear').disabled=!n;
}
async function store(){
 await picker.ready();if(processing)return;
 if(!src||src.demo){say('示例在首页随时可用。导入自己的图片后可以暂存作品。');return}
 const materials=queue.map(({image,...item})=>item);
 const controls=Object.fromEntries(fields.map(id=>[id,$(id).value]));
 await storeDraft({ver:1,materials,index,controls,sequence:sequence?.config(),cueTimes,game:$('voiceGame').value.startsWith('user-')?'':$('voiceGame').value,matchColor:$('matchColor').checked,trim:$('trimSilence').checked,audio:$('audio').checked,lines:lineSettings(),soundCredits:takes.map(a=>a?.credit||null),sounds:takes.map(a=>a?.file||null)});
 await cacheCount();$('cacheInfo').textContent='已暂存 · 24 小时内可恢复';$('restore').disabled=false;say('草稿保存在当前浏览器，已生成的成片请另行下载。');
}
async function restore(id){
 if(processing)return;
 const d=await loadDraft(id);
 if(!d||d.ver!==1){$('cacheInfo').textContent='未暂存';throw Error('没有可恢复的草稿，可能已过期。')}
 if(!confirm('恢复这份暂存的素材和设置？当前未暂存的更改会被替换。'))return;
 stopAI();toggleBusy(true);stop();
 try{
  const restored=await Promise.all(d.sounds.map(f=>f?decode(f):null));
  restored.forEach((a,i)=>{if(a&&d.soundCredits?.[i])a.credit=d.soundCredits[i]});
  for(const id of fields)$(id).value=d.controls[id]??$(id).defaultValue;
  if(!window.showDirectoryPicker&&$('format').value==='local')$('format').value='zip';
  endSampleAudio();previousProject=null;cueTimes=d.cueTimes||null;$('matchColor').checked=d.matchColor??true;$('trimSilence').checked=!!d.trim;
  formatHelp();takes=restored;verifyLength(takes);picker.restore({game:d.game});updateTakes(d.lines||takes.map((_,i)=>({text:d.controls['text'+i]||'',speaker:''})));$('audio').checked=d.audio;
  if(d.materials[d.index]?.file)await select(d.index,d.materials);
  else {if(src)rebuild(true);say('已恢复原声和设置，请导入图片。');return}
  if(d.sequence?.enabled){await sequence.restore(d.sequence);showQueue();rebuild()}
  say('已恢复浏览器中的草稿。');
 }finally{toggleBusy(false)}
}
function wire(){
 initUI();$('images').accept=supported;
 $('images').onchange=guard(async e=>{
  const files=Array.from(e.target.files);e.target.value='';await add(files);
 });
 wireGallery();wireWorkspace();
 $('page').onchange=guard(()=>select(index,queue,+$('page').value));
 $('remove').onclick=guard(async()=>{
  const left=queue.filter((_,i)=>i!==index);
  if(left.length){await select(Math.max(0,index-1),left);return}
  stopAI();stop();clearTimeout(refresh);refresh=null;clearProduct();film?.dispose?.();
  $('maskActions').hidden=true;$('segment').disabled=false;currentMarks=advice=null;picker.setScene?.(null);$('aiStatus').textContent='导入图片后可在本机分离主体。';
  activeSource?.dispose();activeSource=null;film=src=scene=marks=mix=filmScene=null;
  p.clearRect(0,0,stage.width,stage.height);queue=[];index=0;changed=false;
  $('queue').replaceChildren();await startExample();
 });
 document.addEventListener('dragover',e=>e.preventDefault());document.addEventListener('drop',e=>e.preventDefault());
 drop.ondragover=e=>{e.preventDefault();drop.dataset.drag='true'};
 drop.ondragleave=()=>{drop.dataset.drag='false'};
 drop.ondrop=guard(e=>{e.preventDefault();drop.dataset.drag='false';return add(e.dataTransfer.files)});
 for(const k of ['ink','subject','secondary','bridge'])$(k).onclick=guard(async()=>{if(!src)await startExample();
  if(!gallery.hidden)showGallery(false);mode=k;manualLook=true;original();revealStage()});
 const moveLayer=(e,done=false)=>{
  const r=drop.getBoundingClientRect();return layerUI.move((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,done);
 };
 drop.onpointerdown=e=>{
  if(!scene||processing||e.button!==0||!e.isPrimary||compare)return;
  if(placing){drop.setPointerCapture(e.pointerId);moveLayer(e);return}
  manualLook=true;
  if(!photos||previewMask)original();
  if(!document.fullscreenElement&&innerWidth>940)panel('shot');
  drop.setPointerCapture(e.pointerId);locate(e);magnify(e);
 };
 drop.onpointermove=e=>{
  if(placing){if(drop.hasPointerCapture(e.pointerId))moveLayer(e);return}
  if(drop.hasPointerCapture(e.pointerId))locate(e);
  if(photos&&manualLook&&!previewMask&&!compare)magnify(e);
 };
 drop.onpointerleave=()=>{$('lens').hidden=true};
 drop.onpointerup=guard(e=>{
  if(!drop.hasPointerCapture(e.pointerId))return;
  if(placing){drop.releasePointerCapture(e.pointerId);moveLayer(e,true);return}
  locate(e);drop.releasePointerCapture(e.pointerId);
  if(mode==='ink')marks.bridge=[...connectDetail(marks.ink,marks.subject)];
  rebuild(true);
 });
 drop.onpointercancel=guard(()=>{if(!processing&&scene)rebuild(true)});
 drop.onkeydown=guard(e=>{
  if(!scene||processing||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();manualLook=true;marks.manual=true;original();
  const axis=['ArrowLeft','ArrowRight'].includes(e.key)?0:1,dir=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
  marks[mode][axis]=clamp(marks[mode][axis]+dir*(e.shiftKey?.03:.005),.003,.997);
  if(mode==='ink')marks.bridge=[...connectDetail(marks.ink,marks.subject)];
  showPin();defer(true);
 });
 $('radius').oninput=()=>{if(!src)return;if(!gallery.hidden)showGallery(false);src.radius=+$('radius').value;mode='ink';original();defer()};
 $('radius').onchange=guard(()=>{rebuild();draw(1.46)});
 $('play').onclick=guard(()=>play());$('reset').onclick=guard(()=>{stop();draw(0)});
 $('seek').oninput=guard(()=>{const time=+$('seek').value;stop();if(refresh)rebuild();draw(time)});
 $('size').onchange=guard(()=>rebuild(true));
 for(const id of ['fps','format'])$(id).onchange=()=>{clearProduct();check()};
 for(const id of ['audio','side','trimSilence'])$(id).onchange=guard(()=>rebuild());
 wireDialogue();
 $('export').onclick=guard(()=>processFilm());
 $('batch').onclick=guard(()=>processFilm({batch:true}));
 $('cancel').onclick=()=>action?.abort();
 $('install').onclick=guard(install);
 $('store').onclick=guard(store);$('restore').onclick=guard(()=>restore());
 $('clear').onclick=guard(async()=>{if(!confirm('清空所有暂存作品？当前编辑画面会保留。'))return;await clearDraft();await cacheCount();$('cacheInfo').textContent='未暂存';say('草稿已清空。当前画面仍可编辑。')});
 window.addEventListener('keydown',e=>{
  if(!processing&&!document.querySelector('dialog[open]')&&e.code==='Space'&&!e.target.closest('input,button,select,a,textarea,dialog,video')){
   e.preventDefault();guard(()=>gallery.hidden?play():listen())()
  }
 });
 window.addEventListener('pagehide',()=>{action?.abort();stopAI();stop();releaseMovie()});
}
// Shared entry points name a panel only. A link cannot supply a source URL,
// grant permission, start an external search or change any existing dialogue.
const resourceEntries=new Set(['#artwork','#voices','#speech','#voice-links','#voice-pack']);
function openResource(){
 const entry=location.hash;
 if(processing||document.querySelector('dialog[open]'))return;
 if(entry.startsWith('#reel-'))return wall.open(entry.slice(6));
 if(entry==='#guide')return $('guide').click();
 if(entry==='#showcase')return $('moreFilms').click();
 if(entry==='#wallpapers')return $('featuredTabs').lastElementChild.click();
 if(entry==='#stickers')return $('friendDock').click();
 if(entry==='#story')return panel('shot',true);
 if(entry==='#export')return panel('output',true);
 if(entry==='#quick'){ $('quickPreferences').open=true;$('fastCreate').focus({preventScroll:true});return }
 if(entry==='#templates'){ panel('looks');$('promptMaker').open=true;$('promptMaker').scrollIntoView({block:'nearest'});return }
 if(!resourceEntries.has(entry)||processing||document.querySelector('dialog[open]'))return;
 if(entry==='#artwork')return $('browseImages').click();
 if(!src)return;
 if(!gallery.hidden)showGallery(false);
 panel('sound',true);
 $('moreVoices').focus({preventScroll:true});
 $('moreVoices').click();
 if(entry==='#speech')document.querySelector('#voicesMode button:last-child').click();
 if(entry==='#voice-links'||entry==='#voice-pack'){
  const direct=entry==='#voice-links';
  const section=document.querySelector(direct?'.lib-direct':'.lib-custom');
  section.open=true;
  if(!direct)document.querySelector('.lib-switch button:last-child').click();
  section.querySelector('summary').focus({preventScroll:true});
  section.scrollIntoView({block:'start'});
 }
}
async function start(){
 wire();updateTakes();
 showGallery(true);
 try{await startExample(!!location.hash)}catch(e){showGallery(true);failure(e)}
 openResource();
 window.addEventListener('hashchange',openResource);
 try{await cacheCount()}catch{$('cacheInfo').textContent='当前浏览器未启用存储'}
}
function panel(id,focus=false){
 if(id!=='layers')layerUI?.stopPlacement();
 const side=document.querySelector('.inspector');
 for(const b of side.querySelectorAll('[data-tab]')){
  const active=b.dataset.tab===id;
  b.setAttribute('aria-pressed',String(active));$(b.dataset.tab).hidden=!active;
 }
 side.querySelector('.panes').scrollTop=0;
 if(focus&&innerWidth<=940)side.scrollIntoView({block:'start'});
}
function revealStage(){
 const r=drop.getBoundingClientRect();
 if(r.top<0||r.bottom>innerHeight)drop.scrollIntoView({block:'center'});
}
function magnify(e){
 const lens=$('lens'),c=lens.getContext('2d'),r=drop.getBoundingClientRect();
 const x=e.clientX-r.left,y=e.clientY-r.top;
 if(x<0||x>r.width||y<0||y>r.height){lens.hidden=true;return}
 lens.hidden=false;
 const w=lens.offsetWidth;
 lens.style.left=(x<r.width/2?r.width-w-12:12)+'px';
 lens.style.top=(r.width>520?clamp(y-w/2,12,r.height-w-12):9)+'px';
 c.fillStyle='#193633';c.fillRect(0,0,240,240);
 const sw=scene.w/r.width*w/2.8;
 c.drawImage(scene.photo,x/r.width*scene.w-sw/2,y/r.height*scene.h-sw/2,sw,sw,0,0,240,240);
 c.strokeStyle='white';c.lineWidth=5;c.beginPath();c.arc(120,120,9,0,Math.PI*2);c.stroke();
 c.strokeStyle='#126351';c.lineWidth=2;c.stroke();
}
function compareWithArt(active){
 if(!scene||processing||active===compare)return;
 compare=active;$('original').setAttribute('aria-pressed',String(active));$('lens').hidden=true;
 if(active){
  $('pin').hidden=true;p.drawImage(scene.photo,0,0,stage.width,stage.height);
 }else if(previewMask)seeMask();
 else if(!photos)draw(t);
 else if(manualLook)showPin();
}
function snapshot(){
 return {items:queue,index,sequence:sequence?.config(),takes:[...takes],lines:lineSettings(),cueTimes,library:picker.snapshot?.(),audio:$('audio').checked,trim:$('trimSilence').checked,matched:$('matchColor').checked,inputs:fields.map(id=>$(id).value)};
}
function resumeSnapshot(s){
 endSampleAudio();takes=s.takes;cueTimes=s.cueTimes;$('audio').checked=s.audio;$('trimSilence').checked=!!s.trim;$('matchColor').checked=s.matched;
 fields.forEach((id,i)=>$(id).value=s.inputs[i]);
 if(s.library&&picker.restore)picker.restore(s.library);else picker.manual();
 updateTakes(s.lines);formatHelp();
}
function endSampleAudio(){
 sampleMode=false;voiceLoad?.abort();voiceLoad=null;$('demoAudio').hidden=true;
}
function dropDemoAudio(){
 const both=sampleMode;
 endSampleAudio();
 // Remove only unchanged example values. A visitor may have started with
 // subtitles or a recording before picking the final base image.
 takes=takes.map((a,i)=>{
  if(i>1||!a?.sample&&!both)return a;
  const text=$('text'+i);
  if(text.value===sampleLines[i])text.value='';
  return null;
 });
 if($('speaker').value==='爱弥斯')$('speaker').value='';
 if(!takes.some((a,i)=>hasLine(i))){
  $('audio').checked=false;if(!$('speaker').value.trim())cueTimes=null;
 }
 updateTakes();picker.manual();
}
async function backToProject(){
 if(!previousProject||processing)return;
 const s=previousProject;
 await select(s.index,s.items);previousProject=null;resumeSnapshot(s);if(s.sequence?.enabled)await sequence.restore(s.sequence);showQueue();rebuild(true);
}
async function loadExampleLines(){
 if(!sampleMode||voiceLoad||!src?.demo||processing)return;
 const req=voiceLoad=new AbortController();
 $('loadVoice').disabled=true;$('soundSummary').textContent='载入原声…';$('sampleState').textContent='正在从二月成片载入两句原声…';
 const limit=setTimeout(()=>req.abort(),25000);
 try{
  const loaded=await demoTakes(context(),req.signal);
  clearTimeout(limit);
  while(req===voiceLoad&&(processing||playing||!gallery.hidden||!!refresh||document.querySelector('dialog[open]'))){
   await new Promise(r=>setTimeout(r,200));
  }
  if(req!==voiceLoad||!src?.demo||!sampleMode)return;
  if(address){$('sampleState').textContent='点击载入示例原声后可重新生成。';check();return}
  const h=history.get(marks);
  if(h)for(const item of h.steps)if(item.settings.sampleMode)item.takes=[...loaded,...item.takes.slice(2)];
  takes=[...loaded,...takes.slice(2)];updateTakes();picker.manual();
  $('sampleState').textContent='两句原声来自二月成片，仅用于示例。';$('loadVoice').hidden=true;
  const pos=t,wasPhoto=photos;
  rebuild();if(!wasPhoto)draw(pos);
 }catch(e){
  if(req===voiceLoad){$('sampleState').textContent='原声暂未载入，仍可编辑画面和字幕。';check()}
 }finally{
  clearTimeout(limit);
  if(req===voiceLoad){voiceLoad=null;$('loadVoice').disabled=false}
 }
}
async function startExample(deferAudio=false){
 if(processing)return;
 if(src?.demo){showGallery(false);return}
 toggleBusy(true);
 let file;
 try{file=await exampleFile()}finally{toggleBusy(false)}
 if(src?.file)previousProject=snapshot();
 const item={...makeItem(file),style:'spring',radius:95,demo:true,autoStyle:false};
 await select(0,[item]);endSampleAudio();
 $('voiceGame').value='wuwa';$('speaker').value='爱弥斯';sampleLines.forEach((s,i)=>$('text'+i).value=s);
 $('audio').checked=true;$('trimSilence').checked=false;$('side').value='left';$('matchColor').checked=true;
 sampleMode=true;takes=[null,null];cueTimes=null;$('by0').value=$('by1').value='';
 picker.manual();updateTakes();mode='ink';manualLook=false;
 $('demoAudio').hidden=false;$('loadVoice').hidden=false;$('loadVoice').disabled=false;
 $('sampleState').textContent='使用二月成片的两句原声，约 19 MB。';
 $('store').hidden=true;panel('looks');history.delete(marks);rebuild();
 if(!deferAudio&&!navigator.connection?.saveData&&!/2g/.test(navigator.connection?.effectiveType||''))guard(loadExampleLines)();
}
function check(){
 if(!src||!film)return;
 $('undoCrop').hidden=!src.crops?.[src.page];
 issues=inspect({image:src.image,scene,plan,mix,enabled:$('audio').checked});
 const profile=exportProfile($('size').value,+$('fps').value,plan.end),format=$('format').value;
 const d=profile.label.split(' · ')[0];
 const enlarged=src.image.width<scene.width&&src.image.height<scene.height;
 $('resHint').textContent=profile.width+' × '+profile.height+' · 预计约 '+profile.estimatedMB+' MB'+(profile.high?' · 高清导出较慢，建议先试 30 帧。':'')+(enlarged?' 原图较小，放大不会补出细节。':'')+(plan.end>19.5?' 超过启动器时限，请导出 MP4。':'');
 $('formatSummary').firstElementChild.textContent=(format==='local'?'加入潮绘':format.toUpperCase())+' · '+d+' · '+$('fps').value+' 帧';
 $('gridSwitch').title='三分线与字幕安全区，不会导出';$('safeGrid').dataset.side=$('side').value;
 $('saveSrt').disabled=!plan.clips.some(a=>a.text.trim());
 showCredits();
 const voiced=plan.clips.filter(a=>a.buffer&&a.gain>0).length;
 $('soundSummary').textContent=voiceLoad&&sampleMode&&!mix&&$('loadVoice').disabled&&$('sampleState').textContent.startsWith('正在')?'载入原声…':!plan.clips.length?'无声':!voiced?'仅字幕':voiced+' 句原声'+(voiced<plan.clips.length?' · 部分无声':'');
}
async function confirmChecks(batch){
 const pending=issues.filter(i=>i.warn);
 if(!pending.length)return true;
 const dialog=$('warning');
 $('why').textContent=pending.map(i=>i.message).join(' ')+(batch?' 批量生成会共用当前对白和字幕。':'');
 return new Promise(resolve=>{
  let ok=false;
  dialog.onclose=()=>resolve(ok);
  $('proceed').onclick=()=>{ok=true;dialog.close()};
  $('resolve').onclick=()=>{dialog.close();panel(pending.some(p=>p.sound)?'sound':'output',true)};
  $('closeWarning').onclick=()=>dialog.close();dialog.showModal();
 });
}
function credits(){
 const keep=[];
 const push=item=>{
  if(!item||keep.some(c=>c.url===item.url&&c.title===item.title))return;
  const {title,author,source,url,license}=item;
  const notice=item.notice||(license==='CC-BY-4.0'?'https://creativecommons.org/licenses/by/4.0/\n录音已混入视频。若调整时长或字幕，分享时请注明。':undefined);
  keep.push({title,author,source,url,license,notice});
 };
 push(src?.credit);
 if(sequence?.enabled())for(const item of queue)push(item.credit);
 if(src?.demo)push({title:'二月 · 向春而行的午后',author:'《鸣潮》',source:'潮绘公开示例',url:'https://github.com/2608382527/Codex-WuWa-Splash',license:'作品展示，非 MIT 素材'});
 for(const l of marks?.layers||[])if(!l.hidden)push(l.credit);
 if($('audio').checked)for(const a of takes)push(a?.credit);
 return keep;
}
function showCredits(){
 const rows=credits();$('saveCredits').disabled=!rows.length;
 $('saveCredits').textContent=rows.some(r=>r.notice)?'下载署名':'素材出处';
 $('creditReminder').hidden=!rows.some(r=>r.notice);
 $('creditList').replaceChildren(...rows.map(c=>{
  const p=document.createElement('p'),name=document.createElement('span');
  name.textContent=[c.title,c.author,c.license].filter(Boolean).join(' · ');p.append(name);
  const link=c.url||c.source;
  if(/^https:\/\//.test(link)){
   const a=document.createElement('a');a.href=link;a.target='_blank';a.rel='noreferrer';a.textContent=' 查看来源 ↗';p.append(a);
  }
  return p;
 }));
}
function captureFrame(){
 if(!src||processing)return;
 if(!gallery.hidden)showGallery(false);
 stop();flush();
 const c=document.createElement('canvas');c.width=stage.width;c.height=stage.height;
 // Overlays on the editor itself (thirds, brush, crosshair) never enter the PNG.
 c.getContext('2d').drawImage(stage,0,0);
 const name=nameOf(src)+(photos?' 原画':' '+t.toFixed(2)+'s')+'.png';
 c.toBlob(blob=>{if(blob)download(blob,name);else say('保存画面失败。',true)},'image/png');
}
function designSnapshot(){
 return {style:styleKey,ink:marks.ink,subject:marks.subject,secondary:marks.secondary,bridge:marks.bridge,voiceCut:marks.voiceCut,formation:marks.formation,route:marks.route,story:marks.story,layers:marks.layers,
  radius:src.radius,rate:+$('rate').value,density:+$('density').value,match:$('matchColor').checked,
  side:$('side').value,strength:marks.strength,timing:plan.settings};
}
function applyRecipe(settings,timing,camera){
 if(!src||processing)return;
 stopAI();stop();layerUI.stopPlacement();
 const keep=marks.layers.filter(l=>l.type==='image'||l.shots.some(i=>marks.locked.includes(i)));
 const overlays=settings.layers.map(l=>({...l,shots:l.shots.filter(i=>!marks.locked.includes(i))})).filter(l=>l.shots.length);
 if(overlays.length+keep.length>20)throw Error('保留图片和已锁定效果后超过 20 层，请先整理图层。');
 if(camera){
  marks.manual=true;marks.ink=settings.ink;marks.subject=settings.subject;
  marks.secondary=settings.secondary||advice.composition.secondary;
  marks.bridge=settings.bridge||advice.route.points[1];
  src.radius=settings.radius;$('radius').value=src.radius;
 }
 marks.layers=[...keep,...overlays];marks.story=settings.story;marks.formation=settings.formation||'auto';marks.route=settings.route||'auto';marks.voiceCut=!!settings.voiceCut;marks.strength=settings.strength??58;
 $('rate').value=settings.rate;$('density').value=settings.density;
 $('side').value=settings.side;$('matchColor').checked=settings.match;
 if(timing)cueTimes=settings.timing;
 stylePinned=true;setStyle(settings.style);rebuild(true);draw(2.35);revealStage();
}
async function useDesign(opt){
 if(!src||processing)return;
 if(!gallery.hidden)showGallery(false);
 stopAI();stylePinned=true;manualLook=false;mode='ink';
 marks.ink=[...opt.ink];marks.subject=[...opt.subject];marks.manual=true;
 marks.secondary=[...(opt.secondary||advice.composition.secondary)];marks.story=opt.story||'ink';marks.bridge=[...(opt.bridge||connectDetail(opt.ink,opt.subject))];
 src.radius=opt.radius;$('radius').value=src.radius;
 setStyle(opt.key);rebuild(true);draw(marks.story==='ink'?1.65:1.22);revealStage();
}
function comparisonFilm(opt){
 const staged=prepare(src.image,$('size').value,opt);
 if(marks.matte&&!marks.off)applySubject(staged,marks.matte);
 const penEnd=presets[opt.key].motion.penEnd/(+$('rate').value/100);
 const p=planDialogue(plan.clips,penEnd,cueTimes);
 return {penEnd,film:filmFor(...filmArgs(staged,opt.key,opt.radius,p),filmOptions({...opt,bridge:opt.bridge||connectDetail(opt.ink,opt.subject),matte:marks.matte,off:marks.off,layers:marks.layers},staged,p))};
}
function layerTime(indices,edge){
 const list=shotsFor(plan.end,plan.penEnd,[],marks.story);
 if(edge&&indices?.length){
  const [a,b]=reviewRanges(list,new Set(indices))[0];
  const fade=Math.min(.205,(b-a)*.3);
  return edge==='start'?(a===0?0:a+fade):b-(b===plan.end?.04:fade);
 }
 if(!indices?.length)return photos?plan.penEnd+.5:t;
 if(!photos&&indices.some(i=>t>=list[i].start+.04&&t<list[i].stop-.04))return t;
 const start=indices.length===12?7:indices[Math.floor((indices.length-1)/2)];
 return list[start].frame;
}
function editLayers(indices,edge){
 if(!src||processing)return;
 if(refresh)rebuild();
 stop();picker.stop();clearProduct();
 const at=layerTime(indices,edge);layerPanel();film.configure(voiceLines(plan),filmOptions(marks,scene,plan));
 capture();redrawBoard();draw(at);check();
}
function previewLayer(indices,reveal,edge){
 if(!src||processing)return;
 stop();clearProduct();
 const at=layerTime(indices,edge);
 frameRequest=requestAnimationFrame(()=>{if(!processing&&gallery.hidden&&film)draw(at)});
 if(reveal)revealStage();
}

function setupConcept(){
 const copy=()=>({key:styleKey,story:marks.story,strength:marks.strength,formation:marks.formation,route:marks.route,voiceCut:!!marks.voiceCut,
  rate:+$('rate').value,density:+$('density').value,side:$('side').value,unchanged:true});
 const staged=opt=>({...marks,story:opt.story,voiceCut:opt.voiceCut,strength:opt.strength,formation:opt.formation,route:opt.route,
  layers:opt.unchanged?marks.layers:conceptLayers(marks,opt)});
 mountConcept({
  get:()=>({scene,advice,marks,copy:marks&&copy(),busy:processing}),guard,
  pause:()=>{stop();stopAI();picker.stop();movie.pause();flush()},
  build:opt=>{
   const timing=planDialogue(plan.clips,presets[opt.key].motion.penEnd/(opt.rate/100),cueTimes);
   const o=filmOptions(staged(opt),scene,timing);delete o.sequence;
   const preview=filmFor(scene,opt.key,src.radius,opt.side,voiceLines(timing),$('matchColor').checked&&colors,opt.rate/100,opt.density/100,o);
   return {film:preview,dispose:()=>preview.dispose()}
  },
  apply:opt=>{
   if(!gallery.hidden)showGallery(false);
   Object.assign(marks,staged(opt));sequence.updateOpen(marks.story,index);stylePinned=true;
   $('rate').value=opt.rate;$('side').value=opt.side;$('density').value=opt.density;
   setStyle(opt.key);rebuild();draw(1.62);revealStage();
   say('已应用'+stories[opt.story][0]+'。可在「我的模板」里保存这套设计。')
  }
 });
}
function quickState(title,detail,amount){
 $('quickStatus').textContent=title;
 $('quickInfo').textContent=detail;
 if(amount==null)$('quickMeter').removeAttribute('value');else $('quickMeter').value=amount;
}
function wireQuick(){
 const prefs=$('quickPreferences'),job=$('quickProgress'),done=$('fastDone');
 const labels=()=>{
  const choice=$('quickDesign').value;
  $('quickBadge').textContent=[choice==='auto'?'自动编排':choice==='same'?'当前镜头':stories[choice][0],
   $('quickAudio').value==='none'?'静音':$('quickAudio').value==='auto'?'原声':'沿用声音',$('quickStickers').value!=='keep'?'贴纸':''].filter(Boolean).join(' · ');
 };
 for(const id of ['quickDesign','quickAudio','quickStickers'])$(id).onchange=labels;
 document.addEventListener('pointerdown',e=>{if(prefs.open&&!prefs.contains(e.target))prefs.open=false});
 const input=$('quickFile');
 input.accept=$('images').accept;
 let original=null,loading=false;
 const restore=async()=>{
  if(!original||processing||loading)return;
  const s=original;
  await select(s.index,s.items);
  resumeSnapshot(s);stylePinned=s.pinned;
  if(s.sequence?.enabled)await sequence.restore(s.sequence);
  original=null;$('quickBack').hidden=true;
  showQueue();rebuild(true);revealStage();
 };
 $('quickBack').onclick=guard(restore);
 $('fastCreate').onclick=()=>{
  if(processing||loading)return;
  input.value='';input.click();
 };
 input.onchange=guard(async()=>{
  const file=input.files?.[0];
  if(!file||processing||loading)return;
  input.value='';
  if(!file.size||file.size>50*1024**2)throw Error('请选择 50 MB 以内的图片。');
  loading=true;
  try{
   const item={...makeItem(file),autoStyle:true,credit:await localCoverCredit(file)};
   await picker.ready();
   const saved=previousProject||(!src?.demo&&src?.file?snapshot():null);
   const keep=$('quickAudio').value==='keep'&&src?snapshot():null;
   const pinned=stylePinned;
   await select(0,[item]);
   if(!original&&saved)original={...saved,pinned};
   previousProject=null;stylePinned=false;
   $('quickBack').hidden=!original;
   if(keep){
    endSampleAudio();takes=keep.takes;cueTimes=keep.cueTimes;$('audio').checked=keep.audio;
    $('speaker').value=keep.inputs[fields.indexOf('speaker')]||'';updateTakes(keep.lines);
   }else{
    endSampleAudio();picker.manual();takes=[null,null];cueTimes=null;
    $('speaker').value='';$('audio').checked=false;updateTakes([{},{}]);
   }
   rebuild(true);
   await quickCreate();
  }finally{loading=false}
 });
 $('afterEdit').onclick=()=>{done.close();revealStage()};
 done.querySelector('[data-dismiss]').onclick=()=>done.close();
 done.onclose=()=>{const v=$('fastFilm');v.pause();v.removeAttribute('src');v.load();$('fastSave').removeAttribute('href')};
 $('quickCancel').onclick=()=>action?.abort();
 job.oncancel=e=>{e.preventDefault();action?.abort()};
 labels();
}
async function quickCreate(){
 if(processing)return;
 if(!src)await startExample(true);
 if(!gallery.hidden)showGallery(false);
 $('quickPreferences').open=false;
 stopAI();stop();movie.pause();picker.stop();layerUI.stopPlacement();
 await picker.ready();if(!src||processing)return;
 flush();
 const job=$('quickProgress'),done=$('fastDone');
 const own=action=new AbortController(),signal=own.signal;
 toggleBusy(true);quickState('正在观察画面','先找一处能看清轮廓的细节，再确定主体与留白。');
 job.showModal();
 const timed=async(limit,run)=>{
  const controller=new AbortController(),cancel=()=>controller.abort();
  signal.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(cancel,limit);
  try{signal.throwIfAborted();return await run(controller.signal)}
  finally{signal.removeEventListener('abort',cancel);clearTimeout(timer)}
 };
 let method='画面构图分析',voiced='',fileBuilt=false,summary='',extra='';
 const kind=$('quickDesign').value,sound=$('quickAudio').value,stick=$('quickStickers').value;
 try{
  // Keep the user's manual objects and current audio. Recognition is one
  // worker per request and is released before the encoder starts.
  let matte=marks.matte;
  if(!matte&&kind!=='same'){
   try{
    matte=await timed(26000,request=>isolate(src.image,{point:marks.subject,signal:request,
     onProgress:message=>quickState('01 · 分离画面主体',message)}))
   }catch{signal.throwIfAborted();extra='本机分层不可用，已用轮廓与明暗安排镜头。'}
  }
  signal.throwIfAborted();
  if(matte&&kind!=='same'){marks.matte=matte;marks.off=false;method=matte.backend==='webgpu'?'本机显卡分层':'本机 CPU 分层'}
  const suggested=analyzeLayout(),c=suggested.composition,route=suggested.route;
  const key=suggested.key;
  const story=kind==='auto'?(c.layout==='大块留白'?'aperture':c.layout==='左右双焦点'?'manga':
   c.story==='aperture'&&key==='meteor'?'starlight':c.story==='travel'&&!matte?'travel':'build'):kind;
  if(kind!=='same'){
   if(!marks.manual){
    marks.ink=[...route.points[0]];marks.bridge=[...route.points[1]];marks.subject=[...route.points[2]];
    marks.secondary=[...c.secondary];marks.route='auto';
   }
   marks.story=story;sequence?.updateOpen(story,index);marks.strength=key==='rain'?35:56;marks.voiceCut=false;
   setStyle(key);if(!marks.manual)src.radius=c.radius||110;$('radius').value=src.radius;
   $('side').value=c.side;$('matchColor').checked=true;$('density').value=key==='ink'?42:74;
   $('rate').value=key==='binary'?112:100;
  }
  if(stick!=='keep'){
   marks.layers=marks.layers.filter(l=>!l.quick||l.shots.some(id=>marks.locked.includes(id)));
   const available=allShots.filter(i=>!marks.locked.includes(i));
   const icons=stick==='many'?['feather','peach','cheer','mochi','sprout','bubble']:['feather'];
   const view=src.demo?[0,0,.625,.625]:posterConstruction(src.credit)?.rect;
   const sites=stickerSites(scene,marks,icons.length,src.demo?'cal02':route.work?.id,view);
   for(const [j,id] of icons.entries()){
    if(marks.layers.length>=20||!available.length)break;
    const later=available.filter(i=>i>=2+Math.floor(j/2));
    marks.layers.push(newLayer('sticker_'+id,later.length?later:available,{quick:true,...sites[j],speed:86+7*j,motion:'float'}));
   }
  }
  const need=sampleMode&&!takes[0]&&!takes[1]&&!takes.slice(2).some((a,i)=>hasLine(i+2));
  if(sound==='none')$('audio').checked=false;
  if(sound==='auto'&&(!takes.some((a,i)=>hasLine(i))||need)){
   const match=({orbit:'meteor',aurora:'meteor',ink:'rain'})[key]||key;
    const work=src.demo?works[0]:route.work||works.find(w=>w.style===match)||works[0];
   quickState('02 · 选两句原声','正在读取《'+work.title+'》里的'+work.speaker+'对白，可在生成后调整。');
   try{
    if(need){voiceLoad?.abort();voiceLoad=null}
    const audio=await timed(19000,sig=>Promise.all([0,1].map(i=>workSpeech(work.id,i,sig))));
    signal.throwIfAborted();
    endSampleAudio();picker.manual();takes=audio.map((a,i)=>({...a,autoSource:work.id,caption:work.lines[i].text}));cueTimes=null;
    $('speaker').value=work.speaker;updateTakes(work.lines.map(l=>({text:l.text,speaker:work.speaker})));
    $('audio').checked=true;
   }catch{signal.throwIfAborted();voiced='成片音轨未能载入，本次无声。'}
  }
  signal.throwIfAborted();
  $('format').value='mp4';formatHelp();
  currentMarks=null;rebuild(true);draw(1.68);
  const audioCount=plan.clips.filter(c=>!!c.buffer&&c.gain!==0).length;
  const summaryParts=[method,sequence?.enabled()?queue.length+' 幕故事':stories[marks.story][0],presets[styleKey].name,
   audioCount?audioCount+' 句原声'+($('speaker').value?' · '+$('speaker').value:''):(voiced||'无声')];
  summary=summaryParts.join(' · ')+(marks.story==='build'?'。'+routeLabels().join(' → '):'');
  quickState('03 · 编排镜头',summary,.02);
  await new Promise(r=>setTimeout(r,40));signal.throwIfAborted();
  action=null;toggleBusy(false);
  await processFilm({quick:true});
  if(!address||!product)return;
  fileBuilt=true;
  const link=$('fastSave');
  link.href=address;link.download=$('save').download;
  link.textContent='下载 MP4 · '+(product.size/1024**2).toFixed(1)+' MB';
  $('autoResult').textContent=summary+'。'+extra;
  $('fastFilm').src=address;
 }catch(e){
   if(signal.aborted){say('已取消，仍可继续编辑。');return}
   throw e
 }finally{
  if(action===own){action=null;toggleBusy(false)}
  job.close();
  if(fileBuilt)done.showModal();
 }
}

function updateDirector(){
 if(!marks||!advice)return;
 const build=marks.story==='build',deep=marks.story==='depth';
 $('openingInfo').textContent=stories[marks.story]?.[1]||'';
 $('voiceCut').checked=!!marks.voiceCut||marks.story==='cue';$('voiceCut').disabled=marks.story==='cue';
 $('bridge').hidden=!build;if(!build&&mode==='bridge')mode='ink';
 $('depthAdjust').hidden=!deep;
 $('depthStrength').value=marks.strength;$('depthLabel').value=marks.strength+'%';
 $('depthAI').hidden=!!marks.matte&&!marks.off;
 $('backRoute').value=marks.route||'auto';
 $('formation').value=marks.formation||'auto';
 const method=buildMethod(marks.formation,knownMotif(marks),presets[styleKey]?.base||styleKey);
 const [name,detail]=buildMethods[method];
 $('formation').options[0].textContent=marks.formation==='auto'?'自动 · '+name:'依画面决定';
 $('formationDetail').textContent=detail+'。';
 $('useBuild').textContent=build?'播放这四步':'使用逐物成画';
 const views=$('stepsView');
 const map=['ink','bridge','subject',null],labels=routeLabels();
 const pts=[marks.ink,marks.bridge,marks.subject,[.5,.5]];
 views.replaceChildren(...pts.map(([x,y],i)=>{
   const b=document.createElement('button'),thumb=document.createElement('canvas'),text=document.createElement('span'),idx=document.createElement('small');
   const wp=src.image.width,hp=src.image.height;
   thumb.width=180;thumb.height=124;
   const side=Math.min(wp,hp*1.45)*[.24,.37,.68,1][i],h=side/1.45;
   thumb.getContext('2d').drawImage(src.image,clamp(wp*x-side/2,0,wp-side),clamp(hp*y-h/2,0,hp-h),side,h,0,0,180,124);
   text.textContent=labels[i];
   idx.textContent=(i+1)+' '+['起笔','接笔','显色','展景'][i];
   b.append(thumb,idx,text);b.title=text.textContent+(i<3?' · 点选位置':' · 预览背景');
   b.onclick=guard(()=>{
    if(processing)return;
    if(!build){marks.story='build';rebuild()}
    if(i===3){draw(4.16/(+$('rate').value/100));revealStage();return}
    $(map[i]).click()
   });
   return b;
 }));
 syncStoryTab();
}
const storyGroups={推荐:['build','manga','depth','portrait','bloom','cue'],绘制:['build','ink','fan','bloom','starlight','lake'],分镜:['manga','split','slats','filmstrip','page','portrait'],运镜:['depth','travel','aperture','cue','trainride','gate','glitch'],全部:Object.keys(stories)};
let storyGroup='推荐',shownStory;
function syncStoryTab(){
 if(marks&&marks.story!==shownStory){
  shownStory=marks.story;
  if(!storyGroups[storyGroup].includes(marks.story))storyGroup=Object.keys(storyGroups).find(g=>storyGroups[g].includes(marks.story))||'全部';
 }
 for(const b of $('storyTabs').children)b.setAttribute('aria-pressed',b.dataset.group===storyGroup);
 for(const b of $('storyChoice').children)b.hidden=!storyGroups[storyGroup].includes(b.dataset.story);
}
function wireDirector(){
 sequence=mountSequence($('storyMix'),{guard,inputs:()=>queue,name:nameOf,busy:()=>processing,analyze:describeFrame,
  seek:at=>{jump(at);revealStage()},notify:enabled=>{
   if(!src)return;
   stop();$('batch').hidden=enabled||queue.length<2;
   rebuild();draw(enabled?.8:1.62);
   say(enabled?'已将 '+queue.length+' 幅图排成一支短片。点播放试看，或直接生成完整视频。':'已回到单图编辑。');
  }});
 setupConcept();wireQuick();
 mountCompanion({onOpen:()=>{stop();picker.stop();movie.pause()},onSticker:id=>layerUI.addSticker(id),onImage:file=>layerUI.addImage(file)});
 const tabs=Object.keys(storyGroups).map(k=>{
  const b=document.createElement('button');b.dataset.group=k;b.textContent=k==='全部'?'全部 '+Object.keys(stories).length:k;
  b.onclick=()=>{storyGroup=k;syncStoryTab()};return b;
 });
 $('storyTabs').replaceChildren(...tabs);
 $('useBuild').onclick=guard(()=>{marks.story='build';sequence.updateOpen('build',index);rebuild();return play(true)});
 $('formation').onchange=guard(()=>{marks.formation=$('formation').value;marks.story='build';sequence.updateOpen('build',index);rebuild();draw(2.69/(+$('rate').value/100))});
 $('backRoute').onchange=guard(()=>{marks.route=$('backRoute').value;marks.story='build';sequence.updateOpen('build',index);rebuild();draw(4.14/(+$('rate').value/100))});
 $('depthStrength').oninput=()=>{marks.strength=+$('depthStrength').value;$('depthLabel').value=marks.strength+'%'};
 $('depthStrength').onchange=guard(()=>{marks.strength=+$('depthStrength').value;rebuild();draw(2.17)});
 $('depthAI').onclick=guard(async()=>{if(marks.off&&marks.matte){marks.off=false;rebuild(true)}else await segment();if(!processing)draw(2.05)});
 $('voiceCut').onchange=guard(()=>{marks.voiceCut=$('voiceCut').checked;rebuild();draw((plan.clips[0]?.start||1.6)+.35)});
 const library=(target='base',pick=-1)=>{
  if(processing)return;
  stop();picker.stop();movie.pause();sources.open(target,pick);
 };
 sources=mountSources({onUse:async(file,credit,target)=>{
  if(processing)throw Error('请等待本次操作结束。');
  if(target==='layer'){
   if(!src)await startExample();
   if(!gallery.hidden)showGallery(false);
   await layerUI.addFiles([file],credit);
  }else{await add([file],credit);revealStage()}
 }});
 wall=mountWall({show:card=>{showGallery(true);chooseReel(card)},pick:id=>library('base',id),apply:guard(applyStyle),sites:()=>library('base','guides')});
 $('browseImages').onclick=()=>library();
 $('seeImages').onclick=()=>library('base');
 for(const b of document.querySelectorAll('[data-pick]'))b.onclick=()=>library('base',Number(b.dataset.pick));
 layerUI=mountLayers({
  get:()=>marks,style:()=>styleKey,selection:()=>board.selection(),select:ids=>board.setSelection(ids),
  commit:editLayers,preview:previewLayer,gallery:library,guard,busy:()=>processing,
  watch:ids=>review(reviewRanges(shotsFor(plan.end,plan.penEnd,[],marks.story),new Set(ids))),
  position:on=>{placing=on;drop.dataset.place=String(on);if(on)$('tip').textContent='在画面上拖动图层，松开确认';else if($('tip').textContent.startsWith('在画面上拖动图层'))$('tip').textContent='点画面选起笔位置 · 空格播放'},
  activePage:()=>{panel('layers',true)},fromQueue:i=>queue[i],
  fromSubject:async()=>{
   if(!marks.matte)return;
   const credit=src.credit,blob=await cutout(src.image,marks.matte);
   return {file:new File([blob],'透明主体.png',{type:'image/png'}),credit};
  }
 });
 recipes=mountRecipes({snapshot:designSnapshot,apply:applyRecipe,guard});
 $('myRecipes').onclick=guard(()=>{if(src&&!processing){stop();flush();picker.stop();movie.pause();recipes.open()}});
 variants=mountComparison({prepare:comparisonFilm,choose:useDesign,guard});
 $('comparePlans').onclick=guard(async()=>{
  if(!src||processing)return;
  stop();flush();stopAI();picker.stop();movie.pause();layerUI.stopPlacement();
  await variants.open(ideas.options(),scene.width/scene.height);
 });
 $('storyChoice').replaceChildren(...Object.entries(stories).map(([key,[name,desc]])=>{
  const b=document.createElement('button');b.dataset.story=key;b.title=desc;b.textContent=name;
  b.onclick=guard(()=>{
   if(!src||processing)return;
   if(!gallery.hidden)showGallery(false);
   marks.story=key;sequence.updateOpen(key,index);rebuild();draw(key==='ink'||key==='build'?1.6:1.12);
   if(innerWidth<=940)revealStage();
  });return b;
 }));
 $('reviewPhoto').onclick=()=>{if(!gallery.hidden&&src)showGallery(false);panel('shot',true)};
 $('autoCompose').onclick=guard(async()=>{
  const c=advice.composition;$('side').value=c.side;
  await useDesign({key:advice.key,ink:c.spots[0],subject:c.subject,story:c.story,secondary:c.secondary,radius:c.radius||(c.story==='travel'?140:95)});
 });
 $('inspectMore').onclick=()=>{$('precision').open=true;$('segment').click();$('precision').scrollIntoView({block:'nearest'})};
 $('gridSwitch').onclick=()=>{
  $('safeGrid').hidden=!$('safeGrid').hidden;$('gridSwitch').setAttribute('aria-pressed',String(!$('safeGrid').hidden));
 };
 $('stillFrame').onclick=$('savePNG').onclick=guard(captureFrame);
 $('saveSrt').onclick=guard(()=>{flush();const body=toSRT(plan);if(body)download(new Blob(['\ufeff',body],{type:'application/x-subrip;charset=utf-8'}),nameOf(src)+'.srt')});
 $('saveCredits').onclick=guard(()=>download(new Blob(['\ufeff',creditText(credits())],{type:'text/plain;charset=utf-8'}),'素材出处.txt'));
 window.addEventListener('keydown',guard(e=>{
  if(!src||processing||!gallery.hidden||e.ctrlKey||e.metaKey||e.altKey||!['Comma','Period'].includes(e.code)||document.querySelector('dialog[open]')||e.target.closest('input,textarea,select,[contenteditable]'))return;
  e.preventDefault();jump(t+(e.code==='Comma'?-1:1)/Number($('fps').value));
 }));
}
function wireStudio(){
 board=mountBoard($('storyboard'),{
  seek:guard(jump),play:review,stop,
  onEffect:(id,ids)=>layerUI.addEffect(id,ids),onLayers:()=>panel('layers',true),onLock:guard((ids,locked)=>{
   if(!marks||processing)return;
   marks.locked=locked?[...new Set([...marks.locked,...ids])]:marks.locked.filter(i=>!ids.includes(i));
   editLayers(ids);say(locked?'已锁定附加图层。自动配效会跳过这些镜头。':'已解锁所选镜头。');
  }),onSelection:()=>layerUI?.target(),
  busy:()=>processing||playing||!!refresh||!!thinking||!gallery.hidden||drop.matches(':active')||!!document.querySelector('dialog[open]')
 });
 track=mountTimeline($('dialogueTrack'),{
  onSeek:guard(jump),onChange:guard((times,at)=>{cueTimes=times;rebuild();draw(at)}),
  onAdd:guard(()=>{const i=takes.findIndex((v,k)=>!hasLine(k));if(i>=0){if(!$('audio').checked)$('audio').click();focusVoice(i)}else addRow()}),
  onListen:(index,at,len)=>review([[at,at+len]],index)
 });
 recent=mountRecent($('recent'),{restore:guard(restore),remove:guard(async id=>{
  if(!confirm('移除这份暂存作品？当前画面不受影响。'))return;
  await clearDraft(id);await cacheCount();
 })});
 window.addEventListener('tide:draft-expiry',guard(cacheCount));
 mountMotion($('styles'),()=>processing||playing||!!thinking);
 ideas=mountIdeas(guard(useDesign));
 wireDirector();
 const mobile=document.createElement('div');mobile.id='mobileNav';mobile.setAttribute('role','group');mobile.setAttribute('aria-label','快捷工具');
 for(const [id,name] of [['stage','画面'],['looks','方案'],['shot','镜头'],['layers','图层'],['sound','声音'],['output','导出']]){
  const b=document.createElement('button');b.textContent=name;
  b.onclick=()=>{
   if(processing){$('cancel').scrollIntoView({block:'center'});return}
   if(!gallery.hidden&&src)showGallery(false);
   if(id==='stage'){revealStage();return}
   document.querySelector('[data-tab='+id+']').click();
   document.querySelector('.inspector').scrollIntoView({block:'start'});
  };
  mobile.append(b);
 }
 document.body.append(mobile);
 $('loadVoice').onclick=guard(()=>{clearProduct();return loadExampleLines()});
 $('adjust').onclick=()=>$('ink').click();
 $('tryPlan').onclick=guard(()=>{if(!gallery.hidden)showGallery(false);revealStage();return play(true)});
 $('matchColor').onchange=guard(()=>{if(src){const when=t;rebuild();draw(when||4.8)}});
 $('formatSummary').onclick=()=>{panel('output',true);check()};
 $('verify').onclick=()=>check();
 for(const [id,label] of [['rate','rateLabel'],['density','densityLabel']]){
  $(id).oninput=()=>{$(label).value=id==='rate'?(+$(id).value/100).toFixed(2)+'×':$(id).value+'%'};
  $(id).onchange=guard(()=>{if(!src)return;rebuild();draw(id==='rate'?1.6:5.7)});
 }
 $('undoCrop').onclick=guard(async()=>{
  if(!src?.crops?.[src.page])return;
  delete src.crops[src.page];src.marks[src.page]=src.priorCrop?.[src.page];if(src.priorCrop)delete src.priorCrop[src.page];
  await select(index);
 });
 $('fix').onclick=guard(async()=>{
  if(src.crops?.[src.page])return;
  const corrected=applyRepair(src.image,issues,marks);
  if(corrected){
   src.image=corrected.image;src.crops??={};src.crops[src.page]=corrected.rect;
   src.priorCrop??={};src.priorCrop[src.page]=marks;
   src.marks[src.page]=marks=initMarks({...corrected.marks,layers:cloneLayers(marks.layers),locked:[...marks.locked],story:marks.story});history.delete(marks);currentMarks=null;
  }
  rebuild(true);draw(Math.max(0,plan.starts[0]||plan.penEnd)+.27);check();
 });
 for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>{
  if(!gallery.hidden&&src)showGallery(false);
  panel(b.dataset.tab);
  if(b.dataset.tab==='output')check();
  if(b.dataset.tab==='shot'&&scene){manualLook=true;mode='ink';original()}
 };
 function modeStyle(pro){
  document.body.dataset.pro=String(pro);
  $('advanced').setAttribute('aria-pressed',String(pro));$('simple').setAttribute('aria-pressed',String(!pro));
  $('precision').open=pro;
  try{localStorage.setItem('tide.pro',String(pro))}catch{}
 }
 $('simple').onclick=()=>modeStyle(false);$('advanced').onclick=()=>modeStyle(true);
 try{modeStyle(localStorage.getItem('tide.pro')==='true')}catch{modeStyle(false)}
 $('startVoices').addEventListener('click',()=>panel('sound',true));
 const b=$('original');
 b.onpointerdown=e=>{if(e.button!==0)return;b.setPointerCapture(e.pointerId);compareWithArt(true)};
 b.onlostpointercapture=()=>compareWithArt(false);
 b.onclick=e=>{if(!e.detail)compareWithArt(!compare)};
 window.addEventListener('blur',()=>compareWithArt(false));
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!processing&&!document.querySelector('dialog[open]')&&scene){
   if(compare)compareWithArt(false);else if(playing)stop();
   else{manualLook=false;original()}
  }
 });
}
guard(start)();
