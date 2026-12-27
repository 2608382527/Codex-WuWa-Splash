// All incidental movement is a function of the production clock. No wall
// time or random state, so seeking, off-line encoding and MCP use one shot.
const {PI,sin,cos,min,max,abs}=Math;
const hash=n=>{const x=sin(38.71+n*831.23)*43758.22;return x-Math.floor(x)};
const mod=(x,d)=>((x%d)+d)%d;
const twopi=PI*2;
export function light(g,x,y,r,color,intensity=1){
 const c=g.createRadialGradient(x,y,0,x,y,r);
 c.addColorStop(0,color);c.addColorStop(1,color+'00');
 g.save();g.globalAlpha*=intensity;g.fillStyle=c;g.fillRect(x-r,y-r,2*r,2*r);g.restore()
}
export function star(g,x,y,r,aspect=1){
 g.save();g.translate(x,y);g.scale(r*aspect,r);g.beginPath();g.moveTo(0,-1);
 for(let i=0;i<4;i++){
  g.quadraticCurveTo(.11,-.11,1,0);g.rotate(PI/2)
 }
 g.fill();g.restore()
}
function dust(g,w,h,s,camera,t,count,colors,top=0,bottom=1){
 for(let i=0;i<count;i++){
  const z=hash(i+86),x=mod(w*(hash(i+2)+.05)-camera*(.06+z**3*.49),w*1.1)-.05*w;
  const y=h*(top+(bottom-top)*hash(i+92));
  g.save();g.globalAlpha*=.3+.62*abs(sin(i*29+t*7));
  g.fillStyle=i%3?'#fff9ee':colors[i%colors.length];
  if(i%11===0)star(g,x,y,s*(.0011+.006*z),.75);
  else{g.beginPath();g.arc(x,y,s*(.0008+.0016*z),0,twopi);g.fill()}
  g.restore()
 }
}
function sky(g,w,h,s,camera,t,colors){
 const x=w*.94-camera*.37,y=.54*h;
 light(g,x,y,s*.89,'#4547b2',.31);
 light(g,x-.35*w,h*.32,s*.49,'#832a83',.23);
 dust(g,w,h,s,camera,t,120,colors);
 g.save();g.translate(x,y);g.rotate(-.32);g.scale(1,.27);
 for(let i=0;i<4;i++){
  const r=s*(.45+.14*i),a=t*(3+.5*i)+i*1.677;
  g.strokeStyle=colors[i%colors.length]+'50';g.lineWidth=s*.0022;
  g.beginPath();g.arc(0,0,r,a-5.1,a);g.stroke();
  g.fillStyle='#fff9e6';g.beginPath();g.ellipse(r*cos(a),r*sin(a),s*.004,s*.014,0,0,twopi);g.fill()
 }
 g.restore();
 for(let i=0;i<5;i++){
  const px=mod(w*(hash(i)+t*1.6)-camera*(.82+.07*i),w*1.38)-.2*w,py=h*(hash(i+43)-.2*t+.1);
  const r=s*(.04+.13*hash(i+21)),c=colors[i%colors.length];
  const grad=g.createLinearGradient(px-r,py+r*.32,px,py);
  grad.addColorStop(0,c+'00');grad.addColorStop(1,c);
  g.strokeStyle=grad;g.lineWidth=s*.0016;g.beginPath();g.moveTo(px-r,py+r*.32);g.lineTo(px,py);g.stroke();
  g.fillStyle='#fcffff';star(g,px,py,s*.006)
 }
}
function sea(g,w,h,s,camera,t,colors){
 const y=h*.655,x=w*.83-camera*.21;
 light(g,x,y,s*.66,'#1894c9',.37);
 dust(g,w,h,s,camera,t,56,colors,0,.59);
 const c=g.createLinearGradient(0,y,0,h);
 c.addColorStop(0,'#23699570');c.addColorStop(.62,'#082641ba');c.addColorStop(1,'#090d1f');
 g.fillStyle=c;g.fillRect(0,y,w,h-y);
 for(let i=0;i<24;i++){
  const v=i/24,amp=v**2*s*.017,cy=y+h*.36*v**1.8;
  g.lineWidth=(.001+.0018*v)*s;g.strokeStyle=i%5?'#83cfff55':'#b4f8ebc2';
  g.beginPath();
  for(let j=0;j<=91;j++){
   const a=(j/91*w+camera*(.27+v*.61))/s;
   g.lineTo(j/91*w,cy+amp*(sin(a*9+t*14+i*38)+.32*sin(a*26+i-t*11)))
  }
  g.stroke()
 }
 for(let i=0;i<74;i++){
  const near=hash(i*7+71),px=x+(hash(i+27)-.5)*(.14+near*.38)*s+.015*s*sin(i*17+t*12);
  g.fillStyle=i%3?'#d9fff292':colors[i%colors.length]+'a1';
  g.fillRect(px,y+h*.344*near,s*(.002+.045*hash(i+31)),s*.0017)
 }
}
function blossom(g,x,y,r,twist){
 g.save();g.translate(x,y);g.rotate(twist);
 for(let j=0;j<5;j++){
  g.fillStyle=j%2?'#eb92be':'#ffc4d8';g.beginPath();g.moveTo(0,0);
  g.bezierCurveTo(-.68*r,-.57*r,-.25*r,-1.06*r,-.12*r,-r);
  g.lineTo(0,-.82*r);g.lineTo(.15*r,-r);
  g.bezierCurveTo(.38*r,-.88*r,.44*r,-.39*r,0,0);g.fill();g.rotate(twopi/5)
 }
 g.fillStyle='#fff5cd';g.beginPath();g.arc(0,0,r*.16,0,twopi);g.fill();g.restore()
}
function petals(g,w,h,s,camera,t,colors){
 light(g,.94*w-.19*camera,h*.14,.72*s,'#81446b',.4);
 light(g,.88*w-.63*camera,h*.94,.56*s,'#6559b5',.3);
 dust(g,w,h,s,camera,t,48,colors);
 for(let i=0;i<11;i++){
  const px=(i*.24+.24)*w-camera*(i%2 ? .39 : .87),py=i%2?-.03*h:1.03*h,dir=i%2?1:-1;
  if(px<-.4*s||px>w+.22*s)continue;
  g.save();g.globalAlpha*=i%2 ? .6 : .85;g.translate(px,py);g.scale(1,dir);
  g.strokeStyle='#76435c';g.lineWidth=s*.006;g.beginPath();g.moveTo(0,0);
  g.quadraticCurveTo(.08*s,.133*s,.32*s,.16*s);g.stroke();
  for(let j=0;j<14;j++){
   const p=hash(i*37+j*11);
   blossom(g,s*p*(.16+.16*p),s*(.265*p-.105*p*p+.064*(hash(j)-.5)),s*(.011+.022*hash(i*43+j)),j)
  }
  g.restore()
 }
 for(let i=0;i<53;i++){
  const z=hash(i+13),r=s*(.002+.017*z*z);
  const px=mod(hash(i+97)*1.1*w-camera*(.34+z*.87)+s*.19*sin(4*t+i),1.1*w)-.05*w;
  const py=mod((hash(i)+t*.36+.06*sin(t*12+i))*h,h);
  g.save();g.translate(px,py);g.rotate(i+t*(5+z*5));g.scale(1,.17+.48*abs(sin(t*9+i)));
  g.fillStyle=i%3?'#fcc0d8':'#e586c9';g.beginPath();g.moveTo(-r,0);g.bezierCurveTo(-.48*r,-r,.72*r,-r,r,0);g.bezierCurveTo(.4*r,r,-.46*r,r,-r,0);g.fill();g.restore()
 }
}
function pulse(g,w,h,s,camera,t,colors){
 const x=mod(-camera*.8,s*.061);
 light(g,w*.86-camera*.34,h*.51,s*.77,'#004fa5',.37);
 g.lineWidth=max(1,s*.0007);g.strokeStyle='#4e93ec28';g.beginPath();
 for(let j=x;j<w;j+=s*.061){g.moveTo(j,0);g.lineTo(j,h)}
 for(let y=0;y<h;y+=s*.061){g.moveTo(0,y);g.lineTo(w,y)}
 g.stroke();
 for(let i=0;i<94;i++){
  const px=mod(i*w/94-camera*.84,w);
  const amp=(.02+.11*(.5+.5*sin(i*.367-t*27))*hash(i))*s;
  g.fillStyle=colors[i%colors.length]+'80';
  g.fillRect(px,h*.86,.0026*s,-amp);g.fillRect(px,.14*h,.0026*s,amp*.44)
 }
 for(let i=0;i<62;i++){
  const px=mod(hash(i+25)*1.25*w-camera*(.53+.93*hash(i)),w*1.25)-.24*w;
  const y=h*hash(2*i+72),r=s*(.024+.19*hash(i+4)),c=colors[i%colors.length];
  const grad=g.createLinearGradient(px,y,px+r,y);
  grad.addColorStop(0,c+'00');grad.addColorStop(1,c+'b0');
  g.fillStyle=grad;g.fillRect(px,y,r,s*.0019)
 }
}
function ridge(g,w,h,s,camera,t,colors){
 const mx=.86*w-.136*camera,my=.265*h;
 light(g,mx,my,s*.79,'#726abf',.41);
 dust(g,w,h,s,camera,t,73,colors,0,.69);
 light(g,mx,my,s*.24,'#a6bdff',.5);
 g.fillStyle='#fff6dd';g.beginPath();g.arc(mx,my,s*.079,0,twopi);g.fill();
 for(let i=0;i<5;i++){
  const offset=camera*(.22+i*i*.052),height=h*(.56+i*.084);
  g.beginPath();g.moveTo(0,h);
  for(let j=0;j<=160;j++){
   const q=(j/160*w+offset)/s;
   const v=.082*sin(q*4+i*3.74)+.04*sin(q*10.41-i)+.017*sin(q*25+i)+.004*sin(q*147+3.7*i);
   g.lineTo(j/160*w,height+v*s)
  }
  g.lineTo(w,h);g.closePath();
  const tone=g.createLinearGradient(0,height-.15*s,0,height+.13*s);
  tone.addColorStop(0,['#937aaa','#61548d','#413977','#2e3058','#151730'][i]);
  tone.addColorStop(1,['#474278','#39336b','#212254','#111532','#0b0b18'][i]);
  g.fillStyle=tone;g.fill()
 }
}
const scenery={astral:sky,sea,petals,signal:pulse,summit:ridge};
export function landscape(g,path,motion,t,colors,opacity){
 if(!scenery[path.key]||opacity<=0)return;
 const {width:w,height:h}=path;
 g.save();g.globalAlpha=opacity;scenery[path.key](g,w,h,min(w,h),motion.camera,t,colors);g.restore()
}
