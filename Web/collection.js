let recipe,special,calendar,photoPath;
function accentRGB(hex){return [1,3,5].map(k=>parseInt(hex.substring(k,k+2),16)/255)}
// Fine details in the negative space. The dates and lettering are always static.
function atmosphere(scene,kind){
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const layer=document.createElement('div');layer.className='weather '+kind;
 const seed=id.split('').reduce((a,c)=>(a*37+c.charCodeAt(0))%65536,7);
 let v=seed;const rand=()=>((v=(v*1664525+1013904223)>>>0)/4294967296);
 const count={rain:44,snow:26,leaf:6,petal:10,meteor:4,glint:8,flash:1,wisteria:10}[kind]||14;
 for(let k=0;k<count;k++){
  const s=document.createElement('i');
  let x=rand()*100,y=rand()*85;
  if(kind==='meteor'){x=24+rand()*48;y=rand()*34}
  if(kind==='flash'){x=73.5;y=69.4}
  if(kind==='snow'&&id==='cal01'){x=rand()*38;y=rand()*35}
  if(kind==='petal'||kind==='wisteria'){x=k%2?rand()*32:64+rand()*35;y=rand()*57}
  if(kind==='glint'&&calendar){x=27+rand()*65;y=48+rand()*32}
  s.style.cssText='left:'+x+'%;top:'+y+'%;--speed:'+(2.5+rand()*3.4)+'s;--lag:'+(-rand()*4)+'s;--size:'+(.14+rand()*.25)+'cqw;--n:'+k;
  layer.append(s);
 }
 scene.querySelector('.shade').before(layer);
}
function gauge(parent,side,color,read,showAt){
 const bar=document.createElement('div');
 bar.className='codex-meter '+side;
 bar.style.setProperty('--accent',color);
 bar.innerHTML='<div class="heading"><svg viewBox="0 0 36 32" aria-hidden="true"><path d="M10 27.5H9C4.8 27.5 2 24 2 19.9c0-3 1.4-5.3 4-6.9C6.5 7.7 10.6 4 16 4c3.7 0 6.5 1.5 8.6 4.3 5.8-.3 9.4 4.1 9.4 9.6 0 5.6-3.6 9.6-9.4 9.6H10Z"/><path d="m11 13.8 4.2 4-4.2 3.8m8.2 0h5.3"/></svg><b>Codex</b><output></output></div><div class="rail"><i></i></div>';
 parent.append(bar);
 const line=bar.querySelector('i'),num=bar.querySelector('output');
 let last=-1,percent=-1,started=false;
 function draw(now){
   if(done||!bar.isConnected)return;
   if(now-last>22){
    last=now;
    const [elapsed,total]=read(now);
    if(elapsed>=showAt&&total>0){
      if(!started){started=true;bar.classList.add('appear')}
      const q=Math.min(1,Math.max(0,elapsed/(total-.14)));
      const p=Math.floor(q*100);
      line.style.transform='scaleX('+q+')';
      if(p!==percent){percent=p;num.textContent=p+'%'}
    }
   }
   requestAnimationFrame(draw)
 }
 requestAnimationFrame(draw)
}
