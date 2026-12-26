// Visual composition only. Sample in original coordinates so the same framing
// can be reused at every export resolution, including on a different page of a PDF.
import {animeOpenings,renderAnime,dialogueCam} from './anime-camera.mjs?v=anime1';
export const stories={
 ...animeOpenings,
 ink:['描线显色','跟随轮廓落笔，从局部晕染到全景'],
 travel:['一镜漫游','从特写平稳移向主体，最后露出环境'],
 split:['双窗合流','两个细节分屏呼应，再合成一幅画'],
 aperture:['光圈开幕','从光圈中显影片段，沿柔光展开全图']
};
const cap=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const pos=([x,y])=>x<.43?(y<.36?'左上':y>.64?'左下':'左侧'):
 x>.57?(y<.36?'右上':y>.64?'右下':'右侧'):(y<.36?'上方':y>.64?'下方':'中央');
// Exact catalogue records and uncropped dimensions only. Never use the title
// or the uploaded file name as an identifier for a hand-directed shot.
function curated(img,c){
 if(c?.source!=='大都会艺术博物馆'||c.author!=='葛饰北斋'||c.license!=='CC0 1.0')return;
 const is=(id,w,h)=>c.url==='https://www.metmuseum.org/art/collection/search/'+id&&img.width===w&&img.height===h;
 if(is(45434,3859,2594))return {
  story:'ink',key:'ripple',name:'靛蓝浪花',layout:'浪尖与远山',radius:95,side:'left',
  why:'勾出卷起的白色浪尖，沿深蓝弧线显色。退远时，小小的富士山刚好落在浪谷里。',
  details:'先看浪尖，再看远山 · 字幕靠左下，避开右侧船身',
  spots:[[.447,.29],[.632,.678],[.317,.514],[.215,.653]],subject:[.43,.47],secondary:[.632,.678]
 };
 if(is(54868,3834,2516))return {
  story:'travel',key:'grove',name:'青绿山色',layout:'湖面纵深',radius:125,side:'left',
  why:'从右下的小舟出发，越过浅色倒影，向岸边村落缓移。拉远后山峰与倒影一起入画。',
  details:'近景小舟与岸上村落 · 字幕靠左下，留出船行方向',
  spots:[[.828,.807],[.556,.222],[.483,.504],[.201,.603]],subject:[.49,.485],secondary:[.556,.222]
 };
 if(is(56217,1948,1340))return {
  story:'split',key:'ink',name:'云海青墨',layout:'远峰与行旅',radius:105,side:'right',
  why:'左窗框住云间雪峰，右窗对准沿岸行人。两景向中间合拢，交代山、水和行旅的距离。',
  details:'左上雪峰与右下行人 · 字幕靠右下，避开左侧马队',
  spots:[[.386,.254],[.657,.771],[.73,.48],[.285,.846]],subject:[.515,.514],secondary:[.657,.771]
 };
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// A second bright patch is common in foliage and repeated textures. Require
// two comparable maxima flanking a quieter middle, with no equally strong
// centre. Compare neighbourhoods, not individual high-contrast pixels.
function pairOf(sites,mean){
 const a=sites[0];
 if(!a||a.s<mean*1.65||Math.abs(a.pt[0]-.5)<.10)return;
 const b=sites.find(b=>Math.abs(b.pt[0]-a.pt[0])>.32&&Math.abs(b.pt[1]-a.pt[1])<.23&&
    (b.pt[0]-.5)*(a.pt[0]-.5)<0&&Math.abs(b.pt[0]-.5)>.10);
 if(!b||b.s<a.s*.72||b.s<mean*1.45)return;
 const lo=Math.min(a.pt[0],b.pt[0]),width=Math.abs(a.pt[0]-b.pt[0]);
 let valley=0,count=0;
 for(const item of sites){
  const t=(item.pt[0]-lo)/width;
  if(t<.33||t>.67)continue;
  if(item.s>b.s*.8)return;
  if(Math.abs(item.pt[1]-(a.pt[1]+b.pt[1])/2)<.12){valley+=item.s;count++}
 }
 if(count&&valley/count>b.s*.54)return;
 return b;
}
export function composition(img,advice,demo=false,credit=null){
 const matte=advice.off?null:advice.mask;
 if(demo&&!matte)return {story:'ink',layout:'双人构图',why:'从挥手的指尖起笔，沿花枝拉远，让两人一起入画。',
  side:'left',details:'左下方可放字幕，右侧保留花枝与留白。',spots:advice.spots,secondary:advice.spots[1],
  subject:advice.primary.subject,radius:100};
 const classic=!matte&&curated(img,credit);
 if(classic)return classic;
 const w=120,h=80,n=w*h,canvas=Object.assign(document.createElement('canvas'),{width:w,height:h});
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingQuality='high';
 ctx.drawImage(img,0,0,w,h);
 const p=ctx.getImageData(0,0,w,h).data,L=new Float32Array(n),A=new Float32Array(n);
 let light=0,coverage=0,clear=0,chroma=0,red=0,blue=0,upper=0;
 for(let i=0;i<n;i++){
  const a=p[i*4+3]/255,x=i%w,y=(i/w)|0;
  const r=p[4*i],g=p[4*i+1],b=p[4*i+2];
  L[i]=a*(.26*r+.63*g+.11*b)+240*(1-a);
  if(y<h/2)upper+=L[i];
  light+=L[i];if(a<.3)clear++;
  red+=a*(r-g);blue+=a*(b-g);chroma+=a*(Math.max(r,g,b)-Math.min(r,g,b));
  A[i]=matte?matte.alpha[Math.floor((y+.5)/h*matte.height)*matte.width+Math.floor((x+.5)/w*matte.width)]/255:a;
  coverage+=A[i];
 }
 light/=n;upper=4*upper/n-2*light;coverage/=n;chroma/=n;red/=n;blue/=n;
 const subjectKnown=(!!matte||clear>n*.1)&&coverage>.005&&coverage<.95;
 const busy=[0,0],score=new Float32Array(n);
 let energy=0,cx=0,cy=0,x2=0,y2=0,edges=0,texture=0,samples=0,pink=0,blush=0,bright=0;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=y*w+x,u=x/w,v=y/h;
  const edge=Math.min(145,Math.hypot(L[i+1]-L[i-1],L[i+w]-L[i-w]));
  if(v>.65&&v<.94&&(u<.345||u>.655))busy[+(u>.5)]+=edge+L[i]*.07+(subjectKnown?68*A[i]:0);
  if(u<.075||u>.925||v<.09||v>.86||A[i]<.05)continue;
  const r=p[i*4],g=p[i*4+1],b=p[i*4+2];
  const color=Math.min(95,Math.abs(r-g-red)+Math.abs(b-g-blue));
  const contrast=Math.abs(L[i]-light);
  samples++;edges+=edge;
  if(edge>55)texture++;
  if(L[i]>light+68)bright++;
  if(r>135&&r-g>12&&b-g>2&&r>b-7)pink++;
  if(r>135&&r-g>9&&b-g>-5&&r>b-5&&r-b<36)blush++;
  // Limit fine detail. A contrasting shape and a patch of distinct colour
  // both matter, with the foreground taking priority when a mask is available.
  let s=(Math.min(edge,75)+.26*contrast+.22*color)*(subjectKnown?.08+.92*A[i]:1);
  if((u<.19||u>.81)&&(v<.22||v>.68))s*=.19;
  score[i]=s;energy+=s;cx+=u*s;cy+=v*s;x2+=u*u*s;y2+=v*v*s;
 }
 const count=Math.max(samples,1),grain=texture/count;
 const sparse=(edges/count<2.2||energy/n<1.6)&&!subjectKnown;
 const center=energy?[cx/energy,cy/energy]:advice.primary.subject;
 const spread=Math.sqrt(Math.max(0,x2/(energy||1)-center[0]**2)),high=Math.sqrt(Math.max(0,y2/(energy||1)-center[1]**2));
 const sites=[];let total=0,windows=0;
 for(let y=11;y<h-13;y+=3)for(let x=14;x<w-13;x+=3){
  let s=0,sx=0,sy=0;
  for(let dy=-6;dy<=6;dy++)for(let dx=-7;dx<=7;dx++){
   const i=(y+dy)*w+x+dx,v=score[i]*(1-.32*(dx*dx+dy*dy)/85);
   s+=v;sx+=v*(x+dx);sy+=v*(y+dy);
  }
  total+=s;windows++;
  if(s>1)sites.push({s,pt:[sx/s/w,sy/s/h]});
 }
 sites.sort((a,b)=>b.s-a.s);
 const peak=sites[0],mean=total/windows,second=pairOf(sites,mean);
 const wide=img.width/img.height>1.33&&spread>.196&&spread>high*.98;
 const star=advice.name==='星点夜空',line=advice.name==='斜锋特写',petals=advice.name==='粉色花簇';
 const dense=grain>.25;
 const glow=light<115&&bright/count>.014&&bright/count<.21;
 const tone={};
 if(!sparse&&!subjectKnown&&!star&&!line&&!petals){
  if(pink/count>.53||blush/count>.115&&grain>.13&&red>1){
   tone.key='spring';tone.name=pink/count>.53?'粉色柔光':'粉白细纹';
  }else if(chroma<12&&grain>.075){tone.key='ink';tone.name='黑白线条'}
 }
 const split=!sparse&&!star&&!line&&second;
 const story=sparse?'aperture':split?'split':subjectKnown||line?'ink':
  star||glow&&!dense?'aperture':wide&&(dense||spread>high*1.17)?'travel':'ink';
 let focus=matte?.ink||advice.spots[0]||peak?.pt||center;
 let subject=matte?advice.primary.subject:center;
 if(split)focus=peak.pt;
 else if(story==='travel'&&!petals&&distance(focus,subject)<.21){
  const start=sites.find(a=>Math.abs(a.pt[0]-subject[0])>.23&&a.s>peak.s*.68);
  if(start)focus=start.pt;
 }else if(sparse)focus=center;
 else if(!matte&&!star&&!line&&!petals&&peak&&(subjectKnown||peak.s>mean*2.1)&&distance(peak.pt,focus)>.22)focus=peak.pt;
 const side=busy[0]<=busy[1]?'left':'right',sideName=side==='left'?'左':'右';
 const layout=sparse?'大块留白':split?'左右双焦点':subjectKnown?'前景突出':line?'斜向轮廓':
   story==='aperture'?'暗底亮点':story==='travel'?(dense?'横向延展':'横向展开'):
   spread<high*.78?'纵向集中':Math.abs(subject[0]-.5)>.10?'偏侧构图':'中心构图';
 const why=sparse?'轮廓较少，用光圈带出大色块，减少空白描线。':
  split?'从'+pos(focus)+'和'+pos(second.pt)+'分别取景。两处细节之间较空，适合用双窗收拢。':
  subjectKnown?'从'+pos(focus)+'的前景轮廓起笔，先显色，再让背景从主体背后展开。':
  story==='aperture'?'从'+pos(focus)+'的亮点开出光圈，保留暗部，让高光逐渐连成一片。':
  story==='travel'?'从'+pos(focus)+(dense?'密集的纹理':'清楚的轮廓')+'出发，缓移至'+pos(subject)+'，最后露出两侧景物。':
  line?'沿'+pos(focus)+'的斜线起笔，保留长线条的走势，再把色彩铺到全图。':
  '从'+pos(focus)+'的'+(grain>.16?'细密线条':'明暗交界')+'起笔，显色后'+(distance(focus,subject)<.12?'原地拉远。':'移向'+pos(subject)+'。');
 const details=[];
 if(subjectKnown)details.push((matte?'AI 蒙版':'透明图主体')+'覆盖约 '+Math.round(coverage*100)+'%');
 else if(Math.abs(upper)>22)details.push(upper>0?'上亮下暗':'上暗下亮');
 else details.push(sparse?'明暗平缓':dense?'纹理密集':chroma<20?'色彩清淡':red-blue>22?'暖色为主':blue-red>22?'冷色为主':'明暗分布较均匀');
 details.push('重心在'+pos(subject),'字幕建议放'+sideName+'下方');
 const points=[focus,split?.pt,...advice.spots,peak?.pt,...sites.slice(0,25).map(a=>a.pt),subject];
 const spots=[];
 for(const pt of points){
  if(pt&&spots.every(a=>distance(a,pt)>.125))spots.push([...pt]);
  if(spots.length>=5)break;
 }
 const secondary=split?.pt||spots.slice(1).sort((a,b)=>Math.abs(b[0]-focus[0])-Math.abs(a[0]-focus[0]))[0]||subject;
 const radius=sparse?165:split?105:story==='travel'?(dense?140:125):line?130:star?115:subjectKnown?(coverage<.25?85:110):dense?125:100;
 return {...tone,story,layout,why,side,details:details.join(' · '),spots,secondary,subject:[...subject],radius};
}

