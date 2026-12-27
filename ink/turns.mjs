// The same normalized timeline drives the video, audio cues, thumbnails and preview.
import {travelling,isTravel,travelTimeline} from './travel.mjs?v=take2';
export const classics = [
  ['page','向右翻页','笔锋向右甩出，纸页从左向右卷起。'],
  ['meteor','彗星划过','一道斜光带着星屑向右飞出。'],
  ['sakura','落樱拂面','花瓣随风掀起下一幕。'],
  ['manga','漫画切格','四格斜切分镜依次展开。'],
  ['orbit','星轨绽放','一圈星芒从最后一笔向外扩散。'],
  ['dissolve','柔光叠化','笔迹淡去，两幅画面轻轻相叠。'],
  ['loop','回锋成标','沿原来的回勾画出图标，再向外展开。']
];
export const transitions=[...travelling,...classics];
export const defaultTurn='night';
export function timeline(turn,ending){
 if(isTravel(turn))return travelTimeline(turn,ending);
 const old=turn==='loop';
 return {
  shots:old?[.553,.662,.851,.989]:[.30,.567,.765,.961],
  cuts:old?[0,.60,.721,.867,1]:[0,.54,.652,.89,1],
  cues:old?{start:0,write:.52,turn:.717,show:.90}:{start:0,write:.54,turn:.645,show:.836},
  labels:old?['写字','收笔','成标','揭幕']:['起笔','写完','翻页','落版']
 };
}
const {PI,sin,cos,min,max,hypot}=Math;
export const cap=x=>min(1,max(0,x));
export const ease=(a,b,t)=>{const x=cap((t-a)/(b-a));return x*x*(3-2*x)};
export function colorsOn(gradient,colors){
 colors.forEach((c,i)=>gradient.addColorStop(i/max(1,colors.length-1),c));
 return gradient
}
function tint(g,x,y,r,color,alpha){
 const c=g.createRadialGradient(x,y,0,x,y,r);
 c.addColorStop(0,color);c.addColorStop(1,color+'00');
 g.save();g.globalAlpha*=alpha;g.fillStyle=c;g.fillRect(x-r,y-r,2*r,2*r);g.restore();
}
function star(g,x,y,r){
 g.beginPath();g.moveTo(x,y-r);
 for(const a of [-.5,0,.5,1]){
  const u=PI*a,v=u+PI/2;
  g.quadraticCurveTo(x+cos(u+.785)*r*.16,y+sin(u+.785)*r*.16,x+cos(v)*r,y+sin(v)*r)
 }
 g.fill();
}
const hash=i=>{const noise=sin(i*12.9898+90.223)*43138.5453;return noise-Math.floor(noise)};

