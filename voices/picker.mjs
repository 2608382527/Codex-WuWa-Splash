import wuwa from './wuwa.mjs';
import hsr from './hsr.mjs';
import {importVoices,accepts} from './archive.mjs';
import {usable,suggestPair} from './recommend.mjs';
import {presets} from '../styles.mjs?v=studio4';

const games={wuwa,hsr},$=id=>document.getElementById(id);
const parts=[0,1],labels=['第一句','第二句'];
const icon=name=>'<svg class="icon" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const shortName=path=>String(path||'').split(/[\\/]/).pop().normalize('NFC').toLowerCase();
function fromSource(value,name){
 return typeof value==='function'?value(name):value;
}
function bindLink(link,url){
 link.hidden=!url;
 if(url)link.href=url;else link.removeAttribute('href');
}

export function mountVoices({decode,getTakes,onChange,stop,busy,onSample}){
 const box=$('voicePicker');
 box.innerHTML=
  '<div class="v-columns">'+
   '<label>游戏<select id="voiceGame"><option value="wuwa">鸣潮</option><option value="hsr">崩坏：星穹铁道</option></select></label>'+
   '<label>角色<select id="voiceSpeaker"></select></label>'+
  '</div>'+
  '<div class="v-actions">'+
   '<a id="voiceDownload" target="_blank" rel="noreferrer">'+icon('download')+'<span></span></a>'+
   '<label>'+icon('import')+'导入语音包<input id="voiceImport" type="file" multiple accept="'+accepts+'" aria-label="导入 ZIP、语音或字幕索引"></label>'+
   '<label>文件夹<input id="voiceFolder" type="file" multiple webkitdirectory aria-label="导入语音文件夹"></label>'+
  '</div>'+
  '<div id="voiceRec" hidden><span>'+icon('star')+'<span id="voiceMood"></span></span>'+
   '<button id="voiceSuggest" type="button">'+icon('reset')+'<span>换一组</span></button></div>'+
  '<div class="v-match" id="voiceAttach" hidden><label>匹配本地录音<input id="voiceLoad" type="file" multiple accept="audio/*,.ogg,.mp3,.wav,.m4a,.aac,.flac,.opus" aria-label="匹配这两句原声"></label><span>点 ↗ 另存后，选取或拖入原文件</span></div>'+
  '<p id="voiceBatchTip" class="hint" hidden>选角色后，可用「导入语音包」多选该角色的 WAV 原文件，按文件名匹配字幕。</p>'+
  '<p id="voiceStatus" class="hint" role="status" aria-live="polite"></p>'+
  '<details class="v-notes"><summary>语音来源与导入格式</summary>'+
   '<p><a id="voiceSource" target="_blank" rel="noreferrer">查看当前来源 ↗</a>　在线台词可试听或作为字幕。成片只使用你导入的录音。请遵守来源的个人使用约定，勿二次分发语音。</p>'+
   '<p>可直接选鸣潮 voices.zip，或选含录音和 meta.json 的文件夹。也可同时选录音和同名 TXT、CSV 表格（文件名、角色、字幕）。无字幕时按文件名填入。</p>'+
   '<p>本地包仅在本页使用。单句最多 48 字，两段录音共 16 秒。若浏览器无法播放 OGG，请改用 MP3 或 WAV。</p>'+
   '<button type="button" id="releaseVoices" hidden>移除本地包，保留已选录音</button>'+
  '</details>';
 const game=$('voiceGame'),role=$('voiceSpeaker'),mood=$('voiceMood'),status=$('voiceStatus');
 const texts=parts.map(i=>$('text'+i));
 const selectors=parts.map(i=>{
  const row=document.createElement('div');
  row.className='v-cue';
  row.innerHTML='<label for="line'+i+'">'+labels[i]+'</label>'+
   '<select id="line'+i+'" aria-label="'+labels[i]+'台词与原声"></select>'+
   '<button type="button" id="listenLine'+i+'" aria-label="试听'+labels[i]+'" aria-pressed="false">'+icon('play')+'</button>'+
   '<a id="sourceLine'+i+'" aria-label="打开'+labels[i]+'原声，另存为本地文件" title="打开原声，另存到本地" target="_blank" rel="noreferrer">↗</a>';
  texts[i].closest('.take').prepend(row);
  return $('line'+i);
 });
 if(!('webkitdirectory' in $('voiceFolder')))$('voiceFolder').parentElement.hidden=true;
 const banks={wuwa:new Map(),hsr:new Map()},railTables=new Map();
 let key='spring',sceneKey='',appliedScene='',appliedStyle='',name='',rows=[],chosen=[null,null],pinned=[false,false];
 let task,wait=Promise.resolve(),preview,previewURL,backup;
 const library=()=>games[game.value],bank=()=>banks[game.value];
 const message=(text,error=false)=>{status.textContent=text;status.dataset.error=String(error)};
 function stopPreview(){
  backup?.abort();backup=null;
  if(preview){preview.onerror=null;preview.pause();preview.removeAttribute('src');preview.load();preview=null}
  if(previewURL){URL.revokeObjectURL(previewURL);previewURL=null}
  for(const i of parts)$('listenLine'+i).setAttribute('aria-pressed','false');
 }
 async function listen(i){
  const button=$('listenLine'+i),active=button.getAttribute('aria-pressed')==='true';
  stopPreview();if(active)return;
  stop();
  const file=getTakes()[i]?.file;
  if(getTakes()[i]?.sample){onSample(i);return}
  const url=file?(previewURL=URL.createObjectURL(file)):chosen[i]?.url;
  if(!url)return;
  const clip=preview=new Audio();
  button.setAttribute('aria-pressed','true');
  clip.onended=()=>{if(preview===clip)stopPreview()};
  const failed=()=>{
   if(preview!==clip)return;
   stopPreview();message('试听失败，请检查网络或导入浏览器支持的 MP3、WAV 录音。',true);
  };
  const fallback=chosen[i]?.listenBackup;
  const retry=async()=>{
   if(preview!==clip||backup)return;
   if(file||!fallback){failed();return}
   backup=new AbortController();
   try{
    const blob=await fallback(backup.signal);
    if(preview!==clip)return;
    clip.onerror=failed;
    clip.src=previewURL=URL.createObjectURL(blob);
    await clip.play();
   }catch{failed()}
  };
  clip.onerror=retry;
  clip.src=url;
  try{await clip.play()}catch{retry()}
 }
 function cancel(){
  task?.abort();task=null;wait=Promise.resolve();stopPreview();
  box.removeAttribute('aria-busy');
 }
 function run(work){
  cancel();
  const next=task=new AbortController();
  box.setAttribute('aria-busy','true');
  wait=(async()=>{
   const timeout=setTimeout(()=>next.abort('timeout'),30000);
   try{await work(next.signal)}
   catch(e){
    if(next!==task)return;
    if(next.signal.aborted)message('读取超时，请重试或导入本地语音包。',true);
    else message(e instanceof TypeError?'未能读取在线目录，请重试或导入本地语音包。':e.message||'语音读取失败。',true);
   }finally{
    clearTimeout(timeout);
    if(next===task){box.removeAttribute('aria-busy');task=null;role.value=name;render()}
   }
  })();
  return wait;
 }
 function options(){
  const lib=library(),local=bank(),download=$('voiceDownload');
  role.replaceChildren(new Option(getTakes().some(a=>a?.sample)&&game.value==='wuwa'?'爱弥斯 · 二月示例':'选择角色',''));
  function append(title,names){
   if(!names.length)return;
   const group=document.createElement('optgroup');group.label=title;
   for(const speaker of names)group.append(new Option(speaker,speaker));
   role.append(group);
  }
  append('已导入 · 本地原声',[...local.keys()].sort((a,b)=>a.localeCompare(b,'zh-CN')));
  append('在线台词 · 试听',lib.speakers.filter(s=>!local.has(s)));
  role.value=name;
  $('releaseVoices').hidden=!local.size;
  $('voiceBatchTip').hidden=game.value!=='hsr';
  bindLink(download,fromSource(lib.download,name));
  download.querySelector('span').textContent='下载语音包';
  download.title=lib.name+' · '+(lib.size||'ZIP');
 }
 function render(){
  const valid=rows.length>0;
  const clips=getTakes();
  bindLink($('voiceSource'),fromSource(library().source,name));
  $('voiceRec').hidden=!valid;
  $('voiceAttach').hidden=!chosen.some((line,i)=>line?.url&&!clips[i]);
  const label=presets[key]?.name||'当前模板';
  mood.textContent=label+' · '+(pinned.some(Boolean)?'已自选':'推荐');
  $('voiceSuggest').querySelector('span').textContent=pinned.some(Boolean)?'重新推荐':'换一组';
  for(const i of parts){
   const select=selectors[i],line=chosen[i],peer=chosen[1-i];
   const time=clips[1-i]?.buffer.duration||peer?.duration||0;
   const play=$('listenLine'+i),source=$('sourceLine'+i);
   select.replaceChildren(new Option(clips[i]?.sample?'二月 · 示例原声':'自填字幕或录音',''));
   for(let j=0;j<rows.length;j++){
    const item=rows[j],duration=item.duration?' · '+item.duration.toFixed(1)+'s':'';
    const label=item.text+duration+(!item.url&&!item.get?' · 仅字幕':'');
    const option=new Option(label,String(j));
    option.disabled=item===peer||item.duration+time>16;
    option.title=item.tags;
    select.add(option);
   }
   select.value=line?String(rows.indexOf(line)):'';
   select.title=line?.text||'自填字幕或录音';
   play.disabled=!clips[i]&&!line?.url;
   play.title=clips[i]?'试听本地录音':line?.url?'在线试听':'请先选择一段录音';
   bindLink(source,line?.url);
   select.parentElement.hidden=!valid&&!clips[i];
  }
 }
 function describe(){
  if(!name){message(getTakes().some(a=>a?.sample)?'正在使用二月成片中的原声。选其他角色可更换台词。':'选角色后按模板推荐两句，也可以直接添加本地录音。');return}
  const local=getTakes().filter(Boolean).length;
  const count=name+' · '+rows.length+' 句';
  message(count+'　'+(local?'已配 '+local+' 段本地原声':chosen.some(line=>line?.url)?'当前仅字幕，在线原声可试听':'当前仅字幕'));
 }
 // Commit audio, both captions and the visible selection as one transaction.
 // A stale fetch or failed decode cannot replace a newer selection.
 async function apply({speaker=name,list=rows,pair,freeze=[false,false],keep=[false,false],initial=false,signal,style=key}){
  const before=getTakes();
  const next=await Promise.all(parts.map(async i=>{
   if(keep[i])return before[i];
   const item=pair[i];
   if(!item?.local||!item.get)return null;
   const file=await item.get(signal);
   const take=await decode(file);
   signal.throwIfAborted();
   item.duration=take.buffer.duration;
   return take;
  }));
  signal.throwIfAborted();
  if(busy())throw Error('正在处理画面，完成后请重新选择。');
  const tooLong=next.reduce((n,a)=>n+(a?.buffer.duration||0),0)>16;
  if(tooLong){
   if(!initial)throw Error('两段声音合计超过 16 秒，请换一句短些的录音。');
   // Folders without a duration index can only be timed after decoding.
   // Keep the shorter first choice so all other options remain accessible.
   if(next[0].buffer.duration>next[1].buffer.duration){pair[0]=pair[1];next[0]=next[1]}
   pair[1]=next[1]=null;
  }
  const switched=name!==speaker;
  name=speaker;rows=list;chosen=pair;pinned=freeze;appliedScene=sceneKey;appliedStyle=style;
  if(switched||!$('speaker').value)$('speaker').value=speaker;
  for(const i of parts)if(!keep[i])texts[i].value=chosen[i]?.text||'';
  onChange(next);describe();
  if(tooLong)message('两句合计超过 16 秒，已保留较短的一句。可再选一段短录音。');
  return tooLong;
 }
 function fixedLine(i){
  return {file:chosen[i]?.file,tags:chosen[i]?.tags,text:texts[i].value,duration:getTakes()[i]?.buffer.duration||chosen[i]?.duration||0};
 }
 function recommend(again=false){
  if(!rows.length)return;
  const keep=again?[false,false]:pinned.slice();
  if(keep.every(Boolean)){appliedScene=sceneKey;appliedStyle=key;render();return}
  const fixed=parts.map(i=>keep[i]?fixedLine(i):null);
  let pair=suggestPair(rows,key,{sceneKey,fixed,previous:again&&!pinned.some(Boolean)?chosen:[]});
  // If two scenes have the same highest scoring pair, show the next fit
  // where possible. A manually picked slot stays in place.
  if(!again&&rows.length>2&&parts.every(i=>keep[i]||chosen[i]===pair[i])){
   pair=suggestPair(rows,key,{sceneKey,fixed,previous:chosen});
  }
  for(const i of parts)if(keep[i])pair[i]=chosen[i];
  return run(signal=>apply({pair,freeze:keep,keep,signal}));
 }
 async function choose(speaker,signal){
  if(!speaker){
   await apply({speaker:'',list:[],pair:[null,null],signal});
   return;
  }
  const local=bank().get(speaker);
  message(local?'正在读取本地语音…':'正在读取'+speaker+'的台词…');
  const list=usable(local||await library().load(speaker,signal));
  signal.throwIfAborted();
  if(!list.length)throw Error('这个角色没有适合的短句，请尝试另一位角色。');
  if(!local&&game.value==='hsr')railTables.set(speaker,list);
  return apply({speaker,list,pair:suggestPair(list,key,{sceneKey}),initial:true,signal});
 }
 function match(files){
  return files.map(file=>chosen.findIndex(row=>row&&shortName(row.file)===shortName(file.name)));
 }
 function attach(files){
  const indices=match(files);
  if(files.length>2||indices.includes(-1)||new Set(indices).size!==files.length){
   message('文件名与所选台词不匹配。请在对应句下单独选择录音，可保留字幕。',true);return;
  }
  run(async signal=>{
   const next=getTakes().slice();
   for(const [j,file] of files.entries())next[indices[j]]=await decode(file);
   signal.throwIfAborted();
   if(busy())throw Error('请在画面处理完成后重试。');
   if(next.reduce((n,a)=>n+(a?.buffer.duration||0),0)>16)throw Error('两段声音合计超过 16 秒，请换一句。');
   for(const i of indices)pinned[i]=true;
   onChange(next);describe();
  });
 }
 function ingest(files){
  if(files.length<=2&&match(files).every(i=>i>=0)){attach(files);return}
  run(async signal=>{
   message('正在读取本地台词和录音…');
   const catalog=game.value==='hsr'?railTables.get(name)||[]:[];
   const found=await importVoices(files,{speakers:Object.values(games).flatMap(g=>g.speakers),speaker:name,signal,catalog});
   signal.throwIfAborted();
   // Recognize multi-character libraries even if the other game was selected.
   if(found.size>1){
    const matches=Object.keys(games).find(k=>[...found.keys()].every(person=>games[k].speakers.includes(person)));
    if(matches&&matches!==game.value){game.value=matches;resetSelection()}
   }
   const selected=[name,...library().speakers].find(s=>found.has(s))||found.keys().next().value;
   let matched=0;
   for(const [speaker,lines] of found){
    if(lines.some(row=>row.catalogFile)){
     const existing=(bank().get(speaker)||[]).filter(row=>row.catalogFile);
     const all=new Map([...existing,...lines].map(row=>[row.catalogFile||row.file,row]));
     bank().set(speaker,[...all.values()]);
     matched+=new Set(lines.map(row=>row.catalogFile).filter(Boolean)).size;
    }else bank().set(speaker,lines);
   }
   options();
   const tooLong=await choose(selected,signal);
   if(!tooLong)message(matched?'已匹配 '+matched+' 句原声 · '+selected+' 共 '+rows.length+' 句本地录音。':
    '已导入 '+found.size+' 位角色 · '+rows.length+' 句可选，当前使用本地录音。');
  });
 }
 function manual(i){
  cancel();
  if(i==null){
   name='';rows=[];chosen=[null,null];pinned=[true,true];options();
  }else{
   role.value=name;pinned[i]=true;chosen[i]=null;
  }
  render();describe();
 }
 function resetSelection(){
  if(name){
   name='';rows=[];chosen=[null,null];pinned=[false,false];
   $('speaker').value='';for(const text of texts)text.value='';
   onChange([null,null]);
  }
  options();describe();render();
 }
 game.onchange=()=>{cancel();resetSelection()};
 role.onchange=()=>run(signal=>choose(role.value,signal));
 $('releaseVoices').onclick=()=>{
  cancel();
  const wasLocal=bank().has(name);
  bank().clear();
  if(wasLocal)manual();else options();
  message('已移除本地包，已选录音和字幕保持不变。');
 };
 $('voiceSuggest').onclick=()=>recommend(true);
 for(const i of parts){
  $('listenLine'+i).onclick=()=>listen(i);
  selectors[i].onchange=()=>{
   const value=selectors[i].value,pair=chosen.slice(),freeze=pinned.slice();
   pair[i]=value===''?null:rows[+value];freeze[i]=true;
   run(signal=>apply({pair,freeze,signal,keep:parts.map(j=>j!==i)}));
  };
  texts[i].addEventListener('input',()=>{
   if(task){cancel();role.value=name;describe()}
   if(!pinned[i]){pinned[i]=true;render()}
  });
 }
 for(const id of ['voiceImport','voiceFolder','voiceLoad'])$(id).onchange=e=>{
  const files=Array.from(e.target.files);e.target.value='';
  if(files.length)(id==='voiceLoad'?attach:ingest)(files);
 };
 const drop=$('voiceAttach');
 drop.ondragover=e=>{e.preventDefault();drop.dataset.over='true'};
 drop.ondragleave=()=>drop.dataset.over='false';
 drop.ondrop=e=>{
  e.preventDefault();drop.dataset.over='false';
  const files=Array.from(e.dataTransfer.files);if(files.length)attach(files);
 };
 $('audio').addEventListener('change',()=>{
  if(!$('audio').checked){
   cancel();role.value=name;render();describe();
  }else if(rows.length&&(appliedStyle!==key||appliedScene!==sceneKey))recommend();
 });
 window.addEventListener('pagehide',cancel);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPreview()});
 options();render();describe();
 return {
  manual,stop:stopPreview,
  async ready(){while(task)await wait},
  setScene(observed){sceneKey=Object.hasOwn(presets,observed)?observed:''},
  setStyle(style){
   if(busy()||(key===style&&(!rows.length||appliedScene===sceneKey)))return;
   key=style;
   if(!$('audio').checked){render();return}
   if(task){
    const current=wait;
    return current.then(()=>{
     if(wait===current&&key===style&&appliedStyle!==key&&$('audio').checked&&!busy()&&rows.length)return recommend();
    });
   }
   if(!rows.length){render();return}
   return recommend();
  }
 };
}