// Pull nearby visual beats toward real onsets or breath pauses, with bounded,
// differentiable adjustments. Dialogue and the final progress indicator stay in wall time.
export function beatClock(rhythm,rate,penEnd){
 const points=Array.isArray(rhythm?.accents)&&rhythm.enabled?rhythm.accents.filter(Number.isFinite):[];
 const targets=[1.27,2.73,penEnd,5.05].map(x=>x/rate);
 const mapped=[];
 for(const [i,t] of targets.entries()){
  const candidates=(i===1||i===2)?[...(rhythm?.enabled?rhythm.pauses:[])||[],...points]:points;
  const radius=Math.min(.48/rate,t*.45);
  let best=radius*.48,offset=0;
  for(const at of candidates)if(Math.abs(at-t)<best){best=Math.abs(at-t);offset=at-t}
  if(offset)mapped.push({at:t+offset,offset,radius});
 }
 return seconds=>{
  let local=seconds;
  for(const {at,offset,radius} of mapped){
   const u=Math.abs(seconds-at)/radius;
   if(u<1)local-=offset*(1-u*u)**2;
  }
  return Math.max(0,local*rate);
 };
}
export function renderStory(g,photo,t,cam,story,frame,focus,extra,radius,accent,detail,options={}){
 const W=photo.width,H=photo.height;
 const ease=(a,b)=>{let u=cap((t-a)/(b-a));return u*u*(3-2*u)};
 const fit=(x,y,z)=>({z,tx:cap(W/2-z*x,W-W*z,0),ty:cap(H/2-z*y,H-H*z,0)});
 const mix=(a,b,u)=>a+(b-a)*u;
 const blend=(c,d,u)=>({z:mix(c.z,d.z,u),tx:mix(c.tx,d.tx,u),ty:mix(c.ty,d.ty,u)});
 const paint=c=>{
  if(!detail)return g.drawImage(photo,c.tx,c.ty,W*c.z,H*c.z);
  const x=c.tx+detail.x*c.z,y=c.ty+detail.y*c.z,w=detail.w*c.z,h=detail.h*c.z;
  // Only the padded margins need the full-frame plate. Composite transparent
  // pixels once, against the same paper colour used when preparing the image.
  if(x>0||y>0||x+w<W||y+h<H)g.drawImage(photo,c.tx,c.ty,W*c.z,H*c.z);
  g.save();g.fillStyle='#f7f5ee';g.fillRect(x,y,w,h);
  g.drawImage(detail.source,x,y,w,h);g.restore();
 };
 const full=fit(W/2,H/2,1);
 const local=fit(...focus,cap(285/radius,1.52,3.5));
 const center=fit(...frame,1.42);
 if(Object.hasOwn(animeOpenings,story))
  return renderAnime({g,photo,W,H,t,story,frame,focus,extra,radius,accent,paint,fit,full,local,center,mix,ease,blend,options});
 if(story==='travel'){
  const u=ease(0,3.74),v=ease(1.78,6.51);
  const x=mix(focus[0],frame[0],u),y=mix(focus[1],frame[1],u)-H*.044*Math.sin(u*Math.PI);
  const c=blend(fit(x,y,mix(local.z,1.46,u)),full,v);
  paint(c);return c;
 }
 if(story==='split'){
  const u=ease(.04,2.73),join=ease(1.53,4.18),wide=ease(3.2,5.9);
  const c=blend(center,full,wide);
  if(join>=1){paint(c);return c}
  // Divide along the longer axis of the two marks, including stacked portraits.
  // Coincident marks are one shot. Never slice the same detail in half.
  const dx=Math.abs(focus[0]-extra[0]),dy=Math.abs(focus[1]-extra[1]);
  if(Math.hypot(dx,dy)<Math.min(W,H)*.065){
   const shot=blend(local,c,ease(0,4.18));paint(shot);return shot;
  }
  const stacked=dy>dx,i=stacked?1:0,j=1-i,A=stacked?H:W,B=stacked?W:H;
  const [a,b]=focus[i]<=extra[i]?[focus,extra]:[extra,focus];
  const z=mix(local.z,1.56,u);
  // Fixed quarter-screen anchors repeat pixels when the marks are close.
  // Keep the distance between the slots below the distance on the plate.
  // This also keeps the crops disjoint while easing back to the master shot.
  const gap=Math.min(A*.46,(b[i]-a[i])*z*(.86+.14*u));
  const align=(pt,sign)=>{
   const major=cap((A+sign*gap)/2-z*pt[i],A-A*z,0),minor=cap(B/2-z*pt[j],B-B*z,0);
   return blend({z,tx:stacked?minor:major,ty:stacked?major:minor},c,join);
  };
  const left=align(a,-1),right=align(b,1);
  const projected=(pt,view)=>pt[i]*view.z+(stacked?view.ty:view.tx);
  const start=projected(a,left),end=projected(b,right);
  // Keep the seam between the subjects. The tilt follows their relative
  // heights, preventing the two crops from overlapping at either edge.
  const d=(start+end)*.5+(end-start)*(.055*u-.033)*(1-join);
  const k=(b[j]<a[j]?-1:1)*Math.max(0,Math.min((end-start)*.16,B*.09,d,A-d))*(1-join);
  const xy=(m,n)=>stacked?[n,m]:[m,n],p=xy(d+k,0),q=xy(d-k,B);
  const clip=(ctx,first)=>{
   const edge=first?0:A;
   ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);
   ctx.lineTo(...xy(edge,B));ctx.lineTo(...xy(edge,0));ctx.closePath();ctx.clip();
  };
  paint(left);
  g.save();clip(g,false);paint(right);g.restore();
  g.save();g.strokeStyle='#fff';g.globalAlpha=.91*(1-join);g.lineWidth=5;
  g.beginPath();g.moveTo(...p);g.lineTo(...q);g.stroke();g.restore();
  return {...c,split:{left,right,clip}};
 }
 // An eight-blade iris, opening onto the original colours. The base plate
 // remains filled and framed even on narrow source images.
 const u=ease(0,3.52),v=ease(1.12,5.62);
 const c=blend(blend(local,center,u),full,v);paint(c);
 if(t<3.52){
  const x=c.tx+c.z*focus[0],y=c.ty+c.z*focus[1],r=(.054+1.54*u)*W;
  g.save();g.translate(x,y);g.rotate(-.44+u*.59);
  for(let i=0;i<8;i++){
   g.rotate(Math.PI/4);g.beginPath();g.moveTo(r,-.415*r);g.lineTo(r,.415*r);
   g.lineTo(r+2.6*W,.415*r+2.6*W);g.lineTo(r+2.6*W,-.415*r);g.closePath();
   const grad=g.createLinearGradient(r,0,r+W*.66,0);
   grad.addColorStop(0,accent);grad.addColorStop(.002,'#233449');grad.addColorStop(1,'#0b1325');
   g.fillStyle=grad;g.globalAlpha=.94;g.fill();g.lineWidth=1.8;g.strokeStyle=accent;g.stroke();
  }g.restore();
 }
 return c;
}
