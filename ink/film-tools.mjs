// Coordinates are measured in short sides. Every drawing routine is a
// function of absolute film time so that scrubbing never simulates a history.
export const tau=2*Math.PI;
export const clamp=x=>Math.max(0,Math.min(1,x));
export const mix=(a,b,t)=>a+(b-a)*t;
export function ease(a,b,t){const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
export function smoother(a,b,t){const x=clamp((t-a)/(b-a));return x*x*x*(x*(6*x-15)+10)}
export function hash(n){const x=Math.sin(38.71+n*831.23)*43758.22;return x-Math.floor(x)}
export function mod(x,d){return x-d*Math.floor(x/d)}
export function lerpColor(a,b,t){
 const k=clamp(t);
 return '#'+[1,3,5].map(i=>Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),k)).toString(16).padStart(2,'0')).join('')
}
export function grad(g,x0,y0,x1,y1,...cs){
 const c=g.createLinearGradient(x0,y0,x1,y1);
 cs.forEach((hex,i)=>c.addColorStop(i/(cs.length-1),hex));
 return c
}
export function wash(g,w,h,...cs){
 g.fillStyle=grad(g,0,-h*.5,0,h*.5,...cs);g.fillRect(-w*.5,-h*.5,w,h)
}
export function dot(g,x,y,r,c){
 if(r<=0)return;
 g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill()
}
export function glow(g,x,y,rx,ry,c,power=1){
 if(power<=0||rx<=0||ry<=0)return;
 g.save();g.globalAlpha*=clamp(power);g.translate(x,y);g.scale(rx,ry);
 const fill=g.createRadialGradient(0,0,0,0,0,1);
 fill.addColorStop(0,c);fill.addColorStop(.37,c+'8a');fill.addColorStop(1,c+'00');
 g.fillStyle=fill;g.fillRect(-1,-1,2,2);g.restore()
}
export function glint(g,x,y,width,height,c,angle=0){
 if(width<=0||height<=0)return;
 g.save();g.translate(x,y);g.rotate(angle);g.scale(width,height);g.fillStyle=c;
 g.beginPath();g.moveTo(0,-1);
 for(let i=0;i<4;i++){g.quadraticCurveTo(.065,-.065,1,0);g.rotate(tau/4)}
 g.fill();g.restore()
}
export function stroke(g,c,width){
 g.strokeStyle=c;g.lineWidth=width;g.stroke()
}
export function ellipse(g,x,y,rx,ry,c,width,tilt=0){
 if(rx<=0||ry<=0)return;
 g.beginPath();g.ellipse(x,y,rx,ry,tilt,0,tau);stroke(g,c,width)
}
// Polar Codex outline. The same silhouette can be sectioned into petals,
// sampled by a raster, or observed through the water.
export function radial(a){return .988-.127*((1+Math.cos(6*(a+.14)))/2)**1.67}
export function shell(g,r=1,distort=null){
 g.beginPath();
 for(let i=0;i<=168;i++){
  const a=tau*i/168,k=radial(a)*r;
  const x=Math.cos(a)*k,y=Math.sin(a)*k;
  if(distort){const p=distort(x,y,a);g.lineTo(p[0],p[1])}else g.lineTo(x,y)
 }
 g.closePath()
}
export function terminal(g,r,c,weight=.096){
 g.beginPath();g.moveTo(-.37*r,-.265*r);g.lineTo(-.155*r,0);g.lineTo(-.37*r,.265*r);
 g.moveTo(-.025*r,.265*r);g.lineTo(.37*r,.265*r);stroke(g,c,weight*r)
}
export function inTerminal(x,y,k=.059){
 const close=(x0,y0,x1,y1)=>{
  const u=x1-x0,v=y1-y0,a=clamp(((x-x0)*u+(y-y0)*v)/(u*u+v*v));
  return (x-x0-u*a)**2+(y-y0-v*a)**2<k*k
 };
 return close(-.37,-.265,-.155,0)||close(-.155,0,-.37,.265)||close(-.025,.265,.37,.265)
}
export function stars(g,w,h,t,dx,dy,count=90,seed=0,brightness=1){
 const opacity=g.globalAlpha;
 for(let i=seed;i<seed+count;i++){
  const z=hash(i+77),a=mod(hash(i+161)*1.12*w+dx*(.31+.68*z),w*1.12)-.56*w;
  const b=mod(hash(i+43)*1.14*h+dy*(.4+.53*z),1.14*h)-.57*h;
  const k=.58+.38*Math.sin(t*(6+12*z)+i);
  g.globalAlpha=clamp(opacity*k*brightness);
  if(i%13===0)glint(g,a,b,.005+k*.003,.009+.005*z,'#fff8e7');
  else dot(g,a,b,.00075+.00125*z,i%3?'#d0e7ff':'#fff0df')
 }
 g.globalAlpha=opacity
}
export function vignette(g,w,h,opacity){
 g.save();g.globalAlpha*=opacity;g.scale(w,h);
 const fog=g.createRadialGradient(0,0,.24,0,0,.72);
 fog.addColorStop(0,'#03051600');fog.addColorStop(1,'#02030d');
 g.fillStyle=fog;g.fillRect(-.5,-.5,1,1);g.restore()
}

// Non-affine projection for the mirrored handwriting and the tilted board.
// The progress value is arc length, including the same lifts as the flat pen.
export function projected(s,t,project,width,alpha,paint){
 if(alpha<=0)return;
 const {font:{type,size,mx,my},g,write}=s;
 const p=clamp((t*.54/write-.019)/.521);
 const distance=type.total*(.83*p+.17*ease(0,1,p));
 g.save();g.globalAlpha*=clamp(alpha);g.beginPath();
 for(const line of type.lines){
  if(line.start>=distance)break;
  let prev;
  for(const a of line.points){
   let [x,y]=a;
   const rest=distance-line.start;
   if(prev&&a[2]>rest){
    const f=(rest-prev[2])/(a[2]-prev[2]);
    x=mix(prev[0],x,f);y=mix(prev[1],y,f)
   }
   const [px,py]=project((x-mx)*size,(y-my)*size);
   if(prev)g.lineTo(px,py);else g.moveTo(px,py);
   if(line.points.length===1)g.lineTo(px+.0005,py);
   if(a[2]>rest)break;prev=a
  }
 }
 stroke(g,paint,width);g.restore()
}
