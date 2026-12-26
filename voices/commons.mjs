// Only explicitly CC0-tagged Mandarin pronunciation files. The recording and
// its description have separate hosts. Neither metadata nor user input is HTML.
const root='https://commons.wikimedia.org';
const permittedTitles=new Set(['Template:Cc-0','Template:Cc-zero']);
const spoken=/^File:LL-Q9192 \(cmn\)-(.{1,50}?)-([^/<>\\\u0000-\u001f]{1,48})\.wav$/iu;
function recording(entry,audioFile){
 const info=entry?.imageinfo?.[0],match=spoken.exec(entry?.title||'');
 if(!match||!entry.templates?.some(t=>permittedTitles.has(t.title)))return;
 const tags=String(info?.extmetadata?.Categories?.value||'').split('|');
 if(!tags.includes('Lingua Libre pronunciation-cmn')||!tags.includes('CC-Zero'))return;
 const text=match[2].trim(),duration=info.duration;
 if(!text||/歌唱|唱歌|歌谣|儿歌|背景音乐|伴奏|旋律|歌词|♪|♫/i.test(text))return;
 if(!Number.isFinite(duration)||duration<.15||duration>8||info.size>2048*1024||info.mime!=='audio/wav')return;
 let audio;
 try{audio=new URL(info.url)}catch{return}
 if(audio.origin!=='https://upload.wikimedia.org'||audio.username||audio.password||
   !/^\/wikipedia\/commons\/[a-f0-9]\/[a-f0-9]{2}\/LL-Q9192_[^/]+\.wav$/i.test(audio.pathname))return;
 audio.search='';audio.hash='';
 const url=root+'/wiki/'+encodeURIComponent(entry.title.replaceAll(' ','_'));
 let cached;
 return {text,file:entry.title.slice(5),tags:'普通话',local:true,duration,
  credit:{title:text,author:match[1],source:'Lingua Libre · Wikimedia Commons',license:'CC0-1.0',url},
  async get(signal){
   signal.throwIfAborted();
   if(cached)return cached;
   const blob=await audioFile(audio.href,signal);
   if(blob.size!==info.size)throw Error('录音已发生变化，请重新搜索。');
   cached=blob;return cached;
  }};
}
async function query(word,signal,json,audioFile){
 if(!/^[\p{Script=Han}]{1,16}$/u.test(word))throw Error('请用 1 到 16 个汉字搜索，例如「欢迎」。');
 const params=new URLSearchParams({origin:'*',format:'json',formatversion:2,action:'query',
   prop:'imageinfo|templates',tltemplates:[...permittedTitles].join('|'),tllimit:50,
   iiprop:'url|mime|size|extmetadata',iiextmetadatafilter:'Categories',generator:'search',gsrnamespace:6,gsrlimit:18,
   gsrsearch:'filetype:audio intitle:'+word+' incategory:CC-Zero incategory:"Lingua Libre pronunciation-cmn"'});
 const data=await json(root+'/w/api.php?'+params,512*1024,signal);
 if(data?.error)throw Error('来源暂时无法查询，可选择开放普通话。');
 return (data?.query?.pages||[]).map(o=>recording(o,audioFile)).filter(Boolean)
  .sort((a,b)=>(a.text!==word)-(b.text!==word)||a.text.length-b.text.length).slice(0,12);
}

