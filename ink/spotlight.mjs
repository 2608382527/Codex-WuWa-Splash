import {createInk} from './pen.mjs?v=2.0';
import {travelling} from './travel.mjs?v=2.0';

// One preview clock at most. Nothing runs while the cards are idle.
const posters={night:.493,astral:.657,sea:.619,petals:.649,signal:.649,summit:.651};
const example={night:0,astral:15,sea:2,petals:4,signal:11,summit:3};
import {palettes} from './library.mjs?v=2';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let active,raf;
function stop(){
 cancelAnimationFrame(raf);active?.restore();active=null
}
for(const link of document.querySelectorAll('#inkScenes a')){
 const turn=new URL(link.href).searchParams.get('turn');
 if(!travelling.some(([id])=>id===turn))continue;
 const canvas=document.createElement('canvas');
 canvas.width=384;canvas.height=172;canvas.setAttribute('aria-hidden','true');
 const paint=createInk(canvas,{turn,ending:'hold',duration:1,text:'hello world',colors:palettes[example[turn]][1]});
 const restore=()=>paint(posters[turn]);
 link.prepend(canvas);restore();
 const start=()=>{
  if(reduced.matches||active?.link===link)return;
  stop();active={link,restore};const from=performance.now();
  function tick(now){
   const t=.403+Math.max(0,now-from)/4400;
   paint(Math.min(t,.88));
   if(t<.88)raf=requestAnimationFrame(tick)
  }
  raf=requestAnimationFrame(tick)
 };
 link.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')start()});
 link.addEventListener('focus',start);
 for(const event of ['pointerleave','blur'])link.addEventListener(event,()=>{if(active?.link===link)stop()})
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
