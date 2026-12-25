// Adapted from the dsh-dania-theme opening. See Dania-LICENSE.txt.
// Decode only the two recorded takes belonging to the selected scene.
async function prepareLines(){
 const rows=await readJSON('voice/'+id+'.json');
 if(!Array.isArray(rows)||rows.length!==2)throw Error('Two lines required');
 const ctx=new AudioContext({latencyHint:'interactive'});
 try{
  const takes=await Promise.all(rows.map(async (row,i)=>{
    if(row.file!==id+'-'+(i+1)+'.ogg')throw Error('Unexpected voice file');
    const src=await fetch('voice/'+row.file);
    if(!src.ok)throw Error('Missing voice '+(i+1));
    const clip=await ctx.decodeAudioData(await src.arrayBuffer());
    const cue=recipe.lines[i],end=Math.min(clip.duration,cue.end||Infinity);
    if(!(end>.15&&end<=12))throw Error('Unexpected recording duration');
    return {clip,end,volume:Math.min(1,Math.max(.05,cue.volume*.55)),by:row.by,text:row.text}
  }));
  if(ctx.state!=='running')await ctx.resume();
  return {ctx,takes}
 }catch(e){ctx.close();throw e}
}
function runBoot(onDone,bank){
 const {ctx,takes}=bank;
 const el=document.getElementById('dn-boot');
 const {title,focus:[x,y],accent,side,framed,weather,credit}=recipe;
 el.style.setProperty('--accent',accent);
 el.innerHTML='<div class="scene"><img alt=""><div class="shade"></div><section><div class="label"><i></i><span></span></div><h1></h1><p></p></section><small></small></div>';
 const scene=el.firstChild;
 let img=scene.querySelector('img');
 scene.classList.add(side);
 if(framed){
   el.classList.add('framed');
   if(calendar)scene.classList.add('month');
   const art=Pencil.plate();
   el.style.setProperty('--ratio',art.width/art.height);
   if(art.tagName==='CANVAS'){
     const copy=document.createElement('canvas');
     copy.width=art.width;copy.height=art.height;copy.getContext('2d').drawImage(art,0,0);
     img.replaceWith(copy);img=copy;
   }
   atmosphere(scene,weather);
 }
 if(img.tagName==='IMG')img.src=photoPath;
 img.className='plate';
 img.style.objectPosition=img.style.transformOrigin=x*100+'% '+y*100+'%';
 const speaker=scene.querySelector('.label span'),sub=scene.querySelector('p');
 scene.querySelector('h1').textContent=calendar?'':title;
 scene.querySelector('small').textContent=credit||'';
 const gap=Math.min(.85,Math.max(.16,recipe.gap||.32));
 const second=takes[0].end+gap;
 const duration=Math.max(3.52,second+Math.max(1.35,takes[1].end)+.42);
 let ending=false,active=-1;
 function release(){
    if(ending)return;
    ending=true; Pencil.stop();
    if(ctx.state!=='closed')ctx.close();
 }
 window.addEventListener('pagehide',release,{once:true});
 function show(i,t){
   active=i;
   const line=takes[i];
   speaker.textContent=line.by;
   sub.textContent=line.text;
   sub.classList.remove('pause');
   sub.animate([{opacity:0,transform:'translateY(.16em)'},{opacity:1,transform:'none'}],
      {duration:145,easing:'ease-out'});
   audio=true;
   send('cue '+(i+1)+' speaker='+line.by+' at='+t.toFixed(3)+' duration='+line.end.toFixed(3));
 }
 function speak(){
   const start=ctx.currentTime+.02;
   // Both sources and both captions share a single playback clock.
   takes.forEach((line,i)=>{
     const node=ctx.createBufferSource(),gain=ctx.createGain();
     node.buffer=line.clip;
     gain.gain.value=line.volume;
     node.connect(gain).connect(ctx.destination);
     node.start(start+(i?second:0),0,line.end);
   });
   scene.classList.add('speaking');
   gauge(el,side,accent,()=>[Math.max(0,ctx.currentTime-start),duration],0);
   function sync(){
     if(ending||done)return;
     const t=ctx.currentTime-start;
     if(t>=second&&active!==1)show(1,t);
     else if(t>=0&&active<0)show(0,t);
     if(active===0&&t>=second-Math.min(.2,gap-.025))sub.classList.add('pause');
     if(t>=duration){
       release();el.classList.add('dn-out');
       setTimeout(onDone,260);
     }else requestAnimationFrame(sync);
   }
   requestAnimationFrame(sync);
 }
 Pencil.play(el,[x,y],()=>scene.classList.add('colored'),speak);
}
