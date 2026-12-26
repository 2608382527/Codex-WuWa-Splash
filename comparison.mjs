import {stories} from './direction.mjs?v=director3';
import {presets} from './styles.mjs?v=studio4';
import {shotsFor} from './storyboard.mjs?v=director3';

const $=id=>document.getElementById(id);
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
// A small contact sheet per variant. Build only one full-resolution film at a
// time, then release it. The live project, voice clock and undo history stay put.
export function mountComparison({prepare,choose,guard}){
 const dialog=$('directorCompare'),grid=$('compareViews'),slide=$('compareStep'),toggle=$('cycleViews');
 let revision=0,panes=[],timer,completed=false;
 function stop(){
  clearInterval(timer);timer=0;toggle.textContent='同步试看';toggle.setAttribute('aria-pressed','false');
 }
 function show(){
  const i=+slide.value;
  $('compareInfo').value='第 '+(i+1)+' / 12 镜';
  for(const {frames,ctx,info,cuts} of panes){
   if(frames[i])ctx.drawImage(frames[i],0,0);
   info.textContent=cuts?cuts[i].title+' · '+cuts[i].frame.toFixed(2)+' 秒':'正在取景';
  }
 }
 function release(){
  stop();revision++;
  for(const p of panes)for(const c of p.frames)if(c)c.width=c.height=1;
  panes=[];grid.replaceChildren();
 }
 dialog.onclose=release;
 $('endComparison').onclick=()=>dialog.close();
 slide.oninput=()=>{stop();show()};
 toggle.onclick=()=>{
  if(!completed)return;
  if(timer)return stop();
  toggle.textContent='暂停';toggle.setAttribute('aria-pressed','true');
  timer=setInterval(()=>{if(dialog.open){slide.value=(+slide.value+1)%12;show()}},580);
 };
 return {async open(options,aspect){
  release();const stamp=revision;completed=false;toggle.disabled=slide.disabled=true;slide.value='3';
  panes=options.map(opt=>{
   const card=document.createElement('div'),img=document.createElement('canvas'),head=document.createElement('strong'),info=document.createElement('small'),btn=document.createElement('button');
   img.width=488;img.height=Math.round(488/aspect);
   head.textContent=stories[opt.story][0]+' · '+presets[opt.key].name;
   btn.textContent='使用这套';btn.disabled=true;btn.onclick=guard(()=>{dialog.close();return choose(opt)});
   card.append(img,head,info,btn);grid.append(card);
   return {frames:[],opt,ctx:img.getContext('2d'),info,btn};
  });
  dialog.showModal();show();
  $('compareHint').textContent='正在生成首组画面，关闭可随时取消。';
  await nextFrame();
  for(let i=0;i<3;i++){
   if(stamp!==revision||!dialog.open)return;
   const pane=panes[i],{opt,frames}=pane;
   let variant;
   try{
    const v=prepare(opt);variant=v.film;
    const cuts=pane.cuts=shotsFor(variant.spec.end,v.penEnd,[],opt.story);
    $('compareHint').textContent='准备方案 '+(i+1)+' / 3 · 每次仅渲染一套，避免占用过多显存。';
    for(const j of [3,0,1,2,4,5,6,7,8,9,10,11]){
     if(stamp!==revision||!dialog.open)return;
     const f=frames[j]=document.createElement('canvas');f.width=pane.ctx.canvas.width;f.height=pane.ctx.canvas.height;
     variant.draw(cuts[j].frame);f.getContext('2d').drawImage(variant.out,0,0,f.width,f.height);
     if(j===+slide.value)show();
     if(j%2===1)await nextFrame();
    }
    pane.btn.disabled=false;
   }catch(err){$('compareHint').textContent='对比预览失败。当前设计已保留，请关闭后重试。';throw err}
   finally{variant?.dispose()}
   if(stamp!==revision||!dialog.open)return;
  }
  completed=true;toggle.disabled=slide.disabled=false;show();
  $('compareHint').textContent='同步查看 12 个代表画面 · 仅画面预览，套用时保留已有录音、时间轴和附加图层。';
 }};
}
