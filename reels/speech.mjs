import {works} from './catalog.mjs?v=anime1';
// Decode only a requested finished reel, not a separate audio pack. Limit
// retained audio to two recent titles. Do not send search terms to any host.
const recent=new Map(), loading=new Map();
async function read(work,signal){
 const id=work.id;
 if(recent.has(id)){
  const hit=recent.get(id);recent.delete(id);recent.set(id,hit);return hit;
 }
 const old=loading.get(id);
 if(old&&!old.signal?.aborted&&old.signal===signal)return old.job;
 const job=(async()=>{
  const response=await fetch(new URL(id+'.mp4',import.meta.url),{signal,credentials:'omit'});
  if(!response.ok||+response.headers.get('content-length')>36*1024**2)throw Error('成片无法载入，可重试或选择本机录音。');
  const reader=new OfflineAudioContext(1,1,48000);
  const pcm=await reader.decodeAudioData(await response.arrayBuffer());
  signal?.throwIfAborted();
  if(pcm.duration<work.duration-.15)throw Error('视频音轨不完整，请稍候再试。');
  recent.set(id,pcm);
  if(recent.size>2)recent.delete(recent.keys().next().value);
  return pcm;
 })();
 loading.set(id,{job,signal});
 try{return await job}finally{if(loading.get(id)?.job===job)loading.delete(id)}
}
function wave(buffer,name){
 const n=buffer.numberOfChannels,rate=buffer.sampleRate,bytes=2*buffer.length*n;
 const out=new ArrayBuffer(44+bytes),d=new DataView(out);
 const tag=(at,str)=>[...str].forEach((c,i)=>d.setUint8(at+i,c.charCodeAt(0)));
 tag(0,'RIFF');d.setUint32(4,36+bytes,true);tag(8,'WAVEfmt ');
 d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,n,true);
 d.setUint32(24,rate,true);d.setUint32(28,2*n*rate,true);
 d.setUint16(32,n*2,true);d.setUint16(34,16,true);tag(36,'data');d.setUint32(40,bytes,true);
 for(let ch=0;ch<n;ch++){
  const src=buffer.getChannelData(ch);
  for(let i=0;i<src.length;i++)d.setInt16(44+2*(i*n+ch),Math.round(32767*Math.max(-1,Math.min(1,src[i]))),true);
 }
 return new File([out],name,{type:'audio/wav'});
}
export async function workSpeech(id,index,signal){
 const work=works.find(a=>a.id===id);
 if(!work||![0,1].includes(index))throw Error('找不到对应对白。');
 signal?.throwIfAborted();
 const pcm=await read(work,signal);signal?.throwIfAborted();
 const {start,seconds}=work.lines[index],rate=pcm.sampleRate;
 const first=Math.round(start*rate),length=Math.round(seconds*rate);
 const buffer=new AudioBuffer({sampleRate:rate,numberOfChannels:pcm.numberOfChannels,length});
 for(let i=0;i<pcm.numberOfChannels;i++)buffer.copyToChannel(pcm.getChannelData(i).subarray(first,first+length),i);
 const file=wave(buffer,work.speaker+' · '+work.title+' '+(index+1)+'.wav');
 return {file,buffer,credit:{title:work.title+' · '+work.speaker+' '+(index+1),author:'鸣潮 · '+work.speaker,
   source:'潮绘公开成片',license:'角色原声不属于 MIT',url:'https://2608382527.github.io/Codex-WuWa-Splash/#reel-'+id,
   notice:'对白来自公开成片。请尊重原作权利，另行分享前确认使用范围。'}};
}
