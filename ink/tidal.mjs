import {tau,clamp,ease,smoother,hash,mix,grad,wash,dot,glow,glint,ellipse,stroke,shell,stars,projected,vignette} from './film-tools.mjs?v=take2';
const {sin,cos,PI,min,max,sqrt,exp}=Math;
const impact=.603;
export function waterCamera(t,h=1){
 const pitch=smoother(.395,.665,t);
 return {pitch,horizon:h*(.129-.948*pitch),
  focusY:h*.325*(1-ease(.425,impact,t)),squash:.135+.865*pitch,
  drift:.028*t+.128*pitch}
}
function skyline(g,w,h,t,cam){
 const {horizon:y,drift}=cam;
 if(y<-.5*h)return;
 wash(g,w,h,'#050e24','#214783','#6396bb','#ffdfbc','#355898');
 glow(g,w*.331,y,.60,.36,'#ffafc2',.56);
 glow(g,-w*.23,y,.82,.46,'#47eed7',.23);
 stars(g,w,h,t,-drift*.27,-.8*(.13*h-y),133,620,.86);
 const mx=.331*w-drift,my=y-.418*h;
 glow(g,mx,my,.2,.2,'#ffe4b5',.46);
 dot(g,mx,my,.046,'#fff2d9');
 for(let j=0;j<3;j++){
  const k=j+1;
  g.beginPath();g.moveTo(-w/2,y+.01);
  for(let i=0;i<=132;i++){
   const x=w*(i/132-.5),p=x+drift*k;
   const a=.094-.02*j+.048*cos(8*p+5*j)+.017*sin(22*p-j)+.008*sin(p*66+j*5)+.009*hash(i+76*j);
   g.lineTo(x,y-Math.abs(a)*(.83+.13*k))
  }
  g.lineTo(w/2,y+.012);g.closePath();
  g.fillStyle=['#47739eaa','#2d527d','#163959'][j];g.fill()
 }
 glow(g,0,y,w*.73,.047,'#71edfc',.62);
}
function water(g,w,h,t,cam){
 const {pitch,horizon:y,drift}=cam;
 const start=max(-h*.5,y),depth=h*.5-start;
 const c=grad(g,0,start-.13*pitch,0,h*.5,'#64e1e9','#125e85','#0c4267','#092545','#071327');
 g.fillStyle=c;g.fillRect(-w/2,start,w,depth+.01);
 g.save();
 g.globalAlpha=pitch;
 const deep=g.createRadialGradient(0,0,0,0,0,.91);
 deep.addColorStop(0,'#21889e');deep.addColorStop(.35,'#0a486a');deep.addColorStop(.77,'#071f40');deep.addColorStop(1,'#060f21');
 g.fillStyle=deep;g.fillRect(-w*.5,start,w,depth+.01);
 for(let i=0;i<18;i++){
  const x=(hash(i+3)-.5)*w,k=.04+.28*hash(i+12);
  g.beginPath();g.moveTo(x,-h*.5);g.lineTo(x+k,-h*.5);g.lineTo(x-.32+.06*t,.295);
  g.fillStyle=grad(g,0,-h*.5,0,.275,'#48d4fb13','#4fe7ec00');g.fill()
 }
 g.restore();
 g.save();g.beginPath();g.rect(-w*.5,start,w,depth);g.clip();
 const lane=w*.331-drift;
 glow(g,lane,y,.16,.29,'#ffe2ac',.56);
 // The spacing of wave crests flattens out as the lens turns straight down.
 for(let j=0;j<43;j++){
  const v=(j+.4)/43,y0=y+(h*.5-y)*mix(v*v,v,pitch);
  const amp=.0011+.013*v;
  if(y0<-.5*h-.04)continue;
  g.beginPath();
  for(let i=0;i<=84;i++){
   const x=(i/84-.5)*w,q=x+drift*(1+v*.72),a=.88*j;
   const b=amp*(sin(19*q-a+7*t)*.74+sin(31*q+a-t*12)*.29+.25*sin(9*q-a*1.5));
   g.lineTo(x,y0+b)
  }
  g.globalAlpha=(.24+.41*hash(j))*(1-.8*pitch);
  stroke(g,j%5===0?'#8efff6':'#68b8dc88',.00087+.00115*v)
 }
 for(let i=0;i<165;i++){
  const v=hash(i+56)**1.5,px=lane+(.11+.28*v)*(hash(3*i)-.5)+.018*sin(t*19+i*7),py=y+.38*v;
  g.globalAlpha=(1-pitch)*(.37+.4*sin(t*23+i)**2);
  ellipse(g,px,py,.001+.033*hash(i+235),.0005+.0008*v,i%4?'#fff0c9':'#b3f7fa',.00084)
 }
 g.restore()
}
function drop(g,x,y,r,k){
 g.save();g.translate(x,y);g.scale(r,r*(1+.25*k));
 glow(g,0,.15,2.5,2.7,'#73eafa',.38);
 const orb=g.createRadialGradient(-.39,-.46,.04,0,0,1.12);
 orb.addColorStop(0,'#faffff');orb.addColorStop(.31,'#67dbef');
 orb.addColorStop(.61,'#15749f');orb.addColorStop(.8,'#51cbe3');orb.addColorStop(1,'#ebfff9');
 g.beginPath();g.moveTo(0,-1-.61*k);
 g.bezierCurveTo(.51,-.88,1,-.53,1,0);g.bezierCurveTo(1,.57,.53,1,0,1);
 g.bezierCurveTo(-.53,1,-1,.57,-1,0);g.bezierCurveTo(-1,-.53,-.51,-.88,0,-1-.61*k);
 g.fillStyle=orb;g.fill();stroke(g,'#ecffff',.061);
 g.beginPath();g.ellipse(.33,.55,.42,.147,-.65,0,tau);g.fillStyle='#aafff5';g.fill();dot(g,-.38,-.41,.167,'#ffffff');
 g.restore()
}
// Keep multiline handwriting above the water without sacrificing the
// reflection. The same origin and scale drive the ink and the first drop.
export function lakeFit(tall,pen,h){
 const scale=min(.987,.529*h/max(.0001,tall+pen));
 const y=-max(.091*h,.5*scale*(tall+pen)-.097*h);
 return {scale,y}
}
function followDrop(s,t,cam){
 const {g,h,tx,ty,tall}=s;
 const fit=lakeFit(tall,s.font.pen,h);
 const drift=ease(.4,.59,t),zoom=fit.scale*(.96+.04*ease(.08,.39,t));
 const sy0=fit.y,sx=-tx*zoom*drift,sy=sy0-cam.pitch*h*.968;
 g.save();g.beginPath();g.rect(-s.w*.5,max(-h*.5,cam.horizon),s.w,h);g.clip();
 projected(s,t,(x,y)=>{
  const yp=2*cam.horizon-sy-y*.77*zoom;
  const dx=.016*sin(yp*301+17*t)+.008*cos(yp*166-28*t);
  return [x*zoom+sx+dx,yp+.0035*cos(33*x+14*t)]
 },s.font.pen*.71*zoom,.29*(1-ease(.407,.526,t)),grad(g,-s.w*.33,0,s.w*.33,0,...s.ink));
 g.restore();
 s.paper(t);
 s.signature(t,{x:sx,y:sy,scale:zoom,opacity:1-ease(.476,.567,t)});
 if(t<s.write-.006||t>=impact)return;
 const q=clamp((t-.405)/(impact-.405));
 const x=tx*zoom*(1-drift),y=(sy0+ty*zoom)*(1-q*q)-.209*sin(q*PI);
 const r=.024*ease(.362,.416,t)+.015*ease(.413,.556,t)-.029*ease(.584,impact,t);
 g.save();g.globalAlpha=ease(.372,.492,t)*(1-ease(.565,impact,t));
 glow(g,0,cam.focusY,.178,.07*cam.squash,'#b7fcff',.42*ease(.38,.566,t));
 for(let i=0;i<3;i++)ellipse(g,0,cam.focusY,.074+i*.045,(.074+i*.045)*cam.squash,'#9ce5ed4a',.00125);
 g.restore();
 drop(g,x,y,r,ease(.404,.559,t));
}
function ripple(g,t,u){
 const field=ease(0,.156,u);
 for(let j=0;j<8;j++){
  const age=u-.028*j;
  if(age<=0)continue;
  const radius=.012+1.39*Math.pow(age,.66);
  const a=ease(0,.018,age)*(1-ease(.13,.48,age))*(1-.062*j);
  g.save();g.globalAlpha=a;
  for(let i=0;i<4;i++){
   const r=radius+i*.0065;
   g.beginPath();
   for(let k=0;k<=128;k++){
    const p=tau*k/128,f=r+min(.008,r*.055)*(.67*sin(p*7-j+t*15)+.45*cos(p*13-t*22));
    g.lineTo(cos(p)*f,sin(p)*f*(.948+.052*field))
   }
   g.closePath();
   const ink=i===1?grad(g,-r,0,r,0,'#5dcce3','#d6fff7','#56bbdb','#edffff'):i===0?'#08264499':'#6dcaff55';
   stroke(g,ink,i===0?.007:i===1?.00265:.0013)
  }
  g.restore()
 }
}
function glass(s,t){
 const {g,ink}=s;
 const k=ease(.616,.803,t);
 if(k<=0)return;
 const radius=.176*(.77+.23*ease(.64,.807,t));
 const shift=(x,y)=>{
  const d=Math.hypot(x,y),f=.046*(1-k)*sin(50*y+t*63+d*7);
  return [x+f*.54,y+f*.22+.016*(1-k)*cos(d*63+t*39)]
 };
 g.save();
 // Refraction excites the centre first. The edge only becomes solid once
 // the wave has cleared it, never a line tracing the circumference.
 const reach=.006+.256*ease(.611,.774,t);
 g.beginPath();g.arc(0,0,reach,0,tau);g.clip();
 g.globalAlpha=ease(.617,.67,t);
 glow(g,0,0,.27,.27,'#65f6eb',.61);
 shell(g,radius,shift);g.fillStyle=grad(g,-.09,-.15,.08,.15,'#91f8f6','#207c9c','#124b78','#2095ad');
 g.fill();stroke(g,'#002c5199',.019);
 shell(g,radius,shift);stroke(g,grad(g,-.16,-.1,.15,.1,'#baffff','#d9eaff','#58bdef','#b5ffe3'),.008);
 shell(g,radius*.93,shift);stroke(g,'#b1fff7bb',.002);
 g.save();g.clip();
 glow(g,-.092,-.11,.13,.08,'#faffff',.49);
 glow(g,.05,.147,.135,.053,ink.at(-1),.45);
 const crest=.26-.5*ease(.632,.838,t);
 g.beginPath();g.moveTo(-.24,-.24);g.lineTo(.24,-.24);
 for(let j=0;j<=64;j++){
  const x=.24-j*.0075;
  g.lineTo(x,crest+.017*cos(25*x+31*t)-.22*x)
 }
 g.closePath();g.fillStyle='#efffff38';g.fill();
 g.restore();
 for(const [x1,y1,x2,y2] of [[-.37,-.265,-.155,0],[-.155,0,-.37,.265],[-.025,.265,.37,.265]]){
  g.beginPath();
  for(let j=0;j<=18;j++){
   const [x,y]=shift(radius*mix(x1,x2,j/18),radius*mix(y1,y2,j/18));
   g.lineTo(x,y)
  }
  stroke(g,'#075779',.022);stroke(g,'#eaffff',.0167)
 }
 g.restore();
 glint(g,-.108,-.113,.038*k,.021*k,'#ebffff',.23)
}
function spray(g,t,u){
 const pulse=exp(-(((u-.025)/.026)**2));
 glow(g,0,0,.25,.195,'#e0fffe',.88*pulse);
 for(let i=0;i<33;i++){
  const a=tau*i/33+.2*hash(i),duration=.105+.108*hash(i+89),q=u/duration;
  if(q>=1)continue;
  const d=(.193+.303*hash(i+402))*(1-(1-q)**1.4);
  const x=d*cos(a),y=d*sin(a)-.104*4*q*(1-q);
  const r=(.0019+.008*hash(i+136))*(1-q**3);
  if(i%4===0)drop(g,x,y,r,0);
  else dot(g,x,y,r,'#c1ffff')
 }
}
export function tide(s){
 const {g,w,h}=s;
 return t=>{
  const cam=waterCamera(t,h);
  skyline(g,w,h,t,cam);water(g,w,h,t,cam);
  followDrop(s,t,cam);
  if(t>=impact){
   const u=t-impact;
   ripple(g,t,u);glass(s,t);spray(g,t,u)
  }
  if(t>.51)stars(g,w,h,t,.02*t,-.21*t,52,388,.58*ease(.51,.67,t));
  vignette(g,w,h,.32)
 }
}
