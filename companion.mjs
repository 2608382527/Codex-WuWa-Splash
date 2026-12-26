import {stickers,drawSticker} from './stickers.mjs?v=anime1';

const preferences='tide.sticker-friend.v1';
const keyOf=id=>Object.hasOwn(stickers,id)?id:'feather';
const imageTypes=['image/png','image/jpeg','image/webp','image/gif'];

// The chosen image lives only in this page. Read a static frame so reducing
// motion also works with GIFs. Only the original File goes to the layer editor.
async function localSticker(file){
  if(!file.size||file.size>12*1024*1024)throw Error('请选择 12 MB 以内的图片。');
  const h=String.fromCharCode(...new Uint8Array(await file.slice(0,12).arrayBuffer()));
  const type=h.startsWith('\x89PNG\r\n\x1a\n')?'image/png':h.startsWith('\xff\xd8\xff')?'image/jpeg':
    h.startsWith('RIFF')&&h.startsWith('WEBP',8)?'image/webp':/^GIF8[79]a/.test(h)?'image/gif':'';
  if(!type||file.type&&file.type!==type)throw Error('请用 PNG、JPG、WebP 或 GIF 图片。');
  const url=URL.createObjectURL(file),pic=new Image();
  try{
    await new Promise((resolve,reject)=>{
      pic.onload=resolve;pic.onerror=()=>reject(Error('图片无法读取，换张图片试试。'));pic.src=url;
    });
    const w=pic.naturalWidth,h=pic.naturalHeight;
    if(!w||!h||w*h>24000000||Math.max(w,h)>8192)throw Error('图片太大，请先换成较小的表情图。');
    const scale=Math.min(1,512/Math.max(w,h));
    return await createImageBitmap(pic,{resizeWidth:Math.max(1,Math.round(w*scale)),resizeHeight:Math.max(1,Math.round(h*scale)),resizeQuality:'high'});
  }finally{URL.revokeObjectURL(url)}
}
export function mountCompanion({onSticker,onImage,onOpen}={}){
  const brand=document.querySelector('.top .brand')||document.body;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let prefs={};
  try{prefs=JSON.parse(localStorage.getItem(preferences)||'{}')||{}}catch{}
  let id=keyOf(prefs.id),hidden=!!prefs.hidden,calm=prefs.calm===true;
  let own=false,file=null,pic=null,active=false,count=0,frame=0,jump=0,reading=0,working=false;
  const remember=()=>{try{localStorage.setItem(preferences,JSON.stringify({id,hidden,calm}))}catch{}};
  const dock=document.createElement('button');
  dock.id='friendDock';dock.type='button';dock.setAttribute('aria-haspopup','dialog');
  dock.innerHTML='<canvas width="116" height="116" aria-hidden="true"></canvas><b aria-hidden="true">贴纸</b><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 3h14a2 2 0 0 1 2 2v9l-7 7H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm9 18v-5a2 2 0 0 1 2-2h5M8 9v1m7-1v1m-6 3q2 2 4 0" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  brand.append(dock);
  const bar=document.createElement('div');
  bar.id='pocketFriends';bar.setAttribute('role','group');bar.ariaLabel='选一个贴纸伙伴';
  const prompt=document.createElement('span');prompt.textContent='贴个表情';bar.append(prompt);
  for(const key of ['peach','feather','mochi']){
    const chip=document.createElement('button'),c=document.createElement('canvas');
    chip.type='button';chip.title=chip.ariaLabel='和'+stickers[key].name+'互动或贴到画面';
    chip.style.setProperty('--badge',stickers[key].bg);
    chip.setAttribute('aria-haspopup','dialog');
    c.width=c.height=104;drawSticker(c.getContext('2d'),key,.5,52,52,96);
    chip.append(c);chip.onclick=()=>{id=key;own=false;open();greet()};bar.append(chip);
  }
  document.getElementById('quickLine')?.append(bar);
  const box=document.createElement('dialog');
  box.id='friendRoom';box.setAttribute('aria-labelledby','friendTitle');
  box.innerHTML=`
    <div class="fr-top">
      <h2 id="friendTitle">贴纸伙伴</h2>
      <button class="fr-hide">隐藏挂件</button>
      <button class="fr-close" title="收起" aria-label="收起贴纸伙伴"><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg></button>
    </div>
    <div class="fr-main">
      <div class="fr-scene">
        <div class="fr-sky">
          <span class="fr-score" aria-live="polite" hidden></span>
          <button class="fr-friend" aria-label="和伙伴打招呼"><canvas width="400" height="400"></canvas></button>
          <button class="fr-star" aria-label="收集星星" hidden><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4Q26 4 32 15L44 17Q46 19 36 30L37 43Q35 45 24 38L12 43Q10 43 12 30L3 20Q2 17 16 15Q21 4 24 4Z" fill="#ffdb67" stroke="#895537" stroke-width="2" stroke-linejoin="round"/><path d="m20 17 3-5" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg></button>
        </div>
        <div class="fr-label"><b></b><button class="fr-game">接星星 ✦</button></div>
        <p class="fr-say" role="status"></p>
      </div>
      <div class="fr-shelf">
        <div class="fr-group" role="group" aria-label="选择伙伴"></div>
        <input id="friendImage" type="file" hidden>
        <div class="fr-image"><button class="fr-add">＋ 用自己的表情</button><button class="fr-delete" hidden>移除</button></div>
        <p class="fr-note">支持 PNG、JPG、WebP 和 GIF 首帧，限 12 MB。自选挂件只留在当前页面。</p>
        <label class="fr-motion"><input type="checkbox"> 减少动态</label>
        <button class="fr-place">贴到画面</button>
      </div>
    </div>
  `;
  document.body.append(box);
  const get=name=>box.querySelector('.fr-'+name);
  const upload=box.querySelector('input[type=file]'),motion=get('motion').firstElementChild;
  upload.accept=imageTypes.join(',');
  const mini=dock.querySelector('canvas'),big=get('friend').firstElementChild;
  const prefersCalm=()=>calm||reduced.matches;
  const name=()=>own?'我的表情':stickers[id].name;
  const message=text=>{get('say').textContent=text};
  const options=new Map();
  for(const [key,option] of Object.entries(stickers)){
    const b=document.createElement('button'),pic=document.createElement('canvas');
    b.type='button';b.style.setProperty('--badge',option.bg);
    pic.width=pic.height=100;drawSticker(pic.getContext('2d'),key,.6,50,50,94);
    b.append(pic,document.createTextNode(option.name));
    b.onclick=()=>{reading++;id=key;own=false;reset();reflect();greet()};
    options.set(key,b);get('group').append(b);
  }
  function paint(canvas,t){
    const g=canvas.getContext('2d'),size=canvas.width,mid=size/2;
    const lift=jump?Math.sin(Math.PI*Math.min(1,(performance.now()-jump)/430)):0;
    g.clearRect(0,0,size,size);
    g.save();g.translate(mid,mid-lift*size*.08);g.rotate(.11*lift);
    if(own&&pic){
      const factor=size*.82/Math.max(pic.width,pic.height);
      const w=pic.width*factor,h=pic.height*factor;
      g.beginPath();g.roundRect(-w/2,-h/2,w,h,size*.1);g.clip();
      g.drawImage(pic,-w/2,-h/2,w,h);
    }else drawSticker(g,id,t,0,0,size*(canvas===mini?1:.92));
    g.restore();
  }
  // The compact tab stays still. Draw only while this panel is on screen.
  function animate(){
    clearTimeout(frame);
    const now=performance.now();
    if(prefersCalm()||now-jump>430)jump=0;
    if(!box.open||document.hidden)return;
    paint(big,prefersCalm() ? .6 : now/1000);
    if(!prefersCalm()&&(!own||jump))frame=setTimeout(animate,1000/24);
  }
  function reflect(){
    dock.classList.toggle('is-muted',hidden);
    bar.hidden=hidden;bar.classList.toggle('fr-quiet',prefersCalm());
    dock.classList.toggle('fr-quiet',prefersCalm());
    dock.title=dock.ariaLabel=hidden?'唤回贴纸伙伴':name()+' · 换贴纸、接星星或贴到画面';
    dock.setAttribute('aria-expanded',String(box.open));
    box.style.setProperty('--sky',own?'#e1faf3':stickers[id].bg);
    dock.style.setProperty('--sky',own?'#e1faf3':stickers[id].bg);
    get('label').firstElementChild.textContent=name();
    for(const [key,b] of options)b.setAttribute('aria-pressed',!own&&key===id);
    get('add').textContent=own?'换张表情':file?'用刚才的表情':'＋ 用自己的表情';
    get('delete').hidden=!file;
    get('place').disabled=working||typeof (own?onImage:onSticker)!=='function';
    motion.checked=prefersCalm();motion.disabled=reduced.matches;
    get('motion').title=reduced.matches?'已遵循设备的减少动态设置':'';
    paint(mini,.6);animate();remember();
  }
  const greetings=['点我打个招呼，也可以一起接星星。','这次想在哪一幕出场？','今天也来收集一点星光吧！','我在这里，等你挑个位置。'];
  let hello=0;
  function greet(){
    if(!active)message(greetings[++hello%greetings.length]);
    jump=performance.now();animate();
  }
  function reset(){
    active=false;count=0;get('score').hidden=get('star').hidden=true;
    get('game').textContent='接星星 ✦';message(greetings[0]);
  }
  const positions=[[81,22],[16,61],[62,15],[79,74],[22,30]];
  function star(){
    const [x,y]=positions[count];
    get('star').style.left=x+'%';get('star').style.top=y+'%';
    get('score').textContent=count+' / '+positions.length;
  }
  get('game').onclick=()=>{
    if(active){reset();return}
    active=true;count=0;get('game').textContent='结束';
    get('score').hidden=get('star').hidden=false;
    message('点亮 5 颗星星，不限时。');star();get('star').focus({preventScroll:true});
  };
  get('star').onclick=()=>{
    if(!active)return;
    greet();if(++count<positions.length){star();return}
    reset();message('五颗星星，全部接住啦！');get('game').textContent='再玩一次';
    get('game').focus({preventScroll:true});
  };
  get('friend').onclick=greet;
  motion.onchange=()=>{calm=motion.checked;reflect()};
  reduced.addEventListener('change',reflect);
  document.addEventListener('visibilitychange',animate);
  get('add').onclick=()=>{
    if(file&&!own){reading++;own=true;reset();reflect();return}
    upload.value='';upload.click();
  };
  get('delete').onclick=()=>{
    reading++;own=false;pic?.close();pic=null;file=null;upload.value='';reset();reflect();
  };
  upload.onchange=async()=>{
    const f=upload.files[0];if(!f)return;
    const ticket=++reading;
    reset();message('正在读取本机图片…');
    try{
      const next=await localSticker(f);
      if(ticket!==reading){next.close();return}
      pic?.close();pic=next;file=f;own=true;reset();reflect();message('已换上你的表情，可以直接贴到画面。');
    }catch(e){if(ticket===reading)message(e.name==='Error'?e.message:'图片无法读取，换张图片试试。')}
  };
  function open(){
    if(box.open||working)return;
    onOpen?.();
    hidden=false;reset();box.showModal();reflect();get('friend').focus({preventScroll:true});
  }
  get('place').onclick=async()=>{
    if(working)return;
    const apply=own?onImage:onSticker;
    if(!apply)return;
    box.close();working=true;
    try{await apply(own?file:id)}
    catch(e){working=false;open();message(e.message||'没有贴上，请稍后重试。')}
    finally{working=false}
  };
  dock.onclick=open;
  get('close').onclick=()=>box.close();
  get('hide').onclick=()=>{hidden=true;box.close();reflect()};
  box.onclose=()=>{
    if(box.open)return;
    reading++;clearTimeout(frame);dock.setAttribute('aria-expanded','false');
  };
  box.addEventListener('click',e=>{
    if(e.target!==box)return;
    const r=box.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
  });
  reflect();
  return {open,close:()=>box.close()};
}
