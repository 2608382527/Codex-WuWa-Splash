import {tau,clamp,ease,smoother,hash,grad,lerpColor,wash,glow,dot,glint,stroke,ellipse,stars,shell,terminal,vignette} from './film-tools.mjs?v=take2';
const {sin,cos,exp,PI,abs,min,max}=Math;

// The vertical truck passes three near ridges. A distant crescent of peaks
// remains on the horizon when the lens settles over the cloud deck.
export function lunarCamera(t,h=1,w=16/9){
 const rise=smoother(.352,.725,t),aim=smoother(.406,.761,t),push=ease(.528,.819,t);
 return {rise,aim,push,
  x:w*(.224*(1-aim)+.036*sin(PI*rise)),
  y:-h*(.813*(1-rise)+.034*sin(PI*aim)),
  radius:.089+.052*rise+.068*push,truck:h*(1.21*rise+.018*t),
  bank:.038*sin(PI*rise*2)}
}
function peakLine(x,i){
 const rough=.036*sin(14*x+3*i)+.023*cos(23*x+2*i)+.007*cos(84*x)+.009*sin(53*x-i);
 const ridge=min(.345,abs(x)*.261)+.068*(1+cos(7*x+1.78*i));
 return ridge+rough
}
function pine(g,x,y,size,c,i){
 g.fillStyle=c;g.save();g.translate(x,y);g.scale(size,size);g.rotate(.085*sin(i*19));
 g.beginPath();g.moveTo(0,-1);g.lineTo(.019,0);g.lineTo(-.018,.09);g.closePath();g.fill();
 g.beginPath();
 for(let j=0;j<8;j++){
  const b=j*.102-.995,r=.041+j*.018;
  for(const d of [1,-1]){
   g.moveTo(0,b);g.lineTo(r*d*(.83+.17*sin(i+j)),b+.18+.042*sin(i*7+j));
   g.lineTo(.58*r*d,b+.154);g.lineTo(.8*r*d,b+.185);g.lineTo(0,b+.13)
  }
 }
 g.fill();g.restore()
}
function ridges(s,t,cam){
 const {g,w,h}=s;
 const colors=[['#987690','#35335b'],['#575578','#272a4a'],['#272847','#14172f'],['#121931','#070d22']];
 for(let i=0;i<4;i++){
  const y=h*(.421+.063*i)+cam.truck*[.171,.491,.78,1.26][i];
  const dr=(.055*t+.106*cam.aim)*(i+1);
  const scale=.76+i*.205;
  if(y>.53*h+.782*scale)continue;
  const pts=[];
  for(let j=0;j<=260;j++){
   const x=w*(j/260-.5);
   const u=(x/scale+dr);
   const p=y-scale*(peakLine(u,i)+.015*hash(j+57*i));
   pts.push([x,p])
  }
  g.beginPath();g.moveTo(-w*.5,h*.5);
  for(const [x,y] of pts)g.lineTo(x,y);
  g.lineTo(w*.5,h*.5);g.closePath();
  g.fillStyle=grad(g,0,y-.456*scale,0,y+.05,...colors[i]);g.fill();
  if(i<2){
   g.save();g.clip();
   for(let j=1;j<260;j++){
    const [x,py]=pts[j],[u,v]=pts[j-1];
    if((v-py)*x<0)continue;
    g.beginPath();g.moveTo(x,py);g.lineTo(u,v);
    const d=.026+.069*hash(j+114*i);g.lineTo(x+.44*d,py+d);
    g.fillStyle=i?'#ffc89428':'#ffe6b96c';g.fill()
   }
   g.restore()
  }else for(let j=1;j<260;j+=2){
   const [x,py]=pts[j],size=(.025+.079*hash(i*20+j))*(i===3?1.6:.66);
   if(py-size<h*.5)pine(g,x,py+.011,size,colors[i][0],j)
  }
  if(i<3)glow(g,.06,y,w*.74,.155,'#ffb899',i===0?.27:.1)
 }
}
function vapour(g,w,h,layer,k){
 if(layer>h*.59||layer<-.5*h-.4)return;
 const hue=k%2?'#b8aece':'#ffd9b2';
 for(let j=0;j<5;j++){
  const y=layer+.032*j;
  g.beginPath();g.moveTo(-.51*w,y+.29);
  for(let i=0;i<=80;i++){
   const x=w*(i/80-.5),u=x+.202*j+.21*k;
   const l=.023*cos(6*u+.2*k)+.016*sin(14*u+3*j)+.003*cos(38*u);
   g.lineTo(x,y+l)
  }
  g.lineTo(.51*w,y+.28);g.closePath();
  g.fillStyle=grad(g,0,y-.034,0,y+.17,hue+'37','#e5cbd12f','#39406100');g.fill()
 }
}
function strands(s,t,cam){
 const {w,h,g}=s;
 for(let i=0;i<32;i++){
  const depth=hash(i+55);
  const height=(hash(i+86)-.5)*1.54;
  const base=h*(height-.28+.62*cam.rise*depth);
  const x=(hash(i+176)-.5)*1.51*w+.23*(depth-.5)*t-.084*cam.aim;
  const len=.13+.36*hash(i+237);
  if(abs(base)>h*.56||abs(x)>w*.5+len)continue;
  g.save();g.translate(x,base);g.rotate(.042*sin(i*.27)-.081);
  g.globalAlpha=.24+.36*depth;
  glow(g,0,0,len,.029*depth+.008,'#ffbd94',.21);
  g.beginPath();g.moveTo(-len,0);
  g.quadraticCurveTo(-len*.08,-.012*depth,len,0);
  g.quadraticCurveTo(-len*.16,.009*depth,-len,0);
  g.fillStyle=grad(g,-len,0,len,0,'#fea88000','#ffd69c87','#afbde200');g.fill();
  g.restore()
 }
}

