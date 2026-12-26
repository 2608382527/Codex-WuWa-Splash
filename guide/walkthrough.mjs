// Screens captured from the public demonstration. Images are requested on open.
const chapters=[
 ['quick','一键成片','选一张新图，自动出片','点「AI 一键生成」，选择一张图片后会自动生成 MP4。可以先在「一键选项」里设置开场、声音和贴纸。要制作工作台里已经编辑好的画面，请点「导出」。','查看一键选项','quickPreferences'],
 ['path','逐物成画','从手指画到整棵花树','选「镜头 → 逐物成画」。点第一格再点原画定起笔，第二格沿物件接笔，第三格指定主体。最后挑背景的入画方式，点「播放这四步」。','调整绘制顺序','pathStudio'],
 ['prompt','描述效果','写一个镜头，再说怎么收尾','在「方案」展开「描述想要的效果」，选择一句示例或自己写。试试“三格漫画开场，第二句切镜，结尾飞出纸鹤”。关键词在本机匹配。','写一段描述','promptMaker'],
 ['motion','预演','先看画面，再选用','「看预演」可以快速试不同的开场。生成模板后点「换一个」看其他组合，点「使用这套」才会应用。想听原声，回到主画布播放。','挑选开场方式','storyChoice'],
 ['board','分镜','只在选中的几镜加动效','点画面定位，勾选名称旁的方框来多选。试着把第 3 到第 5 镜叠上落花，按「连播选段」检查。锁定后能保护这些镜头的附加图层。','查看分镜','storyboard'],
 ['voice','配音','让动作落在台词上','从「声音」里选游戏、角色和短句，也可导入录音。拖波形或输入秒数，最多 8 句。勾选「声音联动」读取停顿与重音，开启「对白驱动镜头」可跟着起音切镜。','打开声音与字幕','sound'],
 ['sequence','多图故事','把几张图连成一支短片','一次导入 2 至 12 张图片，在分镜下点「合成一支短片」。每幕单独选开场，用左右箭头调整顺序。按对白、重音或等时切换，各幕共用声音和图层。','查看多图入口','storyMix'],
 ['friends','贴纸','让小伙伴出场','点画布上方或页面边缘的小伙伴，选一个表情，点「贴到画面」。也可以上传自己的动图，在图层里调整时间和动作。网页上的小伙伴可隐藏。','选择贴纸伙伴','friendDock'],
 ['export','导出','保存视频或交给 Codex','先看成片检查。一般选 1080p 和 30 帧，高清底图可试 4K。保存 MP4 后可发给 Codex，Windows 用户也可导出启动包，按说明接入潮绘。','打开导出设置','output']
];
export function setupGuide(){
 const root=document.getElementById('pictureGuide');
 let idx=0,started=false;
 const el=(name,content)=>{const x=document.createElement(name);x.textContent=content??'';return x};
 const button=(label,fn)=>{const x=el('button',label);x.type='button';x.onclick=fn;return x};
 const tabs=el('nav');tabs.ariaLabel='选章节';
 const count=el('small'),title=el('h3'),text=el('p'),picture=el('img'),hint=el('small','点图放大');
 const expand=button('',()=>{zoom(!box.classList.contains('expanded'))});
 expand.ariaLabel='缩放操作截图';expand.append(picture);
 const box=el('figure');box.append(expand,hint);
 const block=el('article');block.setAttribute('aria-live','polite');
 const tryNow=button('',()=>{
  const id=chapters[idx][5];
  document.getElementById('manual').close();
  let to=document.getElementById(id);
  const select=k=>document.querySelector('[data-tab="'+k+'"]').click();
  if(id==='friendDock'){to.click();return}
  if(id==='pathStudio')select('shot');
  if(id==='output'||id==='sound')select(id);
  if(id==='storyChoice'||id==='promptMaker')select('looks');
  if(id==='quickPreferences'||id==='promptMaker')to.open=true;
  if(id==='storyMix'&&to.hidden)to=document.getElementById('images').closest('label');
  if(!to.getClientRects().length)to=document.getElementById('fastCreate');
  to.scrollIntoView({block:'center',inline:'nearest'});
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)to.animate([{outline:'3px solid #ba667e'},{outline:'3px solid transparent'}],{duration:1600});
 });
 tryNow.className='primary';
 block.append(count,title,text,tryNow);
 const step=el('section');step.append(box,block);
 const prev=button('← 上一步',()=>show(idx-1)),next=button('下一步 →',()=>show(idx===chapters.length-1?0:idx+1));
 const pager=el('footer');pager.append(prev,next);
 for(const [i,row] of chapters.entries())tabs.append(button(row[1],()=>show(i)));
 function zoom(on){
  box.classList.toggle('expanded',on);expand.setAttribute('aria-pressed',String(on));
  hint.textContent=on?'点图收起':'点图放大';
  if(on)box.scrollIntoView({block:'nearest'});
 }
 function show(i){
  idx=i;zoom(false);
  const [file,name,label,how,go]=chapters[i];
  for(const [j,b] of Array.from(tabs.children).entries())b.setAttribute('aria-pressed',String(j===i));
  count.textContent=String(i+1).padStart(2,'0')+' / '+String(chapters.length).padStart(2,'0')+'　'+name;
  picture.alt=label+'操作截图';picture.src='./guide/'+file+'.jpg';title.textContent=label;
  text.textContent=how;tryNow.textContent=go;
  prev.disabled=!i;next.textContent=i===chapters.length-1?'回到开始 ↺':'下一步 →';
 }
 return ()=>{
  if(!started){root.append(tabs,step,pager);started=true}
  show(idx);
 };
}
