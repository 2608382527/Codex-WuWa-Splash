import {tau,ease,smoother,hash,mod,mix,grad,wash,glow,glint,dot,stroke,radial,shell,terminal,stars,vignette} from './film-tools.mjs?v=take2';
const {cos,sin,sqrt,exp,abs,min,max}=Math;

// The camera actually crosses the plane of the lettering. Find a gap in
// the ink near its middle so a wide stroke never fills the entire frame.
function focus({font,span}){
 const {type,size,mx}=font,bins=new Float64Array(61),radius=min(span*.26,.23);
 for(const line of type.lines)for(const [x] of line.points){
  const i=Math.round(30+30*(x-mx)*size/max(radius,.001));
  if(i>=0&&i<61)bins[i]++
 }
 let best=Infinity,offset=0;
 for(let i=4;i<57;i++){
  let score=.29*abs(i-30);
  for(let k=-3;k<=3;k++)score+=(4-abs(k))*min(2,bins[i+k]);
  if(score<best){best=score;offset=radius*(i-30)/30}
 }
 return offset
}
export function starCamera(t){
 const pass=smoother(.315,.724,t),brake=ease(.55,.775,t);
 return {z:pass*4.5+.115*t,roll:.1*(t-.28)+.73*pass-.1*brake,
  x:-.14*(1-ease(.24,.682,t)),y:.08*(1-pass)-.06*sin(pass*Math.PI)}
}

function sky(g,w,h,t,cam,flight){
 const {x,y,roll,z}=cam;
 wash(g,w,h,'#070a21','#141037','#050716');
 g.save();g.translate(x,y);g.rotate(.39-roll*.88);
 glow(g,-.33,.008,.86,.285,'#703aca',.46);glow(g,.53,.05,.68,.17,'#2379d2',.52);
 glow(g,-.26,-.12,.59,.13,'#993877',.26);
 for(let j=0;j<19;j++){
  const a=j*.105-1,b=sin(8*a+t)*.082+.037*cos(j*5);
  glow(g,a,b,.2,.08+j%3*.035,j%2?'#766dfa':'#4573ed',.085)
 }
 for(let j=0;j<260;j++){
  const a=hash(j+65)*2.5-1.25,b=(hash(931+j)-.5)*(.3+.14*sin(a*6))+.076*sin(a*8+t);
  dot(g,a,b,.0008+.0007*hash(j+201),j%2?'#eed6ff83':'#809fff86')
 }
 g.restore();
 stars(g,w,h,t,-.047*z,.018*z,140,817);
 g.save();g.translate(x,y);g.rotate(-roll);
 // Projected points have a depth-dependent velocity and exposure trail.
 for(let i=0;i<208;i++){
  const a=hash(i+1)*tau,depth=mod(hash(i+323)*4.8-z,4.8)+.13;
  const k=.13+1.52*sqrt(hash(i+45)),r=k/depth;
  if(r>1.31)continue;
  const px=cos(a)*r,py=sin(a)*r,thick=(.00078+.0015/depth)*(.55+hash(i+126));
  const smear=k/(depth+.245*flight),c=i%4===0?'#eda1ff':i%3===0?'#78d7ff':'#f2eeff';
  g.globalAlpha=(.32+.66*hash(i+757))*(1-ease(4.45,4.93,depth))*ease(.13,.25,depth);
  if(flight>.008){
   g.beginPath();g.moveTo(cos(a)*smear,sin(a)*smear);g.lineTo(px,py);stroke(g,c+'c2',thick*1.08);
   if(i%5===0&&depth<2)glow(g,px,py,.021,.021,c,.66*flight)
  }
  dot(g,px,py,thick,c);
  if(i%31===0)glint(g,px,py,thick*4,thick*6,c,roll)
 }
 g.restore()
}

