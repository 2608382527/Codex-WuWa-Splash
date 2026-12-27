import {ease,smoother,hash,mix,grad,glow,dot,glint,stroke,radial,vignette,inTerminal,projected,lerpColor} from './film-tools.mjs?v=take2';
const {sin,cos,PI,max,min,abs,atan2}=Math;

// Pinhole projection on a physical plane. Tilt changes foreshortening,
// banking changes the orientation and distance changes the field of view.
export function chipCamera(t){
 const out=smoother(.32,.582,t),inward=ease(.571,.845,t);
 const zoom=2.13-.13*ease(0,.32,t)-1.442*out+.203*inward;
 const pitch=.167+.88*ease(.327,.522,t)-1.047*ease(.528,.817,t);
 const roll=-.068-.729*ease(.323,.54,t)-(PI/2-.797)*smoother(.512,.798,t);
 const drift=.043*sin(out*PI);
 const a=cos(roll),b=sin(roll),c=cos(pitch),d=sin(pitch);
 function project(x,y,z=0){
  const h=x*a-y*b,v=x*b+y*a,depth=2.19-zoom*(v*d+z*c);
  const m=zoom*2.19/max(.13,depth);
  return [h*m,(v*c-z*d)*m+drift]
 }
 return {zoom,roll,pitch,project}
}
function outline(g,cam,coords,z){
 g.beginPath();
 for(let i=0;i<coords.length;i++){
  const [x,y]=cam.project(coords[i][0],coords[i][1],z);
  if(i===0)g.moveTo(x,y);else g.lineTo(x,y)
 }
}
function slab(g,cam,half,z,corner,fill,rim,lw){
 const p=half,c=p-corner;
 outline(g,cam,[[-c,-p],[c,-p],[p,-c],[p,c],[c,p],[-c,p],[-p,c],[-p,-c]],z);
 g.closePath();g.fillStyle=fill;g.fill();
 if(rim)stroke(g,rim,lw)
}
const axes=(i,x,y)=>[[x,y],[-y,x],[-x,-y],[y,-x]][i%4];
function routes(){
 const list=[];
 for(let axis=0;axis<4;axis++)for(let j=0;j<23;j++){
  const i=j+axis*27,off=(j-11)*.0355;
  const near=.49+.14*hash(i+188),offset=Math.sign(off)*(.054+.24*hash(i+24));
  const pts=[[.426,off],[near,off],[near+abs(offset),off+offset],[1.1+.65*hash(i+72),off+offset]];
  const last=pts.at(-1);pts.push([last[0]+.63,last[1]+off*.92]);
  list.push({a:axis,n:i,pts:pts.map(([x,y])=>axes(axis,x,y))})
 }
 return list
}
const traces=routes();
function base(g,w,h,P,t){
 g.fillStyle='#030917';g.fillRect(-w*.5,-h*.5,w,h);
 glow(g,.13,.28,.9,.55,'#2e1488',.44);
 glow(g,-.67,-.1,.6,.84,'#05768c',.29);
 const power=ease(.345,.535,t);
 if(!power)return;
 g.save();g.globalAlpha=power;
 g.beginPath();
 for(let i=-17;i<=17;i++)for(let k=0;k<2;k++){
  const a=k?P.project(i*.094,-1.9):P.project(-1.9,i*.094);
  const b=k?P.project(i*.094,1.9):P.project(1.9,i*.094);
  g.moveTo(...a);g.lineTo(...b)
 }
 stroke(g,'#43779729',.0011);
 for(const {n,pts} of traces){
  const hue=n%5<2?'#a292ff':'#54edd3';
  outline(g,P,pts,0);
  stroke(g,n%3?'#294766':'#204e66',.0037*P.zoom);
  stroke(g,n%4?'#62e1f552':'#e19bffb0',.00105*P.zoom);
  const v=ease(.394+.126*hash(n+12),.56+.26*hash(n+217),t);
  const q=3.96*(1-v),m=Math.floor(q),f=q-m;
  const [x,y]=P.project(mix(pts[m][0],pts[m+1][0],f),mix(pts[m][1],pts[m+1][1],f),0);
  const [dx,dy]=P.project(...pts[3]);
  dot(g,dx,dy,.008,hue+'66');dot(g,dx,dy,.004,'#111737');
  if(v>0&&v<1){
   const [tx,ty]=P.project(...pts[m+1]);
   const k=.27;
   g.beginPath();g.moveTo(x,y);g.lineTo(mix(x,tx,k),mix(y,ty,k));stroke(g,grad(g,x,y,mix(x,tx,k),mix(y,ty,k),'#c7fdff',hue+'00'),.0032);
   dot(g,x,y,.0038,'#c1ffff');glow(g,x,y,.022,.022,hue,.49)
  }
 }
 // Registration crosses and pads are fixed to the board, not the screen.
 for(let i=0;i<41;i++){
  const u=Math.round(hash(i+72)*25-12.5)*.094,v=Math.round(hash(i+89)*25-12.5)*.094;
  outline(g,P,[[u-.009,v],[u+.009,v]],0);stroke(g,'#7beafbba',.00125);
  outline(g,P,[[u,v-.009],[u,v+.009]],0);stroke(g,'#7beafbba',.00125)
 }
 g.restore()
}
function casework(g,P,t){
 const power=ease(.415,.641,t),pulse=sin(ease(.52,.811,t)*PI);
 const a=.48,c=grad(g,-a,-.21,a,.34,'#162c4e','#799eb1','#12213e','#8486a7','#283357');
 slab(g,P,.462,.002,.05,'#05081b','#03111c',.013);
 for(let side=0;side<4;side++)for(let j=-11;j<=11;j++){
  const x=j*.0355;
  const points=[[.471,x-.009],[.471,x+.009],[.422,x+.009],[.422,x-.009]].map(p=>axes(side,...p));
  outline(g,P,points,.01);g.closePath();
  g.fillStyle=j%4===0?'#a6c1cf':'#53668b';g.fill();
  const [px,py]=P.project(...axes(side,.462,x),.014);
  dot(g,px,py,.0027,j%2?'#c5e6ed':'#4edfcc')
 }
 slab(g,P,.441,.022,.046,c,'#8cdace',.0017);
 slab(g,P,.427,.049,.04,'#091624','#13244a',.009);
 slab(g,P,.414,.067,.037,c,'#c0dce9',.0018);
 slab(g,P,.399,.068,.032,'#081126','#10152a',.008);
 slab(g,P,.37,.071,.02,grad(g,-.22,-.27,.22,.28,'#0f2136','#061426','#101235'),power>.1?'#307582':'#23405a',.0022);
 const led=lerpColor('#34617f','#67ffe8',power);
 for(let i=0;i<4;i++){
  const border=[[.386,-.212],[.386,-.342],[.355,-.38],[.176,-.38]].map(p=>axes(i,...p));
  outline(g,P,border,.075);stroke(g,led,.0036*P.zoom);
  for(let j=0;j<9;j++){
   const x=-.08+.017*j;
   outline(g,P,[axes(i,.38,x),axes(i,.391,x+.006)],.074);
   stroke(g,j<9*power?'#ffbd92':'#395378',.006*P.zoom)
  }
 }
 if(pulse>0)glow(g,0,0,.51,.37,'#4dd9fc',pulse*.176);
}
// A tile's local (x,y) is deliberately a quarter turn from the printed
// lettering. As the camera banks the package becomes upright in the frame.
const raster=Array.from({length:31},(_,row)=>{
 const y=(row-15)/15.5,cells=[];
 for(let col=0;col<31;col++){
  const x=(col-15)/15.5;
  if(Math.hypot(x,y)>radial(atan2(y,x))||inTerminal(x,y,.073))continue;
  cells.push(x)
 }
 return {y,cells}
});
function display(s,P,t){
 const {g,ink}=s;
 const power=ease(.49,.6,t),wave=ease(.552,.854,t),radius=.291;
 if(power<=0)return;
 const y0=wave*2.68-1.34;
 g.save();g.globalAlpha=power;
 const [ox,oy]=P.project(0,0,.073);
 glow(g,ox,oy,.243,.226,'#1bcfcb',.33*wave);
 const seq=.00855;
 for(const {y,cells} of raster){
  const phase=ease(-.335,.335,y0-y),ang=PI*phase;
  const cy=-y*radius,axis=seq*cos(ang),z=seq*sin(ang);
  const tint=y<0?lerpColor('#b1fff3','#57f0ec',1+y):lerpColor('#57f0ec','#89a0ff',y);
  const color=lerpColor(tint,ink.at(-1),.12);
  const fill=phase<.5?lerpColor('#1c3852','#628caa',2*phase):lerpColor('#fffeea',color,(phase-.5)*2);
  g.beginPath();
  for(const x of cells){
   const u=x*radius;
   g.moveTo(...P.project(cy+axis,u-seq,.086+z));g.lineTo(...P.project(cy+axis,u+seq,.086+z));
   g.lineTo(...P.project(cy-axis,u+seq,.086-z));g.lineTo(...P.project(cy-axis,u-seq,.086-z));
   g.closePath()
  }
  g.fillStyle=fill;g.fill()
 }
 const scan=ease(.553,.609,t)*(1-ease(.791,.856,t));
 if(scan>0){
  const [x,y]=P.project(-y0*radius,0,.106);
  g.save();g.translate(x,y);g.rotate(PI*.5+P.roll);
  glow(g,0,0,.32,.027,'#78ffff',.61*scan);
  glint(g,.146*sin(12*wave),0,.07*scan,.023*scan,'#fffdf1');g.restore()
 }
 g.restore()
}
function impulse(g,P,t,span){
 const k=ease(.338,.531,t);
 if(k<=0||k>=1)return;
 const alpha=sin(k*PI);
 const [x,y]=P.project(0,0,.09);
 g.save();g.translate(x,y);g.rotate(P.roll);
 const r=P.zoom*(.052+span*.34*(1-k));
 glow(g,0,0,r,.024+alpha*.03,'#55fff8',alpha*.76);
 glow(g,0,0,r*.8,.009,'#e9ffff',alpha);
 g.restore();
 for(let side=0;side<4;side++){
  const [x,y]=P.project(...axes(side,.438*k,0),.089);
  const [u,v]=P.project(...axes(side,.438*k*k,0),.089);
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);stroke(g,'#97fefbca',.0035*alpha);
  glow(g,x,y,.053,.043,'#58e8ff',alpha);
  glint(g,x,y,.022*alpha,.033*alpha,'#ffffff',P.roll)
 }
}
export function circuit(s){
 const {g,w,h,colors,font,span,tall}=s;
 const k=min(.464,.684/max(span,.01),.611/max(tall,.01));
 return t=>{
  const P=chipCamera(t),collapse=ease(.328,.46,t);
  base(g,w,h,P,t);casework(g,P,t);display(s,P,t);
  s.paper(t);
  if(collapse<1){
   const project=(x,y)=>P.project(x*k,y*k*(1-collapse),.081);
   const a=max(.04,span*k*P.zoom*.5);
   const paint=grad(g,-a,0,a,0,...colors);
   if(!s.ivory)projected(s,t,project,font.pen*P.zoom*k*2.2,.08,paint);
   projected(s,t,project,font.pen*P.zoom*k,1-ease(.378,.46,t),paint)
  }
  impulse(g,P,t,k*span);
  vignette(g,w,h,.42)
 }
}
