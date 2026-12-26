// 潮绘 · 一镜一事 | Directed editions. User-supplied plates remain in the local archive.
// Camera keys use the original 1920-wide painting coordinate system.
import {makeConstruction} from './construction.mjs?v=anime1';
import {depthPlanes,dialogueCam} from './anime-camera.mjs?v=anime1';
import {exportPlate} from './resolution.mjs?v=anime1';
import {beatClock,renderStory} from './direction.mjs?v=anime1';
import {compositor} from './overlays.mjs?v=anime1';
export function createFilm(id,recipe,photo,art,mask,voices,direct={},detail=null) {
const density=recipe.density??1,rate=recipe.rate||1;
const m=recipe.motion,D=recipe.direction.slice();
if(recipe.custom){
 const [x,y]=m.detail;
 D[3]=[x,y,m.radius,m.radius*.8]; D[4]=[x*.58+m.center[0]*.42,y*.58+m.center[1]*.42]; D[5]=m.center;
 const [,a,z1,b,z2,c]=D[6]; D[6]=[m.zoom,a,Math.min(m.zoom*.97,z1),b,z2,c];
}
const {silhouette,gesture}=art;
const [style,,,[ax,ay,rx,ry],look,frame,[z0,t1,z1,t2,z2,t3],[paper,inkTone,accent]]=D;
const N=recipe.order+10,B=id==='ripple',S=id==='spring';
const W=1920,H=photo.height,pi=Math.PI,TAU=2*pi,
 clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)),
 curve=(a,b,x)=>{const s=clamp((x-a)/(b-a));return s*s*(3-2*s)},
 ease=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*t*(t*(t*6-15)+10)},
 win=(a,b,c,d,t)=>curve(a,b,t)*(1-curve(c,d,t)),
 fract=x=>x-Math.floor(x),rand=i=>fract(43758.5453123*Math.sin((i+N*473)*12.9898));
const spec={speak:m.penEnd,end:recipe.frames/60,gap:recipe.gap,meter:recipe.accent,
 focus:[ax,ay],pivot:frame,point:[ax,ay],radius:rx,front:m.front,drift:m.drift,accent,secondary:m.colors[1],ink:inkTone,paper};
const cv=(w=W,h=H)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),
 ctx=(c,cpu=false)=>c.getContext('2d',{willReadFrequently:cpu});
