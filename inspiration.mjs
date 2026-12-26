import {stories} from './direction.mjs?v=anime1';
import {presets} from './styles.mjs?v=anime1';
const $=id=>document.getElementById(id);
export const demoTitle='二月 · 向春而行的午后';
export const exampleMark={ink:[.562,.34],subject:[.734,.67]};
export const sampleLines=['幽灵来到你，身，边~','一起去拯救世界吧！'];
export const sampleSeconds=[3.69,1.41];

export async function exampleFile(){
 const response=await fetch('./reels/cal02.jpg');
 if(!response.ok)throw Error('示例暂时不可用。你仍可导入自己的图片。');
 return new File([await response.blob()],demoTitle+'.jpg',{type:'image/jpeg'});
}
// Frame an editable detail of the public poster. The captions and progress
// bar printed on the finished movie are outside this viewport.
export function exampleWindow(source){
 const c=Object.assign(document.createElement('canvas'),{width:1200,height:675});
 c.getContext('2d').drawImage(source,0,0,1200,675,0,0,1200,675);
 return c;
}
export async function demoTakes(ctx,signal){
 const r=await fetch('./reels/cal02.mp4',{signal});
 if(!r.ok)throw Error('示例成片尚未加载');
 const track=await ctx.decodeAudioData(await r.arrayBuffer());
 signal.throwIfAborted();
 if(track.duration<9.2)throw Error('示例成片不完整');
 return sampleSeconds.map((len,i)=>{
  const start=Math.round((i?7.83:3.84)*track.sampleRate);
  const buffer=ctx.createBuffer(track.numberOfChannels,Math.round(len*track.sampleRate),track.sampleRate);
  for(let ch=0;ch<track.numberOfChannels;ch++)buffer.copyToChannel(track.getChannelData(ch).subarray(start,start+buffer.length),ch);
  return {buffer,sample:true};
 });
}

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hex=c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
// Stable, separated colour clusters rather than the five most common RGB triples.
export function palette(img){
 const c=Object.assign(document.createElement('canvas'),{width:96,height:60});
 const ctx=c.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(img,0,0,96,60);
 const px=ctx.getImageData(0,0,96,60).data,groups=new Map();
 for(let i=0;i<px.length;i+=4){
  if(px[i+3]<90)continue;
  const r=px[i],g=px[i+1],b=px[i+2],k=(r>>5)*64+(g>>5)*8+(b>>5);
  const a=groups.get(k)||[0,0,0,0];a[0]+=r;a[1]+=g;a[2]+=b;a[3]++;groups.set(k,a);
 }
 const bins=Array.from(groups.values(),b=>({n:b[3],rgb:b.slice(0,3).map(v=>v/b[3])}));
 const acc=[];
 while(acc.length<5&&bins.length){
  let best=-1,idx=0;
  bins.forEach(({n,rgb},i)=>{
   const d=acc.length?Math.min(...acc.map(k=>Math.hypot(...k.map((v,j)=>v-rgb[j])))):1;
   const score=d*Math.sqrt(n)*(1+(Math.max(...rgb)-Math.min(...rgb))/75);
   if(score>best){best=score;idx=i}
  });
  acc.push(bins.splice(idx,1)[0].rgb);
 }
 if(!acc.length)acc.push([79,168,147]);
 return acc.sort((a,b)=>a.reduce((sum,v,i)=>sum+v-b[i],0));
}
export function tints(colors){
 const sorted=colors.slice().sort((a,b)=>(Math.max(...b)-Math.min(...b))-(Math.max(...a)-Math.min(...a)));
 const light=(c,f)=>hex(c.map(v=>v+(255-v)*f));
 return [light(sorted[0],.18),light(sorted[1]||sorted[0],.30),light(sorted[0],.58)];
}
export function cropTo(canvas,image,point,radius){
 const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');
 const width=Math.min(image.width,image.height*w/h,image.width*radius/460);
 const height=width*h/w;
 ctx.clearRect(0,0,w,h);
 ctx.drawImage(image,clamp(point[0]*image.width-width/2,0,image.width-width),clamp(point[1]*image.height-height/2,0,image.height-height),width,height,0,0,w,h);
}
const cousins={
 spring:['butterfly','wisteria','confetti','feather'],meteor:['aurora','orbit','binary','prism'],
 maple:['lantern','train','grove','ink'],grove:['fireflies','butterfly','train','spring'],
 lantern:['maple','train','shutter','fireflies'],snow:['feather','rain','prism','wisteria'],
 ripple:['aurora','rain','meteor','prism'],wisteria:['spring','butterfly','feather','orbit'],
 ink:['feather','shutter','snow','rain'],butterfly:['spring','grove','confetti','feather']
};
export function mountIdeas(choose){
 let data,colors,options=[],turn=0,current;
 const label=([x,y])=>x<.43?(y<.36?'左上':y>.64?'左下':'左侧'):x>.57?(y<.36?'右上':y>.64?'右下':'右侧'):(y<.36?'上方':y>.64?'下方':'中央');
 function generate(){
  const {spots,key}=data;
  const sequence=[...new Set([key,...(cousins[key]||['train','prism','ink']),...Object.keys(presets)])];
  const variants=[...new Set([data.composition?.story||'ink','build','manga','depth','split','lake','filmstrip','page','travel','aperture','starlight','fan','glitch','cue','ink'])];
  const rotation=turn%variants.length;
  options=[0,1,2].map(i=>{
   const k=sequence[(turn*3+i)%sequence.length];
   const ink=spots[(turn+i)%spots.length],radius=turn===0&&i===0?(data.composition?.radius||95):[95,135,185][i];
   const card=document.createElement('button'),img=document.createElement('canvas'),title=document.createElement('strong'),subtitle=document.createElement('small');
   img.width=266;img.height=162;cropTo(img,data.image,ink,radius);
   title.textContent=presets[k].name;const story=presets[k].opening||variants[(rotation+i)%variants.length];subtitle.textContent=stories[story][0];
   card.append(img,title,subtitle);
   card.title=label(ink)+' · '+presets[k].description;
   const secondary=(!turn&&!i&&data.composition?.secondary)||spots.find(p=>Math.abs(p[0]-ink[0])>.235)||data.composition?.secondary||data.primary.subject;
   const opt={key:k,ink,radius,subject:data.composition?.subject||data.primary.subject,secondary,story,card};
   card.onclick=()=>choose(opt);return opt;
  });
  $('proposals').replaceChildren(...options.map(o=>o.card));
  update(current);
 }
 function update(s){
  current=s;
  const {style,ink,radius}=s;
  for(const o of options)o.card.setAttribute('aria-pressed',String(s.story===o.story&&style===o.key&&String(ink)===String(o.ink)&&o.radius===radius));
  const ord=data.route?.points?.findIndex(p=>String(p)===String(ink));
  const origin=data.route?.labels?.[ord]||label(ink);
  $('planNote').textContent=presets[style].name+' · '+origin+(s.story==='ink'?'起笔':'开场');
  $('startLabel').textContent=(String(ink)===String(data.spots[0])?'自动 · ':'自选 · ')+origin;
  cropTo($('detail'),data.image,ink,radius);
 }
 $('shufflePlans').onclick=()=>{if(data){turn=(turn+1)%Object.keys(presets).length;generate()}};
 return {update,options:()=>options,set(d,s){
  data=d;current=s;turn=0;colors=palette(d.image);
  $('swatches').replaceChildren(...colors.map(rgb=>{
   const swatch=document.createElement('i');swatch.style.background=hex(rgb);swatch.title=hex(rgb);return swatch;
  }));
  generate();return tints(colors);
 }};
}
