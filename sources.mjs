import {works} from './reels/catalog.mjs?v=anime1';
import {savedPoster} from './reels/saved-posters.mjs?v=anime2';
import {guides} from './art/guides/links.mjs?v=anime1';
import {presets} from './styles.mjs?v=anime1';

// Full-size files enter the existing local file workflow. Nothing from the
// active project (including file names or image features) is sent to a provider.
const $el=(tag,cls='',text='')=>{
  const el=document.createElement(tag); el.className=cls; el.textContent=text; return el;
};
const met='https://collectionapi.metmuseum.org/public/collection/';
const ov='https://api.openverse.org/v1/images/';
const sourcePage=id=>'https://www.metmuseum.org/art/collection/search/'+id;
const covers=works.map(work=>({
  id:'film-'+work.id,work,thumb:'./reels/'+work.id+'-thumb.jpg',full:'./reels/'+work.id+'.jpg',
  credit:{title:work.title,author:'《鸣潮》',source:'潮绘 · 公开成片封面',
    url:'https://github.com/2608382527/Codex-WuWa-Splash',license:'成片展示，原画与角色权利归原权利方'}
}));
export async function localCoverCredit(file){
  const id=await savedPoster(file);
  return id?covers.find(c=>c.work.id===id)?.credit:null;
}
const normalize=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\s·：:！!？?。~，,、]/g,'');
const terms=new Map([...covers,...guides].map(item=>{
  const {work:w,credit:c,series}=item;
  const alias=series==='崩坏：星穹铁道'?'崩铁 星铁 HSR Honkai Star Rail':series==='原神'?'Genshin':series==='绝区零'?'ZZZ':
    w||series==='鸣潮'?'鸣潮 Wuthering Waves WuWa':'动漫 动画';
  const words=w?[w.title,w.speaker,w.label,w.group,w.note,presets[w.style]?.name,w.style,...w.lines.map(x=>x.text),
    w.group==='月历'?Number(w.id.slice(3))+'月':'']:[series,item.kind,c.title,c.source,item.terms];
  return [item.id,[alias,...words].map(normalize)];
}));
function match(item,query){
  const words=terms.get(item.id);
  return query.trim().split(/\s+/).every(term=>{
    const needle=normalize(term);
    if(item.work&&/^([一二三四五六七八九十]+|\d+)月$/.test(needle))return words.includes(needle);
    return words.some(w=>w.includes(needle));
  });
}
const builtin=[
  [45434,'wave','神奈川冲浪里',3859,2594],
  [54868,'fuji','甲州三坂水面',3834,2516],
  [56217,'minobu','身延川里不二',1948,1340]
].map(([id,file,title,width,height])=>({
  id:'local-'+id,full:'./art/open/'+file+'.jpg',thumb:'./art/open/'+file+'-thumb.jpg',width,height,
  credit:{title,author:'葛饰北斋',license:'CC0 1.0',source:'大都会艺术博物馆',url:sourcePage(id)}
}));
const topics={
  '樱花':'cherry blossom','星空':'night sky','富士山':'Mount Fuji','雪山':'snowy mountains',
  '秋叶':'autumn leaves','海浪':'ocean waves','蝴蝶':'butterfly','花朵':'flower',
  '葛饰北斋':'Hokusai','歌川广重':'Hiroshige','浮世绘':'ukiyo-e','山水':'landscape',
  '水墨':'ink landscape','雪景':'snow landscape','月夜':'moonlight landscape',
  '日落':'sunset','风景':'landscape','森林':'forest','花':'flower','云':'clouds','海':'sea',
  '天空':'sky','海边':'seascape','红叶':'maple leaves','竹':'bamboo','鸟':'bird','月亮':'moon'
};
const hosts=['upload.wikimedia.org','thumb.wikimedia.org','live.staticflickr.com'];
const links=['www.flickr.com','flickr.com','commons.wikimedia.org'];
const directHosts=[...hosts,'images2.metmuseum.org','raw.githubusercontent.com'];
const privatePart=/(?:github_pat_|gh[pousr]_|(?:access[_-]?)?token[=:/]|x-amz-|authorization[ =:]|bearer\s)/i;
const adult=/\b(?:sex|sexual|porn\w*|erotica?|naked|nud(?:e|es|ity)|topless|genitals?|nsfw|fetish|hentai|pin.?up|gore|penis|vagina|breasts?|explicit|death|corpse)\b|裸|色情|情色|性爱|血腥|裸体|成人向|性交|露出|性器官|ヌード/iu;
const clean=(s,n=150)=>String(s||'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,n);
function allowed(value,domains) {
  try{
    const u=new URL(value);
    if (u.protocol==='https:' && !u.port && !u.username && !u.password && domains.includes(u.hostname)) return u.href;
  }catch{}
}
function directImage(value){
  const text=value.trim().replace(/^https:\/\/github\.com\/([\w-]+)\/([\w.-]+)\/blob\//,'https://raw.githubusercontent.com/$1/$2/');
  if(!text)return;
  const href=allowed(text,directHosts);
  let path;
  try{path=decodeURIComponent(new URL(href).pathname);}catch{return;}
  // Accept only public, uncredentialed, unparameterized file links. Reject
  // encoded separators as well as nested escapes and private-token patterns.
  if(text.length>1536||!/^https:\/\/[a-z0-9.-]+\//i.test(text)||/[\s?#\\]|%2f/i.test(text)||
     /[?#\\%\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(path)||privatePart.test(path))return;
  const host=new URL(href).hostname;
  if(host==='raw.githubusercontent.com'&&!/^\/[\w-]+\/[\w.-]+\/[^/]+\/.+/.test(path))return;
  const m=path.match(/\/([^/]+)\.(jpe?g|png|webp)$/i);
  if(!m)return;
  return {id:'direct',full:href,type:'image/'+m[2].toLowerCase().replace(/^jpg$/,'jpeg'),
    credit:{title:clean(m[1],68),author:'作者未标注',url:href,source:host,license:'请核对原授权'}};
}
async function verifyRaster(blob,expected){
  const bytes=String.fromCharCode(...new Uint8Array(await blob.slice(0,12).arrayBuffer()));
  const type=bytes.startsWith('\x89PNG\r\n\x1a\n')?'image/png':
    bytes.startsWith('\xff\xd8\xff')?'image/jpeg':
    bytes.startsWith('RIFF')&&bytes.startsWith('WEBP',8)?'image/webp':'';
  if(!type||blob.type!==type||type!==expected)throw Error('图片内容与声明格式不符，请检查原图。');
}
function commonsThumb(full) {
  const u=new URL(full);
  if(!u.hostname.endsWith('.wikimedia.org') || !/^\/wikipedia\/commons\/[\da-f]\/[\da-f]{2}\/[^/]+\.(?:jpe?g|png|webp)$/i.test(u.pathname)) return;
  return 'https://thumb.wikimedia.org'+u.pathname.replace('/commons/','/commons/thumb/')+'/500px-'+u.pathname.split('/').pop();
}
function fromOpen(r){
  const full=allowed(r.url,hosts),url=allowed(r.foreign_landing_url,links);
  if(!full||!url||!['cc0','pdm'].includes(r.license)||r.mature!==false||!/^[0-9a-f-]{36}$/i.test(r.id))return;
  const title=clean(r.title)||'无题', author=clean(r.creator,80)||'作者未标注';
  if(adult.test([title,author,full,...(r.tags||[]).map(t=>t.name)].join(' ')))return;
  if(r.width*r.height>64000000 || r.filesize>50*1024*1024)return;
  return {
    id:'ov-'+r.id, full, thumb:commonsThumb(full)||ov+r.id+'/thumb/',
    width:Number(r.width)||0,height:Number(r.height)||0,
    credit:{title,author,url,license:r.license.toUpperCase()+' 1.0',
      source:'Openverse · '+(new URL(url).hostname==='commons.wikimedia.org'?'维基共享资源':'Flickr')}
  };
}
function fromMet(r){
  // The old URL redirects without a CORS header. Use the Met's current host.
  const image=url=>allowed(url,['images.metmuseum.org','images2.metmuseum.org'])
    ?.replace('https://images.metmuseum.org/','https://images2.metmuseum.org/');
  const full=image(r.primaryImage),thumb=image(r.primaryImageSmall);
  if(r.isPublicDomain!==true||!full||!thumb||!Number.isSafeInteger(r.objectID))return;
  const title=clean(r.title)||'无题',author=clean(r.artistDisplayName,80)||clean(r.culture)||'作者未标注';
  if(adult.test([title,author,r.objectName,...(r.tags||[]).map(t=>t.term)].join(' ')))return;
  return {id:'met-'+r.objectID,full,thumb,credit:{title,author,source:'大都会艺术博物馆',url:sourcePage(r.objectID),license:'CC0 1.0'}};
}
const favoriteKey='tide.open-art.v1';
function validFavorite(card){
  // Treat persisted URLs just like new network data.
  const local=[...builtin,...covers,...guides].find(item=>item.id===card?.id);
  if(local)return local;
  const c=card?.credit;
  if(!c||!['CC0 1.0','PDM 1.0'].includes(c.license)||adult.test(c.title))return;
  if(/^met-\d+$/.test(card.id)){
    if(c.url!==sourcePage(card.id.slice(4))||![card.full,card.thumb].every(u=>allowed(u,['images2.metmuseum.org'])))return;
  }else if(/^ov-[0-9a-f-]{36}$/i.test(card.id)){
    if(!allowed(c.url,links)||!allowed(card.full,hosts)||card.thumb!==(commonsThumb(card.full)||ov+card.id.slice(3)+'/thumb/'))return;
  }else return;
  // Do not let a hand-edited storage object masquerade as an in-app reel.
  return {id:card.id,full:card.full,thumb:card.thumb,width:+card.width,height:+card.height,credit:c};
}
function favorites(){
  try{return JSON.parse(localStorage.getItem(favoriteKey)||'[]').slice(0,60).map(validFavorite).filter(Boolean);}
  catch{return [];}
}

// Abort stale results on a new search. Limit bytes even when Content-Length is
// absent so an oversized remote image cannot exhaust the editor's memory.
async function request(url,signal,kind='json',expected=''){
  const remote=url.startsWith('https://');
  const controller=new AbortController();
  const stop=()=>controller.abort();
  signal.throwIfAborted();
  signal.addEventListener('abort',stop,{once:true});
  const timeout=setTimeout(stop,kind==='full'?25000:11000);
  try{
    const response=await fetch(url,{signal:controller.signal,referrerPolicy:'no-referrer',
      credentials:'omit',mode:remote?'cors':'same-origin',redirect:'error'});
    if(response.status===429)throw Error('图库暂时限流，请稍后重试或切换来源。');
    if(!response.ok)throw Error('暂时无法读取这项资源，请稍后重试。');
    const type=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()||'';
    const json=kind==='json';
    if(expected&&type!==expected)throw Error('直链的文件类型与图片扩展名不符。');
    if(json?type!=='application/json':!/^image\/(?:png|jpeg|webp|avif|gif)$/.test(type))
      throw Error('来源没有返回可用的图片或目录。');
    const max=(kind==='full'?50:3)*1024*1024;
    const sizeError=()=>{throw Error('文件过大，请换一张图片。')};
    if(+response.headers.get('content-length')>max)sizeError();
    const stream=response.body.getReader(),chunks=[];
    let size=0;
    while(true){
      const {value,done}=await stream.read();if(done)break;
      size+=value.length;if(size>max)sizeError();
      chunks.push(value);
    }
    const blob=new Blob(chunks,{type});
    if(expected)await verifyRaster(blob,expected);
    return json?JSON.parse(await blob.text()):blob;
  }catch(e){
    if(signal.aborted)signal.throwIfAborted();
    if(controller.signal.aborted)throw Error('等待图库响应超时，请稍后重试。');
    if(e instanceof TypeError||e instanceof SyntaxError)throw Error('暂时无法连接图库，请检查网络或选择本地精选。');
    throw e;
  }finally{clearTimeout(timeout);signal.removeEventListener('abort',stop);controller.abort();}
}
async function pool(items,signal,fn){
  let next=0;
  const work=async()=>{while(!signal.aborted && next<items.length)await fn(items[next],next++)};
  await Promise.all(Array.from({length:Math.min(3,items.length)},work));
}
const pageSize=12;
async function search(provider,term,page,png,signal){
  const q=Object.hasOwn(topics,term)?topics[term]:term;
  if(provider==='met'){
    const params=new URLSearchParams({hasImages:true,q,offset:(page-1)*pageSize,limit:pageSize});
    const data=await request(met+'v1.1/search?'+params,signal);
    const found=[];let errors=0;
    const ids=(data.objectIDs||[]).filter(Number.isSafeInteger).slice(0,pageSize);
    await pool(ids,signal,async(id,i)=>{
      try{found[i]=fromMet(await request(met+'v1/objects/'+id,signal));}
      catch{errors++;}
    });
    if(errors&&errors===ids.length)throw Error('无法读取馆藏信息，请稍后重试。');
    return {items:found.filter(Boolean), more:page*pageSize<data.total};
  }
  const params=new URLSearchParams({q,page,page_size:pageSize,license:'cc0,pdm',mature:'false',source:'flickr,wikimedia'});
  if(png)params.set('extension','png');
  const data=await request(ov+'?'+params,signal);
  return {items:data.results.map(fromOpen).filter(Boolean),more:page<data.page_count};
}
const localFiles=new Map();
function localFile(item){
  if(!localFiles.has(item.id)){
    localFiles.set(item.id,request(item.full,new AbortController().signal,'full')
      .catch(e=>{localFiles.delete(item.id);throw e;}));
  }
  return localFiles.get(item.id);
}
const names={anime:'鸣潮作品',guides:'二次元站点',local:'浮世绘',open:'Openverse',met:'大都会',stars:'收藏',direct:'从链接导入'};
const prompts={met:['葛饰北斋','歌川广重','富士山','浮世绘','水墨','雪景'],open:['樱花','星空','山水','秋叶','蝴蝶','海浪']};
export function mountSources({onUse}){
  const box=$el('dialog');box.id='artLibrary';
  box.setAttribute('aria-labelledby','artLibTitle');
  box.innerHTML=`
    <div class="al-head">
      <h2 id="artLibTitle">灵感图库</h2>
      <div class="al-mode" role="group" aria-label="素材用途">
        <button data-use="base">底图</button><button data-use="layer">图层</button>
      </div>
      <button class="al-x" aria-label="关闭图库"><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg></button>
    </div>
    <div class="al-body">
      <div class="al-tabs" role="group" aria-label="选择图片来源"></div>
      <form class="al-search" role="search">
        <svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg>
        <input type="search" maxlength="64" aria-label="图库关键词" placeholder="搜索开放图片，例如樱花、星空、Mount Fuji">
        <button>搜索</button>
      </form>
      <div class="al-quick"><div class="al-chips"></div><label><input type="checkbox"> 仅 PNG</label></div>
      <div class="al-filters" hidden>
        <div class="al-categories" role="group" aria-label="分类筛选"></div>
        <select class="al-series" aria-label="筛选角色或作品"></select>
      </div>
      <form class="al-direct" autocomplete="off" hidden>
        <div class="al-address">
          <svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M10 14 14 10M9 7l3-3a5.7 5.7 0 1 1 8 8l-3 3M15 17l-3 3a5.7 5.7 0 1 1-8-8l3-3"/></svg>
          <input type="url" inputmode="url" spellcheck="false" autocomplete="off" maxlength="1536" aria-label="公开图片直链" placeholder="粘贴 HTTPS 图片直链" required>
          <button disabled>导入底图</button>
        </div>
        <label><input type="checkbox" required> 我有权使用该图片，同意浏览器直接访问图片来源。</label>
        <p class="al-info">支持 GitHub 公开图片文件页和 Raw 链接，也接受 upload.wikimedia.org、thumb.wikimedia.org、images2.metmuseum.org 和 live.staticflickr.com 的 JPG、PNG、WebP 直链。最大 50 MB。</p>
        <p class="al-info">点导入才会访问来源，不经代理。请勿粘贴密码、私有令牌或带参数的链接。项目会记录原始出处。</p>
      </form>
      <div class="al-status"><p role="status"></p><button class="al-again">刷新</button></div>
      <section class="al-screen" hidden aria-label="成片预览">
        <div class="al-nav">
          <button class="al-back">← 返回图库</button>
          <span class="al-order"></span>
          <button class="al-prev">上一支</button><button class="al-next">下一支</button>
        </div>
        <div class="al-player">
          <video controls playsinline preload="none"></video>
          <div class="al-about">
            <p class="al-film-label"></p><h3></h3>
            <p class="al-film-note"></p><div class="al-lines"></div>
            <button class="al-take"></button>
            <p class="al-info">导入成片截图时可能保留原字幕和进度条。原声仅用于成片预览。</p>
          </div>
        </div>
      </section>
      <div class="al-grid"></div>
      <div class="al-pages"><button>上一页</button><span></span><button>下一页</button></div>
      <div class="al-wall"><strong>找壁纸</strong>
        <button data-directory="静态壁纸">静态壁纸</button><button data-directory="动态壁纸">动态壁纸</button>
        <button data-directory="视频">角色视频</button>
        <span>前往原站查看作品，请自备获准图片后从本地导入。</span>
      </div>
      <div class="al-notes">
        <p class="al-info">搜索时会向 Openverse 或大都会发送关键词，预览和导入会请求来源站点。你的项目文件留在本机。收藏只记录图片链接与出处。</p>
        <p class="al-info"><a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a> 为公有领域贡献，<a href="https://creativecommons.org/publicdomain/mark/1.0/" target="_blank" rel="noopener noreferrer">PDM</a> 为公有领域标记。公开发布前请核对来源页。PNG 可能含背景。</p>
      </div>
    </div>`;
  document.body.append(box);
  const el=cls=>box.querySelector('.al-'+cls);
  const input=el('search').querySelector('input'),onlyPNG=el('quick').querySelector('input');
  const direct=el('direct'),address=direct.querySelector('input[type=url]'),hasRights=direct.querySelector('input[type=checkbox]');
  const submit=direct.querySelector('button');
  const grid=el('grid'),pages=el('pages'),tabs=el('tabs'),body=el('body');
  const series=el('series'),screen=el('screen'),video=screen.querySelector('video');
  let target='base',provider='anime',query='',page=1,items=[],saved=favorites();
  let category='',current=null,returnTo,scroll=0,buffering,clipURL,seekTo;
  let pending,importing,applying=false,urls=[];
  const status=(message,bad=false)=>{
    el('status').querySelector('p').textContent=message;el('status').classList.toggle('bad',bad);
  };
  function release(){
    closePlayer(false);
    pending?.abort();importing?.abort();
    urls.forEach(u=>URL.revokeObjectURL(u));urls=[];
  }
  function setTarget(t){
    target=t==='layer'?'layer':'base';
    submit.textContent=target==='layer'?'导入图层':'导入底图';
    for(const b of el('mode').children)b.setAttribute('aria-pressed',b.dataset.use===target);
    for(const b of grid.querySelectorAll('.al-apply'))b.textContent=target==='base'?'用作底图':'加入图层';
    for(const b of box.querySelectorAll('.al-take'))b.textContent=target==='base'?'封面作底图':'封面作图层';
  }
  async function choose(item){
    if(importing)return;
    const job=importing=new AbortController();
    body.inert=true;el('mode').inert=true;
    status('正在载入「'+item.credit.title+'」…');
    try{
      video.pause();
      const image=item.id.startsWith('local-')?await localFile(item):await request(item.full,job.signal,'full',item.type);
      job.signal.throwIfAborted();
      const filename=item.credit.title.replace(/[<>:"/\\|?*]/g,' ').slice(0,68)+'.'+image.type.slice(6).replace('jpeg','jpg');
      applying=true;
      await onUse(new File([image],filename,{type:image.type}),{...item.credit},target);
      box.close();
    }catch(e){
      if(!job.signal.aborted){
        status((e.message||'图片暂时不可用。')+(item.work?' 请检查网络后重试。':item.id==='direct'?' 请检查直链与跨域访问权限，或从本地导入。':' 可打开卡片下方的来源页，保存后手动导入。'),true);
        body.scrollTop=0;
      }
    }finally{
      body.inert=false;el('mode').inert=false;importing=null;applying=false;
    }
  }
  function paintSaved(){
    tabs.querySelector('[data-key=stars]').textContent='收藏'+(saved.length?' '+saved.length:'');
  }
  function releaseClip(){
    buffering?.abort();buffering=null;
    if(clipURL)URL.revokeObjectURL(clipURL);
    clipURL=null;seekTo=null;
    video.onloadedmetadata=video.onerror=video.ontimeupdate=null;
  }
  function closePlayer(back=true){
    if(!current)return;
    current=null;
    releaseClip();video.pause();video.removeAttribute('src');video.removeAttribute('poster');video.load();
    screen.hidden=true;body.classList.remove('al-playing');
    if(back){
      body.scrollTop=scroll;
      returnTo?.focus({preventScroll:true});
      returnTo?.scrollIntoView({block:'nearest'});
    }
    returnTo=null;
    if(el('status').classList.contains('bad'))status('可尝试其他作品。点封面播放原声。');
  }
  async function seekLine(time){
    seekTo=time;
    if(buffering||!video.readyState)return;
    if(clipURL||video.seekable.length&&video.seekable.end(video.seekable.length-1)>=time){
      video.currentTime=time;seekTo=null;video.play().catch(()=>{});return;
    }
    // A basic static server may omit byte ranges even on a fully buffered
    // video. Only request a seekable copy if the viewer clicks a line there.
    const task=buffering=new AbortController();
    try {
      const res=await fetch(video.currentSrc,{signal:task.signal,mode:'same-origin',redirect:'error'});
      if(!res.ok||!res.headers.get('content-type')?.startsWith('video/mp4'))throw Error();
      const clip=await res.blob();
      if(task.signal.aborted)return;
      clipURL=URL.createObjectURL(clip);
      video.src=clipURL;video.play().catch(()=>{});
    }catch{
      if(!task.signal.aborted)status('当前网络无法跳转，请从头播放。',true);
    }finally{if(buffering===task)buffering=null;}
  }
  function preview(item){
    if(!item||importing)return;
    releaseClip();
    if(el('status').classList.contains('bad'))status('');
    if(!current)scroll=body.scrollTop;
    current=item;
    const w=item.work,queue=items.filter(it=>it.work),at=queue.indexOf(item);
    returnTo=grid.querySelector('[data-reel-key="'+w.id+'"]');
    body.classList.add('al-playing');screen.hidden=false;body.scrollTop=0;
    el('order').textContent=(at+1)+' / '+queue.length;
    el('prev').disabled=el('next').disabled=queue.length<2;
    el('prev').onclick=()=>preview(queue[(at+queue.length-1)%queue.length]);
    el('next').onclick=()=>preview(queue[(at+1)%queue.length]);
    el('film-label').textContent=w.label+(w.speaker===w.label?'':' · '+w.speaker)+' · '+w.duration.toFixed(1)+' 秒';
    screen.querySelector('h3').textContent=w.title;
    el('film-note').textContent=presets[w.style]?.name+' · 从'+w.note+'起笔';
    el('lines').replaceChildren(...w.lines.map(line=>{
      const b=$el('button');
      b.append($el('span','',line.start.toFixed(2)+'s'),$el('span','',line.text));
      b.title='跳到这句原声';
      b.onclick=()=>seekLine(line.start);
      return b;
    }));
    el('take').onclick=()=>choose(item);
    const failed=()=>{if(current===item)status('成片暂时无法播放，请检查网络。仍可返回图库或尝试导入封面。',true)};
    video.onerror=failed;
    video.onloadedmetadata=()=>{if(seekTo!=null)seekLine(seekTo)};
    video.ontimeupdate=()=>{
      let i=w.lines.findLastIndex(l=>l.start<=video.currentTime);
      if(i!==-1&&video.currentTime>w.lines[i].start+w.lines[i].seconds)i=-1;
      [...el('lines').children].forEach((b,j)=>b.classList.toggle('is-on',i===j));
    };
    video.poster=item.full;video.src='./reels/'+w.id+'.mp4';
    video.setAttribute('aria-label',w.title+' · 成片原声');
    video.play().catch(e=>{if(e.name!=='AbortError'&&e.name!=='NotAllowedError')failed()});
    el('back').focus({preventScroll:true});
  }
  el('back').onclick=()=>closePlayer();
  function bookmark(item){
    const save=$el('button','al-save');
    function reflect(){
      const yes=saved.some(it=>it.id===item.id);
      save.textContent=yes?'★':'☆';save.setAttribute('aria-pressed',yes);
      save.title=(yes?'取消收藏':'收藏')+'「'+item.credit.title+'」';save.setAttribute('aria-label',save.title);
    }
    reflect();
    save.onclick=()=>{
      const exists=saved.some(row=>row.id===item.id);
      if(!exists&&saved.length>=60){status('收藏已满 60 项，请先取消部分收藏。',true);return;}
      saved=exists?saved.filter(it=>it.id!==item.id):[item,...saved];
      reflect();paintSaved();
      if(provider==='stars')load('stars','',Math.max(1,Math.min(page,Math.ceil(saved.length/pageSize))));
      try{localStorage.setItem(favoriteKey,JSON.stringify(saved.map(a=>a.work||a.kind?{id:a.id}:a)));}
      catch{status('浏览器存储不可用，收藏仅在本次打开期间保留。',true);}
    };
    return save;
  }
  function reelCard(item){
    const w=item.work,card=$el('article','al-item al-work'),play=$el('button','al-preview');
    const img=$el('img');img.src=item.thumb;img.alt='';img.decoding='async';img.loading='lazy';
    play.dataset.reelKey=w.id;play.setAttribute('aria-label','播放「'+w.title+'」原声成片');
    play.append(img,$el('span','al-play','▶  '+w.duration.toFixed(1)+'s'),$el('span','al-tag',w.label));
    play.onclick=()=>preview(item);
    const row=$el('div','al-caption'),title=$el('button','al-title');
    title.title=w.title;title.append($el('strong','',w.title),$el('small','',w.speaker+' · '+presets[w.style]?.name));
    title.onclick=play.onclick;
    const take=$el('button','al-take',target==='base'?'封面作底图':'封面作图层');
    take.onclick=()=>choose(item);
    row.append(title,take);card.append(play,bookmark(item),row);grid.append(card);
    return async()=>{};
  }
  function guideCard(item){
    const card=$el('article','al-item al-guide'),link=$el('a','al-visit');
    const c=item.credit,img=$el('img');img.src='./art/'+item.icon+'.svg';img.alt='';img.loading='lazy';
    link.href=c.url;link.target='_blank';link.rel='noopener noreferrer';link.title=item.series+' · '+c.title+' · '+c.source;
    const details=$el('div','al-link-info');details.append($el('small','',item.series),$el('strong','',c.title));
    const end=$el('div','al-link-row');
    end.append($el('span','',item.kind+' · '+c.source),$el('b','','去原站 ↗'));
    link.append(img,details,end);card.append(link,bookmark(item));grid.append(card);
    return async()=>{};
  }
  function createCard(item){
    if(item.work)return reelCard(item);
    if(item.kind)return guideCard(item);
    const {credit:c}=item;
    const card=$el('article','al-item'),use=$el('button','al-use'),img=$el('img');
    img.alt='';img.decoding='async';
    const miss=()=>{img.replaceWith($el('small','al-miss','预览不可用 · 可尝试导入原图'));};
    img.onerror=miss;
    const name=$el('strong','',c.title);
    const link=$el('a','',c.source+' ↗');
    link.href=c.url;link.target='_blank';link.rel='noopener noreferrer';
    const source=$el('div','al-credit');
    source.append(link,$el('span','',c.license));
    const meta=[c.author,item.width&&item.height?item.width+' × '+item.height:''].filter(Boolean).join(' · ');
    use.title=c.title+' · '+meta;
    use.append(img,$el('span','al-apply',target==='base'?'用作底图':'加入图层'),name,$el('small','',meta));
    use.onclick=()=>choose(item);
    card.append(use,bookmark(item),source);grid.append(card);
    return async signal=>{
      if(item.id.startsWith('local-')){img.src=item.thumb;return;}
      try{
        const data=await request(item.thumb,signal,'thumb');
        signal.throwIfAborted();
        const url=URL.createObjectURL(data);urls.push(url);img.src=url;
      }catch{if(!signal.aborted)miss();}
    };
  }
  const isCatalogue=()=>provider==='anime'||provider==='guides';
  function filterCatalogue(){
    const local=provider==='anime',all=local?covers:guides;
    const group=item=>local?item.work.group:item.kind;
    const who=item=>local?item.work.speaker:item.series;
    query=clean(input.value,64);
    const matches=all.filter(item=>match(item,query)&&(!series.value||series.value===who(item)));
    items=matches.filter(item=>!category||category===group(item));
    if(category==='月历')items.sort((a,b)=>a.work.id.localeCompare(b.work.id));
    for(const b of el('categories').children){
      const key=b.dataset.category;
      b.setAttribute('aria-pressed',key===category);
      b.textContent=(key||'全部')+' '+(key?matches.filter(item=>group(item)===key).length:matches.length);
    }
    grid.replaceChildren();
    const other=local?guides:covers;
    const extra=query?other.filter(item=>match(item,query)).length:0;
    if(extra){
      const elsewhere=$el('button','al-reset al-cross','在「'+(local?names.guides:names.anime)+'」查看 '+extra+' 项相关作品 →');
      elsewhere.onclick=()=>load(local?'guides':'anime',query);
      grid.append(elsewhere);
    }
    for(const item of items)createCard(item);
    if(!items.length){
      const reset=$el('button','al-reset','清空筛选');
      reset.onclick=()=>load(provider);
      grid.append(reset);
      status('没有符合条件的作品，试试其他角色或分类。');
    }else{
      status(local?'点封面播放原声。导入成片截图时可能保留原字幕和进度条。':
        '点击后打开原站，图标仅示意风格。各站授权不同，请先核对用途。');
    }
  }
  series.onchange=filterCatalogue;
  input.oninput=()=>{if(isCatalogue())filterCatalogue()};
  for(const b of el('wall').children)if(b.dataset.directory)b.onclick=()=>load('guides','',1,b.dataset.directory);
  async function load(next,term='',n=1,featured=-1){
    if(importing)return;
    release();const ctrl=pending=new AbortController(),signal=ctrl.signal;
    const pastedLink=/https?:|www\.|:\/\//i.test(term)||privatePart.test(term);
    const pasted=pastedLink&&directImage(term)?term:'';
    if(pastedLink){next='direct';term='';}
    provider=next;query=clean(term,64);page=n;
    const local=next==='local',stars=next==='stars',art=next==='met',byLink=next==='direct';
    const catalogue=isCatalogue(),anime=next==='anime',directory=next==='guides';
    input.value=query;
    body.scrollTop=0;grid.replaceChildren();pages.hidden=true;
    for(const b of tabs.children)b.setAttribute('aria-pressed',b.dataset.key===provider);
    el('again').hidden=local||stars||byLink||catalogue;
    el('filters').hidden=!catalogue;
    el('mode').hidden=directory;
    el('wall').hidden=directory;
    grid.dataset.view=next;
    el('quick').querySelector('label').hidden=art||stars;
    el('search').hidden=stars||byLink;el('quick').hidden=stars||byLink||catalogue;
    direct.hidden=!byLink;el('notes').hidden=byLink||catalogue;direct.reset();submit.disabled=true;
    el('search').querySelector('button').textContent=catalogue?'筛选':'搜索';
    if(catalogue){
      input.placeholder=anime?'搜角色、月份、台词或落笔细节，如「纸鹤」':'搜作品、角色或站点，如「流萤」「芙莉莲」';
      const keys=anime?['月历','达妮娅','特别篇']:['角色','静态壁纸','动态壁纸','视频','画集'];
      category=keys.includes(featured)?featured:'';
      el('categories').replaceChildren(...['',...keys].map(key=>{
        const b=$el('button');b.dataset.category=key;
        b.onclick=()=>{category=key;filterCatalogue()};
        return b;
      }));
      const people=anime?works.map(w=>w.speaker):guides.map(g=>g.series);
      series.replaceChildren(new Option(anime?'全部角色':'全部作品',''),...[...new Set(people)].map(w=>new Option(w,w)));
      filterCatalogue();
      if(anime&&typeof featured==='string'){
        const b=[...grid.querySelectorAll('.al-preview')].find(b=>b.dataset.reelKey===featured);
        if(b){
          b.setAttribute('aria-current','true');b.focus({preventScroll:true});
          b.closest('.al-work').scrollIntoView({block:'nearest'});
        }
      }
      return;
    }
    if(byLink){
      address.value=pasted;
      status(pasted?'确认有权使用后即可导入。':pastedLink?'请将公开的图片链接粘贴到此处。':'接受图片直链与 GitHub 公开文件页，不支持短链或跳转链接。');
      address.focus({preventScroll:true});return;
    }
    input.placeholder=art?'搜索公版馆藏，例如葛饰北斋、Monet':'搜索开放图片，例如樱花、星空、Mount Fuji';
    el('chips').replaceChildren(...prompts[art?'met':'open'].map(tag=>{
      const button=$el('button','',tag);
      button.setAttribute('aria-pressed',query===tag);
      button.onclick=()=>load(art?'met':'open',tag);return button;
    }));
    if(adult.test(query)){status('请换一个风景、植物或自然主题关键词。',true);return;}
    let more=false;
    if(local){
      items=builtin;
      status('葛饰北斋 · 富岳三十六景　｜　3 张随站收录');
      if(!navigator.connection?.saveData)for(const item of items)localFile(item).catch(()=>{});
    }else if(stars){
      items=saved.slice((page-1)*pageSize,page*pageSize);more=page*pageSize<saved.length;
      status(saved.length?'已收藏 '+saved.length+' 项。只在此浏览器记录来源，联网素材按需载入。':'点击卡片上的星标，就能在这里找到它。');
    }else{
      status('正在搜索 '+names[provider]+'…');
      try{
        const data=await search(provider,query,page,onlyPNG.checked,signal);
        signal.throwIfAborted();
        items=data.items;more=data.more;
        const translation=Object.hasOwn(topics,query)?' · '+topics[query]:'';
        status(items.length?'本页 '+items.length+' 张'+translation+' · 已筛选公版标记':
          more?'本页没有符合条件的图片，可以试试下一页。':'未找到可用图片，试试英文关键词或其他来源。');
      }catch(e){
        if(signal.aborted)return;
        status(e.message||'搜索暂时不可用，请切换来源。',true);return;
      }
    }
    pages.hidden=!more&&page===1;
    pages.firstElementChild.disabled=page===1;pages.lastElementChild.disabled=!more;
    pages.querySelector('span').textContent='第 '+page+' 页';
    const cards=items.map(createCard);
    if(local&&grid.children[featured]){
      const chosen=grid.children[featured].querySelector('.al-use');
      chosen.setAttribute('aria-current','true');
      chosen.focus({preventScroll:true});chosen.scrollIntoView({block:'nearest'});
    }
    await pool(cards,signal,fn=>fn(signal));
  }
  for(const [key,label] of Object.entries(names)){
    const b=$el('button','',label);b.dataset.key=key;
    if(key==='direct'){
      b.setAttribute('aria-label',label);
      b.innerHTML='<span class="al-compact">从</span>链接<span class="al-compact">导入</span>';
    }
    b.onclick=()=>{
      const value=isCatalogue()?'':input.value.trim();
      load(key,key==='open'?value||'樱花':key==='met'?value||'歌川广重':'');
    };
    tabs.append(b);
  }
  for(const b of el('mode').children)b.onclick=()=>setTarget(b.dataset.use);
  input.addEventListener('paste',e=>{
    const text=e.clipboardData?.getData('text/plain')?.trim();
    if(!text||!/^https?:\/\//i.test(text))return;
    e.preventDefault();load('direct',text);
  });
  direct.oninput=e=>{
    if(e.target===address)hasRights.checked=false;
    const item=directImage(address.value);
    submit.disabled=!item||!hasRights.checked;
    status(item?'将直接访问 '+item.credit.source:address.value?'请检查域名和图片后缀，移除参数或私有凭证。':'仅支持公开的 HTTPS 图片直链。',!!address.value&&!item);
  };
  direct.onsubmit=e=>{
    e.preventDefault();
    const item=directImage(address.value);
    if(item&&hasRights.checked&&provider==='direct')choose(item);
  };
  el('search').onsubmit=e=>{
    e.preventDefault();
    if(isCatalogue()){
      if(/^https?:\/\//i.test(input.value.trim()))load('direct',input.value.trim());
      else filterCatalogue();
      return;
    }
    const art=provider==='met';
    load(art?'met':'open',input.value.trim()||(art?'歌川广重':'樱花'));
  };
  onlyPNG.onchange=()=>load('open',input.value.trim()||(onlyPNG.checked?'蝴蝶':'樱花'));
  el('again').onclick=()=>load(provider,query,page);
  pages.firstElementChild.onclick=()=>load(provider,query,page-1);
  pages.lastElementChild.onclick=()=>load(provider,query,page+1);
  box.oncancel=e=>{
    if(applying)e.preventDefault();
    else if(current&&!importing){e.preventDefault();closePlayer()}
  };
  el('x').onclick=()=>{if(!applying)box.close();};
  box.onclose=()=>{release();grid.replaceChildren();direct.reset();};
  return {open(t='base',featuredIndex=-1){
    if(box.open)return;
    const section=Number.isInteger(featuredIndex)&&builtin[featuredIndex]?'local':
      ['stars','direct','guides','local'].includes(featuredIndex)?featuredIndex:'anime';
    setTarget(t);onlyPNG.checked=false;paintSaved();box.showModal();load(section,'',1,featuredIndex);
  }};
}
