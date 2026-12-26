// Keep the unmodified recording for undo, manual playback and drafts.
const trimmed=new WeakMap();
export function trimSpeech(buffer) {
 if(trimmed.has(buffer))return trimmed.get(buffer);
 const rate=buffer.sampleRate,window=Math.max(1,Math.round(rate*.01));
 const rms=new Float32Array(Math.ceil(buffer.length/window));
 let peak=0;
 for(let ch=0;ch<buffer.numberOfChannels;ch++){
  const data=buffer.getChannelData(ch);
  for(let i=0,n=0;i<data.length;i+=window,n++){
   const end=Math.min(i+window,data.length);
   let power=0;
   for(let j=i;j<end;j++)power+=data[j]*data[j];
   rms[n]=Math.max(rms[n],Math.sqrt(power/(end-i)));
   peak=Math.max(peak,rms[n]);
  }
 }
 // Require a run rather than a click. Leave breathing room around quiet consonants.
 const limit=Math.max(.0015,Math.min(.009,peak*.033));
 let left=-1,right=-1;
 for(let k=0;k<rms.length-1;k++){
  if(rms[k]<limit||rms[k+1]<limit)continue;
  if(left<0)left=k;
  right=k+2;
 }
 let result=buffer;
 if(left>=0){
  const first=Math.max(0,(left-8)*window),last=Math.min(buffer.length,(right+14)*window);
  if(last-first>=rate*.18&&last-first<=buffer.length-rate*.08){
   result=new AudioBuffer({length:last-first,sampleRate:rate,numberOfChannels:buffer.numberOfChannels});
   for(let ch=0;ch<buffer.numberOfChannels;ch++)
    result.copyToChannel(buffer.getChannelData(ch).subarray(first,last),ch);
  }
 }
 trimmed.set(buffer,result);
 return result;
}

// The same PCM buffer feeds playback and the AAC encoder. Summing rather than
// assigning samples keeps both voices audible when they intersect.
export function mixVoice(list,settings){
 if(!list.some(a=>a.buffer))return null;
 const sampleRate=48000,length=Math.ceil(settings.end*sampleRate);
 const buffer=new AudioBuffer({length,numberOfChannels:2,sampleRate});
 let peak=0;
 for(const {buffer:part,start,gain=1,fadeIn=0,fadeOut=0} of list){
  if(!part||!gain)continue;
  const base=Math.max(0,Math.round(start*sampleRate)),count=Math.min(part.length,length-base);
  const up=Math.max(1,Math.round(fadeIn*sampleRate)),down=Math.max(1,Math.round(fadeOut*sampleRate));
  for(let ch=0;ch<2;ch++){
   const source=part.getChannelData(Math.min(ch,part.numberOfChannels-1)),out=buffer.getChannelData(ch);
   for(let i=0;i<count;i++){
    const level=(fadeIn&&i<up?i/up:1)*(fadeOut&&count-i<=down?(count-1-i)/down:1);
    const value=out[base+i]+source[i]*gain*.91*level;
    out[base+i]=value;peak=Math.max(Math.abs(value),peak);
   }
  }
 }
 if(peak>.985){
  const factor=.985/peak;
  for(let ch=0;ch<2;ch++){
   const out=buffer.getChannelData(ch);
   for(let i=0;i<out.length;i++)out[i]*=factor;
  }
 }
 return buffer;
}
