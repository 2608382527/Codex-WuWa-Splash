// Original 2D vectors. The playhead is the only clock, so seeking, thumbnails,
// contact sheets and encoded frames sample the same paths. No per-frame RNG.
const {PI,sin,cos,min,max,abs}=Math,TAU=PI*2;
const frac=n=>n-Math.floor(n);
const clamp=x=>min(1,max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const seed=Float32Array.from({length:256},(_,n)=>frac(sin(13.13*n+5.71)*45156.86));
// label, category, starting opacity, hint. All start behind the subject.
export const animeFX={
 impact:['集中线','动漫',86,'从画面边缘向中心汇聚，留出主体'],
 orbit:['星环','动漫',94,'金色双环、星轨与追光'],
 neon:['霓虹流星','动漫',92,'蓝紫彗尾斜掠夜空'],
 ougi:['花折扇','动漫',89,'两侧展开朱金折扇'],
 sigil:['魔法阵','动漫',90,'星芒与符印逆向旋转'],
 ribbon:['水引绸带','动漫',92,'两束金边绸带错落飞舞'],
 crane:['纸鹤','动漫',93,'折纸鹤群乘风而起'],
 lanterns:['天灯','动漫',89,'远近灯火向夜空漂升'],
 cleave:['刀光','转场',93,'一记斜切，余光沿切口散开'],
 facets:['碎晶','转场',84,'菱形晶片逐列亮起并消散'],
 shoji:['花格障子','转场',83,'纸窗向内合拢再打开'],
 tidecut:['云浪','转场',91,'三道青蓝浪线拂过画面']
};
export const animePacks={
 burst:['破空一闪',[['impact'],['cleave']]],
 astral:['月下结界',[['sigil'],['orbit',{scale:125,angle:15,opacity:72}]]],
 spectrum:['霓虹骤雨',[['facets',{opacity:55}],['neon']]],
 festival:['花火祭夜',[['lanterns'],['ougi']]],
 flight:['千羽结',[['ribbon'],['crane']]],
 seawind:['潮汐之门',[['shoji',{opacity:63}],['tidecut']]]
};
export function animeLayers(id) {
 const list=Object.hasOwn(animePacks,id)?animePacks[id][1]:[[id]];
 return list.map(([type,extra])=>{
  const meta=animeFX[type];
  return {type,depth:'back',opacity:meta[2],scale:100,speed:100,x:50,y:50,angle:0,...extra};
 });
}
function gem(g,x,y,r,fill) {
 g.fillStyle=fill;g.beginPath();g.moveTo(x,y-r);
 g.quadraticCurveTo(x,y,x+r*.75,y);g.quadraticCurveTo(x,y,x,y+r);
 g.quadraticCurveTo(x,y,x-r*.75,y);g.quadraticCurveTo(x,y,x,y-r);g.fill();
}
function line(g,c,n){g.strokeStyle=c;g.lineWidth=n;g.stroke()}
function arc(g,r,a,b,c,n){g.beginPath();g.arc(0,0,r,a,b);line(g,c,n)}
function patch(g,fill,...xy) {
 g.fillStyle=fill;g.beginPath();g.moveTo(xy[0],xy[1]);
 for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
 g.closePath();g.fill();
}
function aura(g,x,y,r,color){
 const p=g.createRadialGradient(x,y,0,x,y,r);
 p.addColorStop(0,color+'f0');p.addColorStop(.36,color+'55');p.addColorStop(1,color+'00');
 g.fillStyle=p;g.fillRect(x-r,y-r,r*2,r*2);
}
function impact(g,t,w,h,z,pulse) {
 const a=g.globalAlpha;
 for(let i=0;i<86;i++){
  const v=TAU*(i+.72*seed[i])/86,c=cos(v),s=sin(v);
  const f=frac(t*(1.1+seed[i+86])+seed[i+22]);
  const length=min(w*.51/abs(c),h*.51/abs(s)),outer=length*1.09;
  const inner=length*max(.29,1-z*(.22+.27*seed[i+29]+.18*f+.09*pulse));
  const d=(i%5?.005:.014)*length*z;
  g.globalAlpha=a*sin(PI*f)*(.72+.26*seed[i]);
  patch(g,i%3?'#fffefa':'#30345c',inner*c,inner*s,outer*c-d*s,outer*s+d*c,outer*c+d*s,outer*s-d*c);
 }
}
function orbit(g,t,w,h,z,pulse){
 const r=min(w,h)*.433*z*(1+.036*pulse);
 g.rotate(-.29+.055*sin(t));
 for(let k=0;k<2;k++){
  g.save();const q=r*(k?1.19:1.31);
  g.scale(1,.49+.075*k);g.rotate((k?-1.45:1.09)*t+k*3.6);
  arc(g,q,0,TAU,'#fcaa5088',12);arc(g,q,0,TAU,'#fff4bc',3.8);
  arc(g,q,-1.1,0,'#ffbe5266',23);arc(g,q,-1.1,0,'#fffec5',8);arc(g,q-15,2.1,4.2,'#fffde7ac',2.3);
  for(let j=0;j<8;j++){
   const v=j*PI/4,x=cos(v)*q,y=sin(v)*q;
   if(!j)aura(g,x,y,108,'#ffb05e');
   gem(g,x,y,j?15:51,'#ffffe7');
  }
  g.restore();g.rotate(.33);
 }
}
function neon(g,t,w,h,z){
 const alpha=g.globalAlpha;
 for(let i=0;i<10;i++){
  const f=frac(t*(.32+.3*seed[i])+seed[78+i]);
  const x=(.6-f*1.5)*w,y=((seed[i+23]-.66)*1.08+.6*f)*h;
  const color=['#73e8ff','#c09aff','#fa97ce'][i%3],size=(.6+seed[i+17]*1.01)*z;
  g.save();g.globalAlpha=alpha*min(1,6*f,6*(1-f));g.translate(x,y);g.rotate(-.39);g.scale(size,size);
  const p=g.createLinearGradient(0,0,550,0);
  p.addColorStop(0,'#ffffff');p.addColorStop(.23,color);p.addColorStop(1,color+'00');
  patch(g,color+'45',0,-18,615,0,0,18);
  patch(g,p,0,-9,558,0,0,9);
  g.fillStyle=p;g.fillRect(45,-14,390,2);g.fillRect(120,12,360,2.7);
  aura(g,0,0,69,color);gem(g,0,0,24,'#ffffff');
  for(let j=0;j<5;j++)gem(g,52+j*41,23*sin(j*8+t*5),8-j,color);
  g.restore();
 }
}
function fan(g,t,w,h,z,pulse,u){
 const r=min(w,h)*.48*z;
 for(const side of [-1,1]){
  g.save();g.translate(side*.43*w,side<0?.49*h:-.49*h);
  g.rotate((side<0?-1.18:1.96)+.095*sin(t*1.6));
  const step=(1.3+.84*smooth(u*3.4)+.16*sin(t*2)+.08*pulse)/15;
  g.rotate(-7.5*step);
  for(let i=0;i<15;i++){
   g.beginPath();g.arc(0,0,r,0,step+.002);g.arc(0,0,.35*r,step,0,true);g.closePath();
   g.fillStyle=i%2?'#ae2842':'#ec6062';g.fill();
   arc(g,r*.97,0,step,'#ffcf85',7);arc(g,r*.86,0,step,'#ffe2ae',2.8);
   arc(g,r*.42,0,step,'#ffc365',9);
   g.beginPath();g.moveTo(0,0);g.lineTo(.98*r,0);line(g,'#ffd083',3);
   if(i%3===1){
    g.save();g.translate(.678*r,.049*r);
    for(let j=0;j<5;j++){
     g.rotate(TAU/5);g.beginPath();g.ellipse(.035*r,0,.035*r,.02*r,0,0,TAU);
     g.fillStyle='#fff2c8';g.fill();
    }
    g.restore();
   }else gem(g,.696*r,.046*r,.035*r,'#ffdb8c');
   g.rotate(step);
  }
  g.beginPath();g.moveTo(0,0);g.lineTo(r,0);line(g,'#ffd083',5);g.restore();
 }
}
function sigil(g,t,w,h,z,pulse){
 const r=min(w,h)*z*.409*(1+.032*pulse+.024*sin(t*2.1));
 g.rotate(.3*t);g.scale(r/425,r/425);
 arc(g,420,0,TAU,'#a967ff6b',15);arc(g,420,0,TAU,'#ffefff',2.7);
 arc(g,377,0,TAU,'#92efff',4);arc(g,356,0,TAU,'#f1e3ff',1.8);
 // Draw all ticks in one path, then counter-rotate a second wheel.
 g.beginPath();
 for(let i=0;i<96;i++){
  const v=i*TAU/96,d=i%4?392:382;
  g.moveTo(d*cos(v),d*sin(v));g.lineTo(409*cos(v),409*sin(v));
 }
 line(g,'#bffaff',3);
 for(let i=0;i<8;i++){
  const v=i*PI/4;
  arc(g,443,v+.05,v+.49,'#c6a3ff',5);
  const x=420*cos(v),y=420*sin(v);
  aura(g,x,y,54,'#ad72ff');gem(g,x,y,30,'#fff9ff');
 }
 g.rotate(-.77*t);
 for(let i=0;i<2;i++){
  g.beginPath();g.rect(-248,-248,496,496);
  line(g,'#7857de86',8);line(g,'#a8edff',2.6);g.rotate(PI/4);
 }
 arc(g,244,0,TAU,'#ffedfd',2);arc(g,229,0,TAU,'#b7acff',5);
}
function ribbon(g,t,w,h,z){
 for(let i=0;i<3;i++){
  const dir=i===1?-1:1,y=dir*h*(.28+.023*i),d=dir*(.29+.125*sin(t*1.67+i*2))*h;
  const shift=w*.12*sin(t*1.4+i);
  const p=g.createLinearGradient(-w*.5,0,w*.5,0);
  p.addColorStop(0,'#cc2757');p.addColorStop(.28,'#ffb586');p.addColorStop(.45+.14*sin(t+i),'#bd1446');
  p.addColorStop(.75,'#ffa391');p.addColorStop(1,'#df134e');
  g.beginPath();g.moveTo(-w*.74,y-d*.72);
  g.bezierCurveTo(-w*.28+shift,y+d*1.67,w*.15+shift,y-d*1.69,w*.74,y+d*.7);
  line(g,'#ffcd65',(i===2?10:54)*z);line(g,p,(i===2?4:46)*z);
  if(i!==2){
   line(g,'#ffedc594',4*z);
   g.save();g.setLineDash([5,27]);g.lineDashOffset=t*96*dir;
   line(g,'#ffefc1',8*z);g.restore();
  }
 }
}
function crane(g,t,w,h,z){
 const a=g.globalAlpha;
 for(let i=0;i<9;i++){
  const f=frac(t*(.086+seed[i+12]*.13)+seed[i+71]);
  const x=(1.34*f-.67)*w,y=((seed[i+31]-.41)*1.08-.25*f)*h+sin(i+t*1.45)*27;
  g.save();g.globalAlpha=a*min(1,9*f,9*(1-f));g.translate(x,y);g.rotate(-.18+.1*sin(t*1.3+i));
  const mag=z*(.62+seed[i]*1.39),wing=sin(3.56*t+i);
  g.scale(mag,mag);
  const tint=i%2?'#ffbbc7':'#88cde2';
  patch(g,tint,-16,5,-43,-38-19*wing,17,0);
  patch(g,'#fff1cb',13,7,46,-23,59,-12,46,-14,24,15);
  patch(g,'#fffaf3',-70,-24,-12,19,23,13,32,0,-20,-1);
  patch(g,tint,-18,6,-46,34+wing*27,19,6);
  patch(g,'#fffded',-18,6,-33,23+wing*23,19,6);
  g.restore();
 }
}
function lanterns(g,t,w,h,z){
 const alpha=g.globalAlpha;
 for(let i=0;i<18;i++){
  const f=frac(t*(.065+.073*seed[i])+seed[i+14]),s=z*(.34+.74*seed[i+42]);
  g.save();g.translate(w*(seed[i+82]-.5)+22*sin(t+i*2),(.63-1.27*f)*h);g.rotate(.14*sin(i+t));g.scale(s,s);
  g.globalAlpha=alpha*min(1,8*f,8*(1-f));aura(g,0,-6,94,'#ff9940');
  const p=g.createLinearGradient(0,-48,0,30);p.addColorStop(0,'#e9542c');p.addColorStop(.68,'#ffb74f');p.addColorStop(1,'#fff7b0');
  patch(g,p,-27,-45,22,-45,32,-31,20,29,-21,29,-34,-31);
  patch(g,'#ffffc641',-14,-44,14,-44,10,28,-10,28);
  g.fillStyle='#892a22';g.fillRect(-19,28,38,4);gem(g,0,17,14,'#ffffe8');
  g.restore();
 }
}
function cleave(g,t,w,h,z,pulse,u){
 const width=Math.hypot(w,h);
 g.rotate(-.46);g.translate((u-.5)*.55*width,0);
 const intensity=sin(PI*u)**3;
 g.globalAlpha*=intensity;
 for(let j=0;j<4;j++){
  const d=[68,28,13,4][j]*z;
  patch(g,['#5a48d14f','#ef78d49f','#a9e9ff','#ffffff'][j],-width,0,0,d,width,-3,0,-d);
 }
 const a=g.globalAlpha;
 for(let i=0;i<24;i++){
  const f=frac(t*1.4+seed[68+i]),x=(seed[i]-.5)*w,y=(i%2?1:-1)*f*f*175*z;
  g.globalAlpha=a*sin(PI*f);
  patch(g,i%3?'#fff6ff':'#dfbfff',x,y-4,x+109*f,y,x,y+4);
 }
 g.globalAlpha=a;aura(g,0,0,200*z,'#e78cff');gem(g,0,0,95*z,'#fff');
}
function facets(g,t,w,h,z,pulse,u){
 const a=g.globalAlpha,d=z*122+64;
 const x=(u*1.66-.83)*w;
 g.globalAlpha*=sin(u*PI);g.rotate(-.24);
 for(let i=-4;i<=4;i++){
  const cx=x+i*d,bump=1-abs(i)/5;
  for(let j=-Math.ceil(h*.85/d);j<=Math.ceil(h*.85/d);j++){
   const cy=(j+(i&1)*.5)*d;
   const r=.52*d*bump*(.83+.17*sin(t*6+j*1.27+i));
   g.globalAlpha=a*bump*sin(PI*u);
   patch(g,(i+j)&1?'#a7e4ff':'#b49cf9',cx,cy-r,cx-r,cy,cx,cy+r);
   patch(g,(i+j)&1?'#fffaff':'#ebdafa',cx,cy-r,cx+r,cy,cx,cy+r);
  }
 }
}
function shoji(g,t,w,h,z,pulse,u){
 const progress=smooth(1-abs(u*2-1)),d=63+104*z;
 g.globalAlpha*=sin(PI*u);
 for(const side of [-1,1]){
  g.save();g.scale(side,1);g.translate(w*.63*(1-progress),0);
  const p=g.createLinearGradient(0,0,w*.57,0);
  p.addColorStop(0,'#fff6d9');p.addColorStop(1,'#ffcbc5');g.fillStyle=p;g.fillRect(0,-h,w,h*2);
  g.fillStyle='#7b363f';g.fillRect(0,-h,18,h*2);
  g.fillStyle='#b96855';g.fillRect(27,-h,4,h*2);
  g.beginPath();
  for(let j=-Math.ceil(h/d);j<Math.ceil(h/d);j++){
   g.moveTo(27,j*d);g.lineTo(w,j*d);
  }
  for(let i=1;i<=Math.ceil(w/d);i++){g.moveTo(27+i*d,-h);g.lineTo(27+i*d,h)}
  line(g,'#8d4a45b8',5);
  for(let j=-2;j<=2;j++)gem(g,27+.5*d,(j+.5)*d,d*(.23+.035*sin(t*3+j)),'#cf8177');
  g.restore();
 }
}
function tidecut(g,t,w,h,z,pulse,u){
 g.globalAlpha*=sin(PI*u);
 for(let i=0;i<3;i++){
  const y=h*(.95-u*1.9)+i*101*z,d=h*(.28+.1*sin(t*2+i));
  g.beginPath();g.moveTo(-w,y);g.bezierCurveTo(-w*.33,y-d*2,w*.3,y+d*2,w,y);
  line(g,'#f4ffff',143*z);line(g,['#5de4cb','#27b2cc','#306eb0'][i],123*z);
  line(g,'#ccfef1aa',5*z);
 }
}
const painters={impact,orbit,neon,ougi:fan,sigil,ribbon,crane,lanterns,cleave,facets,shoji,tidecut};
// Coordinates are already centred on the layer. Re-use the compositor's
// transform, blend, alpha, subject matte and selection-specific envelope.
export function paintAnime(g,type,t,w,h,z,pulse,u){painters[type](g,t,w,h,z,pulse,u)}
