import {openSource} from './lib/media.mjs?v=atelier1';
import {shotsFor} from './storyboard.mjs?v=anime1';
import {animeFX,paintAnime} from './anime-fx.mjs?v=anime1';
import {stickers,drawSticker} from './stickers.mjs?v=anime1';
import {decodeSticker,frameAt} from './sticker-frames.mjs?v=anime1';

export const stickerKey=type=>typeof type==='string'&&type.startsWith('sticker_')&&Object.hasOwn(stickers,type.slice(8))?type.slice(8):'';
export const visualLayer=l=>l.type==='image'||!!stickerKey(l.type);

export const allShots=Object.freeze(Array.from({length:12},(_,i)=>i));
export const effects={
 petals:['樱花','环境'],leaf:['枫叶','环境'],flakes:['雪片','环境'],shower:['细雨','环境'],firefly:['萤火','环境'],
 ray:['斜阳','光影'],glow:['柔光','光影'],spark:['星芒','光影'],trail:['流星','光影'],leak:['漏光','光影'],
 ripple:['涟漪','转场'],veil:['雾幕','转场'],flash:['白闪','转场'],blades:['百叶','转场'],
 zoom:['轻推','镜头'],pull:['拉远','镜头'],slide:['横移','镜头'],focus:['暗角','镜头'],
 ...animeFX,
 ...Object.fromEntries(Object.entries(stickers).map(([id,s])=>['sticker_'+id,[s.name,'贴纸']]))
};
export const motions={still:'静止',path:'自定起点与终点',float:'悬浮',rise:'上移',pan:'横移',zoom:'推进',pull:'拉远',spin:'微旋',beat:'随声起伏'};
export const blends={'source-over':'普通',screen:'滤色',multiply:'正片叠底',overlay:'叠加','soft-light':'柔光'};
const cap=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const smooth=x=>{x=cap(x);return x*x*(3-2*x)};
const {PI,sin,cos}=Math;
const rnd=n=>{let a=sin(78.233*n+9.08)*43758.5453;return a-Math.floor(a)};
const canvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
let uid=0;
export const nextId=()=>Date.now().toString(36)+'-'+(++uid);
export function newLayer(type,shots,extra={}){
 const image=type==='image',anime=Object.hasOwn(animeFX,type),sticker=stickerKey(type);
 return {id:nextId(),type,shots:[...shots],hidden:false,depth:anime?'back':'front',opacity:image||sticker?100:anime?animeFX[type][2]:76,x:sticker?84:50,y:sticker?30:50,
  scale:image?42:sticker?17:100,speed:100,angle:0,motion:image?'float':'still',blend:'source-over',...extra};
}
export function effectPlan(key,variant,indices=allShots){
 const types={
  spring:['petals','ray','spark'],wisteria:['petals','glow','veil'],maple:['leaf','ray','leak'],
  rain:['shower','ripple','leaf'],snow:['flakes','spark','veil'],ripple:['ripple','glow','spark'],
  meteor:['trail','spark','glow'],aurora:['spark','veil','trail'],binary:['blades','spark','slide'],
  train:['slide','ray','leak'],grove:['ray','firefly','glow'],butterfly:['petals','firefly','ray'],
  fireflies:['firefly','ray','spark'],ink:['veil','ripple','leaf'],lantern:['glow','leak','firefly']
 }[key]||['spark','ray','leak'];
 const reels=[
  [[1,4,'glow'],[4,8,types[0]],[7,10,types[1]]],
  [[0,3,'spark'],[3,6,types[1]],[5,9,types[2]],[8,11,'focus']],
  [[0,4,'pull'],[3,7,types[2]],[6,10,types[0]],[9,11,'glow']]
 ];
 return reels[variant%3].map(([a,b,k],i)=>newLayer(k,indices.filter(n=>n>=a&&n<=b),{
  auto:true,depth:i===1?'back':'front',opacity:i===2?65:54,x:i===0?37:58,y:i===0?39:46
 })).filter(l=>l.shots.length);
}
const artCache=new WeakMap();
export async function loadLayer(file){
 if(!file||file.size>24*1024*1024)throw Error('单张图层上限为 24 MB，请换用较小的图片。');
 if(artCache.has(file))return artCache.get(file);
 const first=await decodeSticker(file);
 if(first){artCache.set(file,first);return first}
 const source=await openSource(file);
 try{
  const art=await source.render(1);
  const f=Math.min(1,2304/Math.max(art.width,art.height));
  const layer=canvas(Math.max(1,Math.round(art.width*f)),Math.max(1,Math.round(art.height*f)));
  const g=layer.getContext('2d');g.imageSmoothingQuality='high';
  g.drawImage(art,0,0,layer.width,layer.height);artCache.set(file,layer);return layer;
 }finally{await source.dispose()}
}
export async function prepareLayers(layers=[]){
 for(const l of layers)if(l.type==='image')await loadLayer(l.file);
}
export function titleOf(layer){return layer.type==='image'?(layer.credit?.title||layer.file?.name||'图片图层'):effects[layer.type]?.[0]||'动效'}
export function labelShots(shots){
 const spans=[];
 for(const i of [...new Set(shots)].sort((a,b)=>a-b)){
  const p=spans.at(-1);
  if(p&&i===p[1]+1)p[1]=i;else spans.push([i,i]);
 }
 return shots.length===12?'全片':spans.map(([a,b])=>String(a+1)+(a===b?'':'–'+(b+1))).join('、')+' 镜';
}
function spanOf(layer,at,cuts){
 const slots=layer.span||layer.shots;
 if(layer.hidden||!layer.shots.includes(at))return;
 let a=at,b=at;
 while(a>0&&slots.includes(a-1))a--;
 while(b<11&&slots.includes(b+1))b++;
 return [cuts[a].start,cuts[b].stop];
}
function bloom(g,x,y,n,color){
 const gradient=g.createRadialGradient(x,y,0,x,y,n);
 gradient.addColorStop(0,color);gradient.addColorStop(1,color.slice(0,7)+'00');
 g.fillStyle=gradient;g.fillRect(x-n,y-n,n*2,n*2);
}
// Two local keyframes per continuous shot range. Hold position through each
// fade, so both endpoints stay visible even when the source has a long tail.
function tween(l,u){
 if(!visualLayer(l)||l.motion!=='path')return l;
 const f=l.easing==='linear'?u:l.easing==='in'?u*u:l.easing==='out'?1-(1-u)**2:smooth(u);
 const at=k=>l[k]+((l[k+'2']??l[k])-l[k])*f;
 return {...l,x:at('x'),y:at('y'),scale:at('scale'),angle:at('angle')};
}
function imm(g,l,time,u,weight,pulse,w,h,local){
 const x=l.x*.01*w,y=l.y*.01*h,z=l.scale/100,t=time*l.speed/100;
 const alpha=weight*l.opacity/100;
 if(alpha<=0)return;
 g.save();g.globalAlpha=alpha;g.globalCompositeOperation=l.blend;
 const sticker=stickerKey(l.type),clock=local*l.speed/100;
 const media=l.type==='image'?frameAt(l.file,clock,artCache.get(l.file)):null;
 const m=l.motion;
 g.translate(x+(m==='pan'?.18*w*(u-.5):0),y+(m==='float'?sin(t*1.7)*11:m==='rise'?(1-u)*.13*h:0));
 g.rotate(l.angle*PI/180+(m==='spin'?.12*sin(t*1.17):0));
 const k=(m==='zoom'?1+.19*u:m==='pull'?1.18-.18*u:m==='beat'?1+.085*pulse:1);
 g.scale(k,k);
 if(sticker){
  drawSticker(g,sticker,clock,0,0,w*z);
 }else if(media){
  const a=w*z,b=a*media.height/media.width;
  g.drawImage(media,-a/2,-b/2,a,b);
 }else if(l.type==='image'){
  // An absent file must never turn into a particle effect.
 }else if(Object.hasOwn(animeFX,l.type)){
  paintAnime(g,l.type,t,w,h,z,pulse,u);
 }else if(l.type==='ray'||l.type==='leak'){
  g.globalCompositeOperation=l.blend==='source-over'?'screen':l.blend;
  g.rotate(l.type==='ray'?-0.48:.29);
  const warm=l.type==='leak';
  for(let i=0;i<(warm?1:4);i++){
   const c=(warm?w*(u*1.75-1):w*(-.31+.16*i+.05*sin(.84*t+i)));
   const r=(warm?530:i%2?65:193)*z;
   const p=g.createLinearGradient(c-r,0,c+r,0);
   p.addColorStop(0,'#ffda8600');p.addColorStop(.5,warm?'#ff9c6db8':'#fff6c680');p.addColorStop(1,'#ffeda000');
   g.fillStyle=p;g.fillRect(c-r,-h*1.9,2*r,3.8*h);
  }
 }else if(l.type==='glow'){
  g.globalCompositeOperation=l.blend==='source-over'?'screen':l.blend;
  bloom(g,0,0,(532+48*sin(t*1.5)+105*pulse)*z,'#fff0b8e8');
  bloom(g,57*z,-42*z,224*z,'#fff8dfad');
 }else if(l.type==='focus'){
  const g1=g.createRadialGradient(0,0,75*z,0,0,w*.6*z);
  g1.addColorStop(0,'#06162200');g1.addColorStop(.36,'#06162200');g1.addColorStop(1,'#061622cd');g.fillStyle=g1;g.fillRect(-w,-h,2*w,2*h);
 }else if(l.type==='ripple'){
  g.scale(1,.57);g.lineWidth=3;g.strokeStyle='#f3fcff';
  for(let n=0;n<4;n++){
   const a=(.56*t+n/4)%1;g.globalAlpha=alpha*sin(a*PI);
   g.beginPath();g.arc(0,0,1+a*a*823*z,0,2*PI);g.stroke();
  }
 }else if(['veil','flash','blades'].includes(l.type)){
  g.globalAlpha=alpha*Math.pow(sin(u*PI),l.type==='flash'?14:3);
  if(l.type==='blades'){
   g.rotate(-.27);g.fillStyle='#e9faf7';
   for(let i=-12;i<13;i++)g.fillRect(i*116-80*u,-h*2,100* Math.sin(u*PI)**2,h*4);
  }else if(l.type==='flash'){g.fillStyle='#fff';g.fillRect(-w,-h,2*w,2*h)}
  else for(let i=0;i<5;i++)bloom(g,(u*2.4-1.2)*w+(i-2)*202,(i-2)*216,663*z,'#f3f8fffb');
 }else {
  const kind=l.type,count=kind==='shower'?122:kind==='trail'?7:kind==='spark'?22:37;
  for(let i=0;i<count;i++){
   const a=rnd(i+5),b=rnd(i+90),s=.36+rnd(i+270)*.98;
   const f=(b+t*s*(kind==='trail'?.41:kind==='shower'?.77:.087))%1;
   const tx=(a-.5)*w+34*sin(t*s+i),ty=(f-.5)*(h+90)*(kind==='firefly'?-1:1);
   g.save();g.translate(tx,ty);g.scale(z*s,z*s);
   g.globalAlpha=alpha*Math.min(1,10*f,10*(1-f))*(.68+.29*a);
   if(kind==='petals'||kind==='leaf'){
    g.rotate(i+t*s);g.scale(.66+.32*sin(i+2.5*t),1);
    g.fillStyle=kind==='leaf'?(i%2?'#e84d23':'#ffaf46'):(i%2?'#ffbfdc':'#fff0f6');
    g.beginPath();
    if(kind==='leaf'){
     g.moveTo(0,22);
     for(const [lx,ly] of [[-4,9],[-22,3],[-11,1],[-15,-13],[-5,-6],[0,-26],[7,-7],[17,-12],[12,1],[22,4],[2,9]])g.lineTo(lx,ly);
    }else{
     g.moveTo(0,17);g.bezierCurveTo(-8,11,-16,-7,-4,-16);g.lineTo(0,-11);g.lineTo(4,-16);g.bezierCurveTo(14,-8,12,8,0,17);
    }g.closePath();g.fill();
   }else if(kind==='shower'){
    g.lineWidth=1.7;g.strokeStyle='#cdefff';g.beginPath();g.moveTo(0,0);g.lineTo(-8,39);g.stroke();
   }else if(kind==='trail'){
    g.translate(-f*793+400,-100);g.rotate(-.48);g.globalAlpha*=sin(f*PI);
    const p=g.createLinearGradient(0,0,208,0);p.addColorStop(0,'#f2ffff');p.addColorStop(1,'#92ccff00');
    g.fillStyle=p;g.fillRect(0,0,208,2.7);bloom(g,0,0,24,'#efffffdf');
   }else if(kind==='spark'){
    const r=(11+9*sin(t*3+i)+13*pulse);
    g.fillStyle='#fff6dc';g.beginPath();g.moveTo(0,-r);g.quadraticCurveTo(1,0,r,0);g.quadraticCurveTo(1,0,0,r);g.quadraticCurveTo(-1,0,-r,0);g.quadraticCurveTo(-1,0,0,-r);g.fill();
   }else{
    if(kind==='firefly')bloom(g,0,0,27,'#faff87df');
    g.beginPath();g.arc(0,0,kind==='firefly'?4.4:3.6,0,2*PI);g.fillStyle=kind==='firefly'?'#fffed3':'#ffffff';g.fill();
   }
   g.restore();
  }
 }
 g.restore();
}