// The pen's x coordinate never decreases, including for a signature whose
// last dot sits near its left edge. The page and pen overlap briefly.
export function exitPoint(w,h,x,y,t){
 const s=cap(t),lift=min(h*.11,(w-x)*.34);
 return [x+(w*1.09-x)*(.45*s+.55*s*s),y-lift*(.75*s+.34*sin(PI*1.55*s))];
}
export function foldGeometry(w,h,u){
 const short=min(w,h),p=ease(0,1,u),d=sin(p*PI)*short;
 const x=w*(-.055+1.11*p);
 // Quadratic spine. The trailing edge is wider towards the loose corner.
 return {x,top:x-.065*d,control:x-.129*d,bottom:x+.175*d,lip:.128*d,shadow:.095*d};
}
function fold(g,w,h,u,colors,plate,level){
 const {x,top,control,bottom,lip,shadow}=foldGeometry(w,h,u);
 if(bottom<=0&&top<=0)return;
 if(x-2*lip>w){plate();return}
 const mid=h*.5;
 // Paint the exposed next sheet through a curved clip, then lay down the
 // cast shadow on its side of the crease.
 g.save();g.beginPath();g.moveTo(0,0);g.lineTo(top,0);
 g.quadraticCurveTo(control,mid,bottom,h);g.lineTo(0,h);g.closePath();g.clip();plate();
 const slope=(bottom-top)/h;
 g.transform(1,0,slope,1,0,0);
 const q=top-.12*lip;
 const shade=g.createLinearGradient(q-shadow*1.9,0,q+.18*lip,0);
 shade.addColorStop(0,'#00041700');shade.addColorStop(.7,'#12163125');shade.addColorStop(1,'#04072091');
 g.fillStyle=shade;g.fillRect(q-2*shadow,0,shadow*2+lip,h);g.restore();
 // A curved paper back, with a cool specular rim and a thin line of ink.
 if(lip<.1)return;
 const back=top+lip*.58,backControl=control+lip*.62,end=bottom+lip*1.32;
 g.save();g.beginPath();g.moveTo(top,0);g.quadraticCurveTo(control,mid,bottom,h);
 g.lineTo(end,h);g.quadraticCurveTo(backControl,mid,back,0);g.closePath();
 const gradient=g.createLinearGradient(top-.39*lip,0,top+.98*lip,-slope*1.37*lip);
 for(const [n,c] of [[0,'#414359'],[.08,'#8087a3'],[.19,'#daddee'],[.32,'#fbfbff'],[.49,'#e8ebfa'],[.73,'#b0b6cd'],[1,'#616b86']])gradient.addColorStop(n,c);
 g.shadowColor='#03051988';g.shadowOffsetX=lip*.1;g.shadowBlur=min(38,lip*.28);
 g.fillStyle=gradient;g.fill();g.shadowColor='transparent';
 g.save();g.clip();
 g.fillStyle=colorsOn(g.createLinearGradient(0,0,0,h),colors);g.globalAlpha=.16;g.fillRect(0,0,w,h);g.restore();
 g.beginPath();g.moveTo(back,0);g.quadraticCurveTo(backControl,mid,end,h);
 g.strokeStyle=colorsOn(g.createLinearGradient(0,0,0,h),colors);
 g.lineWidth=max(1.2,min(w,h)*.004);g.stroke();
 // The point of light reappears at the height where the pen left the sheet.
 const y=cap(level/h)+.043*sin(PI*u);
 const px=back*(1-y)**2+2*backControl*y*(1-y)+end*y*y;
 g.globalAlpha=.85*sin(PI*u);
 tint(g,px,y*h,.063*min(w,h),colors.at(-1),.96);
 g.fillStyle='#fff';star(g,px,y*h,.021*min(w,h));g.restore()
}
function meteor(g,w,h,u,colors,plate){
 const d=min(w,h),x=ease(0,1,u)*(w+.66*d)-.33*d;
 g.save();g.beginPath();g.moveTo(0,0);g.lineTo(x+d*.19,0);g.lineTo(x-d*.19,h);g.lineTo(0,h);g.closePath();g.clip();plate();g.restore();
 g.save();g.transform(1,0,-d*.38/h,1,x+d*.19,0);
 const glow=g.createLinearGradient(-.18*d,0,.135*d,0);
 for(const [p,c] of [[0,colors[0]+'00'],[.46,colors[0]+'40'],[.56,colors[0]+'e0'],[.57,'#ffffff'],[.59,colors.at(-1)+'dd'],[1,colors.at(-1)+'00']])glow.addColorStop(p,c);
 g.fillStyle=glow;g.fillRect(-.18*d,0,.315*d,h);
 g.strokeStyle='#fbfeff';g.lineWidth=max(1,.0028*d);
 g.beginPath();g.moveTo(0,0);g.lineTo(0,h);g.stroke();
 for(let i=0;i<44;i++){
  const y=hash(i+7)*h,offset=(((hash(i)*2+u*2)%1)-.5)*d*.27;
  g.globalAlpha=sin(PI*u)*(.27+.7*hash(i+12));
  g.fillStyle=i%2?'#ffffff':colors[i%colors.length];
  if(i%5)g.fillRect(offset,y,d*(.02+.15*hash(36+i)),d*.0016);
  else star(g,offset,y,d*(.004+.017*hash(36+i)))
 }
 g.restore()
}
function petal(g,x,y,r,angle,k,fill){
 g.save();g.translate(x,y);g.rotate(angle);g.scale(r,r*k);
 g.beginPath();g.moveTo(-1,.1);g.bezierCurveTo(-.6,-.66,.65,-.87,1,-.17);
 g.lineTo(.73,.02);g.lineTo(.98,.16);g.bezierCurveTo(.54,.93,-.71,.49,-1,.1);
 g.fillStyle=fill;g.fill();g.restore()
}
function bloom(g,w,h,u,plate){
 const d=min(w,h),x=ease(0,1,u)*(w+1.34*d)-.67*d;
 g.save();g.beginPath();g.moveTo(0,0);g.lineTo(x,0);
 g.bezierCurveTo(x-.5*d,h*.32,x+.49*d,h*.64,x,h);g.lineTo(0,h);g.closePath();g.clip();plate();g.restore();
 const haze=g.createLinearGradient(x-.42*d,0,x+.42*d,0);
 haze.addColorStop(0,'#ffdaec00');haze.addColorStop(.36,'#ffe3f8ca');haze.addColorStop(.55,'#fff4fdfd');haze.addColorStop(1,'#f88dcb00');
 g.fillStyle=haze;g.fillRect(x-.42*d,0,d*.84,h);
 g.save();
 for(let i=0;i<155;i++){
  const a=hash(i+114),b=hash(i+874),c=hash(i+369);
  const py=a*1.2-.1+.084*sin(PI*(2*u+c*2)),px=(b-.5)*.77-.145*sin(py*2*PI);
  const size=.008+.056*c*c;
  g.globalAlpha=min(1,7*u,7*(1-u))*(.55+.45*a);
  petal(g,x+px*d,py*h,d*size,PI*(u*(1+b*3)+c*2),.25+.75*Math.abs(sin(PI*(c+u*3))),
    ['#fffcfa','#ff9ebc','#ffd7ec','#fff4f1','#f7bfe4'][i%5])
 }
 g.restore()
}
function manga(g,w,h,u,colors,plate){
 const d=min(w,h),skew=.17*d;
 const edges=[],total=w+skew;
 g.save();g.beginPath();
 for(let i=0;i<4;i++){
  const v=ease(i*.135,i*.135+.595,u),x0=i*total/4-.5,x1=(i+1)*total/4+.5;
  const y=i%2?h*(1-v):0,bottom=i%2?h:h*v;
  g.moveTo(x0-skew*y/h,y);g.lineTo(x1-skew*y/h,y);
  g.lineTo(x1-skew*bottom/h,bottom);g.lineTo(x0-skew*bottom/h,bottom);g.closePath();
  if(v>0&&v<1)edges.push([x0,x1,i%2?y:bottom,i])
 }
 g.clip();plate();g.restore();
 g.save();g.transform(1,0,-skew/h,1,0,0);
 g.globalAlpha=min(1,u*8,(1-u)*8);
 for(let i=1;i<4;i++){
  g.fillStyle='#060914';g.fillRect(total*i/4-.006*d,0,d*.012,h);
  g.fillStyle=colors[i%colors.length];g.fillRect(total*i/4,0,d*.003,h);
 }
 for(const [a,b,y,i] of edges){
  g.fillStyle=colors[i%colors.length];g.fillRect(a,y-d*.004,b-a,.008*d);
  for(let k=0;k<12;k++){
   g.fillRect(a+hash(i*38+k)*(b-a),y,.0018*d,(i%2?-1:1)*(.02+.11*hash(k+50))*h)
  }
 }
 g.restore()
}
function orbit(g,w,h,u,colors,plate,x,y){
 const d=min(w,h),maxR=hypot(max(x,w-x),max(y,h-y));
 const r=maxR*ease(0,.97,u);
 g.save();g.beginPath();g.arc(x,y,r,0,PI*2);g.clip();plate();g.restore();
 g.save();g.globalAlpha=min(1,8*u,8*(1-u));
 const ink=colorsOn(g.createLinearGradient(0,0,w,h),colors);
 g.strokeStyle=ink;g.lineWidth=max(1,.004*d);
 g.beginPath();g.arc(x,y,r,0,PI*2);g.stroke();
 g.lineWidth=max(1,.0015*d);g.strokeStyle='#fffbedaf';
 for(let i=0;i<2;i++){
  g.beginPath();g.arc(x,y,r+d*(.017+.025*i),0,PI*2);g.stroke()
 }
 for(let i=0;i<42;i++){
  const a=PI*(hash(i)*2+u*.22),offset=r+d*(.02+.16*hash(i+4));
  g.fillStyle=i%3?'#fffffa':colors[i%colors.length];star(g,x+cos(a)*offset,y+sin(a)*offset,d*(.004+.021*hash(i+20)))
 }
 g.restore()
}
export function reveal(g,w,h,u,name,colors,plate,x,y){
 if(u>=1){plate();return}
 if(u<=0)return;
 g.save();
 switch(name){
  case 'meteor':meteor(g,w,h,u,colors,plate);break;
  case 'sakura':bloom(g,w,h,u,plate);break;
  case 'manga':manga(g,w,h,u,colors,plate);break;
  case 'orbit':orbit(g,w,h,u,colors,plate,x,y);break;
  case 'dissolve':
   g.globalAlpha=ease(.36,.99,u);plate();g.globalAlpha=1;
   tint(g,x,y,hypot(w,h)*.68,colors.at(-1),.21*sin(PI*u));break;
  default:fold(g,w,h,u,colors,plate,exitPoint(w,h,x,y,1)[1])
 }
 g.restore()
}
