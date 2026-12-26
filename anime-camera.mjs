// All clocks are seekable. The drawing coordinates refer to the logical plate,
// not the preview size or the export scale.
export const animeOpenings={
 build:['逐物成画','先画物件的骨架，再接上细节、主体和远景'],
 manga:['三格漫画','细节、反应和全景分格出现，最后合页'],
 portrait:['拍立得','快门闪光后，白边相纸从暗房里显影'],
 trainride:['电车窗景','窗外横移，近处的车窗和电线杆先滑走'],
 depth:['2.5D 景深','分开前景和背景，前后错位推镜，最后合焦'],
 bloom:['落樱开幕','几簇花朵沿枝条盛开，透出新画面'],
 fan:['和风折扇','扇骨带着各面图案依次展开'],
 gate:['障子移门','纸门错落向两侧滑开，露出静景'],
 glitch:['信号重构','错行、扫描与信号干扰复原成像'],
 slats:['斜切分镜','倾斜的条带交错入画，依次对准主体'],
 starlight:['星图唤醒','亮星逐个连线，星座亮起时夜幕散开'],
 filmstrip:['胶片放映','片孔转动，底片一格一格停在正片'],
 page:['手账翻页','折角、纸背和投影随书页向左掀过'],
 lake:['水镜倒影','先见水中倒影，涟漪退去露出实景'],
 cue:['对白追镜','听见对白起音时切换机位，停顿间轻轻回落']
};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const tau=2*Math.PI;
const rand=i=>{const n=43758.5453*Math.sin(i*75.713+4);return n-Math.floor(n)};
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
function polygon(g,...p){g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath()}

// Soft foreground + background plates. Fill only the newly visible sliver
// behind the silhouette, pulling colours inward from unoccluded neighbours.
// The background is softened at the fill boundary, not the subject's face.
export function depthPlanes(photo,mask,source=photo){
 const w=352,h=Math.round(w*photo.height/photo.width),n=w*h;
 const c=canvas(w,h),s=c.getContext('2d',{willReadFrequently:true});
 s.drawImage(mask,0,0,w,h);const matte=s.getImageData(0,0,w,h);
 s.drawImage(photo,0,0,w,h);const color=s.getImageData(0,0,w,h),p=color.data;
 const map=new Int32Array(n),q=new Int32Array(n);let top=0;
 map.fill(-1);
 for(let i=0;i<n;i++){
  const a=matte.data[i*4];
  matte.data[i*4+3]=a;
  if(a<20){map[i]=i;q[top++]=i}
 }
 if(!top||top===n)return null;
 for(let k=0;k<top;k++){
  const i=q[k];
  for(const j of [i-w,i+w,i%w?i-1:-1,i%w!==w-1?i+1:-1]){
   if(j<0||j>=n||map[j]!==-1)continue;
   map[j]=map[i];q[top++]=j;
  }
 }
 for(let i=0;i<n;i++){
  if(map[i]===i){p[i*4+3]=0;continue}
  for(let k=0;k<3;k++)p[4*i+k]=p[4*map[i]+k];
  p[4*i+3]=255;
 }
 const back=canvas(source.width,source.height),front=canvas(source.width,source.height);
 const b=back.getContext('2d'),f=front.getContext('2d');
 b.drawImage(source,0,0);f.drawImage(source,0,0);
 s.putImageData(color,0,0);
 const diffuse=canvas(w,h),d=diffuse.getContext('2d');
 d.filter='blur(2px)';d.drawImage(c,0,0);
 b.drawImage(diffuse,0,0,back.width,back.height);
 s.putImageData(matte,0,0);
 f.globalCompositeOperation='destination-in';f.drawImage(c,0,0,front.width,front.height);
 return {front,back,release(){back.width=front.width=1}};
}

export function dialogueCam(c,options,focus,extra,fit,blend){
 const time=options.time??0, accents=options.rhythm?.enabled?options.rhythm.accents||[]:[];
 const cues=options.cues?.length?options.cues:[1.6,3.45,5.3];
 let k=-1;for(let i=0;i<cues.length;i++)if(cues[i]<=time)k=i;
 const dt=time-(cues[k]??0),rest=(options.end??8)-time;
 if(k>=0&&dt<2.8){
  const rise=smooth(dt/.25),fall=1-smooth((dt-.5)/2.05),v=rise*fall*smooth((rest-.1)/.82);
  c=blend(c,fit(...(k%2?extra:focus),1.18+.18*fall),v*.9);
 }
 let punch=0;
 for(const beat of accents){const d=time-beat;if(d>=-.06&&d<.44)punch=Math.max(punch,smooth((d+.06)/.115)*(1-smooth((d-.055)/.38)))}
 const z=1+.024*punch*smooth(rest/.75);
 const mid=fit(...focus,1.025);
 return {tx:c.tx*z+mid.tx*(z-1)/.025,ty:c.ty*z+mid.ty*(z-1)/.025,z:c.z*z};
}

