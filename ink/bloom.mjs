import {tau,clamp,ease,smoother,hash,mix,mod,grad,wash,dot,glow,glint,stroke,radial,shell,terminal,vignette} from './film-tools.mjs?v=take2';
const {sin,cos,PI,min,max,exp,abs}=Math;
export function blossomCamera(t){
 const lift=smoother(.378,.748,t),a=lift*PI;
 return {x:1.04*lift+.036*t,y:.704*lift+.052*sin(a),
  bank:-.24*sin(a)+.068*(1-lift),scale:1+.36*lift,lift}
}
function petal(g,r,c){
 g.beginPath();g.moveTo(0,0);
 g.bezierCurveTo(-.31*r,-.34*r,-.57*r,-.84*r,-.118*r,-r);
 g.lineTo(.015*r,-.815*r);g.lineTo(.156*r,-r);
 g.bezierCurveTo(.52*r,-.78*r,.34*r,-.16*r,0,0);
 g.fillStyle=c;g.fill()
}
function flower(g,x,y,r,a,rich,pale){
 g.save();g.translate(x,y);g.rotate(a);
 g.scale(1,.84+.13*cos(a));
 for(let i=0;i<5;i++){
  petal(g,r,i%2?pale:'#ef8eb2');
  if(rich){
   petal(g,r*.62,'#cf366457');
   g.beginPath();g.moveTo(0,0);g.lineTo(0,-.42*r);stroke(g,'#ffe3a5',.028*r);
   dot(g,0,-.42*r,.041*r,'#ffeaaf')
  }
  g.rotate(tau*.2)
 }
 dot(g,0,0,r*.134,'#fff0bf');g.restore()
}
// The trunk, forks, buds and blossoms share a centreline. Draw each on a
// different depth plane so the close branches sweep across the lens first.
function limb(g,len,width,bend,seed,branches){
 const at=p=>[len*p,bend*(p-.52)*p+.016*sin(p*6+seed)];
 g.beginPath();g.moveTo(0,-width);
 for(let j=0;j<=22;j++){
  const p=j/22,[x,y]=at(p);g.lineTo(x,y-width*(1-.96*p))
 }
 for(let j=22;j>=0;j--){
  const p=j/22,[x,y]=at(p);g.lineTo(x,y+width*(1-.96*p))
 }
 g.closePath();g.fillStyle=grad(g,0,-width,0,width*5,'#1c122a','#5a2a48','#20142d');g.fill();
 if(branches){
  for(let i=0;i<5;i++){
   const p=.27+i*.141,[x,y]=at(p);
   g.save();g.translate(x,y);g.rotate((i%2?1:-1)*(.17+.78*hash(i+seed+39)));
   limb(g,len*(.15+hash(i+11+seed)*.31),width*.37,(i%2?-.07:.068),seed+13*i,false);
   g.restore()
  }
 }
 const count=branches?7:5;
 for(let i=0;i<count;i++){
  const k=seed+i*11,[x,y]=at(.41+.6*hash(k+28));
  const dy=(hash(k+7)-.5)*.069;
  const r=(branches?.018:.013)+.025*hash(k+51);
  flower(g,x,y+dy,r,hash(k+431)*tau,r>.026,i%3?'#ffc7db':'#ffd9d0');
  dot(g,x+.031,y+dy+.014,.006,'#ffd0da')
 }
}
function branches(s,t,cam){
 const {g,w,h}=s;
 const layout=[
  [-.55,-.41, .03,.85,.86], [.58,-.34,PI+.12,.7,.59],
  [-1.49,-1.19,.12,1.07,1],[-1.253,-.057,-.71,1.205,1.12],
  [-.55,.39,-.63,.66,.87],[.64,.54,PI+.58,.96,1.19],
  [-.208,-1.04,2.82,.67,.77],[-1.73,-.71,.68,.96,1.56]
 ];
 for(let j=0;j<layout.length;j++){
  const [x,y,angle,scale,depth]=layout[j];
  const px=(x+cam.x*depth)*w,py=(y+cam.y*depth)*h;
  if(abs(px)>w*.5+.85||abs(py)>h*.5+.78)continue;
  g.save();g.translate(px,py);g.rotate(angle+cam.bank+.018*sin(j+5*t));
  const m=scale*(.86+.18*cam.scale)*min(1,w*.81);g.scale(m,m);
  g.globalAlpha=.69+.25*min(1,depth);limb(g,.617,.022,.139,21*j+9,true);
  g.restore()
 }
}
function lantern(g,x,y,scale,tilt){
 g.save();g.translate(x,y);g.rotate(tilt);g.scale(scale,scale);
 g.beginPath();g.moveTo(0,-1.8);g.lineTo(0,.18);stroke(g,'#ecab8188',.0016);
 glow(g,0,0,.28,.31,'#ee684b',.29);
 glow(g,0,0,.114,.16,'#ff9070',.5);
 g.beginPath();g.ellipse(0,0,.058,.09,0,0,tau);
 g.fillStyle=grad(g,-.058,0,.058,0,'#ae304f','#ff9c78','#ffe6aa','#ffc476','#be3a66');g.fill();
 g.save();g.clip();
 for(let i=-6;i<=6;i++){
  const y=i*.013;
  g.beginPath();g.moveTo(-.07,y);g.quadraticCurveTo(0,y+.014,.07,y);stroke(g,'#9c20356e',.0025)
 }
 g.restore();
 for(const a of [-1,1]){
  g.fillStyle='#381829';g.fillRect(-.033,.081*a-.008,.066,.016);
  g.fillStyle='#ffe5a8';g.fillRect(-.031,.081*a-.002,.062,.002)
 }
 dot(g,0,.112,.008,'#ffe4ad');
 g.fillStyle='#ff9576';g.fillRect(-.006,.12,.012,.048);g.restore()
}
function veranda(s,t,cam){
 const {g,w,h}=s;
 wash(g,w,h,'#1e1436','#4e2349','#251435','#141024');
 glow(g,-.57*w+cam.x*.29,.1*h+cam.y*.42,.77,.64,'#e4557b',.43);
 glow(g,.38*w+cam.x*.26,-.35*h+cam.y*.24,.79,.64,'#9854d2',.36);
 for(let i=0;i<48;i++){
  const depth=.08+.18*hash(i+1),y=(hash(i+389)-.74+cam.y*depth)*1.52*h;
  const x=mod(hash(i+832)*w*1.35+cam.x*depth,w*1.35)-.68*w;
  const r=.002+hash(i+82)**4*.032;
  glint(g,x,y,r*.2,r*.4,'#ffd396c4',.6);
  glow(g,x,y,r,r,i%3?'#ffb1cf':'#ffcd82',.28)
 }
 for(let j=0;j<8;j++){
  const depth=.35+.18*hash(j*13);
  const x=(-1.11+j*.255+cam.x*depth)*w;
  const y=(-.407+hash(j+23)*.19+cam.y*depth)*h;
  if(abs(x)<.5*w+.24)lantern(g,x,y,.29+.18*hash(j+7),.1*sin(7*t+j*4)-cam.bank*.53)
 }
 lantern(g,(.37+cam.x*.93)*w,(-.212+cam.y*.88)*h,.84,.11*sin(t*9)+cam.bank);
 lantern(g,(-1.19+cam.x*.765)*w,(-.609+cam.y*.73)*h,.86,-.1*sin(t*8)-cam.bank);
}
function fall(s,t,cam,near){
 const {g,w,h}=s;
 for(let j=0;j<(near?13:71);j++){
  const i=near?j+213:j,z=hash(i+5);
  const depth=near?1.46+z*.62:.07+.82*z;
  const x=(mod(1.44*hash(i+38)+.055*sin(8*t+i)+depth*(.193*t+cam.x),1.44)-.72)*w;
  const y=(mod(1.35*hash(i+74)+depth*(.226*t+cam.y)+.042*cos(13*t+i),1.35)-.68)*h;
  const r=(near?.055:0)+.005+.024*z*z;
  const clear=ease(.32,.11,Math.hypot(x,y));
  g.save();g.translate(x,y);g.rotate(13*t*depth+1.852*i);
  g.scale(.15+.93*abs(sin(t*7+i*9)),1);
  g.globalAlpha=(near ? .4 : .54+.36*z)*(1-.88*clear);
  petal(g,r,j%3?'#ffb4d2':'#fff0d8');g.restore()
 }
}
function butterfly(g,x,y,k,t,tilt){
 if(k<.005)return;
 g.save();g.translate(x,y);g.rotate(tilt);g.scale(k,k);
 glow(g,0,0,.194,.158,'#ffdfb0',.58);
 for(const sign of [-1,1]){
  g.save();g.scale(sign*(.22+.77*(.5+.5*sin(104*t+sign*.4))),1);
  g.beginPath();g.moveTo(0,0);
  g.bezierCurveTo(.009,-.061,.092,-.101,.084,-.064);
  g.bezierCurveTo(.08,-.012,.038,.008,0,0);
  g.fillStyle=grad(g,0,0,.091,-.054,'#fff6b7','#fff3d9','#ffa1b1');g.fill();stroke(g,'#ffd799',.002);
  g.beginPath();g.moveTo(0,0);g.bezierCurveTo(.097,-.02,.022,.102,0,.027);
  g.fillStyle='#ffdcaa';g.fill();glint(g,.04,-.036,.008,.018,'#ffffff');
  g.beginPath();g.moveTo(0,-.011);g.quadraticCurveTo(.002,-.03,.019,-.038);stroke(g,'#fff2ae',.0026);g.restore()
 }
 g.beginPath();g.moveTo(0,-.01);g.lineTo(0,.027);stroke(g,'#8d485c',.005);g.restore()
}
function badge(g,t){
 const k=ease(.62,.815,t);
 if(k===0)return;
 const r=.193,scale=(.38+.62*k+.07*sin(k*PI));
 glow(g,0,0,.335,.35,'#f3a0d7',.36*k);
 g.save();g.scale(r*scale,r*scale);g.rotate(-.67*(1-k));
 for(let i=0;i<6;i++){
  const step=ease(.607+i*.012,.764+i*.012,t),a=tau*(i+.5)/6-.14;
  g.save();g.rotate(a);
  g.translate(.32*(1-step),0);g.rotate((1-step)*1.76);
  g.scale(.43+.57*step,.087+.913*step);
  g.globalAlpha=ease(0,.31,step);
  g.beginPath();g.moveTo(-.03,0);g.quadraticCurveTo(.39,-.14-.102*step,.75,-.433);
  for(let j=0;j<=32;j++){
   const b=tau*((j/32-.5)/6),d=radial(a+b);
   g.lineTo(cos(b)*d,sin(b)*d)
  }
  g.quadraticCurveTo(.39,.14+.102*step,-.03,0);g.closePath();
  g.fillStyle=grad(g,.06,0,.94,.18,'#ffe8a9',i%2?'#fb8cae':'#ffabc2','#ffdecc','#ffedf0');g.fill();
  stroke(g,'#ffc49e',.021);
  g.beginPath();g.moveTo(.21,0);g.quadraticCurveTo(.62,-.04,.95,0);g.lineTo(.749,.424);g.closePath();
  g.fillStyle='#d935643c';g.fill();g.restore()
 }
 const core=ease(.70,.846,t);
 if(core>0){
  g.save();g.globalAlpha=core;
  shell(g);stroke(g,grad(g,-.4,-1,0,1,'#fff7b7','#ffc9ad','#fff8e5'),.04);
  glow(g,0,0,.79,.79,'#fff6d0',.85);
  g.scale(.72+.28*core,.09+.91*core);
  terminal(g,1,'#70334e',.109);g.restore()
 }
 g.restore();
 const ring=ease(.698,.93,t);
 for(let i=0;i<12;i++){
  const a=tau*(i+.28*ring)/12,d=.166+ring*(.106+.08*hash(i+11));
  const flash=sin(PI*ring)*(.003+hash(i+21)*.014);
  glint(g,cos(a)*d,sin(a)*d,flash,.99*flash,'#fff9dc',.45)
 }
}
export function bloom(s){
 const {g,w,h,tx,ty}=s;
 return t=>{
  const cam=blossomCamera(t);
  veranda(s,t,cam);
  branches(s,t,cam);fall(s,t,cam,false);
  const busy=ease(.26,.56,(s.tall+s.font.pen)/h);
  if(busy)glow(g,0,0,w*.69,h*.65,'#260f32',.93*busy*(1-ease(.393,.556,t)));
  s.paper(t);
  const fade=1-ease(.46,.585,t),z=.935+.051*ease(0,.32,t)+cam.lift*.21;
  const tilt=.018*sin(8*t)+cam.bank*.77*(1-busy);
  s.signature(t,{x:cam.lift*1.38*w,y:cam.lift*.89*h,rotation:tilt,scale:z,opacity:fade});
  const follow=ease(.374,.682,t);
  const x=(tx*cos(tilt)-ty*sin(tilt))*.986*(1-follow)-.296*sin(follow*PI*1.33)*sin(PI*follow);
  const y=(ty*cos(tilt)+tx*sin(tilt))*.986*(1-follow)-.201*sin(PI*2*follow);
  const size=ease(.333,.416,t)*(.56+.57*sin(follow*PI))*(1-ease(.596,.685,t));
  butterfly(g,x,y,size,t,-.52+.79*follow+.39*sin(21*t));
  glow(g,0,0,.153,.163,'#ffecd1',.79*exp(-(((t-.659)/.047)**2)));
  badge(g,t);
  fall(s,t,cam,true);vignette(g,w,h,.35)
 }
}
