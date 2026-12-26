import {works} from '../reels/catalog.mjs?v=anime1';
import {usable,suggestPair} from './recommend.mjs';
import {presets} from '../styles.mjs?v=studio4';

// Never expose a standalone URL for a project's recording. Preview and export
// are both resolved lazily using the same approved, finished reel.
const station=works.flatMap(work=>work.lines.map(({text,seconds},i)=>{
 const take=async signal=>(await import('../reels/speech.mjs?v=anime1')).workSpeech(work.id,i,signal);
 return {text,duration:seconds,speaker:work.speaker,workId:work.id,style:work.style,
  tags:[work.title,work.label,work.note,presets[work.style]?.name].join(' '),
  file:'reel/'+work.id+'/'+i,local:true,get:async signal=>(await take(signal)).file,take,
  title:work.title,link:'#reel-'+work.id};
}));
const scenes={
 '见面问候':/早安|问候|欢迎|初遇|登录|初次|见面|相遇|你好|开场|早上|晨|招呼/,
 '旅行启程':/出发|走吧|行动|一起|旅行|远方|行|陪伴|飞|出动|启程|前进|准备/,
 '夜色与梦':/夜|梦|月光|星|睡|黄昏|晚|天空|宇宙/,
 '风物四季':/春|夏|秋|冬|风|海|雨|水|雪|花|阳光|自然|云|光影|树/,
 '日常闲聊':/日常|闲|交谈|生活|聊天|朝晨|工作|茶|喜欢|问候|休息|主界面/,
 '战斗高光':/进攻|战|技|击|武器|胜利|获胜|决胜|终结|回合|开火|助战|支援/
};
const node=(name,text)=>{const el=document.createElement(name);el.textContent=text;return el};
function button(text,onClick){
 const el=node('button',text);el.type='button';el.onclick=onClick;return el;
}
function link(url,caption){
 const el=node('a',caption+' ↗');el.href=url;el.target='_blank';el.rel='noreferrer';return el;
}
const rowId=row=>JSON.stringify([row.speaker,row.workId||'',row.file||row.text]);
const nameOf=path=>String(path||'').split(/[\\/]/).at(-1).normalize('NFC').toLowerCase();
const terms=s=>s.trim().toLowerCase().split(/\s+/).filter(Boolean);
const matches=(s,words)=>words.every(w=>s.toLowerCase().includes(w));

