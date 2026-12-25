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