export function renderAnime(env){
 const {g,W,H,t,story,focus,frame,extra,accent,paint,fit,full,local,center,blend,ease,options}=env;
 const paper='#fff9f3',night='#121c34',gold='#ffe2a6',a=Math.min(W,H);
 const base=blend(fit(...frame,1.102),full,ease(1.62,5.55));
 const fade=ease(2.24,4.36);
 const strong=fit(...focus,1.9),alt=fit(...extra,1.69);
 const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 const path=(coords)=>polygon(g,...coords);
 const clipped=(coords,c)=>{g.save();path(coords);g.clip();paint(c);g.restore()};
 const circle=(x,y,r,color)=>{g.beginPath();g.arc(x,y,Math.max(0,r),0,tau);g.fillStyle=color;g.fill()};
 const shine=(x,y,r)=>{g.save();g.translate(x,y);g.rotate(.15);g.fillStyle=paper;
  path([0,-r,r*.17,-.19*r,r*.66,0,r*.17,r*.19,0,r,-r*.17,r*.19,-r*.66,0,-r*.17,-.19*r]);g.fill();g.restore()};
 if(story==='cue'){
  const c=dialogueCam(blend(local,base,ease(0,1.95)),options,focus,extra,fit,blend);
  paint(c);return c;
 }
 if(story==='depth'){
  const d=options.planes,amount=(options.strength??58)/100;
  const v=1-ease(2.63,6.2),s=Math.sin(t*.93-.68)*amount*v;
  const c=blend(fit(...frame,1.11+.094*amount),full,ease(0,6.15));
  if(!d||v<=0||amount===0){paint(c);return c}
  const back=fit(frame[0]+W*s*.026,frame[1]+H*.011*v,c.z+v*.037);
  const front=fit(frame[0]-W*s*.025,frame[1]-H*v*amount*.023,c.z+v*amount*.04);
  g.drawImage(d.back,back.tx,back.ty,W*back.z,H*back.z);
  g.drawImage(d.front,front.tx,front.ty,W*front.z,H*front.z);
  const close=ease(4.3,6.18);if(close){g.save();g.globalAlpha=close;paint(c);g.restore()}
  return front;
 }
 if(t>=4.55){paint(base);return base}
 g.save();
 if(story==='manga'||story==='slats'){
  const manga=story==='manga',count=manga?3:8;
  const vertical=H>W,major=vertical?H:W,minor=vertical?W:H;
  const points=manga?[0,.31,.668,1]:Array.from({length:count+1},(_,i)=>i/count);
  const tilt=minor*(manga?.13:.25),v=1-fade,xy=(x,y)=>vertical?[y,x]:[x,y];
  rect(0,0,W,H,manga?paper:night);
  for(let i=0;i<count;i++){
   const entry=ease(i*(manga?.39:.096),i*(manga?.39:.096)+.55);
   const tx=(1-entry)*(i%2?1:-1)*minor*.89,gap=v*(manga?6:2)-1;
   const l=i===0?-tilt:points[i]*major+gap,r=i===count-1?major+tilt:points[i+1]*major-gap;
   const poly=[...xy(l+tilt*.5,tx),...xy(r+tilt*.5,tx),...xy(r-tilt*.5,minor+tx),...xy(l-tilt*.5,minor+tx)];
   const point=manga?[focus,extra,frame][i]:i%2?focus:frame,z=manga?[2.6,2.4,1.87][i]:1.27+.08*(i%3);
   const [xc,yc]=xy((l+r)/2,minor*.5);
   const c={z,tx:clamp(xc-z*point[0],W-W*z,0),ty:clamp(yc-z*point[1],H-H*z,0)};
   g.save();g.globalAlpha=.25+.75*entry;
   if(manga)g.filter=i===1&&t<1.4?'grayscale(75%)':'none';
   clipped(poly,blend(c,base,fade));g.restore();
  }
  if(manga&&v>.01){
   g.save();g.globalAlpha=v*.74;
   for(let i=0;i<69;i++){
    const b=tau*rand(i+201),len=rand(i)*a*.23;
    const x=W*.51+W*.65*Math.cos(b),y=H*.48+H*.72*Math.sin(b);
    g.fillStyle=i%3?paper:night;path([x,y,x+4,y+5,x-(len+W*.18)*Math.cos(b),y-(len+H*.18)*Math.sin(b)]);g.fill()
   }g.restore()
  }
 }else if(story==='portrait'){
  paint(base);rect(0,0,W,H,'rgba(17,24,45,'+.78*(1-fade)+')');
  const f=ease(1.9,4.3),u=ease(-.38,1.37),s=.69+.09*u+.28*f;
  g.save();g.translate(W*.5,H*(.59-.11*u+.02*f));g.rotate((-.122+.064*u)*(1-f));g.scale(s,s);
  g.shadowColor='#0a152b77';g.shadowBlur=27;
  rect(-W/2-a*.036,-H/2-a*.035,W+a*.072,H+a*.135,paper);
  g.shadowBlur=0;g.translate(-W/2,-H/2);g.beginPath();g.rect(0,0,W,H);g.clip();
  paint(blend(strong,base,ease(-.5,3.87)));
  rect(0,0,W,H,'rgba(255,241,223,'+.78*(1-ease(-.24,1.35))+')');g.restore();
 }else if(story==='trainride'){
  const x=ease(0,4),v=1-ease(2.2,4.32);
  paint(blend(fit(.22*W,.51*H,1.65),base,x));
  rect(0,0,W,.11*H*v,night);rect(0,H*(1-.135*v),W,H*.14,night);
  g.save();g.globalAlpha=v;
  for(let i=0;i<4;i++){
   const x=W*(.18+.6*i-t*.82);
   rect(x,0,a*.075,H,'#152038');rect(x+5,0,5,H,'#bbcfdd');
   g.fillStyle='#defaff39';path([x+.05*W,0,x+.18*W,0,x-.06*W,H,x-.19*W,H]);g.fill()
  }g.restore()
 }else if(story==='bloom'){
  paint(base);
  const v=1-ease(1.62,3.59);
  if(v){
   g.save();g.globalAlpha=v;rect(0,0,W,H,'#f9e2ea');
   const blooms=new Path2D();
   for(let i=0;i<14;i++){
    const u=ease(-.32+.143*i,1.69+.13*i);
    if(!u)continue;
    const x=i?rand(i+124)*W:focus[0]*base.z+base.tx,y=i?rand(i+341)*H:focus[1]*base.z+base.ty;
    const r=a*(i?.27+.21*rand(i):.59)*u;
    for(let j=0;j<5;j++){
     const b=tau*j/5+t*.14+i;
     blooms.moveTo(x+.9*r*Math.cos(b),y+.9*r*Math.sin(b));
     blooms.ellipse(x+.44*r*Math.cos(b),y+.44*r*Math.sin(b),r*.48,r*.295,b,0,tau);
    }
    circle(x,y,3+u*6,'white');
   }
   g.save();g.clip(blooms);paint(base);g.restore();g.strokeStyle='#fffdf4aa';g.lineWidth=2;g.stroke(blooms);g.restore()
  }
 }else if(story==='fan'){
  paint(base);const v=1-fade,open=ease(-.35,2.6);
  g.save();g.globalAlpha=v;rect(0,0,W,H,'#482337');
  const x=W/2,y=H*1.05;
  for(let i=0;i<20;i++){
   const l=Math.PI*(1+i*open/20),r=Math.PI*(1+(i+1)*open/20),len=Math.hypot(W,H)*1.2;
   const pts=[x,y,x+len*Math.cos(l),y+len*Math.sin(l),x+len*Math.cos(r),y+len*Math.sin(r)];
   clipped(pts,blend(center,base,ease(0,2.39)));
   g.fillStyle=i%2?'#fff9c830':'#5c23492c';path(pts);g.fill();
   g.lineWidth=2;g.strokeStyle='#ffda9caa';g.stroke()
  }
  circle(x,y,a*.105,gold);g.restore();
 }else if(story==='gate'){
  paint(base);
  for(const sign of [-1,1]){
   const k=ease(-.34+(sign+1)*.12,3.46),x=W*((sign-1)*.25+.5+sign*.52*k);
   rect(x,0,W*.5,H,sign<0?'#f5e6d1':'#fff3e4');
   rect(x+(sign>0?0:W*.5-21),0,21,H,'#763a42');
   for(let i=1;i<7;i++)rect(x+W*i/14,0,5,H,'#997460');
   for(let i=1;i<8;i++)rect(x,H*i/8,W*.5,5,'#997460');
   g.save();g.beginPath();g.rect(x,0,W/2,H);g.clip();
   circle(x+(sign<0?W*.49:0),H*.4,a*.15,'#b5404966');g.restore()
  }
 }else if(story==='glitch'){
  const v=1-ease(.25,2.84);
  const c=blend(local,base,ease(-.7,3.66));
  paint(c);g.save();g.globalAlpha=v*.9;
  for(let i=0;i<19&&v>0;i++){
   const y=H*i/19,x=rand(i+Math.floor(t*11))-.5;
   g.save();g.beginPath();g.rect(0,y,W,H/19+1);g.clip();g.translate(x*W*.21*v,0);paint(c);
   if(i%4===0)rect(-W*.32,y,W*1.64,H/19,i%8?'#00f1fa47':'#ff67ac4a');
   g.restore()
  }
  for(let y=0;y<H;y+=9)rect(0,y,W,2,'#031c3088');
  rect(0,H*(t*.85%1),W,4,accent);g.restore()
 }else if(story==='starlight'){
  paint(base);const v=1-ease(1.65,4.2);
  g.save();g.globalAlpha=v*.90;rect(0,0,W,H,night);g.globalAlpha=v;
  let x=focus[0]*base.z+base.tx,y=focus[1]*base.z+base.ty;
  for(let i=0;i<85;i++)circle(W*rand(i+7),H*rand(i-3.25),.8+rand(i+20)*2.8,'#dddffa');
  for(let i=0;i<9;i++){
   const u=ease(-.12+i*.22,.25+i*.22);if(!u)break;
   const nx=W*(.09+.82*rand(i+.3)),ny=H*(.1+.78*rand(i-11.1));
   g.strokeStyle='#adf5ffbb';g.lineWidth=2.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+(nx-x)*u,y+(ny-y)*u);g.stroke();shine(x,y,a*(.019+.014*u));
   x=nx;y=ny;
  }
  g.restore()
 }else if(story==='filmstrip'){
  const v=1-ease(1.9,4.44),shift=H*.82*2*(1-ease(-.15,2.22));
  rect(0,0,W,H,'#1d1825');
  const h=H*(1-.18*v),w=W*(1-.12*v);
  for(let i=-3;i<2;i++){
   const y=i*(h+H*.044*v)+shift+(H-h)/2;if(y>H||y+h<0)continue;
   g.save();g.translate((W-w)/2,y);g.scale(w/W,h/H);
   g.beginPath();g.rect(0,0,W,H);g.clip();paint(i%2?alt:i?strong:base);g.restore()
  }
  for(let i=-2;i<=22;i++)for(const x of [W*.025*v,W*(1-.025*v)]){
   const y=H*i/21+shift%(H/21);rect(x-10*v,y,20*v,H*.028,paper)
  }
 }else if(story==='page'){
  paint(base);
  const u=ease(-.1,3.71),x=W*(1.03-1.42*u),fold=W*.26*Math.sin(Math.PI*u);
  const pts=[0,0,x+W*.17,0,x-W*.16,H,0,H];
  g.save();path(pts);g.clip();paint(blend(strong,center,u));rect(0,0,W,H,'#ffe8cd38');g.restore();
  if(fold>1){
   const page=g.createLinearGradient(x-fold,0,x+fold*.16,0);
   page.addColorStop(0,'#c3aba3');page.addColorStop(.65,'#fffaf1');page.addColorStop(1,'#ffefd1');
   g.shadowColor='#1f152866';g.shadowBlur=32;g.fillStyle=page;
   path([x+W*.17,0,x-W*.16,H,x-W*.16-fold,H,x+W*.17-fold*.5,0]);g.fill();
  }
 }else if(story==='lake'){
  const water=H*(.21+.81*ease(0,4.08));
  paint(base);
  if(water<H){
   g.save();g.beginPath();g.rect(0,water,W,H-water);g.clip();
   const source=env.photo,amount=H-water;
   for(let i=0;i<54;i++){
    const u=i/54,y=water+amount*u,srcY=.94*H*(1-u);
    const dx=.018*W*Math.sin(t*3+u*19+3*Math.sin(u*12))*u;
    g.drawImage(source,0,srcY,W,H/54,-W*.025+dx,y,W*1.05,amount/54+1);
   }
   rect(0,water,W,H-water,'#1b477886');
   rect(0,water,W,3,'#ecfffa');
   for(let i=0;i<20;i++){
    const z=rand(215+i);
    rect(W*rand(i+19)+Math.sin(t*2+i)*11,water+z*amount,W*.04*z+8,1.3,'#efffff90')
   }g.restore()
  }
 }else paint(base);
 g.restore();return base;
}
