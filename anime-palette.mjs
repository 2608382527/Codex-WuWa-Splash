import {animeFX,animePacks,animeLayers,paintAnime} from './anime-fx.mjs?v=anime1';

// A contrasting sky behind each illustration helps distinguish warm, cool
// and ink effects, especially on the four-column compact layout.
const skies={
 impact:['#142237','#2e4a76','#45749a'],
 orbit:['#18243b','#385675','#c98d6e'],
 neon:['#151631','#3d3579','#a24083'],
 ougi:['#30274c','#7a4068','#ffa673'],
 sigil:['#141930','#352d7c','#8961a0'],
 ribbon:['#0d203c','#234f6e','#6c8795'],
 crane:['#11344c','#3879a0','#ed9689'],
 lanterns:['#251b35','#5b2847','#cc6d50'],
 cleave:['#27193a','#534878','#ab6479'],
 facets:['#15172f','#282459','#495db4'],
 shoji:['#344254','#736b91','#f49c80'],
 tidecut:['#112a43','#165761','#a7cbb5']
};

// Use the actual procedural painter for each swatch, never a second movie
// renderer. Only the focused swatch runs, briefly, and never over playback.
function drawCard(canvas,layers,u=.49){
 const g=canvas.getContext('2d'),w=1920,h=1080;
 g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
 const bg=g.createLinearGradient(0,0,w*.22,h),colors=skies[layers[0].type];
 bg.addColorStop(0,colors[0]);bg.addColorStop(.56,colors[1]);bg.addColorStop(1,colors[2]);
 g.fillStyle=bg;g.fillRect(0,0,w,h);
 g.fillStyle='#e3fbffc9';
 for(let i=1;i<32;i++){
  const s=i%4+5;g.fillRect((i*719.67)%w,(i*131.08)%h,s,s);
 }
 for(let i=0;i<2;i++){
  g.beginPath();g.moveTo(0,h);
  for(let j=0;j<=14;j++){
   const y=736+i*102+j*11+Math.sin(j*1.9+i)*52+Math.sin(j*.51)*59;
   g.lineTo(w*j/14,y);
  }
  g.lineTo(w,h);g.fillStyle=i?'#0c16356e':'#17203d56';g.fill();
 }
 for(const l of layers){
  g.save();g.translate(w*l.x/100,h*l.y/100);g.rotate(l.angle*Math.PI/180);
  g.globalAlpha=l.opacity/100;
  paintAnime(g,l.type,2.1*u*l.speed/100,w,h,l.scale/100,.1,u);
  g.restore();
 }
}
const tabs=[
 ['组合',Object.keys(animePacks)],
 ['动漫',Object.keys(animeFX).filter(k=>animeFX[k][1]==='动漫')],
 ['转场',Object.keys(animeFX).filter(k=>animeFX[k][1]==='转场')]
];
export function mountAnime(root,{add,watch,busy}){
 root.innerHTML=`
  <div class="af-bar">
   <div class="af-tabs" role="group" aria-label="动效类别"></div>
   <div class="af-tools">
    <button type="button" data-action="undo" title="撤销上一步编辑">撤销</button>
    <button type="button" data-action="redo" title="重做上一步编辑">重做</button>
    <button type="button" data-action="play">预演选段</button>
   </div>
  </div>
  <div class="af-cards" role="group" aria-label="点击卡片添加到所选分镜"></div>
  <p class="af-status" role="status"></p>`;
 const tabbar=root.querySelector('.af-tabs'),cards=root.querySelector('.af-cards');
 const status=root.querySelector('.af-status'),play=root.querySelector('[data-action=play]');
 let lastTab=-1,current,tid=0,enabled=false,visible=false;
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 // History belongs to the whole editor. Expose those same actions next to
 // the cards so a phone user doesn't have to scroll back up to undo a try.
 for(const id of ['undo','redo']){
  const source=document.getElementById(id),shortcut=root.querySelector('[data-action='+id+']');
  if(!source){shortcut.hidden=true;continue}
  const sync=()=>shortcut.disabled=source.disabled;
  sync();new MutationObserver(sync).observe(source,{attributes:true,attributeFilter:['disabled']});
  shortcut.onclick=()=>{if(!source.disabled)source.click()};
 }
 play.onclick=()=>watch.click();
 function pause(){
  if(tid)cancelAnimationFrame(tid);
  if(current)drawCard(...current);
  current=null;tid=0;
 }
 function sample(canvas,layers){
  if(current?.[0]===canvas||reduce?.matches||!enabled||busy())return;
  pause();current=[canvas,layers];
  const start=performance.now();let last=-1;
  function frame(now){
   const u=Math.max(0,(now-start)/2100);
   if(u>=1||document.hidden||reduce?.matches||busy()){pause();return}
   if(now-last>=40){drawCard(canvas,layers,u);last=now}
   tid=requestAnimationFrame(frame);
  }
  tid=requestAnimationFrame(frame);
 }
 function tip(text,error=false){
  status.classList.toggle('af-error',error);
  status.textContent=text||(!enabled?'选中镜头均已锁定，解锁后可以添加。':'点击添加到选中镜头 · 默认在主体后方，可在图层里微调。');
 }
 function switchTo(n){
  if(n===lastTab)return;
  pause();lastTab=n;
  Array.from(tabbar.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
  cards.dataset.size=tabs[n][1].length;
  cards.replaceChildren(...tabs[n][1].map(id=>{
   const b=document.createElement('button'),c=document.createElement('canvas'),caption=document.createElement('span');
   const layers=animeLayers(id),meta=animePacks[id]||animeFX[id];
   const detail=layers.length>1?layers.map(l=>animeFX[l.type][0]).join(' + '):meta[3];
   b.type='button';b.dataset.effect=id;b.disabled=!enabled;
   b.title=meta[0]+' · '+detail;b.setAttribute('aria-label','添加'+meta[0]+'，'+detail);
   caption.textContent=meta[0];c.width=240;c.height=135;c.setAttribute('aria-hidden','true');
   b.append(c,caption);drawCard(c,layers);
   b.onpointerenter=e=>{if(e.pointerType==='mouse')sample(c,layers)};
   b.onfocus=()=>{if(b.matches(':focus-visible'))sample(c,layers)};
   b.onpointerleave=b.onblur=()=>{if(current?.[0]===c)pause()};
   b.onclick=()=>{
    pause();
    try{tip(add(id))}catch(e){tip(e.message||'请在图层中检查当前选区。',true)}
   };
   return b;
  }));
  tip();
 }
 for(const [i,[name]] of tabs.entries()){
  const tab=document.createElement('button');tab.type='button';tab.textContent=name;
  tab.onclick=()=>switchTo(i);tabbar.append(tab);
 }
 function update({show,canAdd,reviewing}){
  const changed=visible!==show||enabled!==canAdd;
  visible=show;enabled=canAdd;root.hidden=!show;
  if(!visible||!canAdd||reviewing)pause();
  if(!show)return;
  if(lastTab<0)switchTo(0);
  play.textContent=reviewing?'停止预演':'预演选段';
  play.setAttribute('aria-pressed',String(reviewing));
  for(const b of cards.children)b.disabled=!canAdd;
  if(changed)tip();
 }
 return {update,pause,tip};
}