// A light source and an opaque, six-lobed occulting body share one sky.
// The >_ apertures come into view with the body; no path is traced.
function eclipse(s,t,cam){
 const {g,h}=s;
 const {x,y,radius:r}=cam;
 if(y+r*3<-.5*h)return;
 const pass=smoother(.631,.852,t),total=ease(.742,.852,t);
 const transit=exp(-(((t-.799)/.026)**2));
 g.save();g.translate(x,y);
 const density=.54+.26*total;
 glow(g,0,0,r*3.1,r*3.1,'#f79e53',.37);
 glow(g,0,0,r*1.75,r*1.75,'#ffd982',density);
 glow(g,0,0,r*1.2,r*1.2,'#fff3b9',.79);
 if(total>.001){
  g.save();g.globalAlpha=total;
  for(let i=0;i<90;i++){
   const a=i*tau/90+t*.05;
   const z=1.107+.307*hash(i+12)**3;
   g.beginPath();g.moveTo(cos(a)*r,sin(a)*r);g.lineTo(cos(a)*z*r,sin(a)*z*r);
   stroke(g,'#ffe8aa32',.0014)
  }
  ellipse(g,0,0,r*1.053,r*1.053,'#fff2b267',.0011);
  g.restore()
 }
 const light=g.createRadialGradient(-.4*r,-.39*r,.07*r,0,0,r);
 light.addColorStop(0,'#fffffa');light.addColorStop(.75,'#ffedbb');light.addColorStop(1,'#ffcd7a');
 dot(g,0,0,r,light);stroke(g,'#fff8d6',.003);
 g.save();g.clip();
 for(let i=0;i<43;i++){
  const a=tau*hash(i+188),d=r*Math.sqrt(hash(i+47)),cx=cos(a)*d,cy=sin(a)*d;
  const rad=r*(.018+.17*hash(i+822)**4);
  dot(g,cx,cy,rad,'#c2815b12');dot(g,cx+rad*.18,cy+rad*.18,rad*.9,'#fff2d11a')
 }
 if(pass>.0001){
  const off=r*(1-pass);
  g.translate(-1.99*off,.924*off);
  const size=r*.946;
  shell(g,size);
  g.fillStyle=grad(g,-r,-r,r,r,'#303352','#111632','#080f24','#3e2a40');g.fill();
  stroke(g,'#bc6c3e',.008);stroke(g,'#fff3b2',.0038);
  g.clip();
  glow(g,.02,-.21,r,r*.71,'#f98d51',.23);
  glow(g,.101,.202,r,r*.45,'#ac75c1',.36);
  terminal(g,size,'#ee914657',.176);
  terminal(g,size,grad(g,-.08,0,.08,0,'#fffcd3','#ffe498','#fffef3'),.098)
 }
 g.restore();
 if(transit>.0003){
  const a=-.73+1.26*(pass-.91),sx=r*cos(a),sy=r*sin(a);
  glow(g,sx,sy,.24,.24,'#ffb247',transit);
  glow(g,sx,sy,.56,.014,'#ffe881',.92*transit);
  glint(g,sx,sy,.193*transit,.089*transit,'#fffcd3',-.19);
  glint(g,sx,sy,.026*transit,.085*transit,'#fffdea',.76)
 }
 g.restore()
}
function geese(g,w,h,t,cam){
 for(let i=0;i<7;i++){
  const k=hash(i+32),size=.019+.028*k;
  const time=clamp((t-.353)/.493);
  const x=w*(.694-time*1.477+.048*i),y=h*(-.078-.181*sin(time*PI)+.047*sin(i*1.9)+cam.rise*.414);
  if(x>w*.55||x< -w*.55)continue;
  const flap=sin(17*t+i*1.72)*.44+.244;
  g.save();g.translate(x,y);g.scale(size,size);g.rotate(.087*sin(time*4));
  g.beginPath();g.moveTo(-1,-flap);g.quadraticCurveTo(-.41,-flap-.279,0,-.072);
  g.quadraticCurveTo(.39,-flap-.16,1,-flap+.07);
  g.quadraticCurveTo(.48,-flap-.026,.02,.124);g.quadraticCurveTo(-.57,-flap-.086,-1,-flap);
  g.fillStyle=i%3?'#211f37':'#483444';g.fill();stroke(g,'#ffc790',.019);
  g.restore()
 }
}
export function moonrise(s){
 const {g,w,h}=s;
 return t=>{
  const cam=lunarCamera(t,h,w),{rise,truck,bank}=cam;
  wash(g,w,h,lerpColor('#171530','#040919',rise),lerpColor('#393159','#12183c',rise),
    lerpColor('#67436a','#292954',rise),lerpColor('#ef926e','#6d455d',rise),'#ffbb80');
  glow(g,-.17*w,h*(.275+rise*.34),w*.8,.352,'#f98859',.59);
  stars(g,w,h,t,.026*t,.48*truck,178,128,.83);
  eclipse(s,t,cam);
  strands(s,t,cam);
  vapour(g,w,h,h*(.335+.108*rise),1);
  const busy=ease(.26,.53,(s.tall+s.font.pen)/h);
  if(busy>0){
   g.save();g.globalAlpha=busy*(1-ease(.31,.56,t));glow(g,0,-.087*h,w*.62,h*.6,'#1b1236',.64);g.restore()
  }
  s.paper(t);
  const scale=min(1,.59*h/max(.001,s.tall+s.font.pen))*(.929+.071*ease(.03,.395,t)+.134*rise);
  s.signature(t,{x:-.12*rise,y:(-.045-.072*busy)*h+truck*1.125,scale,rotation:-bank,opacity:1-ease(.417,.587,t)});
  ridges(s,t,{...cam,truck:truck+.09*h*busy*(1-rise)});
  vapour(g,w,h,h*(-1.04+1.346*rise),2);
  geese(g,w,h,t,cam);
  vignette(g,w,h,.32)
 }
}