export function mountDiscovery({box,dialog,games,additions,banks,context,accepts,pause,importFiles,bindRecording,useLines,append}){
 box.innerHTML=`  <div class="av-filters">
   <label>游戏<select id="animeGame"></select></label>
   <label>角色<select id="animeRole"></select></label>
   <label>场景<select id="animeScene"><option value="">全部场景</option></select></label>
  </div>
  <div class="av-lookup">
   <input type="search" id="animeTerm" placeholder="搜角色、作品名或台词" aria-label="搜索人物、作品和台词" maxlength="48" autocomplete="off">
   <button type="button" id="animeQuery">查在线台词</button>
  </div>
  <div id="animeChips"></div>
  <div class="av-actions">
   <label>导入本地录音<input type="file" id="animeImport" aria-label="导入该游戏的语音包、录音或字幕" multiple></label>
   <span id="animeSource"></span>
   <button type="button" id="animePair">选推荐两句</button>
  </div>
  <p id="animeHint"></p>
  <div id="animeMessage" role="status" aria-live="polite"></div>
  <div id="animeResults" tabindex="0" aria-label="角色短句列表"></div>
  <div class="av-tail">
   <div id="animePicks"></div>
   <div class="av-buttons">
    <label id="animeBindField" hidden>为这句配录音<input type="file" id="animeBind" accept="audio/*,.ogg,.mp3,.m4a,.wav,.aac,.flac,.opus"></label>
    <button type="button" id="animeReverse" hidden>调换</button>
    <button type="button" id="animeAppend">追加对白</button>
    <button type="button" id="animeUse">替换前两句</button>
   </div>
   <p id="animeAdvice"></p>
  </div>
  <details class="av-note">
   <summary>本地匹配和原创日语配音</summary>
   <p>先选角色，再用「查在线台词」获取文字目录。选择有权使用的 ZIP、同名录音与 TXT 或含索引的文件，可在当前页面匹配。只有录音时，文件名会作为字幕。试听链接与台词不提供录音授权。</p>
   <p>喜欢日系配音，可去 <a href="https://amitaro.net/voice/game_01/" target="_blank" rel="noreferrer">あみたろ的声素材工房 ↗</a> 自选原创人声。请先阅读<a href="https://amitaro.net/voice/voice_rule/" target="_blank" rel="noreferrer">使用条款 ↗</a>，遵守署名、内容与转载限制。本站不转存或直链其录音。</p>
  </details>`;
 const q=id=>box.querySelector('#anime'+id);
 const game=q('Game'),role=q('Role'),scene=q('Scene'),term=q('Term'),query=q('Query'),file=q('Import');
 const list=q('Results'),message=q('Message'),picks=q('Picks'),apply=q('Use'),more=q('Append');
 let data=[],selected=[],remote=[],player,task,limit=20;
 for(const name of Object.keys(scenes))scene.add(new Option(name,name));
 const library=()=>games[game.value]||additions[game.value];
 const bank=()=>banks[game.value]||new Map();
 const candidates=()=>[...new Set([...bank().keys(),...library().speakers])];
 const current=()=>role.value;
 const allowQuery=()=>library().kind!=='local'&&library().has?.(current())!==false;
 const ready=item=>!!(item.local&&item.get);
 const note=(s,err=false)=>{message.textContent=s;message.dataset.error=String(err)};
 const noMusic=/唱歌|哼歌|哼唱|歌唱|演唱|歌词|歌曲|配乐|伴奏|♪|♫|bgm/i;
 file.accept=accepts;
 function stopPlayback(){
  if(!player)return;
  const {control,audio,url,controller,timer}=player;player=null;
  clearTimeout(timer);controller.abort();
  if(audio){audio.pause();audio.removeAttribute('src');audio.load()}
  if(url)URL.revokeObjectURL(url);
  control.setAttribute('aria-pressed','false');control.textContent='试听';
 }
 function stop(){
  stopPlayback();task?.abort();task=null;box.removeAttribute('aria-busy');
 }
 async function preview(item,control){
  const toggle=player?.control===control;
  stopPlayback();if(toggle||task)return;
  pause();
  const controller=new AbortController(),job=player={control,controller};
  job.timer=setTimeout(()=>controller.abort(),45000);
  control.setAttribute('aria-pressed','true');control.textContent='载入';
  const failed=()=>{if(player===job){stopPlayback();note('这段暂时无法试听，请重试或导入可播放的录音。',true)}};
  try{
   const blob=await item.get(controller.signal);
   if(player!==job)return;
   clearTimeout(job.timer);
   job.url=URL.createObjectURL(blob);
   const audio=job.audio=new Audio(job.url);
   audio.onended=()=>{if(player===job)stopPlayback()};
   audio.onerror=failed;
   control.textContent='停止';await audio.play();
  }catch{failed()}
 }
 function viewRoles(preferred=''){
  const all=candidates(),local=bank();
  role.replaceChildren(new Option('全部角色 · '+all.length,''));
  for(const name of all){
   const count=local.get(name)?.length;
   role.add(new Option(name+(count?' · 本地 '+count:''),name));
  }
  role.value=all.includes(preferred)?preferred:'';
 }
 function build(){
  const by=current(),lib=library(),hasLocal=bank();
  const rows=[];
  if(game.value==='wuwa'){
   const ctx=context(),paired=[ctx.key,ctx.sceneKey].filter(Boolean);
   const priority=r=>paired.includes(r.style)?1:0;
   rows.push(...station.filter(o=>!by||o.speaker===by).sort((a,b)=>priority(b)-priority(a)));
  }
  const usableLocal=[],names=new Set(),captions=new Set();
  for(const [speaker,lines] of hasLocal){
   if(by&&by!==speaker)continue;
   for(const line of usable(lines)){
    if(noMusic.test(line.text+line.tags))continue;
    usableLocal.push({...line,speaker,device:true});
    names.add(nameOf(line.catalogFile||line.file));
    if(line.catalogText)captions.add(line.catalogText);
   }
  }
  if(by)rows.unshift(...usableLocal);else rows.push(...usableLocal);
  for(const item of remote){
   if((item.file&&names.has(nameOf(item.file)))||captions.has(item.text))continue;
   rows.push({...item,speaker:by});
  }
  data=rows;
  const src=q('Source'),url=typeof lib.source==='function'?lib.source(by):lib.source;
  src.replaceChildren();
  if(url)src.append(link(url,lib.kind==='caption'?'角色资料':'语音来源'));
  query.textContent=by?'查在线台词':'查找角色';
  query.disabled=by&&!allowQuery();
  const hasReel=rows.some(o=>o.workId);
  const canQuery=by&&allowQuery();
  const hint=hasReel?'站内原声来自鸣潮成片。试听或配入时才读取对应视频。':
   by&&!canQuery?'该角色仅有资料页，支持导入自己的录音。':
   canQuery?'点击「查在线台词」按角色读取文字。搜索词只在本机筛选。':
   '先选角色查台词，或导入本地录音。';
  q('Hint').textContent=hint+(remote.length?' 在线试听链接不随成片导出。':'');
  limit=20;refresh();
 }
 function paint(){
  const ids=selected.map(rowId),n=selected.length;
  for(const b of list.querySelectorAll('[data-pick]')){
   const i=ids.indexOf(b.dataset.pick);
   b.setAttribute('aria-pressed',String(i>=0));
   b.textContent=i<0?'加入':'已选 '+(i+1);
   b.disabled=!!task||i<0&&n===2;
  }
  picks.replaceChildren();
  selected.forEach((v,i)=>{
   const chip=button((i+1)+' · '+v.speaker+'　'+v.text+' ×',()=>{if(!task){selected.splice(i,1);paint()}});
   chip.title='移除第'+(i+1)+'句';picks.append(chip);
  });
  const mixed=n===2&&selected[0].speaker!==selected[1].speaker;
  if(!n)picks.append(node('span','选 1 到 2 句，或直接选推荐组合'));
  q('Reverse').hidden=n<2;q('Reverse').disabled=!!task;
  apply.disabled=!n||mixed||!!task;
  more.hidden=!append;more.disabled=!n||!!task;
  const silent=selected.filter(o=>!ready(o)).length;
  q('BindField').hidden=n!==1||!silent;
  q('Bind').disabled=!!task;
  q('Advice').textContent=(silent?silent+' 句仅有字幕。':'')+
   (mixed?'不同角色请用「追加对白」，保留各自说话人。':
    n===1?'替换会清空原第二句。追加会保留已有对白。':'替换只更新前两句，追加会接在原对白后。');
 }
 function select(item){
  if(task)return;
  const i=selected.findIndex(r=>rowId(r)===rowId(item));
  if(i>=0)selected.splice(i,1);else if(selected.length<2)selected.push(item);
  paint();revealList();
 }
 function revealList(){
  // Keep choices visible above the sticky action row on short phones.
  const edge=box.querySelector('.av-tail').getBoundingClientRect().top;
  const needed=list.getBoundingClientRect().bottom-edge;
  if(needed>1)dialog.scrollTop+=needed;
 }
 function card(item){
  const row=document.createElement('div'),col=document.createElement('div');
  const badge=item.workId?'站内原声':item.device?'本地录音':item.url?'原站试听':ready(item)?'授权录音':'仅台词';
  const meta=node('div',''),tag=node('span',badge);
  tag.className=ready(item)?'av-ready':'av-caption';
  meta.append(tag,node('span',item.speaker));
  if(item.workId)meta.append(link(item.link,item.title));
  else if(item.tags)meta.append(node('span',item.tags.slice(0,18)));
  if(item.duration)meta.append(node('span',item.duration.toFixed(1)+'s'));
  col.append(meta,node('b',item.text));row.append(col);
  if(ready(item)){
   const play=button('试听',()=>preview(item,play));play.setAttribute('aria-pressed','false');
   play.setAttribute('aria-label','试听 '+item.text);row.append(play);
  }else if(item.url){
   const visit=link(item.url,'试听');visit.className='av-visit';
   visit.title='仅原站试听，加入后只使用字幕';row.append(visit);
  }
  const pick=button('加入',()=>select(item));
  pick.dataset.pick=rowId(item);pick.setAttribute('aria-label','选取 '+item.text);
  row.append(pick);return row;
 }
 function refresh(extend=false){
  stopPlayback();
  const words=terms(term.value),by=current(),sceneName=scene.value;
  const found=data.filter(o=>matches(o.speaker+' '+o.text+' '+o.tags,words)&&(!sceneName||scenes[sceneName]?.test(o.tags+o.text)));
  const shown=found.slice(0,limit);
  const chips=q('Chips');chips.replaceChildren();
  const heroes=game.value==='wuwa'?[...new Set(station.map(r=>r.speaker))]:[];
  const choices=[...new Set([...bank().keys(),...heroes,...library().speakers])].filter(n=>matches(n,words)).slice(0,5);
  if(by)choices.unshift('');
  for(const speaker of choices){
   const chip=button(speaker||'全部',()=>{role.value=speaker;role.onchange()});
   chip.setAttribute('aria-pressed',String(speaker===by));chips.append(chip);
  }
  const n=found.length,voiced=found.filter(ready).length,previews=found.filter(row=>row.url).length;
  if(!task)note(n? n+' 句 · '+voiced+' 句带声可用'+(previews?' · '+previews+' 句仅原站试听':'')+(n>limit?' · 已显示 '+limit+' 句':''):
   words.length||sceneName?'未找到匹配项，请换关键词或清除场景筛选。':
   by&&allowQuery()?'这里还没有本地对白。可查在线台词。':'请选择角色，或导入获准的录音。');
  const prevTop=extend?list.scrollTop:0;
  list.replaceChildren(...shown.map(card));
  if(n>limit)list.append(button('再显示 '+Math.min(n-limit,20)+' 句',()=>{limit+=20;refresh(true)}));
  list.scrollTop=prevTop;
  const pair=q('Pair');
  pair.disabled=n<2||!!task;
  pair.onclick=()=>{
   if(task)return;
   const source=voiced>=2?found.filter(ready):found;
   const head=source[0];
   const sameWork=head.workId?source.filter(r=>r.workId===head.workId):[];
   const same=source.filter(r=>r.speaker===head.speaker);
   const {key,sceneKey}=context();
   selected=sameWork.length===2?sameWork:suggestPair(same.length>1?same:source,key,{sceneKey,previous:selected}).filter(Boolean);
   paint();revealList();
  };
  paint();
 }

 async function run(label,fn){
  stop();
  const job=task=new AbortController();
  box.setAttribute('aria-busy','true');
  const timer=setTimeout(()=>job.abort(),45000);
  paint();note(label);
  try{
   const result=await fn(job.signal);
   if(job!==task)return;
   job.signal.throwIfAborted();
   task=null;result?.();
  }catch(e){
   if(job===task)note(job.signal.aborted?'读取超时，重试或改用本地包。':e instanceof TypeError?'无法访问来源，请检查网络或导入本地包。':e.message,true);
  }finally{
   clearTimeout(timer);
   if(!task||task===job){task=null;box.removeAttribute('aria-busy');paint()}
  }
 }
 function lookup(){
  const by=current(),lib=library();
  if(!by){
   const words=terms(term.value);
   const match=words.length&&candidates().find(n=>matches(n,words));
   if(match){role.value=match;role.onchange()}
   else{role.focus();note('请选择角色。也可以输入角色名再查找。');return}
  }
  const speaker=current();
  if(!allowQuery())return;
  run('正在读取 '+speaker+' 的短句…',async signal=>{
   const rows=usable(await lib.load(speaker,signal));
   if(!rows.length)throw Error('暂未读到短句，可查看资料或导入自己的录音。');
   return ()=>{remote=rows;build();revealList()};
  });
 }
 function reset(){
  stop();selected=[];remote=[];term.value='';scene.value='';build();
 }
 function send(add){
  if(task||!selected.length)return;
  const group=selected.slice(),speaker=group[0].speaker;
  const rows=data.filter(o=>o.speaker===speaker);
  // Keep the exact reference used by the picker's two selectors even after
  // the user queried a second source or imported an indexed local file.
  const picked=group.map(o=>{
   const hit=rows.find(v=>rowId(v)===rowId(o));
   if(hit)return hit;
   rows.push(o);return o;
  });
  run('正在准备对白…',async signal=>{
   if(add)await append(group,signal);
   else await useLines(game.value,speaker,rows,picked,signal);
   return ()=>{selected=[];dialog.close()};
  });
 }
 game.onchange=()=>{viewRoles();reset()};
 role.onchange=reset;
 scene.onchange=()=>{limit=20;refresh()};
 term.oninput=()=>{limit=20;refresh()};
 term.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing){
   e.preventDefault();
   if(!current()&&term.value.trim())lookup();
   else refresh();
  }
 };
 query.onclick=lookup;
 q('Bind').onchange=e=>{
  const file=e.target.files[0],item=selected[0];
  e.target.value='';
  if(!file||!item||ready(item))return;
  run('正在校验录音…',async signal=>{
   const line=await bindRecording(game.value,item,file,signal);
   return ()=>{
    viewRoles(item.speaker);build();
    selected=[data.find(o=>o.file===line.file)].filter(Boolean);paint();
    note('已将这句字幕与本机录音配对，确认试听后可使用。');
   };
  });
 };
 file.onchange=()=>{
  const files=[...file.files];file.value='';
  if(!files.length)return;
  run('正在本机匹配录音…',async signal=>{
   const previous=current();
   const speaker=await importFiles(game.value,previous,files,remote,signal);
   return ()=>{
    if(previous!==speaker)remote=[];
    viewRoles(speaker);term.value='';scene.value='';selected=[];build();
   };
  });
 };
 q('Reverse').onclick=()=>{selected.reverse();paint()};
 apply.onclick=()=>send(false);
 more.onclick=()=>send(true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPlayback()});
 return {
  open(){
   const {id,name}=context();
   const choices={...games,...additions};
   game.replaceChildren();
   for(const [slug,lib] of Object.entries(choices)){
    if(['direct','remote','open'].includes(lib.kind))continue;
    game.add(new Option(lib.name,slug));
   }
   game.value=[...game.options].some(o=>o.value===id)?id:'wuwa';
   viewRoles(game.value===id?name:'');reset();
  },
  close(){stop();selected=[];remote=[];data=[];list.replaceChildren();picks.replaceChildren();q('Pair').onclick=null}
 };
}