export function mountSpokenSearch({dialog,add,games,json,audioFile,pause,search:hooks,accepts,additions}){
 const q=k=>dialog.querySelector(k),input=q('#talkTerm'),status=q('#talkNote'),list=q('#talkResults'),slots=q('#talkSelection');
 let request,playback,selected=[],characters,view=0;
 function stop(){
  request?.abort();request=null;
  q('#talkGo').disabled=false;
  q('#talkAppend').disabled=!selected.length;
  if(!playback)return;
  const old=playback;playback=null;old.controller.abort();clearTimeout(old.timer);
  if(old.audio){old.audio.pause();old.audio.removeAttribute('src');old.audio.load()}
  if(old.url)URL.revokeObjectURL(old.url);
  old.button.textContent='试听';old.button.setAttribute('aria-pressed','false');
 }
 const message=s=>status.textContent=s;
 const action=(label,run)=>{
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=run;return b;
 };
 async function listen(row,button){
  const same=playback?.button===button;
  stop();if(same)return;
  pause();
  const item=playback={controller:new AbortController(),button};
  item.timer=setTimeout(()=>item.controller.abort(),14000);
  button.textContent='载入';button.setAttribute('aria-pressed','true');
  const failed=()=>{if(item===playback){stop();message('无法试听。请重试，或切换到开放普通话。')}};
  try{
   const voice=await row.get(item.controller.signal);
   if(playback!==item)return;
   clearTimeout(item.timer);
   item.url=URL.createObjectURL(voice);
   item.audio=new Audio(item.url);
   item.audio.onended=()=>{if(item===playback)stop()};
   item.audio.onerror=failed;
   button.textContent='停止';await item.audio.play();
  }catch{failed()}
 }
 function paint(){
  const buttons=[...list.querySelectorAll('[data-add]')];
  for(const b of buttons){
   const i=selected.findIndex(r=>r.file===b.dataset.add);
   b.textContent=i>=0?'已选 '+(i+1):'加入';
   b.disabled=i<0&&selected.length>=2;
   b.setAttribute('aria-pressed',String(i>=0));
  }
  slots.replaceChildren();
  selected.forEach((o,i)=>{
   const remove=action((i+1)+' · '+o.text+' ×',()=>{selected.splice(i,1);paint()});
   remove.title='移除第'+(i+1)+'句';slots.append(remove);
  });
  const rev=q('#talkReverse'),apply=q('#talkApply');
  if(selected.length<2){
   const empty=document.createElement('span');empty.textContent=selected.length?'可以继续搜索第二句':'选择一到两句，换关键词会保留已选项';slots.append(empty);
  }
  rev.hidden=selected.length<2;apply.disabled=!selected.length;
  q('#talkAppend').hidden=!hooks.append;
  q('#talkAppend').disabled=!selected.length;
  apply.textContent=selected.length===2?'用这两句':'使用录音';
 }
 function rowView(row){
  const el=document.createElement('div'),words=document.createElement('div'),text=document.createElement('b'),ref=document.createElement('a');
  text.textContent=row.text+(row.translation?'  '+row.translation:'');ref.href=row.credit.url;ref.rel='noreferrer';ref.target='_blank';
  ref.textContent=row.credit.author+(row.duration?' · '+row.duration.toFixed(1)+' 秒':'')+' · 来源 ↗';
  words.append(text,ref);
  const play=action('试听',()=>listen(row,play));
  play.setAttribute('aria-label','试听 '+row.text);play.setAttribute('aria-pressed','false');
  const pick=action('加入',()=>{
   const i=selected.findIndex(r=>r.file===row.file);
   if(i>=0)selected.splice(i,1);else if(selected.length<2)selected.push(row);
   paint();
  });
  pick.dataset.add=row.file;pick.setAttribute('aria-label','选择 '+row.text);
  el.append(words,play,pick);return el;
 }
 async function search(ja=false){
  stop();list.replaceChildren();
  const word=input.value.trim(),job=request=new AbortController(),timer=setTimeout(()=>job.abort(),18000);
  message(ja?'正在核对日语原句与录音许可…':'在维基共享资源查找…');q('#talkGo').disabled=true;
  try{
   const rows=ja?await (await import('./japanese.mjs')).japanese(job.signal,json,audioFile):await query(word,job.signal,json,audioFile);
   if(job!==request)return;
   message(ja?'可用 '+rows.length+' 句 · 点击来源查看署名':rows.length?'找到 '+rows.length+' 条公开普通话录音 · CC0':'未找到可用录音。试试「你好」「欢迎」或更短的关键词。');
   list.replaceChildren(...rows.map(rowView));paint();
  }catch(e){
   if(job===request)message(job.signal.aborted?'查询超时，请稍后重试。':e instanceof TypeError?'暂时无法连接录音站点，可切换至开放普通话。':e.message);
  }finally{
   clearTimeout(timer);if(job===request){request=null;q('#talkGo').disabled=false}
  }
 }
 q('#talkGo').onclick=()=>search();
 const languages=[...dialog.querySelectorAll('#talkLanguage button')];
 async function source(i){
  const seq=++view;
  stop();characters?.close();list.replaceChildren();
  languages.forEach((button,j)=>button.setAttribute('aria-pressed',String(j===i)));
  q('#talkHuman').hidden=!i;q('#animeSearch').hidden=!!i;
  q('#talkChinese').hidden=i!==1;q('#talkJapanese').hidden=i!==2;
  if(!i){
   const box=q('#animeSearch');
   try{
    if(!characters){
     box.textContent='正在打开角色目录…';
     const {mountDiscovery}=await import('./discovery.mjs?v=anime1');
     if(view!==seq)return;
     characters=mountDiscovery({box,dialog,games,additions,accepts,pause,...hooks});
    }
    await characters.open();
   }catch{if(seq===view)box.textContent='无法打开角色目录，请关闭后重试。'}
  }else if(i===2)search(true);
  else{message('试试上面的词，点击试听后再选。');input.focus({preventScroll:true})}
 }
 languages.forEach((b,i)=>b.onclick=()=>source(i));
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();search()}};
 for(const term of ['你好','欢迎','谢谢','出发','今天','开心']){
  q('#talkPrompts').append(action(term,()=>{input.value=term;search()}));
 }
 q('#talkReverse').onclick=()=>{selected.reverse();paint()};
 q('#talkAppend').onclick=async()=>{
  if(!selected.length||!hooks.append)return;
  stop();
  const job=request=new AbortController(),timer=setTimeout(()=>job.abort(),22000);
  q('#talkAppend').disabled=true;
  message('正在准备追加录音…');
  try{
   await hooks.append(selected.slice(),job.signal);
   if(job===request){selected=[];paint();dialog.close()}
  }catch(e){if(job===request)message(job.signal.aborted?'读取超时，请重试。':e.message)}
  finally{clearTimeout(timer);if(job===request){request=null;paint()}}
 };
 q('#talkApply').onclick=()=>{
  if(!selected.length)return;
  if(Object.keys(games).length>=24){message('请先移除暂时不用的库。');return}
  const rows=selected.slice();stop();
  add({name:'旁白 · '+rows.map(o=>o.text).join(' / ').slice(0,16),kind:'direct',source:rows[0].credit.url,speakers:['旁白'],load:()=>rows});
  selected=[];paint();
 };
 const tabs=[...dialog.querySelectorAll('#voicesMode button')];
 function mode(i){
  ++view;stop();characters?.close();
  q('.lib-body').hidden=!!i;
  q('.talk-panel').hidden=!i;
  tabs.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
  dialog.scrollTop=0;
  if(i)source(0);
 }
 tabs.forEach((b,i)=>b.onclick=()=>mode(i));
 dialog.addEventListener('close',()=>mode(0));
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playback)stop()});
 paint();
}
