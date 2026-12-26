import {effects,motions,blends,allShots,effectPlan,loadLayer,labelShots,titleOf,newLayer,nextId,visualLayer,stickerKey} from './overlays.mjs?v=anime1';
import {animeLayers,animeFX,animePacks} from './anime-fx.mjs?v=anime1';
import {stickers,drawSticker} from './stickers.mjs?v=anime1';
import {loopInfo} from './sticker-frames.mjs?v=anime1';
import {supported} from './lib/media.mjs?v=atelier1';
const $=id=>document.getElementById(id);
const btn=(text,fn,title=text)=>{
 const b=document.createElement('button');b.type='button';b.textContent=text;b.title=title;b.onclick=fn;return b;
};
const locked=(state,l)=>l.shots.some(n=>state.locked.includes(n));
const maxLayers=20;
const stickerSpots=[[84,28],[16,28],[84,64],[16,64],[63,21],[37,21],[63,66],[37,66]];
function stickerSettings(existing,slots,options={},aspect=1){
 const ratio=$('stage')?.width/$('stage')?.height||16/9;
 const placed=existing.filter(l=>visualLayer(l)&&!l.hidden&&l.shots.some(i=>slots.includes(i)));
 const next=stickerSpots.find(([x,y])=>!placed.some(l=>Math.abs(l.x-x)<18&&Math.abs(l.y-y)<31))||stickerSpots[placed.length%stickerSpots.length];
 const clamp=(n,d,min=0,max=100)=>Number.isFinite(n)?Math.min(max,Math.max(min,n)):d;
 const base=Math.max(5,Math.round(Math.min(18,32*aspect/ratio)));
 return {motion:Object.hasOwn(motions,options.motion)?options.motion:'still',
  x:clamp(options.x,next[0]),y:clamp(options.y,next[1]),scale:clamp(options.scale,base,5,230),
  angle:clamp(options.angle,0,-180,180),speed:clamp(options.speed,100,10,250),
  opacity:clamp(options.opacity,100),depth:options.depth==='back'?'back':'front'};
}
function validateImages(layers,files){
 const all=layers.filter(l=>l.file).map(l=>l.file).concat(files);
 if(all.length>6)throw Error('每个画面最多放 6 张图片层。');
 if(all.reduce((s,a)=>s+a.size,0)>50*1024*1024)throw Error('图片层合计请控制在 50 MB 内。');
}
export function mountLayers({get,style,selection,select,commit,preview,watch,gallery,guard,busy,position,activePage,fromSubject,fromQueue}){
 const root=$('layers');
 root.innerHTML=`
 <div class="line"><h2>分镜图层</h2><button id="layerRange" class="small-link">选择分镜</button></div>
 <p id="layerTarget" class="dl-note"></p>
 <div class="layer-import">
  <button id="layerGallery" type="button">图库选图</button>
  <label class="layer-file">＋ 本地叠图<input type="file" multiple id="layerFile" aria-label="添加本地图片层"></label>
  <button id="layerMask">叠加主体</button>
 </div>
 <label class="dl-row" id="queueLayerBox" hidden>从队列选图<select id="queueLayer"></select></label>
 <div class="dl-sub line"><h3>动态贴纸</h3>
  <label class="sticker-import">＋ 导入表情<input id="stickerFile" aria-label="导入本地表情" type="file" multiple
   accept=".gif,.png,.apng,.webp,.jpg,.jpeg,image/gif,image/png,image/apng,image/webp,image/jpeg"></label>
 </div>
 <div class="sticker-tray" id="stickerTray" role="group" aria-label="点击添加贴纸，可以叠放多张"></div>
 <p class="dl-note" id="stickerTip" role="status">可叠加多张，点击图层可调位置与大小。支持本机 GIF、WebP、PNG 和 JPG。</p>
 <div class="dl-sub line"><h3>添加动效</h3><button class="small-link" id="smartLayers">自动配效</button></div>
 <div class="dl-filters" id="effectKinds"></div>
 <div class="dl-fx" id="fxKinds"></div>
 <p class="dl-note" id="layerHint" role="status"></p>
 <div class="dl-sub line"><h3>图层顺序 <span id="layerSum"></span></h3><button class="small-link" id="clearLayers">移除未锁定层</button></div>
 <div id="layerRows"></div>
 <div id="layerProperty" hidden></div>
 <details class="dl-help"><summary>分镜与图层怎么搭配</summary>
 <p>在分镜下方勾选要加效果的镜头，未选择时用于全片。连续分镜共用一段动效。自动配效只替换选区内的自动效果，手动添加或调过的层会留下。</p>
 <p>锁定会保留这些镜头的附加图层。跨越锁定镜头的层要先解锁才能手动编辑。全局运镜、基础模板与声音仍可调整。画面按底图、镜头效果、主体后方、主体前方、字幕的顺序合成，同一区域越靠上越靠前。</p>
 <p>人物后方的效果会避开主体。没做 AI 分离时用近似范围，可去镜头面板精修。多页 PDF 作为图层时使用第一页。</p>
 <p>内置贴纸和本机动图从每段的开头循环。GIF、动画 WebP 与 APNG 按原始帧时长播放。浏览器无法动态解码或图片过大时会提示并保留首帧。所有表情在本机处理。</p>
 </details>`;
 $('layerFile').accept=supported;
 let current=null,atEnd=null,kind='环境',turn=0,lastPage,placing=false;
 const hint=text=>$('layerHint').textContent=text;
 const chosen=()=>get()?.layers.find(l=>l.id===current);
 const available=()=>{
  const arr=selection();return (arr.length?arr:allShots).filter(i=>!get()?.locked.includes(i));
 };
 const setPlace=on=>{
  placing=on;position(on);$('moveLayer')?.setAttribute('aria-pressed',String(on));
 };
 function target(){
  const state=get();if(!state)return;
  const slots=available(),skip=(selection().length||12)-slots.length;
  $('layerTarget').textContent=slots.length?'应用到 '+labelShots(slots)+(skip?' · 跳过 '+skip+' 个锁定镜头':''):'所选分镜已锁定，请先解锁';
  for(const b of root.querySelectorAll('#fxKinds button,#smartLayers,#layerGallery,#layerFile,#layerMask,#queueLayer,#stickerFile,#stickerTray button'))b.disabled=!slots.length;
  for(const b of root.querySelectorAll('.dl-duplicate'))b.disabled=!slots.length;
  if($('applyScope'))$('applyScope').disabled=!slots.length||!chosen()||locked(state,chosen());
  $('layerMask').disabled=!slots.length||!state.matte;
  $('layerMask').title=state.matte?'把已分离的主体作为一张透明图片叠加':'先在「镜头」完成 AI 主体分离';
  $('layerRange').textContent=selection().length?'改为全片':'选择分镜';
 }
 function addMany(items,slots=available()){
  const state=get();
  if(!slots.length)throw Error('选取范围已锁定。');
  if(state.layers.length+items.length>maxLayers)throw Error('最多叠加 20 层，请先移除不需要的图层。');
  validateImages(state.layers,items.filter(l=>l.file).map(l=>l.file));
  state.layers=[...state.layers,...items];current=items.at(-1).id;setPlace(false);
  hint('已添加到'+labelShots(slots)+'。选中下方图层可微调。');commit(slots);
 }
 // The inline and inspector actions share the layer stack, undo record and
 // selection policy. A two-layer preset is always committed as one edit.
 function addEffect(id,ids){
  const state=get();
  if(!state||busy()||loading)throw Error('请等画面加载完再添加动效。');
  const pack=Object.hasOwn(animePacks,id);
  if(!pack&&!Object.hasOwn(effects,id))throw Error('找不到这款动效。');
  const slots=allShots.filter(i=>ids.includes(i)&&!state.locked.includes(i));
  const items=pack?animeLayers(id).map(l=>newLayer(l.type,slots,l)):[newLayer(id,slots)];
  addMany(items,slots);
  const name=pack?animePacks[id][0]:effects[id][0];
  return name+'已加入 '+labelShots(slots)+' · '+items.length+' 层';
 }
 const slotsFor=opt=>Array.isArray(opt?.shots)?allShots.filter(i=>opt.shots.includes(i)&&!get()?.locked.includes(i)):available();
 function addSticker(id='feather',options={}){
  const state=get();if(!state||busy()||loading)throw Error('请等待画面加载完成。');
  if(!Object.hasOwn(stickers,id))throw Error('请选择可用的贴纸。');
  const slots=slotsFor(options),item=newLayer('sticker_'+id,slots,stickerSettings(state.layers,slots,options));
  addMany([item],slots);
  $('stickerTip').textContent=stickers[id].name+'已加入 '+labelShots(slots)+'。可继续添加或在下方调位置。';
  return item;
 }
 function stickersList(){
  let stop;
  for(const [id,meta] of Object.entries(stickers)){
   const b=btn(meta.name,guard(()=>addSticker(id)),'添加'+meta.name);
   b.dataset.sticker=id;b.setAttribute('aria-label','添加'+meta.name);
   const c=document.createElement('canvas');c.width=c.height=128;c.setAttribute('aria-hidden','true');
   c.style.background=meta.bg;b.prepend(c);$('stickerTray').append(b);
   const g=c.getContext('2d');
   const paint=t=>{g.clearRect(0,0,128,128);drawSticker(g,id,t,64,64,124)};
   paint(.1);
   function animate(){
    if(b.disabled||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    stop?.();const start=performance.now();let prev=0,raf;
    stop=()=>{cancelAnimationFrame(raf);stop=null;paint(.1)};
    function loop(now){
     if(now-start>2100||document.hidden||busy()||root.hidden||$('play')?.ariaPressed==='true'){stop();return}
     if(now-prev>40){prev=now;paint((now-start)/1000+.1)}
     raf=requestAnimationFrame(loop);
    }
    raf=requestAnimationFrame(loop);
   }
   b.onpointerenter=e=>{if(e.pointerType==='mouse')animate()};
   b.onfocus=()=>{if(b.matches(':focus-visible'))animate()};
   b.onpointerleave=b.onblur=()=>stop?.();
  }
 }
 function fxList(){
  $('effectKinds').replaceChildren(...[...new Set(Object.values(effects).map(e=>e[1]))].filter(label=>label!=='贴纸').map(label=>{
   const b=btn(label,()=>{kind=label;fxList()});b.setAttribute('aria-pressed',String(label===kind));return b;
  }));
  $('fxKinds').replaceChildren(...Object.entries(effects).filter(([,v])=>v[1]===kind).map(([id,[name]])=>{
   const b=btn(name,guard(()=>addEffect(id,available())),'添加'+name+(animeFX[id]?' · '+animeFX[id][3]:''));b.dataset.fx=id;return b;
  }));target();
 }
 const rank=l=>effects[l.type]?.[1]==='镜头'&&l.type!=='focus'?0:l.depth==='back'?1:2;
 function arrange(layers){return [...layers].sort((a,b)=>rank(a)-rank(b))}
 function config(){
  const el=$('layerProperty'),l=chosen(),state=get();el.hidden=!l;
  if(!l)return;
  const isLocked=locked(state,l),picture=visualLayer(l),camera=rank(l)===0,loop=loopInfo(l.file),sticker=stickerKey(l.type);
  el.innerHTML=`<div class="line"><strong id="layerEditing"></strong><button class="small-link" id="applyScope">应用到所选镜头</button></div>
   <p id="layerScope" class="dl-note"></p><div id="layerOptions"></div>`;
  $('layerEditing').textContent=titleOf(l);
  $('layerScope').textContent=isLocked?'涉及锁定镜头，解锁后可编辑。':labelShots(l.shots);
  $('applyScope').disabled=isLocked||!available().length;
  $('applyScope').onclick=()=>{if(available().length){l.shots=available();delete l.span;l.auto=false;commit(l.shots)}};
  if(isLocked)return;
  const option=$('layerOptions');
  if(Object.hasOwn(animeFX,l.type)||sticker||loop){
   const row=document.createElement('div'),note=document.createElement('span');
   row.className='dl-anime';note.textContent=loop?.note||(sticker?'动态贴纸 · 按镜头循环':animeFX[l.type][3]);
   row.append(note,btn('试看这一段',()=>watch(l.shots)));option.append(row);
  }
  const path=picture&&l.motion==='path';
  const suffix=path&&atEnd===l.id?'2':'';
  const edge=path?(suffix?'end':'start'):null;
  function editProp(prop,value,instant){
   l[prop]=value;l.auto=false;
   if(prop==='motion'){
    atEnd=null;setPlace(false);
    if(value==='path'){
     l.x2??=l.x>56?Math.max(12,l.x-32):Math.min(88,l.x+32);
     l.y2??=l.y>55?Math.max(12,l.y-18):l.y;
     l.scale2??=l.scale;l.angle2??=l.angle;l.easing??='smooth';
    }
   }
   if(instant)preview(l.shots,false,edge);else commit(l.shots,prop==='motion'&&value==='path'?'start':edge);
  }
  function selectProp(label,prop,items){
   const row=document.createElement('label');row.className='dl-row';row.textContent=label;
   const input=document.createElement('select');input.id='layer-'+prop;
   for(const [value,text] of Object.entries(items))input.add(new Option(text,value,false,l[prop]===value));
   input.onchange=()=>editProp(prop,input.value,false);row.append(input);option.append(row);
  }
  function range(label,prop,min,max,unit='%'){
   const row=document.createElement('label');row.className='dl-row';row.textContent=label;
   const input=document.createElement('input'),o=document.createElement('output');
   input.type='range';input.id='layer-'+prop;input.min=min;input.max=max;input.value=l[prop];input.setAttribute('aria-label',label);
   o.value=l[prop]+unit;input.oninput=()=>{o.value=input.value+unit;editProp(prop,+input.value,true)};
   input.onchange=()=>editProp(prop,+input.value,false);row.append(input,o);option.append(row);
  }
  if(!camera)selectProp('位置','depth',{front:'主体前方',back:'主体后方'});
  if(picture)selectProp('运动','motion',motions);
  if(!camera)selectProp('混合','blend',blends);
  range(picture?'不透明':'强度','opacity',0,100);
  if(path){
   const row=document.createElement('div');row.className='dl-ends';
   selectProp('节奏','easing',{smooth:'平滑起落',linear:'匀速',in:'先慢后快',out:'先快后慢'});
   for(const [i,label] of ['起点','终点'].entries()){
    const b=btn(label,()=>{
     setPlace(false);atEnd=i?l.id:null;config();preview(l.shots,false,i?'end':'start');
    });
    b.id=i?'layerEnd':'layerStart';
    b.setAttribute('aria-pressed',String(i===Number(!!suffix)));row.append(b);
   }
   row.append(btn('试看这一段',()=>watch(l.shots)));
   option.append(row);
   const note=document.createElement('small');note.className='dl-note';
   note.textContent=(suffix?'终点':'起点')+'可调整位置、大小和旋转。分开的选区会各走一次。';option.append(note);
  }
  if(!camera&&!['veil','flash','blades','focus','leak'].includes(l.type)&&(!picture||sticker||loop?.frames||['spin','float'].includes(l.motion)))range('速度','speed',10,250);
  if(!['flash','blades'].includes(l.type))range(picture?'宽度':'范围','scale'+suffix,5,230);
  if(!camera)range('旋转','angle'+suffix,-180,180,'°');
  if(!['slide','flash','blades'].includes(l.type)){
   const move=btn('在画面上拖动位置',()=>{setPlace(!placing);if(placing)preview(l.shots,true,edge)});
   move.id='moveLayer';move.setAttribute('aria-pressed',String(placing));option.append(move);
   range('水平','x'+suffix,0,100);range('垂直','y'+suffix,0,100);
  }
 }
 function rows(){
  const state=get();if(!state)return;
  const layers=state.layers=arrange(state.layers);
  if(placing&&(!chosen()||locked(state,chosen())||chosen().hidden))setPlace(false);
  if(!chosen())current=layers.at(-1)?.id;
  $('layerSum').textContent=layers.length+' / 20';
  $('clearLayers').disabled=!layers.some(l=>!locked(state,l));
  $('layerRows').replaceChildren(...layers.map((l,n)=>{
   const row=document.createElement('div'),fixed=locked(state,l);
   row.className='dl-layer';row.dataset.selected=String(l.id===current);
   const title=btn(titleOf(l),()=>{setPlace(false);current=l.id;select([...l.shots]);rows();preview(l.shots);});
   title.className='dl-name';const note=document.createElement('small');
   note.textContent=(fixed?'锁定 · ':l.auto?'自动 · ':'')+['镜头','后方','前方'][rank(l)]+' · '+labelShots(l.shots);
   title.append(note);
   const toggle=btn(l.hidden?'显示':'隐藏',()=>{l.hidden=!l.hidden;l.auto=false;commit(l.shots)});
   toggle.setAttribute('aria-pressed',String(!l.hidden));toggle.disabled=fixed;row.append(title,toggle);
   for(const step of [1,-1]){
    const other=layers[n+step],up=step>0;
    const b=btn(up?'↑':'↓',()=>{[state.layers[n+step],state.layers[n]]=[l,other];commit(l.shots)},up?'上移图层':'下移图层');
    b.disabled=fixed||!other||rank(other)!==rank(l)||locked(state,other);row.append(b);
   }
   const dup=btn('⧉',guard(()=>addMany([{...l,id:nextId(),shots:available(),auto:false,span:undefined}])),'复制到选区');
   dup.className='dl-duplicate';dup.disabled=!available().length;
   const del=btn('×',()=>{state.layers=layers.filter(x=>x!==l);setPlace(false);commit(l.shots)},'移除图层');
   del.disabled=fixed;row.append(dup,del);return row;
  }).reverse());
  if(!layers.length)$('layerRows').textContent='选择动效或叠加一张图片。';
  config();
 }
 function smart(){
  const state=get(),slots=available();if(!slots.length)return;
  const keep=state.layers.map(l=>{
   if(!l.auto)return l;
   return {...l,span:l.span||l.shots,shots:l.shots.filter(i=>!slots.includes(i))};
  }).filter(l=>l.shots.length);
  const variant=turn++%3;
  const added=effectPlan(style(),variant,slots);
  if(!added.length)added.push(newLayer(['glow','spark','petals'][variant],slots,{auto:true}));
  if(keep.length+added.length>maxLayers)throw Error('请先移除一部分手动图层。');
  state.layers=arrange(keep.concat(added));current=added.at(-1).id;setPlace(false);
  hint('已匹配 '+added.length+' 个效果 · 手调层和锁定镜头保留。');commit(added[0].shots);
 }
 function update(state,items){
  if(!state)return;
  if(lastPage!==state){setPlace(false);lastPage=state;current=null;turn=0;hint('可叠加多种效果，连续镜头共享一段动画。');$('stickerTip').textContent='点击添加，可多贴。支持本机 GIF、WebP、PNG 和 JPG。'}
  $('queueLayerBox').hidden=!items.length;
  $('queueLayer').replaceChildren(new Option('选择一张图片',''),...items.map(([k,title])=>new Option(title,k)));
  target();rows();
 }
 let loading=false;
 async function addFiles(files,credit=null,sticker=null){
  if(!files.length)return;
  if(busy()||loading)throw Error('请等上一组图片载入后再添加。');
  const state=get(),slots=slotsFor(sticker);
  if(!state||!slots.length)throw Error('请先选择未锁定的镜头。');
  validateImages(state.layers,files);
  loading=true;hint('正在准备新图层…');
  try{
   const layers=[],cols=files.length===1?1:files.length<=4?2:3,rows=Math.ceil(files.length/cols);
   const stage=$('stage'),ratio=stage?.width/stage?.height||16/9;
   for(const f of files){
    const img=await loadLayer(f),row=Math.floor(layers.length/cols),col=layers.length%cols;
    const rowCount=Math.min(cols,files.length-row*cols);
    const maxW=Math.min(44,88/cols),maxH=rows>1?40:62;
    const scale=Math.max(5,Math.round(Math.min(maxW,maxH*img.width/img.height/ratio)));
    const x=Math.round(50+(col-(rowCount-1)/2)*95/cols),y=rows===1?50:row===0?26:71;
    const options=sticker?stickerSettings(state.layers.concat(layers),slots,sticker,img.width/img.height):{scale,x,y};
    if(sticker&&!sticker.motion&&!loopInfo(f)?.frames)options.motion='float';
    layers.push(newLayer('image',slots,{file:f,credit,...options}));
   }
   if(get()!==state||busy()||slots.some(i=>state.locked.includes(i)))throw Error('画面已经变化，请重新选择。');
   addMany(layers,slots);
   const notes=files.map(f=>loopInfo(f)?.note).filter(Boolean);
   if(notes.length)hint([...new Set(notes)].join(' · '));
   if(sticker)$('stickerTip').textContent='已添加 '+layers.length+' 张本机表情。'+[...new Set(notes)].join(' · ');
   if(!sticker?.stay)activePage();
   return layers;
  }catch(err){hint(err.message);throw err}finally{loading=false}
 }
 $('layerFile').onchange=guard(async e=>{const fs=[...e.target.files];e.target.value='';await addFiles(fs)});
 $('stickerFile').onchange=guard(async e=>{const fs=[...e.target.files];e.target.value='';await addFiles(fs,null,{})});
 $('queueLayer').onchange=guard(async e=>{const v=e.target.value;if(v!==''){const source=fromQueue(+v);await addFiles([source.file],source.credit)}});
 $('layerMask').onclick=guard(async()=>{const a=get();const item=await fromSubject();if(item&&a===get())await addFiles([item.file],item.credit)});
 $('layerGallery').onclick=()=>gallery('layer');
 $('layerRange').onclick=()=>{if(selection().length)select([]);else $('storyboard').scrollIntoView({block:'center'})};
 $('smartLayers').onclick=guard(smart);
 $('clearLayers').onclick=()=>{
  const state=get();if(!state||!confirm('移除未锁定的附加图层？可撤销。'))return;
  state.layers=state.layers.filter(l=>locked(state,l));setPlace(false);commit([]);
 };
 stickersList();fxList();
 return {update,target,addFiles,addEffect,addSticker,addImage:async(file,options={})=>(await addFiles([file],null,{stay:true,...options}))[0],stopPlacement:()=>setPlace(false),smart,
  move(x,y,finish=false){
   const l=chosen();if(!placing||!l||locked(get(),l))return false;
   const path=visualLayer(l)&&l.motion==='path',suffix=path&&atEnd===l.id?'2':'';
   const edge=path?(suffix?'end':'start'):null;
   l['x'+suffix]=Math.round(Math.max(0,Math.min(100,x*100)));l['y'+suffix]=Math.round(Math.max(0,Math.min(100,y*100)));l.auto=false;
   if(finish){setPlace(false);commit(l.shots,edge)}else preview(l.shots,false,edge);
   return true;
  }};
}
