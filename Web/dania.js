// Audio scheduling adapted from dsh-dania-theme. See Dania-LICENSE.txt.
// Each image uses one composition clock for strokes, captions and decoded recordings.
async function prepareLines(recipe,custom) {
 const root=custom?'custom/'+id+'/':'voice/';
 const rows=custom?custom.lines:await readJSON(root+id+'.json');
 if(custom&&rows.length===0)return {ctx:null,takes:[]};
 if(!Array.isArray(rows)||rows.length!==2)throw Error('Two lines required');
 const ctx=new AudioContext({latencyHint:'interactive'});
 try {
   const takes=await Promise.all(rows.map(async(row,i)=>{
      if(custom?!new RegExp('^take'+(i+1)+'[.](?:wav|mp3|ogg|m4a)$').test(row.file):row.file!==id+'-'+(i+1)+'.ogg')throw Error('Unexpected audio file');
      const r=await fetch(root+row.file);if(!r.ok)throw Error('Missing local audio');
      const clip=await ctx.decodeAudioData(await r.arrayBuffer());
      const cue=custom?{}:recipe.lines[i];
      const seconds=Math.min(clip.duration,cue.end||Infinity);
      if(!(seconds>=.15&&seconds<=12))throw Error('Invalid take length');
      return {clip,seconds,volume:Math.min(1,(cue.volume||1)*.65),by:String(row.by||''),text:String(row.text||'')};
   }));
   if(takes[0].seconds+takes[1].seconds>17)throw Error('Keep the two takes under 17 s combined');
   await ctx.resume();return {ctx,takes};
 }catch(e){ctx.close();throw e}
}
function fitPhoto(img){
 const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1080;
 const g=canvas.getContext('2d'),w=img.width,h=img.height;
 g.imageSmoothingQuality='high';
 for(const cover of [true,false]){
    const scale=cover?Math.max(1990/w,1150/h):Math.min(1920/w,1080/h);
    g.filter=cover?'blur(24px) brightness(.58)':'none';
    g.drawImage(img,(1920-w*scale)/2,(1080-h*scale)/2,w*scale,h*scale);
 }
 return canvas;
}
async function runBoot(recipe){
 let custom=null,url=recipe.files[0].replace(/^Web\//,'');
 if(imported){
    const root='custom/'+id+'/';
    custom=await readJSON(root+'config.json');
    if(!/^photo[.](?:jpg|jpeg|webp|png)$/.test(custom.photo))throw Error('Invalid asset');
    url=root+custom.photo;
    const focus=custom.focus.map(x=>Math.min(.95,Math.max(.05,+x)));
    recipe={...recipe,custom:true,month:null,focus,start:focus,side:custom.side,credit:'',
     motion:{...recipe.motion,detail:[focus[0]*1920,focus[1]*1080],center:[960,530],radius:150,zoom:2.95}};
 }
 const [src,bank]=await Promise.all([readPlate(custom?'':id,url),prepareLines(recipe,custom)]);
 const {ctx,takes}=bank;
 let photo=custom?fitPhoto(src):src;
 let art,mask;
 if(!custom){
    try{[art,mask]=await Promise.all([readJSON('ink/'+id+'.json'),readPlate('','ink/'+id+'.png')])}catch{}
 }
 if(!mask||!art)[art,mask]=traceStill(photo,recipe);
 let film;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!reduce)try{film=createFilm(custom?'user-'+id:id,recipe,photo,art,mask,takes);film.draw(.06)}
 catch(e){send('drawing fallback '+String(e).slice(0,92))}
 if(!film){
   const out=document.createElement('canvas');out.width=1920;out.height=1080;
   const g=out.getContext('2d'),still=fitPhoto(photo);
   const spec={speak:.22,gap:recipe.gap,end:takes.length?.97+takes[0].seconds+recipe.gap+takes[1].seconds:4};
   film={out,spec,draw:t=>{
     g.drawImage(still,0,0);
     const second=spec.speak+(takes[0]?.seconds||0)+spec.gap;
     const line=t>=second?takes[1]:t>=spec.speak?takes[0]:null;
     g.font='600 35px "Microsoft YaHei UI"';g.fillStyle='#ffffff';g.shadowColor='#000';g.shadowBlur=7;
     if(line)g.fillText([line.by,line.text].filter(Boolean).join('  '),92,906,1380);
     g.fillText('Codex   '+Math.min(100,Math.floor(t/(spec.end-.2)*100))+'%',92,991);
     g.fillRect(92,1013,430*Math.min(1,t/(spec.end-.2)),4);
   }};
   film.draw(0);
 }
 const {draw,out,spec}=film;out.id='movie';document.body.append(out);
 let closed=false;
 window.addEventListener('pagehide',()=>{closed=true;if(ctx)ctx.close()},{once:true});
 const now=()=>ctx?ctx.currentTime:performance.now()/1000;
 const start=now()+.045;
 const cues=[spec.speak,spec.speak+(takes[0]?.seconds||0)+spec.gap];
 takes.forEach((v,i)=>{
    const node=ctx.createBufferSource(),gain=ctx.createGain();node.buffer=v.clip;
    gain.gain.value=v.volume;node.connect(gain).connect(ctx.destination);
    node.start(start+cues[i],0,v.seconds);
 });
 audio=true;ready();
 let active=0,previous=-1;
 function advance(){
   if(done||closed)return;
   const t=Math.max(0,now()-start);
   if(active<takes.length&&t>=cues[active])send('cue '+(++active)+' at='+t.toFixed(3));
   if(t>=spec.end){finish();return}
   if(t-previous>=.012){draw(t);previous=t}
   requestAnimationFrame(advance);
 }
 requestAnimationFrame(advance);
}