spec.end=direct.end||Math.max(8.04,...voices.map(v=>v.start+v.seconds+.91));
const peaks=style==='PV';
const pace=peaks?.85:style==='手绘'?1:1.07;
const keys=[
 [0,ax,ay,1/z0],
 [t1,ax+(look[0]-ax)*.054,ay+(look[1]-ay)*.065,1/z1],
 [t2,look[0],look[1],1/z2],
 [t3-.53,frame[0],frame[1],.877],
 [t3+.51,960+(frame[0]-960)*.063,H/2+(frame[1]-H/2)*.064,.986],
 [Math.min(t3+2,8.04*rate-.32),960,H/2,1]
];
// PCHIP on the optical centre and field width keeps the camera's speed continuous, with no rebound.
function camera(t){
 let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;
 const u=keys[i],v=keys[i+1],dt=v[0]-u[0],s=clamp((t-u[0])/dt);
 function value(n){
    const slope=j=>(keys[j+1][n]-keys[j][n])/(keys[j+1][0]-keys[j][0]);
    function speed(j){if(j===0||j===keys.length-1)return 0;
      const l=slope(j-1),r=slope(j);return l*r>0?2*l*r/(l+r):0;}
    return u[n]+(v[n]-u[n])*s*s*(3-2*s)+dt*s*(1-s)*((1-s)*speed(i)-s*speed(i+1));
 }
 const z=1/value(3), px=960/z,py=H*.5/z;
 const x=clamp(value(1),px,W-px),y=clamp(value(2),py,H-py);
 return {z,x,y,tx:960-z*x,ty:H/2-z*y};
}
const [pw,ph]=direct.outputSize||[W,H],sx=pw/W,sy=ph/H;
const ink=direct.story==='ink'||!direct.story?cv(pw,ph):null,pen=ink&&ctx(ink); let strokes=[],locals=[];
function detailMask(){
 const lens=cv(),lg=ctx(lens);
 lg.translate(ax,ay);lg.filter='blur('+Math.min(rx,ry)*.044+'px)';lg.fillStyle='white';
 if(silhouette)lg.fill(new Path2D(silhouette));
 else {lg.beginPath();lg.ellipse(0,0,rx,ry,0,0,TAU);lg.fill()}
 return lens;
}
function buildInk(art) {
 // Draw the user's own nearest contours. Precise, hand-traced SVGs stay local.
 const gestures=gesture?gesture.split('|'):(art.first||[]).filter(line=>line.length>1).slice(0,8)
   .map(line=>line.map(([x,y],i)=>(i?'L':'M')+(x-ax)+' '+(y-ay)).join(' '));
 locals=gestures.map((d,i)=>{
   let el=document.createElementNS('http://www.w3.org/2000/svg','path');el.setAttribute('d',d);
   let length=el.getTotalLength(),start=i*(.70*pace/gestures.length)-.015;
   const path=new Path2D();path.addPath(new Path2D(d),new DOMMatrix().translate(ax,ay));
   return {path,w:(i===0?1.38:i<4?1.09:.92)*Math.sqrt(4.85/z0),start,end:start+pace*(.145+Math.min(.24,length/1210)),length};
 });
 const scale=W/art.w;
 strokes=art.lines.map(([strength,rad,len,points],i)=>{
   const p=new Path2D(),x=points[0]*scale,y=points[1]*scale;
   p.moveTo(x,y);
   for(let j=2;j+3<points.length;j+=2)p.quadraticCurveTo(points[j]*scale,points[j+1]*scale,(points[j]+points[j+2])*.5*scale,(points[j+1]+points[j+3])*.5*scale);
   p.lineTo(points[points.length-2]*scale,points[points.length-1]*scale);
   let r=Math.hypot((x-ax)/rx,(y-ay)/ry),near=Math.hypot(x-ax,y-ay);
   let start=r<1.56?.82+.40*rand(i+3):1.24+.38*rand(i)+1.56*clamp((near-128)/1150);
   return {path:p,w:Math.min(2.2,.55+strength*1.03+Math.min(len*.006,.59)),start,end:Math.min(spec.speak-.04,start+.18+Math.min(.25,len*.0011)),length:len*scale+1};
 });
}
function trace(t,cam) {
 pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,pw,ph);
 if(t>spec.speak+.64)return;
 pen.setTransform(cam.z*sx,0,0,cam.z*sy,cam.tx*sx,cam.ty*sy);
 pen.lineCap=pen.lineJoin='round'; pen.strokeStyle='#ffffff';
 for(let sets of [strokes,locals]) {
   let close=sets===locals; pen.setLineDash([]); let dashed=false;
   for(let p of sets){
     if(t<p.start)continue;
     let a=curve(p.start,p.end,t);
     if(a<.998){pen.setLineDash([a*p.length,10000]);dashed=true}
     else if(dashed){pen.setLineDash([]);dashed=false}
     pen.globalAlpha=close?.99:.79;pen.lineWidth=p.w*(close?1.28:1.04)/(cam.z**(close?.31:.37));pen.stroke(p.path)
   }
 }
}
function createGlass(photo,mask) {
 const surface=cv(pw,ph),gl=surface.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
 if(!gl)return canvasFallback(photo);
 const release=()=>gl.getExtension('WEBGL_lose_context')?.loseContext();
 try {

 function compile(type,s){
   const sh=gl.createShader(type);gl.shaderSource(sh,s);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   return sh;
 }
 const prog=gl.createProgram();
 gl.attachShader(prog,compile(gl.VERTEX_SHADER,`#version 300 es
 void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`));
 gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 #define NO ${N}
 const vec2 S=vec2(1920.,${H.toFixed(1)});
 const vec2 point=vec2(${spec.point.map(x=>x.toFixed(2))});
 const vec2 pivot=vec2(${spec.pivot.map(x=>x.toFixed(2))});
 const float endPen=${spec.speak.toFixed(3)};
 const vec2 size=vec2(${rx.toFixed(2)},${ry.toFixed(2)});
 const vec2 look=vec2(${look.map(x=>x.toFixed(2))});
 const float origin=${(.79*pace).toFixed(3)},washWidth=${(peaks?.17:style==='手绘'?.36:.46).toFixed(3)},edgeStrength=${(peaks?.19:.054).toFixed(3)};
 const vec3 tint=${rgb(spec.accent)},aqua=${rgb(spec.secondary)}, penColor=${rgb(spec.ink)}, page=${rgb(spec.paper)};
 uniform vec3 camera;
 uniform float clock;
 uniform highp sampler2D plate,matte,pad,strokes,grain;
 out vec4 frame;
 float sat(float x){return clamp(x,0.,1.);}
 float c(float a,float b,float t){return smoothstep(a,b,t);}
 float hill(float x,float w){return exp2(-x*x/(w*w));}
 float window(float a,float b,float d,float e,float x){return c(a,b,x)*(1.-c(d,e,x));}
 float n(vec2 p){return textureLod(grain,p/256.,0.).r;}
 float fbm(vec2 p){mat2 r=mat2(1.6,1.2,-1.2,1.6);float f=n(p);p=r*p+23.55;f+=.51*n(p);p=r*p+24.63;f+=.24*n(p);p=r*p;f+=.114*n(p);return f*.535;}
 vec4 M(vec2 p){return textureLod(matte,p/S,0.);}
 vec3 P(vec2 p){return textureLod(plate,p/S,0.).rgb;}
 float edges(vec2 p){
    vec2 h=vec2(1.1,0.);
    vec3 gx=P(p-h.xy)-P(p+h.xy),gy=P(p-h.yx)-P(p+h.yx);
    return c(.06,.76,sqrt(dot(gx,gx)+dot(gy,gy)));
 }
// Arrival fields in story time. Each object drives a different spatial transition.
float reveal(vec2 p,vec2 d,float t,float inkNoise){
 float x=p.x/1920., y=p.y/S.y;
 float a=atan(d.y+.01,d.x+.01),r=length(d);
 float v=0.;
 #if NO==10
    // Eight interlocking iris blades. The scene opens through the viewfinder.
    float phase=mod(a+clamp(t-3.6,0.,1.7)*.34, .785398)-.392699;
    v=3.49+1.80*r*cos(phase+.14)/1180.;
 #elif NO==11
    vec2 tile=floor(p/42.);
    v=3.20+tile.x*.042+tile.y*.017+.28*n(tile+.5);
 #elif NO==12
    v=3.9+1.45*x-.57*y+.81*abs(x-.44)+.54*inkNoise+.15*sin(9.*x+5.*y);
 #elif NO==13
    v=3.51+1.27*(1.-x)+.9*y+.16*cos(17.*x)+.31*inkNoise;
 #elif NO==14
    float w=y+.39*x;
    v=3.48+1.27*x+.68*y+.22*sin(w*9.+x*1.8)+.70*inkNoise;
 #elif NO==15
    v=3.14+1.41*y+.8*(1.-x)+.23*cos(52.*y+26.*x)+.24*inkNoise;
 #elif NO==16
    float windowX=(p.x-.19*p.y)/348.;
    v=3.53+.31*floor(windowX)+.65*fract(windowX)+.24*y;
 #elif NO==17
    v=3.53+1.89*y+.29*sin(.022*p.x)+.16*sin(.061*p.x)+.44*inkNoise;
 #elif NO==18
    v=3.72+1.14*(.87*y+x)+.19*cos(40.*(x-y*.37))+.92*inkNoise;
 #elif NO==19
    float line=floor((p.x+.12*p.y)/24.);
    v=3.32+1.55*y+.62*x+.29*n(vec2(line,5.))+.19*inkNoise;
 #elif NO==20
    v=3.65+1.12*(1.-y)+.0011*abs(d.x)+.25*sin(x*43.)+.62*inkNoise;
 #elif NO==21
    float feathering=n(vec2(p.x*.012,(p.y-p.x*.34)*.31));
    v=3.10+1.47*(1.-x)+1.05*(1.-y)+.27*sin(15.*y-6.*x)+1.37*inkNoise+.21*feathering;
 #elif NO==22
    vec2 z=p-point;
    v=3.32+.00145*length(z*vec2(1.,.87))+.23*inkNoise;
 #elif NO==23
    v=3.56+1.68*(1.-y)+.44*sin(7.*x+.65*sin(14.*x))+.12*cos(45.*x)+.22*inkNoise;
 #elif NO==24
    v=3.46+1.88*(1.-x)+.23*abs(y-.55)+.09*cos(26.*x+3.*y);
 #elif NO==25
    v=3.46+length((p-point)*vec2(.00155,.00171))+.19*inkNoise;
 #elif NO==26
    v=3.51+.9*x+.96*(1.-y)+.42*inkNoise+.18*cos(.013*p.x+.005*p.y);
 #elif NO==27
    v=3.06+1.96*x+.72*(1.-y)+.63*inkNoise+.18*sin(17.*y+5.*x);
 #elif NO==28
    float sector=floor(a*3.9);
    v=3.32+abs(y-.44)*1.14+.00086*r+.28*cos(sector*6.99)+.13*cos(floor(r/229.));
 #else
    vec2 z=mat2(.94,.34,-.34,.94)*d;
    float orbit=length(z*vec2(.78,1.55));
    v=3.47+.00143*orbit+.17*sin(orbit*.036)+.19*inkNoise;
 #endif
 return v;
}
vec3 mood(vec3 col,vec2 p,float t,float subject,float wet) {
  vec2 uv=p/S;
  float x=uv.x,y=uv.y;
  float ambient=c(2.7,5.,t);
  // Moving illumination affects the paint. Character pixels always share a single camera.
  float shield=1.-.79*subject;
  float stripe=0.,light=0.;
  #if NO==11
   float scan=hill(y-fract(t*.4),.025);
   col+=ambient*shield*aqua*scan*.16;
  #elif NO==19
   col=mix(col,col*vec3(.88,.98,1.06),ambient*shield*.72);
  #elif NO==13 || NO==12
   float wall=x-y*.27-.049*sin(.65*t);
   float opening=hill(wall-.046,.081)+hill(wall-.41,.049)+hill(wall-.72,.121);
   light=.13*opening*(.52+.48*sin(1.04*t))+hill(wall-.18-.15*(t-3.8),.078)*.13;
   col+=ambient*vec3(1.,.91,.7)*light*(.47+.53*shield);
  #elif NO==18 || NO==27
   float forest=fbm(p*.007+vec2(.42*t,.27*sin(.9*t)));
   float beam=hill(x-y*.32-.282-.028*sin(.69*t),.105);
   float mote=smoothstep(.51,.629,forest);
   light=.58*beam+.77*mote;
   col*=(1.-.084*ambient*(1.-mote));
   col+=ambient*vec3(1.,.95,.62)*light*.108;
  #elif NO==24
   stripe=fract(t*.34+.4)*2.25-.6;
   light=.146*hill(x+.11*y-stripe,.066)+.093*hill(x+.11*y-stripe-.085,.018);
   col+=vec3(1.,.87,.67)*ambient*light*(.34+.66*shield);
  #elif NO==16
   float lane=mod(t*.50,2.7)-.56;
   col+=ambient*vec3(1.,.96,.79)*(.13*hill(x+.26*y-lane,.043)+.08*hill(x+.26*y-lane+.073,.009))*shield;
  #elif NO==20 || NO==22
   light=hill(y-.58,.38)*(.51+.25*sin(1.74*t+p.x*.008)+.24*sin(3.1*t));
   col+=shield*ambient*vec3(.14,.074,.025)*light;
  #elif NO==29
   col+=vec3(.52,.25,1.)*hill(length(p-pivot),611.)*ambient*shield*(.07+.076*cos(t*1.74));
  #elif NO==25
   vec2 orb=(p-point)/vec2(205.,196.); float r=length(orb);
   float lens=(1.-c(.92,1.,r))*c(.96,1.48,t);
   col=mix(col,P(p+orb*7.*sin(t*2.1)*(1.-r*r)),.79*lens);
   col+=c(.97,1.54,t)*vec3(.7,.85,1.)*(.28*hill(r-.97,.017)+lens*hill(orb.y+.62*orb.x-.98*sin(t*1.71),.043)*.25);
  #elif NO==28
   float st=hill(x-.44*y+.46-(t-3.65)*1.23,.04);
   col+=ambient*mix(vec3(1.,.38,.49),vec3(.13,.49,1.),c(.52,.73,x))*(.31*st+.096*shield*(.5+.48*cos(.8*t+x*5.)));
  #else
   col+=shield*ambient*vec3(1.,.94,.85)*.052*hill(x+.28*y-.49-.34*sin(.93*t),.14);
  #endif
  return col;
}
void main(){
 float t=clock;
 vec2 uv=gl_FragCoord.xy/vec2(${pw.toFixed(1)},${ph.toFixed(1)});uv.y=1.-uv.y;vec2 pixel=uv*S;
 vec2 p=(pixel-camera.xy)/camera.z;
 vec2 d=p-pivot, local=p-point;
 vec2 r=local/size;
 float radial=length(r);
 float pin=textureLod(pad,p/S,0.).a;
 float subject=c(.17,.80,M(p).r);
 float grain1=n(p*.722)-.5;
 float water=fbm(p*.0098)-.5, wet=.72*water+.20*(n(p*.07)-.5)+.08*grain1;
 float when=reveal(p,d,t,wet);
 float spread=t-when;
 float back=c(-washWidth,washWidth,spread);
 float bleed=hill(spread,.056)*window(2.88,3.78,5.4,6.37,t);
 float getThere=c(5.46,6.41,t);
 back=mix(back,1.,getThere);
 vec3 picture=mood(P(p),p,t,subject,wet);
 if(t>6.42){frame=vec4(picture,1.);return;}
 vec2 aspect=p/S;
 vec3 base=page+.026*grain1+.039*water;
 base+=tint*(.055+.06*water)*hill(uv.x-.28,.45);
 base-=.084*dot(uv-.5,uv-.5);
 vec3 writing=mix(penColor,tint,.15+.16*water);
 float ink=t<4.48?textureLod(strokes,uv,0.).a:0.;
 ink*=1.-.70*c(1.03,1.59,t)*(1.-c(1.18,2.,radial));
 float a=c(.27,1.,pin)*.79+.21*pin;
 float block=max(a,.39*(1.-c(.5,1.90+wet,radial)));
 #if NO==27
   float flowers=c(.39,.82,P(p).r+.10*wet);
   block=(1.-c(.58,1.26+.25*wet,radial))*mix(.1,1.,flowers);
 #endif
 float seed=c(-.16,.27,(t-origin)*1.98-.33*radial-.115*r.y-.38*wet);
 float pulse=max(block*seed,0.);
 // Pigment follows the three story beats. A line is drawn before its colour reaches it.
 vec2 traj=look-point;
 float proj=clamp(dot(local,traj)/max(dot(traj,traj),1.),0.,1.);
 float track=length(local-traj*proj)+115.*proj;
 float dist=length(local);
 float nearTime=1.41+.65*proj+.00125*track+.36*wet;
 float action=mix(nearTime,1.51+.00150*dist+.31*wet,.21);
 float focusBody=c(-.31,.38,t-action);
 float actor=max(focusBody,c(endPen-.36,endPen+.18,t));
 float diffuse=1.-c(40.,260.,track);
 float lag=c(-.23,.42,t-action-.16);
 float localTone=max(pulse,max(.69*lag*diffuse,.27*focusBody));
 float finish=max(localTone,max(back,actor*subject));
 float cross=c(.79,1.75,t)*c(-.20,.11,t-action+.56);
 float almost=hill(radial-.81,.59);
 float contour=edges(p);
 // Limit the amount of background texture in intimate closeups.
 float fine=contour*(.58*cross+.36*almost*c(.74,1.36,t)+.59*pin*c(.21,1.14,t));
 float thread=sat(ink*(1.-c(2.73,4.41,t))+fine)*c(0.,.19,t);
 vec3 pigment=mix(base,writing,thread);
 #if NO==21
  float density=dot(picture,vec3(.30,.59,.11));
  vec3 grey=mix(penColor,page,sat(density+.13*wet));
  picture=mix(grey,picture,max(c(-.48,.52,spread),getThere));
  pigment=mix(pigment,grey,.41*cross*(1.-thread));
 #endif
 vec3 shade=mix(picture,base,.61);
 pigment=mix(pigment,shade,.39*cross*(1.-thread));
 float glow=hill(t-action,.089)*.115*c(1.33,1.83,t);
 pigment=mix(pigment,picture,clamp(finish,0.,1.));
 pigment+=.048*vec3(.99,.86,.72)*hill(t-1.43,.155)*pulse;
 pigment+=glow*subject*tint*(1.-back);
 pigment+=bleed*(.57*tint+.43*vec3(1.))*(1.-subject*.91)*edgeStrength;
 frame=vec4(clamp(pigment,0.,1.),1.);
}`));
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);gl.viewport(0,0,pw,ph);
 const U=s=>gl.getUniformLocation(prog,s);
 const cameraU=U('camera'),clockU=U('clock');
 function texture(unit,name,src){
   gl.activeTexture(gl.TEXTURE0+unit);let x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);
   let repeat=unit===4?gl.REPEAT:gl.CLAMP_TO_EDGE;
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   if(unit===4)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,src);
   else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
   gl.uniform1i(U(name),unit);
 }
 // Only LOD 0 is sampled. The original matte is already in normalised image coordinates.
 texture(0,'plate',photo);texture(1,'matte',mask);texture(2,'pad',detailMask());
 texture(4,'grain',Uint8Array.from({length:65536},(_,i)=>rand(i+22)*255));texture(3,'strokes',ink);
 let fallback;
 const paint=function(t,cam){
   if(fallback||gl.isContextLost())return (fallback??=canvasFallback(photo))(t,cam);
   if(t<4.48)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,ink);
   gl.uniform3f(cameraU,cam.tx,cam.ty,cam.z);gl.uniform1f(clockU,t);
   gl.drawArrays(gl.TRIANGLES,0,3);return surface;
 };
 paint.dispose=release;return paint;
 } catch(error) {
  release();
  console.warn('无法初始化 WebGL，已切换到 Canvas 绘制。',error);
  return canvasFallback(photo);
 }
}
function rgb(hex){return 'vec3('+hex.match(/[0-9a-f]{2}/gi).map(x=>(parseInt(x,16)/255).toFixed(5)).join(',')+')'}
'use strict';
const {sin,cos,abs}=Math;
function dots(g,x,y,r,fill) {
  if(r<=0)return;
  g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
}
function arc(g,x,y,r,a,b,w,color) {
  g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.arc(x,y,r,a,b);g.stroke();
}
function mist(g,x,y,r,center,end){
  let grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,center);grad.addColorStop(1,end);
  g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r)
}
function flash(g,x,y,r,power,color='#fff') {
  if(power<.01)return;
  g.save();g.translate(x,y);g.globalAlpha*=power;
  mist(g,0,0,r,color,'#ffffff00');
  g.fillStyle='#fffffff7';g.beginPath();g.moveTo(0,-r);
  for(let i=0;i<4;i++){
    g.quadraticCurveTo(r*.028,-r*.05,r*.86,0);g.rotate(pi/2);
  }
  g.closePath();g.fill();g.restore();
}
function sphere(g,x,y,r,bright,alpha,t){
 g.save();g.translate(x,y);g.globalAlpha*=alpha;
 let inside=g.createRadialGradient(-r*.14,-r*.18,r*.31,0,0,r);
 inside.addColorStop(0,'#89cdf300');inside.addColorStop(.66,'#d6b1ff16');inside.addColorStop(.88,'#9bdaff30');inside.addColorStop(1,'#efedff87');
 dots(g,0,0,r,inside);
 const rim=g.createLinearGradient(-r,-r,r,r);
 for(let [s,c] of [[0,'#baffff'],[.22,'#eaffffcb'],[.41,'#7499f227'],[.60,'#ffabcb76'],[.85,'#fff5ffe5'],[1,'#7ed6f8']])rim.addColorStop(s,c);
 arc(g,0,0,r,0,TAU,Math.max(1.1,.028*r),rim);
 g.rotate(.18*cos(2.02*t+r));
 arc(g,0,0,.88*r,3.85,4.84,.062*r,'#ffffffd4');
 arc(g,0,0,.83*r,3.55,4.41,.018*r,'#fff4fdca');
 arc(g,0,0,.90*r,.3,1.09,.043*r,'#ffe1fcc8');
 dots(g,.54*r,.58*r,.07*r,'#ffffffd4');
 if(bright)flash(g,-.64*r,-.72*r,r*.63,.68,'#bfeaffb4');
 g.restore();
}
const bloom=new Path2D('M0 0 C-9 -4 -14 -16 -6.5 -22 L-1 -18 L2.5 -24 C14 -20 13 -7 0 0Z');
const maple=new Path2D('M-1 3 L-11 5 L-9 1 L-21 -7 L-14 -9 L-17 -16 L-8 -12 L-7 -20 L-3 -13 L1 -29 L5 -19 L7 -15 L12 -18 L10 -10 L21 -14 L19 -7 L24 -6 L10 1 L12 5 L3 3 Q-1 10 5 15 L3 16Z');
function leaf(g,x,y,r,a,spin,alpha,kind){
 if(alpha<.005)return;
 g.save();g.translate(x,y);g.rotate(a);g.scale(r*(.18+.82*abs(cos(spin))),r);g.globalAlpha*=alpha;
 let color=g.createLinearGradient(-9,-19,5,2);
 color.addColorStop(0,kind?'#fff9fa':'#ffd16a');color.addColorStop(.5,kind?'#ffcee2':'#ff8042');
 color.addColorStop(1,kind?'#e78eb4':'#a93216');g.fillStyle=color;g.fill(kind?bloom:maple);
 g.beginPath();g.moveTo(0,3);g.quadraticCurveTo(-1,-8,1,-17);g.lineWidth=.7;g.strokeStyle=kind?'#fffef7aa':'#ffdfa888';g.stroke();g.restore();
}
function droplet(g,x,y,r,k,a){
  if(a<=0)return;
  g.save();g.globalAlpha*=a;g.translate(x,y);g.scale(r/10,k*r/10);
  let c=g.createLinearGradient(0,-17,0,9);c.addColorStop(0,'#a1cceab0');c.addColorStop(.71,'#548bc8bc');c.addColorStop(1,'#f0ffffdb');
  let d=new Path2D('M0 -16 C0 -9 -10 -3 -9 3 C-8 14 9 14 9 3 C9 -3 2 -8 0 -16Z');
  g.fillStyle=c;g.fill(d);g.lineWidth=.7;g.strokeStyle='#6186ad';g.stroke(d);dots(g,-3.7,.3,2,'#fff');g.restore();
}

function living(g,t) {
  g.save();
  const full=curve(4.42,5.92,t);
  // Moving dust in the paper grain, then glints illuminated by the active light source.
  for(let i=0;i<77*density;i++){
    let phase=rand(i+151)*TAU;
    let z=.2+.86*rand(100+i);
    let x=W*rand(801+i)+25*z*sin(t*.99+phase),y=H*fract(rand(511+i)-t*.026*z);
    let power=(.5+.5*sin(1.9*t+phase))**3;
    g.globalAlpha=(.07+.39*full)*power*curve(.38,1.3,t);
    dots(g,x,y,z*3.2,full>.8?'#fffceb':(i%2?spec.accent:spec.secondary));
    if(i%8===1&&full>.02)flash(g,x,y,z*15,full,'#fff8d3a9');
  }
  g.globalAlpha=1;
  let opening=curve(4.3,5.14,t);
  if(B) {
    for(let i=0;i<22*density;i++){
      let a=rand(716+i),k=rand(271+i);
      let x=41+1820*rand(511+i)+47*sin(t*.87+47*a);
      let d=t-4.36;
      let y=1210-1420*fract(.89*a+(d+1)*(.028+.046*k));
      let r=7+36*k*k;
      let region=(x>288&&x<1278&&y<770)?.25:1;
      sphere(g,x,y,r,i%3===0,full*(.28+k*.34)*region,t)
    }
    let blast=curve(3.76,4.41,t)-curve(4.41,5.22,t);
    flash(g,860-16*blast,342-48*blast,54+21*sin(t*5),opening*(.54+.35*sin(t*4.14)),'#eadaffbb');
    for(let [x,y,p] of [[996,108,1.34],[1559,829,.95],[356,688,1.74],[735,635,1.4],[1212,291,1.55],[1168,240,.87],[159,604,.85]]){
      flash(g,x,y,37,full*(.5+.5*cos(p*4*t+x))**2,'#eac6ffb8')
    }
    g.globalAlpha=full;
    sphere(g,1820+56*sin(t),1293-136*(t-5.24),98,1,.42,t);
    sphere(g,91+59*sin(t*.6),986-111*(t-5.43),52,1,.49,t);
    mist(g,854+55*sin(t),491,314,'#bce2ff37','#d7a8ff00');
  } else {
    const weather=curve(1.73,3.25,t)*.34+.56*full;
    for(let i=0;i<53*density;i++){
      let p=rand(i+699),z=.32+.89*rand(i+431),speed=.74;
      let x=fract(rand(i+304)+t*.039*z)*2140-115+48*sin(1.8*t*z+i);
      let y=fract(rand(i+527)+t*(.079+.031*z)*speed)*1260-110+36*sin(t*1.9+p*TAU);
      let a=weather*(.55+.39*p);
      if(x>1194&&y>491)a*=.18;
      if(x>610&&x<1040&&y<586)a*=.22;
      leaf(g,x,y,z*(i%7===0?1.29:.7),p*TAU+1.89*t,z*3*t+i,a,S);
    }
    if(S){
      let d=t-4.26,j=win(-.1,.53,1.21,2.51,d);
      for(let i=0;i<24*density;i++){
        let a=TAU*rand(69+i)+.39*d;
        let r=(112+512*d)*(.9+rand(700+i)*.4);
        leaf(g,844+r*cos(a),536+r*sin(a)*.74+59*d*d,1.27*rand(i+14),a+2.89*d,d*3.6+i,.85*j,1);
      }
      g.globalAlpha=full;
      mist(g,1310+170*sin(.81*t),72,901,'#fff3cf47','#fff7f000');
      flash(g,807,443,27,full*(.5+.5*sin(4.06*t)),'#fff0d3bc');
    }
  }
  g.restore();
}
const logo=new Path2D('M10 27.5H9C4.8 27.5 2 24 2 19.9c0-3 1.4-5.3 4-6.9C6.5 7.7 10.6 4 16 4c3.7 0 6.5 1.5 8.6 4.3 5.8-.3 9.4 4.1 9.4 9.6 0 5.6-3.6 9.6-9.4 9.6H10Z M11 13.8l4.2 4-4.2 3.8m8.2 0h5.3');
// Reuse vector paths throughout a shot. Their motion depends only on the film time,
// so a seek, a replay and an exported frame land on exactly the same picture.
const leafShape=new Path2D('M-1 0 Q-.25 -1.27 1 0 Q-.17 1.17 -1 0');
const vein=new Path2D('M-1 0 Q-.27 .14 1 0');
const wing=new Path2D('M0 0 C-37 -58 -31 -6 -15 0 C-30 10 -10 26 -2 6Z');
const feather=new Path2D('M0 0 Q-11 -16 6 -35 L7 -29 10 -40 Q17 -49 30 -51 Q28 -31 24 -26 L19 -22 24 -22 Q20 -3 0 0Z');
const rachis=new Path2D('M-6 8 Q11 -16 26 -44 M4 -7L15 -12 M9 -17L19 -24 M4 -8L1 -17');
const iris=new Path2D('M-68 -68Q-42 -96 0 -96L51 -9 22 -37H-38Z');
const frameMark=new Path2D('M-88 -132H-132V-88M88 -132H132V-88M-88 132H-132V88M88 132H132V88');
const paperColors=['#f56983','#ffd278','#48ddc9','#ffbba0','#a997fe'];
function blade(g,x,y,r,a,alpha){
 g.save();g.translate(x,y);g.rotate(a);g.scale(r*.9,r*(.51+.21*cos(a)));
 const grad=g.createLinearGradient(-1,0,1,0);grad.addColorStop(0,'#528b55');grad.addColorStop(.62,'#b6d46c');grad.addColorStop(1,'#fff2b0');
 g.globalAlpha*=alpha;g.fillStyle=grad;g.fill(leafShape);
 g.strokeStyle='#f4ffdb';g.lineWidth=.048;g.stroke(vein);g.restore();
}
function butterfly(g,z,t,i){
 g.rotate(-.47+.27*sin(2.3*t+i));g.scale((1+.64*sin(t*10+i))*z,z);
 g.strokeStyle='#54276f';g.lineWidth=.76;
 for(const side of [-1,1]){
   g.save();g.scale(side,1);
   const fill=g.createLinearGradient(0,-28,0,15);
   fill.addColorStop(0,i%2?'#ffdebf':'#f4ddff');fill.addColorStop(.52,'#ff8fc1');fill.addColorStop(1,'#8558c5');
   g.fillStyle=fill;g.fill(wing);g.stroke(wing);
   dots(g,-16,-12,2.1,'#fffbea');dots(g,-11,7,1.6,'#ffe6ed');g.restore();
 }
}
function quill(g,z,a){
 g.rotate(a);g.scale(z*(.68+.23*cos(a*3)),z);
 const fill=g.createLinearGradient(22,-38,5,-7);
 fill.addColorStop(0,'#fffde6');fill.addColorStop(.55,'#faf5ff');fill.addColorStop(1,'#bdbbed');
 g.fillStyle=fill;g.fill(feather);g.strokeStyle='#9d9fd982';g.lineWidth=.88;g.stroke(feather);
 g.lineWidth=1.3;g.strokeStyle='#fffef3';g.stroke(rachis);
}
function viewfinder(g,t,opacity){
 const squeeze=1.48-.48*ease(.58,1.39,t);
 g.save();g.globalAlpha*=opacity;g.scale(squeeze,squeeze);g.strokeStyle='#ffdc9c';g.lineWidth=3;g.stroke(frameMark);
 g.rotate(t*.37);g.setLineDash([2,9]);arc(g,0,0,120,0,TAU,3,'#fff5db');g.setLineDash([]);
 arc(g,0,0,105,0,TAU,1.8,'#fcfeff');
 g.globalAlpha*=.28;g.scale(1.09,1.09);
 for(let i=0;i<8;i++){g.rotate(TAU/8);g.fillStyle=spec.secondary;g.fill(iris);g.strokeStyle='#fff';g.lineWidth=1;g.stroke(iris)}
 g.restore();
}
function rings(g,t,opacity,radius){
 g.save();g.globalAlpha*=opacity;
 for(let i=0;i<2;i++){
   const r=radius*(i?.77:1),h=r*(i?.36:.27),phase=(i?3.4:0)+t*(i?-.62:.84);
   g.save();g.rotate(i?.27:-.31);
   g.beginPath();g.ellipse(0,0,r,h,0,0,TAU);g.lineWidth=1.6;
   g.strokeStyle=i?'#eedfff95':'#ffdabcb0';g.stroke();
   const x=r*cos(phase),y=h*sin(phase);
   mist(g,x,y,42,spec.meter+'af',spec.accent+'00');
   dots(g,x,y,6.8,i?'#d0d5ff':'#ffc2a9');flash(g,x,y,19,.92,spec.meter);
   g.restore();
 }
 g.restore();
}
function confetti(g,z,t,i){
 g.rotate(t*3.1+i);g.scale(.08+.92*abs(cos(t*4+i)),1);
 g.fillStyle=paperColors[i%paperColors.length];g.fillRect(-4*z,-9*z,8*z,18*z);
}
function inkDrops(g,t,opacity){
 g.save();g.fillStyle=spec.ink;
 for(let i=0;i<27;i++){
   let angle=rand(i+62)*TAU,r=65+rand(i+52)*228;
   let k=curve(.46+.019*i,1.3+.02*i,t);
   g.globalAlpha=opacity*k*(.24+.62*rand(i+32));
   dots(g,r*cos(angle)*k,r*sin(angle)*k,1+7*rand(i+888)**3,spec.ink);
 }
 g.restore();
}
function motifAction(g,t,c){
 const a=win(.45,1.02,1.7,2.75,t);
 if(!a)return;
 g.save();g.translate(ax*c.z+c.tx,ay*c.z+c.ty);
 if(id==='ripple'){
   for(let i=0;i<3;i++){
     let u=fract(t*.7+i/3);g.globalAlpha=.83*a*(1-u);g.lineWidth=1.7;g.strokeStyle='#feffff';g.beginPath();
     g.ellipse(0,0,2+183*u,1+65*u,-.19,0,TAU);g.stroke();
   }
 }else if(id==='orbit')rings(g,t,a,180+67*curve(.52,1.44,t));
 else if(id==='shutter')viewfinder(g,t,a);
 else if(id==='ink')inkDrops(g,t,a);
 else if(id==='binary'){
   g.globalAlpha=.65*a;g.fillStyle=spec.accent;
   for(let i=-6;i<=6;i++){
    const h=3+48*abs(sin(5*t+i*.5))**2;
    g.fillRect(i*21-2,-h,5,h*2);
   }
 }else for(let i=0;i<6;i++){
   const u=fract(.56*t+rand(i+15)),x=(rand(i+500)-.5)*(155+u*240),y=109*(.75-u*1.8);
   g.save();g.globalAlpha=a*sin(u*pi)*.88;
   if(S||id==='wisteria'||id==='maple')leaf(g,x,y,.33+u*.23,t+i,t*3+i,.77,id!=='maple');
   else if(id==='grove')blade(g,x,y,11+u*7,t+i,.91);
   else if(id==='rain')droplet(g,x,-y,3.3+u*5,1.12,.82);
   else if(id==='lantern'||id==='fireflies')mist(g,x,y,5+u*23,spec.meter,spec.accent+'00');
   else if(id==='butterfly'){g.translate(x,y);butterfly(g,.43+.33*u,t,i)}
   else if(id==='feather'){g.translate(x,-y);quill(g,.43+.33*u,t+i)}
   else if(id==='confetti'){g.translate(x,y);confetti(g,.75,t,i)}
   else flash(g,x,y,5+u*10,.86,spec.meter);
   g.restore();
 }
 g.restore();
}
function titles(g,t,voices){
 const right=recipe.side==='right',w=452,x=right?W-94-w:94;
 const pr=clamp(t/(spec.end-.32)),tone=recipe.accent;
 const show=curve(spec.speak/rate-.42,spec.speak/rate+.06,t);
 // Captions live on the media clock. Neither the camera nor the pen delays them.
 const lines=voices.map(v=>({...v,alpha:win(v.start-.017,v.start+Math.min(.085,v.seconds*.25),v.start+v.seconds-.01,v.start+v.seconds+.09,t)}))
   .filter(v=>v.alpha>.001&&(v.text||v.by)).sort((a,b)=>a.start-b.start);
 if(!show&&!lines.length)return;
 g.save();g.translate(x,H-68);
 g.save();g.scale(1,.61);g.globalAlpha=Math.max(show,...lines.map(v=>v.alpha));
 mist(g,right?w:0,-42,903,'#080c20e5','#11162c00');g.restore();
 g.lineCap=g.lineJoin='round';g.shadowColor='#010619dc';g.shadowBlur=5;g.shadowOffsetY=1;
 g.save();g.globalAlpha=show;g.fillStyle=g.strokeStyle='#fff';g.lineWidth=2.65;
 g.save();g.translate(0,-51);g.scale(1.13,1.13);g.stroke(logo);g.restore();
 g.font='600 38px "Segoe UI",Arial';g.fillText('Codex',52,-20);
 g.font='500 23px Consolas,monospace';g.textAlign='right';g.fillText(Math.floor(pr*100)+'%',w,-20);
 g.textAlign='left';g.shadowBlur=0;g.shadowOffsetY=0;g.lineWidth=4.1;
 g.strokeStyle='#ffffff62';g.beginPath();g.moveTo(1,0);g.lineTo(w,0);g.stroke();
 const bright=g.createLinearGradient(0,0,w,0);bright.addColorStop(0,tone);bright.addColorStop(1,'white');
 g.strokeStyle=bright;g.beginPath();g.moveTo(1,0);g.lineTo(w*pr,0);g.stroke();flash(g,w*pr,0,10,.78,tone);
 g.restore();
 const room=Math.max(1,lines.length)*188;
 const factor=Math.min(1,(H-205)/room);
 if(factor<1){g.translate(right?w*(1-factor):0,-94*(1-factor));g.scale(factor,factor)}
 let bottom=-94;
 for(const v of lines){
  const family='"Microsoft YaHei UI","Microsoft YaHei",sans-serif';
  const font='500 '+Math.min(33,Math.max(24,Math.floor(1430/Math.max(1,Array.from(v.text).length))))+'px '+family;
  g.save();g.font=font;
  const wrapped=[];let line='';
  for(const char of v.text){
   if(line&&g.measureText(line+char).width>w+12&&wrapped.length<2){wrapped.push(line);line=''}
   line+=char;
  }
  if(line)wrapped.push(line);
  const yy=bottom-44*(wrapped.length-1);
  g.globalAlpha=v.alpha;g.translate(0,5*(1-v.alpha));
  g.shadowColor='#080b18f0';g.shadowBlur=7;g.shadowOffsetY=1;
  if(v.by){
   g.font='600 24px '+family;g.fillStyle=tone;g.strokeStyle='#10182896';g.lineWidth=2;
   g.strokeText(v.by,0,yy-43);g.fillText(v.by,0,yy-43);
   const len=g.measureText(v.by).width;
   g.fillStyle=tone+'c0';g.fillRect(len+16,yy-51,41,1.5);
  }
  g.fillStyle='#fff';g.strokeStyle='#0d112597';g.lineWidth=2;g.font=font;
  wrapped.forEach((s,i)=>{g.strokeText(s,0,yy+44*i,w+16);g.fillText(s,0,yy+44*i,w+16)});
  g.restore();bottom=yy-(v.by?99:60);
 }
 g.restore();
}
function finish(g,t,c,time){
 if(density>0){
  if(S||B)living(g,t);else scenery(g,t,c);
  if(story==='ink')motifAction(g,t,c);
 }
 overlay(g,time,c);
 titles(g,time,voices);
}
function rain(g,t,live){
 g.lineCap='round';
 for(let i=0;i<130*density;i++){
  const z=.25+rand(227+i),y=fract(rand(2+i)+t*(.50+z*.57))*(H+160)-100;
  let x=rand(533+i)*(W+200)-.12*y;
  g.strokeStyle=t>4.34?'#e7f8ff':'#80afce';g.lineWidth=(i%7===0?1.7:1.12)*z;
  g.globalAlpha=live*(.17+.35*z)*(.34+.66*curve(170,420,abs(x-spec.pivot[0])));
  g.beginPath();g.moveTo(x,y);g.lineTo(x-5*z,y+43*z);g.stroke();
 }
 for(let i=0;i<17*density;i++){
  let u=fract(t*(.64+.42*rand(853+i))+.38*i);
  let x=rand(703+i)*W,y=H*(.83+.16*rand(314+i));
  g.strokeStyle='#ceefff';g.lineWidth=1.7;g.globalAlpha=live*.7*(1-u)**2;
  g.beginPath();g.ellipse(x,y,87*u+1,1+9*u,.04,0,TAU);g.stroke();
 }
 g.globalAlpha=live;
 for(let i=0;i<9;i++){
  const x=(W+200)*fract(rand(131+i)-t*.054)-100+42*sin(t*1.2+i);
  const y=(H+120)*fract(rand(315+i)+t*.17)-60;
  const strength=.14+.53*curve(140,423,abs(x-spec.pivot[0]));
  leaf(g,x,y,.72+rand(43+i)*.71,t+i*4,t*2+i,strength,false);
 }
}
// Soft ribbons, panes and scans are composited over both renderers.
function atmosphere(g,t,c,full){
 g.save();
 if(id==='aurora'){
  g.globalCompositeOperation='screen';
  for(let k=0;k<3;k++){
   g.save();g.translate(0,H*(.09+k*.07+.031*sin(t+k)));
   const tint=k===1?spec.secondary:spec.accent;
   const fill=g.createLinearGradient(0,-H*.13,0,H*.36);
   fill.addColorStop(0,tint+'00');fill.addColorStop(.72,tint+'7d');fill.addColorStop(1,tint+'d1');
   g.globalAlpha=full*.55;g.fillStyle=fill;g.strokeStyle=tint;g.lineWidth=1.6;g.beginPath();
   for(let x=-10;x<W+40;x+=32){
    const y=H*(.17+.083*sin(x*.0047+.68*t+k)+.041*cos(x*.009-.7*t+.3*k));
    g.lineTo(x,y);
   }
   g.stroke();g.lineTo(W,-H*.18);g.lineTo(-10,-H*.18);g.fill();g.restore();
  }
 }else if(id==='train'){
  g.transform(1,0,-.19,1,0,0);
  const pass=fract((t-3.6)*.9);
  for(let i=-1;i<5;i++){
    const x=(i+pass)*705;
    let light=g.createLinearGradient(x,0,x+310,0);
    light.addColorStop(0,'#34223c00');light.addColorStop(.22,'#34223c80');light.addColorStop(.24,'#ffb877cc');light.addColorStop(1,'#ffbd8600');
    g.globalAlpha=.36*full;g.fillStyle=light;g.fillRect(x,0,310,H);
  }
  for(let i=0;i<13;i++){
   let u=fract(rand(i+532)+t*(.32+rand(i+32)*.41));
   const x=u*(W+730)-270,y=(.17+.77*rand(i+103))*H;
   let light=g.createLinearGradient(x-172,y,x,y);
   light.addColorStop(0,'#ffbf7a00');light.addColorStop(1,'#ffe7b8');
   g.globalAlpha=full*(.27+.48*rand(i+51));g.fillStyle=light;g.fillRect(x-172,y,173,i%3+2);
  }
 }else if(id==='binary'){
  const y=fract(t*.4)*H;
  g.globalAlpha=full*.49*win(0,72,H-72,H,y);g.fillStyle=spec.accent;g.fillRect(0,y,W,2);
  g.globalAlpha=win(2.04,3.55,4.36,5.87,t)*.27;
  g.beginPath();
  for(let x=0;x<W;x+=42){g.moveTo(x,0);g.lineTo(x,H)}
  for(let v=0;v<H;v+=42){g.moveTo(0,v);g.lineTo(W,v)}
  g.strokeStyle=spec.accent;g.lineWidth=1.1;g.stroke();
 }else if(id==='orbit'||id==='confetti'){
  let [x,y]=id==='orbit'?spec.pivot:spec.focus;
  g.translate(c.tx+x*c.z,c.ty+y*c.z);
  if(id==='orbit')rings(g,t,full*.71,390+185*curve(3.48,5.82,t));
  else{
   let d=t-3.29;
   if(d>0&&d<2.11){
    g.globalAlpha=win(0,.23,1.2,2.11,d);
    for(let i=0;i<45;i++){
     let a=rand(i+545)*TAU,r=(150+555*rand(i+223))*d;
     g.save();g.translate(cos(a)*r,sin(a)*r+224*d*d);confetti(g,1.49,t,i);g.restore();
    }
   }
  }
 }else if(id==='shutter'){
  let u=win(3,3.4,3.85,4.86,t);
  if(u){
   g.translate(c.tx+frame[0]*c.z,c.ty+frame[1]*c.z);
   const r=1.12+9.5*ease(3.24,4.85,t);g.scale(r,r);viewfinder(g,t,.57*u);
  }
 }else if(id==='prism'){
  const x=fract((t-3.41)*.32)*(W+.45*H+510)-510;
  g.transform(1,0,-.45,1,0,0);
  let light=g.createLinearGradient(x,0,x+510,0);
  ['#78e2ff00','#8df8ff','#bcadef','#ffbadb','#ffd87b','#ffd87b00'].forEach((v,i)=>light.addColorStop(i*.2,v));
  g.globalCompositeOperation='screen';g.globalAlpha=full*.38;g.fillStyle=light;g.fillRect(x,0,510,H);
 }else if(id==='ink'){
  g.translate(c.tx+ax*c.z,c.ty+ay*c.z);
  inkDrops(g,t,win(2.81,3.45,4.21,5.46,t));
 }
 g.restore();
}
const populations={snow:76,butterfly:12,binary:31,prism:19,meteor:8,feather:18,orbit:40,shutter:12,aurora:64,fireflies:37};
function scenery(g,t,c){
 const D=spec.drift,full=curve(3.31,5.37,t),live=curve(1.2,2.7,t)*.15+full*.73;
 if(!live)return;
 g.save();
 atmosphere(g,t,c,live);
 if(D==='rain'){rain(g,t,live);g.restore();return}
 if(D==='train'||D==='ink'){g.restore();return}
 const count=Math.round((populations[D]||40)*density);
 const rising=D==='fireflies'||D==='lantern'||D==='butterfly'||D==='shutter';
 for(let i=0;i<count;i++){
   const a=rand(i+75),b=rand(i+120),d=rand(i+256),z=.28+1.11*d;
   let X=W*fract(a+.01*z*t)+32*sin(i+t*1.1),Y=H*fract(b+t*(rising?-.049:.065)*z);
   if(D==='butterfly'||D==='fireflies'){
    X+=72*cos(t*1.27+i);Y+=42*sin(1.63*t+i);
   }
   if(D==='aurora'||D==='orbit'){X=W*a;Y=H*b}
   if(D==='binary'){X=Math.floor(X/42)*42;Y=Math.floor(Y/42)*42}
   let opacity=live*win(0,77,H-72,H,Y)*(.47+.53*b);
   const dist=Math.hypot(X-(c.tx+c.z*frame[0]),Y-(c.ty+c.z*frame[1]));
   opacity*=.25+.75*curve(141,369,dist);
   g.save();g.globalAlpha=opacity;
   if(D==='wisteria'){
     g.translate(X,Y);g.rotate(t*z+7*a);g.scale(.34+.52*z,.79*z);g.fillStyle=i%2?'#dcb6ff':'#ac94e2';g.fill(bloom);
   }else if(D==='leaves')blade(g,X,Y,23*z,i+t*z,.92);
   else if(D==='maple')leaf(g,X,Y,1.1*z,i+t*z,2*t+i,1,false);
   else if(D==='meteor'){
     const u=fract(b+t*(.27+.19*z));
     X=560+1180*a-862*u;Y=435*u-45;
     g.globalAlpha=live*win(0,.14,.7,.97,u)*.8;
     g.translate(X,Y);g.rotate(-.48);let trail=g.createLinearGradient(0,0,187,0);
     trail.addColorStop(0,'#e6fdff');trail.addColorStop(1,'#81bbff00');g.fillStyle=trail;g.fillRect(0,0,187,z*2);
     flash(g,1,1,13*z,.98,'#a0edff');
   }else if(D==='shutter'){
     dots(g,X,Y,9+26*z*z,spec.accent+'42');
     arc(g,X,Y,9+26*z*z,0,TAU,1.6,'#ffebcf81');
   }else if(D==='prism'){
     g.translate(X,Y);g.rotate(t*z*.64+i);g.scale(z,z);
     const light=g.createLinearGradient(-18,0,19,0);
     light.addColorStop(0,'#81ffff');light.addColorStop(.48,'#fff0fd80');light.addColorStop(1,'#ff7ebb');
     g.fillStyle=light;g.beginPath();g.moveTo(-19,18);g.lineTo(20,10);g.lineTo(-5,-35);g.fill();
     if(i%3===0)flash(g,-5,-35,16,.84,spec.secondary);
   }else if(D==='butterfly'){g.translate(X,Y);butterfly(g,1.4*z,t,i)}
   else if(D==='feather'){g.translate(X+43*sin(t*z+i),Y);quill(g,.92*z,i+sin(t*1.37)*1.37)}
   else if(D==='fireflies'){
     g.globalAlpha*=.37+.63*sin(1.85*t+i)**2;
     mist(g,X,Y,z*37,'#eaff51f5','#97fa4700');dots(g,X,Y,z*4.2,'#ffffd8');
     for(let j=1;j<=5;j++)dots(g,X+7*j*sin(t*1.27+i),Y+3*j,z*(3.6-.62*j),'#fffdb69a');
   }else if(D==='lantern'){
     mist(g,X,Y,z*21,'#ffe490bc','#ffa44300');dots(g,X,Y,z*2.42,'#fffae1');
   }else if(D==='confetti'){g.translate(X,Y);confetti(g,z,t,i)}
   else if(D==='binary'){
     g.globalAlpha*=.54+.4*sin(3*t+i);g.fillStyle=i%3?spec.accent:spec.secondary;
     if(i%4===0)g.fillRect(X,Y,14*z,14*z);
     else{g.font='bold 23px monospace';g.fillText(i%2?'0':'1',X,Y)}
   }else if(D==='snow'){
     dots(g,X,Y,2.85*z,'#ffffff');
     if(i%6===0)flash(g,X,Y,11*z,.67,'#aeedffbb');
   }else flash(g,X,Y,z*(13+9*sin(i+2.3*t)),.89,spec.meter+'72');
   g.restore();
 }
 g.restore();
}
const story=direct.story||'ink';
if(story==='ink'&&!direct.sequence)buildInk(art);
const construct=story==='build'&&!direct.sequence?makeConstruction({photo,mask,art,focus:spec.focus,bridge:direct.bridge||look,frame,radius:rx,paper,inkTone,accent,
 source:exportPlate(photo,detail,pw,ph),id,route:direct.route,strength:direct.strength,segmented:direct.segmented,motif:direct.motif,formation:direct.formation}):null;
const planes=story==='depth'&&!direct.sequence?depthPlanes(photo,mask,exportPlate(photo,detail,pw,ph)):null;
// On software-only devices build one small timing map for the shot, then animate
// its alpha. The actual painting and all foreground motifs stay at full resolution.
function canvasFallback(plate){
 const screen=cv(pw,ph),p=ctx(screen),layer=cv(pw,ph),l=ctx(layer);
 p.scale(sx,sy);l.scale(sx,sy);
 const mono=id==='ink'?cv(pw,ph):null;
 if(mono){
  const grey=ctx(mono);
  grey.filter='grayscale(1)';grey.drawImage(plate,0,0,pw,ph);
 }
 const w=320,h=Math.round(H*w/W),wash=cv(w,h),s=ctx(wash);
 const image=s.createImageData(w,h),pixels=image.data;
 const arrival=new Float32Array(w*h),detail=new Float32Array(w*h);
 const field=(x,y,r,a,n)=>{
  switch(id){
   case 'shutter':return r*cos(a%(.25*pi)-.125*pi);
   case 'binary':return Math.floor(x*30)/30+.17*y+.12*n;
   case 'feather':return .8*x+.28*(1-y)+.11*sin(9*x+5*y);
   case 'snow':return .6*(1-x)+.4*y+.073*cos(17*x);
   case 'spring':return .63*x+.34*y+.1*sin(9*y+5*x);
   case 'meteor':return .66*y+.36*(1-x)+.1*cos(52*y+26*x);
   case 'train':return .72*x+.26*fract((x-.1*y)*5.5);
   case 'wisteria':return y+.14*sin(42*x);
   case 'grove':return .55*x+.45*y+.12*cos(40*(x-.37*y));
   case 'rain':return .25*x+.7*y+.13*fract(sin(Math.floor((x+y*.08)*78))*379);
   case 'lantern':return .56*(1-y)+.8*abs(x-frame[0]/W)+.1*sin(x*43);
   case 'ink':return 1-.58*x-.42*y+.12*sin(15*y-6*x)+.21*n;
   case 'confetti':
   case 'ripple':return Math.hypot(x*W-ax,y*H-ay)/1320;
   case 'aurora':return .86*(1-y)+.21*sin(7*x+.65*sin(14*x));
   case 'maple':return .87*(1-x)+.15*abs(y-.55);
   case 'fireflies':return .47*x+.53*(1-y)+.1*cos(25*x+5*y);
   case 'butterfly':return .73*x+.27*(1-y)+.08*sin(17*y+5*x);
   case 'prism':return .52*r+.47*abs(y-.44)+.16*cos(Math.floor(a*3.9)*6.99);
   case 'orbit':return r*(1+.32*sin(2*a-1.08))+.1*sin(r*42);
   default:return r;
  }
 };
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
  const u=x/w,v=y/h,dx=u*W-frame[0],dy=v*H-frame[1],n=rand(i+31)-.5;
  const a=field(u,v,Math.hypot(dx,dy)/1190,Math.atan2(dy,dx),n);
  arrival[i]=3.35+2.36*clamp(a+.046*n,0,1.14);
  detail[i]=.77+.0025*Math.hypot(u*W-ax,v*H-ay)+.074*n;
 }
 const paint=(t,c)=>{
  p.fillStyle=paper;p.fillRect(0,0,W,H);
  if(t<4.48){
   l.save();l.clearRect(0,0,W,H);l.fillStyle=inkTone;l.fillRect(0,0,W,H);
   l.globalCompositeOperation='destination-in';l.drawImage(ink,0,0,W,H);l.restore();p.drawImage(layer,0,0,W,H);
  }
  l.save();l.clearRect(0,0,W,H);l.setTransform(c.z*sx,0,0,c.z*sy,c.tx*sx,c.ty*sy);l.drawImage(plate,0,0,W,H);
  if(mono&&t<5.56){l.globalAlpha=1-curve(3.51,5.56,t);l.drawImage(mono,0,0,W,H);l.globalAlpha=1}
  if(t<6.41){
   const soft=peaks?.14:.38;
   for(let i=0;i<arrival.length;i++){
    const local=curve(-.21,.27,t-detail[i])*(1-.79*curve(1.15,2.39,detail[i]));
    const progress=curve(-soft,soft,t-arrival[i]);
    pixels[i*4+3]=255*Math.max(local,progress);
   }
   s.putImageData(image,0,0);l.globalCompositeOperation='destination-in';l.drawImage(wash,0,0,W,H);
  }
  l.restore();p.drawImage(layer,0,0,W,H);return screen;
 };paint.dispose=()=>{};return paint;
}
const render=story==='ink'&&!direct.sequence?createGlass(exportPlate(photo,detail,pw,ph),mask):null;
const out=cv(pw,ph),g=ctx(out);g.scale(sx,sy);g.imageSmoothingQuality='high';
let overlay,mapClock;
function configure(lines,settings){
 direct=settings;voices=lines;spec.end=direct.end||spec.end;
 overlay=compositor(mask,W,H,{...direct,end:spec.end,penEnd:spec.speak/rate});
 mapClock=beatClock(direct.rhythm,rate,spec.speak);
}
configure(voices,direct);
function draw(time){
 const t=mapClock(time);
 let cam=camera(t),nudge;
 // The camera nudge is applied before the scenery. Captions, stickers and the
 // Codex meter stay anchored to the physical screen.
 g.save();
 if(direct.voiceCut&&story!=='cue'&&!direct.sequence){
  const fit=(x,y,z)=>({z,tx:clamp(W/2-z*x,W-W*z,0),ty:clamp(H/2-z*y,H-H*z,0)});
  const blend=(a,b,z)=>({z:a.z+(b.z-a.z)*z,tx:a.tx+(b.tx-a.tx)*z,ty:a.ty+(b.ty-a.ty)*z});
  const c=dialogueCam({tx:0,ty:0,z:1},{...direct,time},frame,direct.secondary||look,fit,blend);
  nudge=c;g.translate(c.tx,c.ty);g.scale(c.z,c.z)
 }
 if(direct.sequence)cam=direct.sequence.draw(g,time,{W,H,time,cues:direct.cues,rhythm:direct.rhythm,end:direct.end,accent,strength:direct.strength});
 else if(construct)cam=construct(g,t);
 else if(render){
  if(t<4.48)trace(t,cam);
  g.drawImage(render(t,cam),0,0,W,H);
 }else cam=renderStory(g,photo,t,cam,story,frame,spec.focus,direct.secondary||look,rx,accent,detail,{...direct,time,planes});
 g.restore();finish(g,t,nudge?{...cam,nudge}:cam,time);
}
return {out,draw,spec,W,H,configure,dispose(){render?.dispose();planes?.release();out.width=out.height=1}};
}
