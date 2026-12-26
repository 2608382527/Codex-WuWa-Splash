// Full-size files enter the existing local file workflow. Nothing from the
// active project (including file names or image features) is sent to a provider.
const $el=(tag,cls='',text='')=>{
  const el=document.createElement(tag); el.className=cls; el.textContent=text; return el;
};
const met='https://collectionapi.metmuseum.org/public/collection/';
const ov='https://api.openverse.org/v1/images/';
const sourcePage=id=>'https://www.metmuseum.org/art/collection/search/'+id;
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
  const local=builtin.find(item=>item.id===card?.id);
  if(local)return local;
  const c=card?.credit;
  if(!c||!['CC0 1.0','PDM 1.0'].includes(c.license)||adult.test(c.title))return;
  if(/^met-\d+$/.test(card.id)){
    if(c.url!==sourcePage(card.id.slice(4))||![card.full,card.thumb].every(u=>allowed(u,['images2.metmuseum.org'])))return;
  }else if(/^ov-[0-9a-f-]{36}$/i.test(card.id)){
    if(!allowed(c.url,links)||!allowed(card.full,hosts)||card.thumb!==(commonsThumb(card.full)||ov+card.id.slice(3)+'/thumb/'))return;
  }else return;
  return card;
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
const names={local:'本地精选',open:'Openverse',met:'大都会',stars:'收藏',direct:'从链接导入'};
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
      <div class="al-grid"></div>
      <div class="al-pages"><button>上一页</button><span></span><button>下一页</button></div>
      <div class="al-wall"><strong>找壁纸</strong>
        <a href="https://wiki.kurobbs.com/mc/item/1569116382934994944" target="_blank" rel="noopener noreferrer">鸣潮 · 库街区 ↗</a>
        <a href="https://www.miyoushe.com/sr/article/35532901" target="_blank" rel="noopener noreferrer">崩坏：星穹铁道 · 米游社 ↗</a>
        <span>仅跳转原站，请自备获准图片后从本地导入。</span>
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
  let target='base',provider='local',query='',page=1,items=[],saved=favorites();
  let pending,importing,applying=false,urls=[];
  const status=(message,bad=false)=>{
    el('status').querySelector('p').textContent=message;el('status').classList.toggle('bad',bad);
  };
  function release(){
    pending?.abort();importing?.abort();
    urls.forEach(u=>URL.revokeObjectURL(u));urls=[];
  }
  function setTarget(t){
    target=t==='layer'?'layer':'base';
    submit.textContent=target==='layer'?'导入图层':'导入底图';
    for(const b of el('mode').children)b.setAttribute('aria-pressed',b.dataset.use===target);
    for(const b of grid.querySelectorAll('.al-apply'))b.textContent=target==='base'?'用作底图':'加入图层';
  }
  async function choose(item){
    if(importing)return;
    const job=importing=new AbortController();
    body.inert=true;el('mode').inert=true;
    status('正在载入「'+item.credit.title+'」…');
    try{
      const image=item.id.startsWith('local-')?await localFile(item):await request(item.full,job.signal,'full',item.type);
      job.signal.throwIfAborted();
      const filename=item.credit.title.replace(/[<>:"/\\|?*]/g,' ').slice(0,68)+'.'+image.type.slice(6).replace('jpeg','jpg');
      applying=true;
      await onUse(new File([image],filename,{type:image.type}),{...item.credit},target);
      box.close();
    }catch(e){
      if(!job.signal.aborted){
        status((e.message||'图片暂时不可用。')+(item.id==='direct'?' 请检查直链与跨域访问权限，或从本地导入。':' 可打开卡片下方的来源页，保存后手动导入。'),true);
        body.scrollTop=0;
      }
    }finally{
      body.inert=false;el('mode').inert=false;importing=null;applying=false;
    }
  }
  function paintSaved(){
    tabs.querySelector('[data-key=stars]').textContent='收藏'+(saved.length?' '+saved.length:'');
  }
  function createCard(item){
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
    const save=$el('button','al-save');
    function reflect(){
      const yes=saved.some(it=>it.id===item.id);
      save.textContent=yes?'★':'☆';save.setAttribute('aria-pressed',yes);
      save.title=(yes?'取消收藏':'收藏')+'「'+c.title+'」';save.setAttribute('aria-label',save.title);
    }
    reflect();
    save.onclick=()=>{
      const exists=saved.some(row=>row.id===item.id);
      if(!exists&&saved.length>=60){status('收藏已满 60 张，请先取消部分收藏。',true);return;}
      saved=exists?saved.filter(it=>it.id!==item.id):[item,...saved];
      reflect();paintSaved();
      if(provider==='stars')load('stars','',Math.max(1,Math.min(page,Math.ceil(saved.length/pageSize))));
      try{localStorage.setItem(favoriteKey,JSON.stringify(saved));}
      catch{status('浏览器存储不可用，收藏仅在本次打开期间保留。',true);}
    };
    card.append(use,save,source);grid.append(card);
    return async signal=>{
      if(item.id.startsWith('local-')){img.src=item.thumb;return;}
      try{
        const data=await request(item.thumb,signal,'thumb');
        signal.throwIfAborted();
        const url=URL.createObjectURL(data);urls.push(url);img.src=url;
      }catch{if(!signal.aborted)miss();}
    };
  }
  async function load(next,term='',n=1,featured=-1){
    if(importing)return;
    release();const ctrl=pending=new AbortController(),signal=ctrl.signal;
    const pastedLink=/https?:|www\.|:\/\//i.test(term)||privatePart.test(term);
    const pasted=pastedLink&&directImage(term)?term:'';
    if(pastedLink){next='direct';term='';}
    provider=next;query=clean(term,64);page=n;
    const local=next==='local',stars=next==='stars',art=next==='met',byLink=next==='direct';
    input.value=query;
    body.scrollTop=0;grid.replaceChildren();pages.hidden=true;
    for(const b of tabs.children)b.setAttribute('aria-pressed',b.dataset.key===provider);
    el('again').hidden=local||stars||byLink;
    el('quick').querySelector('label').hidden=art||stars;
    el('search').hidden=stars||byLink;el('quick').hidden=stars||byLink;
    direct.hidden=!byLink;el('notes').hidden=byLink;direct.reset();submit.disabled=true;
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
      status(saved.length?'已收藏 '+saved.length+' 张，在线素材需要联网载入。':'点击图片上的星标，就能在这里找到它。');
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
    b.onclick=()=>load(key,key==='open'?input.value.trim()||'樱花':key==='met'?input.value.trim()||'歌川广重':'');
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
    const art=provider==='met';
    load(art?'met':'open',input.value.trim()||(art?'歌川广重':'樱花'));
  };
  onlyPNG.onchange=()=>load('open',input.value.trim()||(onlyPNG.checked?'蝴蝶':'樱花'));
  el('again').onclick=()=>load(provider,query,page);
  pages.firstElementChild.onclick=()=>load(provider,query,page-1);
  pages.lastElementChild.onclick=()=>load(provider,query,page+1);
  box.oncancel=e=>{if(applying)e.preventDefault();};
  el('x').onclick=()=>{if(!applying)box.close();};
  box.onclose=()=>{release();grid.replaceChildren();direct.reset();};
  return {open(t='base',featuredIndex=0){
    if(box.open)return;
    const featured=arguments.length>1&&Number.isInteger(featuredIndex)?featuredIndex:-1;
    setTarget(t);onlyPNG.checked=false;paintSaved();box.showModal();load('local','',1,featured);
  }};
}
