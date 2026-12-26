// Animated image layers are sampled by media time, not by a live <img>.
// No additional codecs, URLs, workers or remote services.
const metadata=new WeakMap();
export const loopInfo=file=>metadata.get(file);
const rgb24=(a,p)=>a[p]+a[p+1]*256+a[p+2]*65536;
const ascii=(a,p,n=4)=>String.fromCharCode(...a.subarray(p,p+n));
const limited=()=>globalThis.navigator?.deviceMemory<=4||globalThis.matchMedia?.('(pointer:coarse)').matches;
const maxFrames=420;

// Scan timing records before decoding. This step preserves variable frame
// delays even when the total frame count exceeds the decoded-image budget.
function inspect(a){
 const d=new DataView(a.buffer,a.byteOffset,a.byteLength),u16=p=>d.getUint16(p,true);
 const waits=[];let width,height,type;
 if(ascii(a,0,3)==='GIF'){
  width=u16(6);height=u16(8);type='image/gif';
  let pos=13,delay=100;
  const skipTable=flags=>{if(flags&128)pos+=6<<(flags&7)};
  skipTable(a[10]);
  while(pos<a.length&&waits.length<=maxFrames){
   const kind=a[pos++];
   if(kind===0x21){
    if(a[pos++]===0xf9&&a[pos]===4)delay=u16(pos+2)*10;
   }else if(kind===0x2c){
    waits.push(delay<=10?100:delay);delay=100;
    pos+=9;skipTable(a[pos-1]);pos++;
   }else break;
   while(pos<a.length&&a[pos])pos+=1+a[pos];
   pos++;
  }
 }else if(ascii(a,0)==='RIFF'&&ascii(a,8)==='WEBP'&&ascii(a,12)==='VP8X'&&(a[20]&2)){
  type='image/webp';width=1+rgb24(a,24);height=1+rgb24(a,27);
  for(let p=12;p+8<=a.length&&waits.length<=maxFrames;){
   const len=d.getUint32(p+4,true);
   if(ascii(a,p)==='ANMF'&&len>=16)waits.push(rgb24(a,p+20)||100);
   p+=8+len+(len&1);
  }
 }else if(ascii(a,1,3)==='PNG'){
  type='image/png';width=d.getUint32(16);height=d.getUint32(20);
  let animated=false;
  for(let p=8;p+12<=a.length&&waits.length<=maxFrames;){
   const len=d.getUint32(p),name=ascii(a,p+4);
   if(name==='acTL')animated=true;
   if(name==='IDAT'&&!animated)break;
   if(name==='fcTL'&&len===26){
    const delay=1000*d.getUint16(p+28)/(d.getUint16(p+30)||100);
    waits.push(delay||100);
   }
   p+=12+len;
  }
 }else return null;
 if(waits.length<2)return null;
 return {width,height,type,waits};
}
function staticNote(file,note){
 metadata.set(file,{note:note+'，仅使用首帧'});return null;
}
export async function decodeSticker(file){
 const header=new Uint8Array(await file.slice(0,36).arrayBuffer());
 if(!['GIF8','RIFF','\x89PNG'].includes(ascii(header,0)))return null;
 const raw=await file.arrayBuffer();
 let info;
 try{info=inspect(new Uint8Array(raw))}catch{return null}
 if(!info)return null;
 const {type,width,height,waits}=info;
 if(!width||!height||width*height>64e6||Math.max(width,height)>16384)throw Error('动图尺寸异常，请换用较小的文件。');
 const compact=limited(),budget=(compact?2:5)*1024*1024;
 if(waits.length>maxFrames||width*height*waits.length>(compact?42e6:96e6)||width*height>6e6)
  return staticNote(file,'动图过长或尺寸过大');
 const Decoder=globalThis.ImageDecoder;
 if(!Decoder)return staticNote(file,'浏览器不支持动态解码');
 let decoder;
 try{
  if(!await Decoder.isTypeSupported(type))return staticNote(file,'此格式无法动态解码');
  decoder=new Decoder({data:raw,type,preferAnimation:true});
  await decoder.tracks.ready;
  const track=decoder.tracks.selectedTrack;
  if(!track||track.frameCount!==waits.length)return staticNote(file,'浏览器未读出完整动画');
  const count=Math.min(waits.length,compact?32:64);
  const factor=Math.min(1,Math.sqrt(budget/(count*width*height*4)),640/Math.max(width,height));
  const w=Math.max(1,Math.floor(width*factor)),h=Math.max(1,Math.floor(height*factor));
  const starts=[0];
  for(const wait of waits)starts.push(starts.at(-1)+wait);
  const frames=[],times=[];
  for(let i=0;i<count;i++){
   const index=Math.round(i*(waits.length-1)/(count-1));
   const {image}=await decoder.decode({frameIndex:index,completeFramesOnly:true});
   try{
    const frame=Object.assign(document.createElement('canvas'),{width:w,height:h});
    const g=frame.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(image,0,0,w,h);
    frames.push(frame);times.push(starts[index]);
   }finally{image.close()}
   if(i%8===7)await new Promise(resolve=>setTimeout(resolve,0));
  }
  const duration=starts.at(-1);
  metadata.set(file,{duration,frames,times,note:'动图 · '+(duration/1000).toFixed(2)+' 秒循环'+(count<waits.length?' · 已采样':'')});
  return frames[0];
 }catch{return staticNote(file,'此动画解码失败')}
 finally{if(decoder)decoder.close()}
}
export function frameAt(file,time,fallback){
 const loop=metadata.get(file);
 if(!loop?.frames)return fallback;
 const at=Math.max(0,time*1000)%loop.duration;
 let lo=0,hi=loop.frames.length;
 while(hi>lo+1){
  const m=(lo+hi)>>1;
  if(loop.times[m]<=at)lo=m;else hi=m;
 }
 return loop.frames[lo];
}
