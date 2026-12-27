import {createCanvas} from '@napi-rs/canvas';
import {mkdtemp,writeFile,readFile,unlink,rmdir,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {constants,setPriority} from 'node:os';
import {createInk} from '../ink/pen.mjs';
import {timing,settings,titleOf} from '../ink/recipe.mjs';
import {isTravel,travelTimeline} from '../ink/travel.mjs';
import {makeBundle} from '../output.mjs';
import {ffmpeg,renders,sound,bitmap} from './workspace.mjs';

const eco=process.env.TIDE_ECO!=='0';
async function scene(r){
 if(r.ending==='photo'&&!r.image)throw Error('图片收尾需要 input 中的图像，请传入 image 文件名。');
 return settings(r,r.image?await bitmap(r.image):undefined)
}
export async function preview(r,at){
 const config=await scene(r);
 const {duration,width,height}=timing(r);
 if(at!==undefined&&at>duration)throw Error('预览时间超出片长。');
 const single=at!==undefined,wide=width>=height;
 const stamps=single?[at]:(isTravel(r.turn)?travelTimeline(r.turn,r.ending).samples:[.29,.545,.637,.715,.783,.858]).map(t=>r.duration*t);
 if(!single&&r.ending!=='hold')stamps[stamps.length-1]=duration-.01;
 const cols=single?1:3,rows=stamps.length/cols;
 const ratio=(single?1280:wide?480:450)/Math.max(width,height);
 const w=Math.round(width*ratio),h=Math.round(height*ratio),gap=single?0:4;
 const frame=createCanvas(w,h),draw=createInk(frame,config);
 const sheet=createCanvas(cols*w+(cols-1)*gap,rows*h+(rows-1)*gap),g=sheet.getContext('2d');
 g.fillStyle='#292c3b';g.fillRect(0,0,sheet.width,sheet.height);
 for(const [i,t] of stamps.entries()){
  draw(t);g.drawImage(frame,(i%cols)*(w+gap),Math.floor(i/cols)*(h+gap))
 }
 return {image:sheet.toBuffer('image/png'),stamps:stamps.map(t=>+t.toFixed(3))}
}

function command(r,voice,tmp,video){
 const {width,height,fps,duration,offset}=timing(r);
 const args=['-hide_banner','-nostdin','-v','error','-n','-filter_threads',eco?'1':'2','-hwaccel','none','-threads','1',
  '-f','rawvideo','-pix_fmt','rgba','-video_size',width+'x'+height,'-framerate',String(fps),'-i','pipe:0'];
 if(voice){
  args.push('-protocol_whitelist','file','-f',voice.format);
  if(voice.format==='mov')args.push('-enable_drefs','0');
  args.push('-threads','1','-i',tmp,'-map','0:v:0','-map','1:a:0','-af',
   'aresample=48000,adelay='+Math.round(offset*48000)+'S:all=1,apad,atrim=duration='+duration+',afade=t=out:st='+(duration-.22)+':d=0.22',
   '-c:a','aac','-b:a','192k','-ac','2','-ar','48000')
 }else args.push('-map','0:v:0','-an');
 // Convert sRGB canvas values using the same luma coefficients as the tag.
 args.push('-map_metadata','-1','-map_chapters','-1','-vf','scale=out_color_matrix=bt709,format=yuv420p',
  '-colorspace','bt709','-color_primaries','bt709','-color_trc','iec61966-2-1',
  '-c:v','libx264','-preset','veryfast','-threads',eco?'1':'6','-crf','16','-movflags','+faststart','-t',String(duration),video);
 return args
}

async function encode(r,config,voice,tmp,video,signal,progress){
 const {width,height,fps,frames}=timing(r);
 const canvas=createCanvas(width,height),draw=createInk(canvas,config);
 const child=spawn(ffmpeg,command(r,voice,tmp,video),{stdio:['pipe','ignore','pipe'],windowsHide:true,shell:false});
 if(eco&&child.pid)try{setPriority(child.pid,constants.priority.PRIORITY_LOW)}catch{/* inherited priority */}
 let detail='',writeError;
 child.stderr.on('data',chunk=>{detail=(detail+chunk.toString()).slice(-1000)});
 child.stdin.on('error',e=>{writeError=e});
 const exited=once(child,'close').then(([code])=>({code}),error=>({error}));
 const abort=()=>{child.stdin.destroy();child.kill()};
 signal?.addEventListener('abort',abort,{once:true});
 try{
  let raw;
  for(let i=0;i<frames;i++){
   signal?.throwIfAborted();
   if(writeError||child.stdin.destroyed)break;
   const t=i/fps;
   if(i===0||t<r.duration||i===Math.ceil(r.duration*fps)){
    draw(t);
    // This buffer can alias native storage. Do not repaint until FFmpeg
    // has accepted the entire frame, even if the writable reports room.
    raw=canvas.data()
   }
   await new Promise(resolve=>child.stdin.write(raw,e=>{if(e)writeError=e;resolve()}));
   if(writeError)break;
   if(i%fps===0)await progress?.(i+1,frames)
  }
  child.stdin.end();
  const {code,error}=await exited;
  signal?.throwIfAborted();
  if(error)throw Error('无法运行 FFmpeg。请检查 TIDE_FFMPEG 和本机可执行文件。');
  if(code!==0||writeError)throw Error('视频编码失败。请检查原声、磁盘空间和 FFmpeg 的 libx264 支持。 '+detail.trim().slice(-360));
  await progress?.(frames,frames)
 }finally{
  signal?.removeEventListener('abort',abort);
  if(child.exitCode===null&&!child.killed)abort();
  await exited;
  canvas.width=1
 }
}

export async function render(r,{bundle=true,signal,progress}={}){
 signal?.throwIfAborted();
 const config=await scene(r),voice=r.audio?await sound(r.audio):null;
 const {width,height,duration,fps,offset}=timing(r);
 const dir=await mkdtemp(join(renders,r.turn+'-'));
 const video=join(dir,'splash.mp4'),draft=join(dir,'plan.tide.json'),zip=join(dir,'codex.zip'),tmp=join(dir,'.original');
 const result={video,draft,width,height,duration,fps,turn:r.turn,audio:!!voice};
 let completed=false;
 try{
  if(voice)await writeFile(tmp,voice.data,{flag:'wx',mode:0o600});
  await encode(r,config,voice,tmp,video,signal,progress);
  signal?.throwIfAborted();
  result.bytes=(await stat(video)).size;
  if(voice)result.audioStart=+offset.toFixed(4);
  if(bundle){
   if(result.bytes>200*1024**2)throw Error('视频过大，请关闭 bundle 或降低分辨率。');
   const blob=new Blob([await readFile(video)],{type:'video/mp4'});
   const file=await makeBundle(blob,{title:titleOf(r),style:'ink',turn:r.turn,width,height,fps,duration,story:'signature',fit:'contain',audio:!!voice});
   await writeFile(zip,new Uint8Array(await file.arrayBuffer()),{flag:'wx'});result.bundle=zip
  }
  await writeFile(draft,JSON.stringify(r),{flag:'wx',mode:0o600});
  signal?.throwIfAborted();
  completed=true;return result
 }finally{
  if(voice)await unlink(tmp).catch(e=>{if(e.code!=='ENOENT')throw e});
  if(!completed){
   // Only our own files, inside this request's newly created directory.
   for(const path of [video,draft,zip])await unlink(path).catch(()=>{});
   await rmdir(dir).catch(()=>{})
  }
 }
}
