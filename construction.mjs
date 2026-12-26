// A three-anchor drawing score. The first two anchors describe a connected
// object. The third introduces the rest of the subject. The scenery has its
// own clock, independent of the distance from the tip of the pen.
import {surfaceMap,paintOrder,buildMethod} from './surfaces.mjs?v=anime1';
import {detailStrokes,glint} from './pen.mjs?v=anime1';
import {identify} from './reels/match.mjs?v=anime1';
import {works} from './reels/catalog.mjs?v=anime1';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const v=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const pt=(x,y)=>[x/100,y/100];
// Values are fractions of finished poster frames. The viewport excludes any
// burned-in progress bar. The original movie is always shown in full.
const composed={
 cal01:[[69,50,74,41,54,47],['耳罩','发梢与衣领','放学的同伴','窗外冬雪']],
 cal02:[[35.2,21.8,36.2,31.8,46,43],['挥手的指尖','袖口与发带','并肩的两人','两侧花树']],
 cal03:[[64,16,54,26,72,51],['划过的流星','环形星轨','仰望的人','整片星空']],
 cal04:[[69,68,70,73,65,44],['兔耳','蛋糕边缘','橱窗前的两人','彩纸与阳光']],
 cal05:[[45,80,46,78,34,48],['纸鹤的尖喙','翅膀折痕','树下的身影','垂下的紫藤']],
 cal06:[[35,28,32,24,38,43],['安睡的侧脸','长发与肩线','长椅上的人','树影和碎光']],
 cal07:[[38,55,43,59,56,49],['信纸边角','执笔的手','桌前的身影','窗边晴光']],
 cal08:[[53,62,53,55,57,38],['篮中的山果','竹编提篮','同行的人','暮色市集']],
 cal09:[[83,82,80,80,68,51],['掌心橡果','手指和飘带','蓝发的身影','雪与竹林']],
 cal10:[[50,19,50,23,55,32],['肩上小兽','肩线与衣襟','露台上的两人','灯笼与枫叶']],
 cal11:[[59,6,60,18,54,40],['伞骨交点','伞柄与手','共伞的两人','细雨中的枫树']],
 cal12:[[65,62,63,66,71,49],['书页上的星星','翻开的书页','窗边的两人','车窗金光']],
 bubble:[[47,40,55,44,35,42],['水晶球的高光','玻璃弧面','抱球的少女','深蓝泡影']],
 camera:[[74,69,71,68,76,52],['镜头反光','机身与手指','拍照的伙伴','气球和蓝天']],
 map:[[76,71,71,74,68,51],['定位针','折叠的地图','看地图的两人','嘉年华会场']],
 letter:[[46,62,51,65,54,56],['书页边角','放松的手','倚睡的人','花房与晨光']],
 twins:[[66,66,70,61,65,35],['倒悬的玩偶','人偶关节','牵线的人','镜中光影']],
 dawn:[[27,73,30,77,31,42],['仰起的猫脸','胡须与爪尖','身边的少女','晨光与泡泡']],
 summer:[[13,50,15,55,35,43],['小白花','花茎和长椅','安睡的人','整座花园']],
 fantasy:[[8,48,17,55,53,40],['白花','叶片和发丝','光中的少女','墙上的花影']]
};
export const demoConstruction={points:[[.562,.34],[.58,.51],[.734,.67]],labels:composed.cal02[1]};
export function matchConstruction(image){
 const id=identify(image),work=id&&works.find(w=>w.id===id);
 if(!work||!composed[id])return null;
 const [[a,b,c,d,e,f],labels]=composed[id];
 return {work,points:[pt(a,b),pt(c,d),pt(e,f)],labels};
}
export function posterConstruction(credit){
 if(credit?.source!=='潮绘 · 公开成片封面')return null;
 const work=works.find(w=>w.title===credit.title),row=work&&composed[work.id];
 if(!row)return null;
 const [a,b,c,d,e,f]=row[0],r=work.id==='cal05'||work.id==='cal09'?.83:.79;
 const x=clamp(e/100-r/2,0,1-r);
 const rect=[x,0,r,r],map=(u,v)=>pt(clamp((u-x*100)/r,2,98),clamp(v/r,3,96));
 return {rect,points:[map(a,b),map(c,d),map(e,f)],labels:row[1],work};
}
export function inferStructure(image,layout,mask){
 const focus=layout.spots[0],finish=layout.subject;
 const w=166,h=clamp(Math.round(w*image.height/image.width),80,240);
 const c=Object.assign(document.createElement('canvas'),{width:w,height:h});
 const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0,w,h);
 const p=g.getImageData(0,0,w,h).data,n=w*h,light=new Float32Array(n);
 for(let i=0;i<n;i++)light[i]=(p[i*4]+p[i*4+1]*2+p[i*4+2])*.25;
 // Walk high-contrast connected contours, preferring gradual changes of
 // tangent, then look for a second strong feature on that structure.
 const start=clamp(Math.round(focus[0]*w),2,w-3)+clamp(Math.round(focus[1]*h),2,h-3)*w;
 const edges=new Float32Array(n),weight=new Float32Array(n),dir=new Float32Array(n);
 const bias=i=>mask?mask.alpha[Math.floor((Math.floor(i/w)+.5)/h*mask.height)*mask.width+Math.floor((i%w+.5)/w*mask.width)]/255:1;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=y*w+x,dx=light[i+1]-light[i-1],dy=light[i+w]-light[i-w];
  edges[i]=Math.min(1,Math.hypot(dx,dy)/75)*(.28+.72*bias(i));dir[i]=Math.atan2(dy,dx);
 }
 weight[start]=1;
 const L=Math.max(10,Math.round(.12*Math.min(w,h)));
 let pivot=start,max=0;
 for(let k=0;k<2*L;k++){
  const next=new Float32Array(n);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x;if(!weight[i])continue;
   for(const j of [i+1,i-1,i-w,i+w,i+w+1,i+w-1,i-w+1,i-w-1]){
    const score=weight[i]*(.68+edges[j]*.28+.039*Math.abs(Math.cos(dir[j]-dir[i])));
    if(next[j]<score)next[j]=score;
   }
  }
  weight.set(next);
  if(k<L*.63)continue;
  for(let i=0;i<n;i++){
   if(!weight[i])continue;
   const dx=(i%w-start%w),dy=Math.floor(i/w)-Math.floor(start/w),len=Math.hypot(dx,dy);
   if(len<L*.7)continue;
   const quality=Math.sqrt(weight[i])*(.1+edges[i])*Math.min(1,len/L)*(1+clamp(dx*(finish[0]-focus[0])+dy*(finish[1]-focus[1]),-.7,1)*.33);
   if(quality>max){max=quality;pivot=i}
  }
 }
 const bridge=pivot===start?layout.secondary:[(pivot%w+.5)/w,(Math.floor(pivot/w)+.5)/h];
 const angle=Math.atan2((bridge[1]-focus[1])*h,(bridge[0]-focus[0])*w);
 const tag=Math.abs(Math.sin(angle))<.39?'横向长线':Math.abs(Math.cos(angle))<.39?'纵向轮廓':'斜向折线';
 return {points:[focus,bridge,finish],labels:[mask?'前景笔触':'局部轮廓',tag,layout.layout.includes('双')?'两处主体':mask?'分离的主体':'形体与色块',layout.layout.includes('暗')?'暗部高光':'背景层次']};
}
const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
// Four independent schedules. Dark-to-light and top-to-bottom choices follow
// the image palette and direction. A uniform radius never selects the object.
export function makeConstruction({photo,mask,art,focus,bridge,frame,radius,paper,accent,inkTone,source,id,route,strength,segmented=false,motif,formation}){
 const W=photo.width,H=photo.height,w=400,h=Math.round(H*w/W),n=w*h;
 const low=make(w,h),s=low.getContext('2d',{willReadFrequently:true});
 s.drawImage(photo,0,0,w,h);const col=s.getImageData(0,0,w,h).data;
 s.drawImage(mask,0,0,w,h);const image=s.getImageData(0,0,w,h),rgba=image.data;
 const scale=W/w,ax=focus[0]/scale,ay=focus[1]/scale,bx=bridge[0]/scale,by=bridge[1]/scale;
 const cx=frame[0]/scale,cy=frame[1]/scale;
 const r=clamp(radius/scale,11,48),dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)||1;
 // Edge-cost propagation from two pins defines the selected pieces. Soft
 // discontinuities allow colour to flow along the same petal, sleeve or pole.
 function flood(x,y,border=false){
  const d=new Float32Array(n);d.fill(1e5);
  if(!border)d[clamp(Math.round(y),0,h-1)*w+clamp(Math.round(x),0,w-1)]=0;
  else for(let j=0;j<n;j++){
   const u=j%w-x,v=Math.floor(j/w)-y;
   const t=clamp((u*dx+v*dy)/(len*len));
   if(Math.hypot(u-dx*t,v-dy*t)>r*(1.15+.20*t))d[j]=0;
  }
  function through(i,j){
   const a=4*i,b=4*j;
   return d[j]+1+Math.min(16,(Math.abs(col[a]-col[b])+Math.abs(col[a+1]-col[b+1])+Math.abs(col[a+2]-col[b+2]))/18)
  }
  for(let pass=0;pass<2;pass++){
   for(let i=0;i<n;i++)d[i]=Math.min(d[i],i%w?through(i,i-1):1e5,i>=w?through(i,i-w):1e5);
   for(let i=n-1;i>=0;i--)d[i]=Math.min(d[i],(i+1)%w?through(i,i+1):1e5,i+w<n?through(i,i+w):1e5);
  }return d;
 }
 const origin=flood(ax,ay),join=flood(bx,by),outside=flood(ax,ay,true);
 const method=buildMethod(formation,motif,id);
 const surface=surfaceMap(photo,col,w,h),planes=paintOrder(surface,method);
 const times=new Float32Array(n),stages=new Uint8Array(n),order=new Float32Array(n);
 const fx=route&&route!=='auto'?route:['rain','snow','wisteria','train'].includes(id)?'curtain':['maple','grove','ink','spring'].includes(id)?'branch':id==='meteor'?'spark':'tide';
 const center=(t)=>Math.sin(t*1.831+.34)*Math.sin(t*.739-2.7);
 for(let i=0;i<n;i++){
  const x=i%w,y=Math.floor(i/w),u=x/w,b=y/h,dx0=x-ax,dy0=y-ay;
  const along=clamp((dx0*dx+dy0*dy)/(len*len));
  const distance=Math.hypot(dx0-along*dx,dy0-along*dy);
  const jitter=.043*Math.sin(.17*x+.067*y)+.017*Math.cos(.31*y-.16*x)+.037*center(i);
  const m=rgba[4*i]/255;
  // Competing seeds on the outer rim stop pigment at an actual edge, even
  // when the focal point is a small object separate from the main matte.
  const ratio=outside[i]/(1+outside[i]+Math.min(origin[i],join[i]));
  const affinity=v(.31,.67,ratio+.028+jitter*.5);
  const support=segmented?.21+.79*v(.02,.54,m):1;
  const core=origin[i]/(r*2.3),neighbor=join[i]/(r*2.92);
  const weight=clamp(1.35-core+jitter)*affinity*Math.max(support,1-v(.15,.55,core));
  const edge=clamp(1.27-Math.min(neighbor,distance/(r*.42)+Math.min(core,neighbor)*.18)+jitter)
   *Math.max(affinity*support,1-v(.13,.38,distance/r));
  // A thin prop may fall outside the predicted person, e.g. the canopy
  // above a hand. Seed its connected folds separately from the body.
  const umbrella=motif==='cal11'?(1-v(.84,1.1,Math.hypot(dx0/(w*.108),dy0/(w*.047)))):0;
  const lens=['bubble','camera'].includes(motif)?(1-v(.85,1,Math.hypot(dx0,dy0)/(w*(motif==='camera'?.026:.069)))):0;
  const prop=Math.max(umbrella,lens);
  const alpha=Math.max(m,weight,edge,prop);
  const start=weight>.29,joined=edge>.27;
  const d=Math.hypot((x-cx)/w,(y-cy)/h*.67),angle=Math.atan2(y-cy,x-cx);
  const light=surface.light[i],tone=planes[i];
  const bg=fx==='branch'?(.33*Math.abs(u-cx/w)+.49*(1-b)+.13*Math.sin(8*u-3*b)+.26*d):
   fx==='curtain'?.77*b+.19*Math.abs(u-cx/w)+.13*Math.sin(14*u+2*b):
   fx==='spark'?.54*(1-light)+.38*u+.17*b+.08*Math.sin(26*u-6*b):d*1.22+.085*Math.sin(6*angle+8*d)+.038*Math.cos(11*angle);
  const mid=clamp(.22*(1-m)+.18*b+.13*along+.07*u+.51*tone+jitter*.38);
  let front=2.15+1.15*mid;
  if(edge>.001)front+=(1.4+.26*along+.24*clamp(neighbor)+.28*tone-front)*v(.02,.62,edge);
  if(weight>.001)front+=(.64+.31*clamp(core)+.12*along+.39*tone-front)*v(.05,.62,weight);
  if(prop>.01)front+=(.87+.54*clamp(Math.abs(dx0)/(.088*w)+jitter)-front)*prop;
  const back=3.26+1.68*clamp(bg*.85+tone*.15+jitter*.93);
  times[i]=back+(front-back)*v(.01,.76,alpha);
  stages[i]=start?0:joined||prop>.29?1:m>.12?2:3;
  order[i]=start?clamp(core*.45+along*.31+jitter):joined?clamp(along*.65+neighbor*.18+jitter):m>.12?mid:clamp(bg);
  rgba[4*i]=rgba[4*i+1]=rgba[4*i+2]=255;
 }
 const paths=detailStrokes(photo,focus,radius),useLead=paths.length>2,k=W/art.w,ky=H/art.h;
 const pocket=[[],[],[],[]];
 for(const [power,,length,line] of art.lines){
  const mid=Math.floor(line.length/4)*2;
  const idx=clamp(Math.floor(line[mid+1]/art.h*h),0,h-1)*w+clamp(Math.floor(line[mid]/art.w*w),0,w-1);
  const stage=stages[idx];
  if(stage===3&&power<.43||stage===0&&useLead&&length<10)continue;
  const key=order[idx]-.0029*Math.min(66,length)-.07*power;
  pocket[stage].push({stage,key,line,power,length});
 }
 const schedule=[[useLead?.53:0,.88],[.88,1.56],[1.52,2.61],[2.94,3.98]];
 // Select a few long strokes, not hundreds of short edge specks at once.
 for(const [j,list] of pocket.entries()){
  list.sort((a,b)=>a.key-b.key);
  const [a,b]=schedule[j];
  for(const [i,{line,power,length}] of list.entries()){
   const path=new Path2D();path.moveTo(line[0]*k,line[1]*ky);
   for(let l=2;l<line.length-2;l+=2){
    path.quadraticCurveTo(line[l]*k,line[l+1]*ky,(line[l]+line[l+2])*.5*k,(line[l+1]+line[l+3])*.5*ky)
   }
   path.lineTo(line.at(-2)*k,line.at(-1)*ky);
   const progress=j||list.length<12?i/list.length:i<6?.58*i/6:.58+.42*(i-6)/(list.length-6);
   const start=a+(b-a)*progress;
   paths.push({path,start,end:start+.13+.21*clamp(length/56),length:length*Math.max(k,ky)*1.41,power,strength:j===3?.43:.85})
  }
 }
 paths.sort((a,b)=>a.start-b.start);
 const width=method==='facets'?.175:.268;
 const sheet=make(source.width,source.height),p=sheet.getContext('2d');p.imageSmoothingQuality='high';
 const anchors=[focus,bridge,frame,[W/2,H/2]];
 return function render(g,t){
  const f=clamp((strength??58)/100);
  const zoom=clamp(W*.30/radius,2.55,5.85);
  const z=[zoom,Math.min(2.86,zoom*.83),1.24+f*.34,1];
  const step=t<1.66?0:t<2.96?1:2;
  const w0=v([.33,1.66,2.96][step],[1.66,2.96,5.46][step],t);
  const lerp=(a,b)=>a+(b-a)*w0;
  const q=lerp(z[step],z[step+1]);
  const tx=clamp(W/2-lerp(anchors[step][0],anchors[step+1][0])*q,W-W*q,0);
  // Keep the inciting detail in frame while the adjoining contour is drawn.
  const cy=lerp(anchors[step][1],anchors[step+1][1]);
  const pad=H*.16*(1-v(1.85,2.9,t));
  const guided=clamp(cy,focus[1]-(H*.5-pad)/q,focus[1]+(H*.5-pad)/q);
  const ty=clamp(H/2-(guided+(cy-guided)*v(1.86,2.9,t))*q,H-H*q,0);
  g.save();g.translate(tx,ty);g.scale(q,q);
  if(t<5.36){
   g.fillStyle=paper;g.fillRect(0,0,W,H);
   g.strokeStyle=inkTone;g.lineJoin=g.lineCap='round';
   let dashed=false,tip,at;
   for(const line of paths){
    if(line.start>t)break;
    if(t>line.end+1.74&&!line.lead)continue;
    const u=v(line.start-.024,line.end,t);
    if(u<.998){g.setLineDash([u*line.length,1e4]);dashed=true}
    else if(dashed){g.setLineDash([]);dashed=false}
    g.lineWidth=(line.lead?1.16+1.46*line.power:.91+1.41*line.power)/Math.pow(q,.38);
    if(line.lead&&u<1&&!tip&&t<.85){tip=line;at=u}
    g.globalAlpha=line.strength*(line.lead?1-.58*v(.82,1.72,t)-.42*v(2.25,3.36,t):1-v(line.end+.72,line.end+1.74,t));g.stroke(line.path);
   }
   g.globalAlpha=1;
   if(tip)glint(g,tip,at,accent,q);
   if(t>.35){
    for(let i=0;i<n;i++)rgba[i*4+3]=255*v(times[i]-width,times[i]+width+.045,t);
    s.putImageData(image,0,0);
    p.globalCompositeOperation='source-over';p.drawImage(source,0,0,sheet.width,sheet.height);
    p.globalCompositeOperation='destination-in';p.drawImage(low,0,0,sheet.width,sheet.height);
    g.drawImage(sheet,0,0,W,H);
   }
  }else g.drawImage(source,0,0,W,H);
  g.restore();return {tx,ty,z:q}
 };
}