// Nearby dust has a much longer exposure than distant stars. The curved
// trails also carry the camera's roll as the entrance rings pass the lens.
function warp(g,strength,cam){
 if(strength<=0)return;
 g.save();g.translate(cam.x,cam.y);g.rotate(-cam.roll);
 for(let j=0;j<102;j++){
  const d=mod(hash(j+128)*2.3-.76*cam.z,2.3),k=hash(j+191);
  const a=tau*hash(j+291),r=(.077+.34*k)/(d+.12);
  if(r>1.9)continue;
  const trans=ease(0,.32,d)*ease(2.3,1.83,d);
  const b=a+.064*strength,back=r/(1+(.15+.81*k)*strength);
  const x=cos(a)*r,y=sin(a)*r,x0=cos(b)*back,y0=sin(b)*back;
  const c=j%3===0?'#ecb5ff':j%2?'#91dbff':'#afa2ff';
  g.globalAlpha=strength*trans*(.39+.56*k);
  g.beginPath();g.moveTo(x0,y0);
  g.quadraticCurveTo(cos(b)*(.4*r+.6*back),sin(b)*(.4*r+.6*back),x,y);
  stroke(g,grad(g,x0,y0,x,y,c+'00',c),.0007+k*.0018);
  dot(g,x,y,.0018+.0011*k,'#fff6ff')
 }
 g.restore()
}
function orbit(g,r,tilt,phase,alpha,c,index){
 g.save();g.globalAlpha=alpha;g.rotate(tilt);g.scale(r,r);
 const aspect=.61+.13*cos(index*3.6);
 for(let j=0;j<3;j++){
  const a=phase+tau*j/3,k=1+j*.016;
  g.beginPath();g.ellipse(0,0,k,aspect*k,0,a-1.83,a);stroke(g,c,j===0?.005:.002);
  const x=cos(a)*k,y=sin(a)*k*aspect;
  dot(g,x,y,.011,'#fffbf2');glint(g,x,y,.023,.032,c,-tilt)
 }
 g.restore()
}
const N=84;
function seedPoints(){
 const points=[];
 for(let i=0;i<N;i++){
  const a=tau*i/N-.14,r=radial(a);
  points.push([r*cos(a),r*sin(a)])
 }
 const endpoints=[[[-.37,-.265],[-.155,0]],[[-.155,0],[-.37,.265]],[[-.025,.265],[.37,.265]]];
 for(const [a,b] of endpoints)for(let j=0;j<6;j++)
  points.push([mix(a[0],b[0],j/5),mix(a[1],b[1],j/5)]);
 return points.map(([x,y],i)=>({x,y,phase:Math.atan2(y,x)+hash(i+29)*.86,a:hash(i+612),b:hash(i+227),size:.0017+.002*hash(i+18)}))
}
const points=seedPoints();
function collect(p,t,r){
 const u=ease(.524+.106*p.a,.776+.049*p.b,t),v=1-u;
 const angle=p.phase+v*(3.08+1.76*p.a);
 const radius=(.315+.94*p.b)*v;
 return [cos(angle)*radius+p.x*r*u,sin(angle)*radius+p.y*r*u,u]
}
function constellation(g,t,ink){
 const formed=ease(.734,.839,t),settle=ease(.65,.841,t),r=.184*(.66+.34*settle);
 if(t<.486)return;
 g.save();
 glow(g,0,0,.46,.46,'#4a99ff',.28*settle);
 glow(g,0,0,.275,.275,'#a26bff',.41*settle);
 const pts=points.map(p=>collect(p,t,r));
 if(formed>0){
  g.save();g.globalAlpha=formed;shell(g,r);
  g.fillStyle=grad(g,0,-r,0,r,'#242654','#111935','#2d246a');g.fill();
  g.clip();
  for(let i=0;i<30;i++){
   const a=pts[(i*37)%N],b=pts[(i*37+15)%N],c=pts[(i*37+33)%N];
   g.beginPath();g.moveTo(...a.slice(0,2));g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);
   g.fillStyle=i%2?'#9c97ff09':'#8fd9ff07';g.fill();stroke(g,'#bcaef415',.00085)
  }
  g.restore()
 }
 // Neighbours link in parallel as each star reaches its own anchor.
 for(let i=0;i<pts.length;i++){
  const [x,y,u]=pts[i],p=points[i],next=pts[i===N-1?0:i+1];
  const fade=ease(.49,.589,t)*(.7+.3*u);
  const col=ink[i%ink.length];
  if(u<.998){
   const [ox,oy]=collect(p,t-.011,r);
   g.globalAlpha=.91*fade;g.beginPath();g.moveTo(ox,oy);g.lineTo(x,y);stroke(g,col,p.size)
  }
  if(next&&(i<N||(i-N)%6!==5)){
   const light=ease(.012,.091,.102-Math.hypot(x-next[0],y-next[1]));
   g.globalAlpha=light*fade;
   g.beginPath();g.moveTo(x,y);g.lineTo(next[0],next[1]);stroke(g,i>=N?'#ffffff':col,.0028+.003*formed)
  }
  g.globalAlpha=fade*(1-.78*formed);
  dot(g,x,y,p.size*2.03,'#fffaff');
  if(i%6===0)glint(g,x,y,.009,.014,'#fff5fc',.12)
 }
 g.globalAlpha=formed;
 if(formed>0){
  shell(g,r);stroke(g,grad(g,-r,-r,r,r,'#ffcfec','#bee5ff','#7781ff','#ffc1ec'),.0126);
  terminal(g,r,'#fbfdff',.105);
  for(let j=0;j<6;j++){
   const a=tau*(j+.5)/6-.14,x=cos(a)*r*.988,y=sin(a)*r*.988;
   glow(g,x,y,.038,.038,'#9ce5ff',.72);
   glint(g,x,y,.011,.022,'#ffffff',.27)
  }
 }
 const flare=exp(-(((t-.816)/.02)**2));
 glow(g,0,0,.51,.018,'#a9d8ff',.53*flare);
 g.restore()
}

export function cosmos(s){
 const {g,w,h,ink}=s,aim=focus(s);
 return t=>{
  const cam=starCamera(t),speed=ease(.367,.505,t)*(1-ease(.56,.719,t));
  sky(g,w,h,t,cam,speed);
  warp(g,speed,cam);
  g.save();g.translate(cam.x,cam.y);
  for(let i=4;i>=0;i--){
   const z=1.34+i*.817-cam.z;
   if(z<=.12)continue;
   orbit(g,1.04/z,.45-.67*i-cam.roll,t*1.5+i, (.15+.57*speed)*ease(.12,.5,z),i%2?'#ae8bff':'#7ddafa',i)
  }
  const star=ease(.358,.525,t)*(1-ease(.581,.745,t));
  glow(g,0,0,.295,.295,'#4f69f7',.82*star);
  glow(g,0,0,.48,.026,'#54abff',.65*star);
  glint(g,0,0,.208*star,.059*star,'#e2f8ff');
  glint(g,0,0,.024*star,.072*star,'#fffaf6',.5);
  g.restore();
  s.paper(t);
  const f=ease(.38,.585,t),z=.91+.095*ease(0,.36,t);
  const zoom=z/(1-.953*f),roll=-.14*cam.roll-.26*f;
  s.signature(t,{x:-aim*zoom*f*cos(roll)+cam.x*f,y:-aim*zoom*f*sin(roll)+cam.y*f,scale:zoom,
   rotation:roll,opacity:1-ease(.478,.564,t)});
  const settle=ease(.61,.853,t);
  orbit(g,.455-.043*settle,-.5+.042*t,.8+t,settle*.38,'#a79dea',1);
  constellation(g,t,ink);vignette(g,w,h,.4)
 }
}