// All overlay strokes are deterministic and use absolute time. Adjacent cells
// use one shared envelope instead of starting the particle system twelve times.
export function compositor(mask,W,H,options){
 let scratch,scratchCtx,subject;
 const cuts=shotsFor(options.end,options.penEnd,[],options.story);
 const pointMask=()=>{
  if(subject)return subject;
  subject=canvas(mask.width,mask.height);
  const c=subject.getContext('2d'),data=mask.getContext('2d').getImageData(0,0,mask.width,mask.height);
  for(let i=0;i<data.data.length;i+=4)data.data[i+3]=data.data[i];
  c.putImageData(data,0,0);return subject;
 };
 return (g,time,cam)=>{
  const layers=options.layers||[];
  if(!layers.length)return;
  const at=cuts.findIndex(({stop})=>time<stop);
  let pulse=0;
  if(options.rhythm?.enabled)for(const t of options.rhythm.accents)pulse=Math.max(pulse,Math.exp(-(((t-time)/.125)**2)));
  let hasBack=false,hasFront=false,z=1,tx=0,ty=0;
  const pw=g.canvas.width,ph=g.canvas.height;
  function drawLayer(ctx,l,span){
   const [start,end]=span,duration=end-start,local=time-start,u=cap(local/duration);
   const fade=Math.min(.205,duration*.3);
   const intro=start<=0?0:fade,outro=end>=options.end?0:fade;
   const weight=(intro?smooth(local/intro):1)*(outro?smooth((end-time)/outro):1);
   imm(ctx,tween(l,cap((local-intro)/(duration-intro-outro))),time,u,weight,pulse,W,H,local);
  }
  for(const l of layers){
   const span=spanOf(l,at<0?11:at,cuts);if(!span)continue;
   if(['zoom','pull','slide'].includes(l.type)){
    const [start,end]=span,duration=end-start,local=time-start,u=cap(local/duration);
    const fade=Math.min(.205,duration*.3);
    const weight=(start<=0?1:smooth(local/fade))*(end>=options.end?1:smooth((end-time)/fade));
    const zoom=1+weight*l.opacity/100*(l.scale/100)*.16*(l.type==='zoom'?u:l.type==='pull'?1-u:.91);
    const x=l.type==='slide'?u:l.x/100;
    const px=-x*W*(zoom-1),py=-l.y*.01*H*(zoom-1);
    z*=zoom;tx=tx*zoom+px;ty=ty*zoom+py;
    continue;
   }
   if(l.depth==='back')hasBack=true;else hasFront=true;
  }
  // The painting coordinates are logical. Snapshot at the physical pixel
  // dimensions and resample once, even with multiple camera moves. Reuse
  // that same buffer for the masked pass to bound memory on 4K exports.
  if((z!==1||hasBack)&&(!scratch||scratch.width!==pw||scratch.height!==ph)){
   scratch=canvas(pw,ph);scratchCtx=scratch.getContext('2d');
   scratchCtx.imageSmoothingQuality='high';
  }
  if(z!==1){
   scratchCtx.save();scratchCtx.globalCompositeOperation='copy';
   scratchCtx.drawImage(g.canvas,0,0,pw,ph);scratchCtx.restore();
   g.drawImage(scratch,tx,ty,W*z,H*z);
  }
  if(hasBack){
   const backCtx=scratchCtx;
   backCtx.save();backCtx.clearRect(0,0,pw,ph);
   backCtx.setTransform(pw/W,0,0,ph/H,0,0);
   for(const l of layers){
    if(l.depth!=='back'||['zoom','pull','slide'].includes(l.type))continue;
    const span=spanOf(l,at<0?11:at,cuts);if(span)drawLayer(backCtx,l,span);
   }
   backCtx.globalCompositeOperation='destination-out';
   backCtx.transform(z,0,0,z,tx,ty);
   // Dialogue camera motion surrounds the scene, including both panes. Keep
   // that transform on the matte only; front decals stay screen-anchored.
   const nudge=cam.nudge;
   if(nudge)backCtx.transform(nudge.z,0,0,nudge.z,nudge.tx,nudge.ty);
   const erase=c=>backCtx.drawImage(pointMask(),c.tx,c.ty,W*c.z,H*c.z);
   if(cam.split){
    const {left,right,clip}=cam.split;
    for(const c of [left,right]){
     backCtx.save();clip(backCtx,c===left);erase(c);backCtx.restore();
    }
   }else erase(cam);
   backCtx.restore();
   g.drawImage(scratch,0,0,W,H);
  }
  if(hasFront)for(const l of layers){
   if(l.depth==='back'||['zoom','pull','slide'].includes(l.type))continue;
   const span=spanOf(l,at<0?11:at,cuts);if(!span)continue;
   drawLayer(g,l,span);
  }
 };
}
