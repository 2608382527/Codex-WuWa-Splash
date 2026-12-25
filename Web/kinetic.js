// 潮绘 · 一镜一事 | Directed editions. User-supplied plates remain in the local archive.
// Camera keys use the original 1920-wide painting coordinate system.
function createFilm(id,recipe,photo,art,mask,voices) {
'use strict';
const m=recipe.motion,D=recipe.direction.slice();
if(recipe.custom){
 const [x,y]=m.detail;
 D[3]=[x,y,150,130]; D[4]=[x*.65+960*.35,y*.65+530*.35]; D[5]=m.center;
 const [,a,,b,,c]=D[6]; D[6]=[m.zoom,a,2.3,b,1.44,c];
}
const {silhouette,gesture}=art;
const [style,motif,reason,[ax,ay,rx,ry],look,frame,[z0,t1,z1,t2,z2,t3],[paper,inkTone,accent]]=D;
const N=recipe.order+10,B=id==='bubble',R=id==='cal11',S=id==='cal02';
const W=1920,H=id==='fantasy'?1280:id==='letter'?1094:1080,pi=Math.PI,TAU=2*pi,
 clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)), lerp=(a,b,t)=>a+(b-a)*t,
 curve=(a,b,x)=>{const s=clamp((x-a)/(b-a));return s*s*(3-2*s)},
 ease=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*t*(t*(t*6-15)+10)},
 win=(a,b,c,d,t)=>curve(a,b,t)*(1-curve(c,d,t)),
 fract=x=>x-Math.floor(x),rand=i=>fract(43758.5453123*Math.sin((i+N*473)*12.9898)),
 smoothstep=curve;
const spec={speak:m.penEnd,end:recipe.frames/60,gap:recipe.gap,meter:recipe.accent,
 focus:[ax,ay],pivot:frame,point:[ax,ay],radius:rx,front:m.front,drift:m.drift,accent,secondary:m.colors[1],ink:inkTone,paper};
const cv=(w=W,h=H)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),
 ctx=(c,cpu=false)=>c.getContext('2d',{willReadFrequently:cpu});
const voiceLength=voices.length===2?voices[0].seconds+spec.gap+voices[1].seconds:0;
spec.end=Math.max(recipe.custom?8.04:spec.end,spec.speak+voiceLength+.91);
const darkPage=['cal03','cal10','bubble','twins','fantasy'].includes(id);
const peaks=style==='PV'||id==='camera';
const pace=peaks?.85:style==='手绘'?1:1.07;
const keys=[
 [0,ax,ay,1/z0],
 [t1,ax+(look[0]-ax)*.054,ay+(look[1]-ay)*.065,1/z1],
 [t2,look[0],look[1],1/z2],
 [t3-.53,frame[0],frame[1],.877],
 [t3+.51,960+(frame[0]-960)*.063,H/2+(frame[1]-H/2)*.064,.986],
 [Math.min(t3+2,spec.end-.32),960,H/2,1]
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
const ink=cv(),pen=ctx(ink); let strokes=[],locals=[];
const lens=cv(), lg=ctx(lens,true);
lg.translate(ax,ay);lg.filter='blur('+(id==='summer'?11:id==='bubble'?2:id==='cal07'?1:Math.min(rx,ry)*.044)+'px)';lg.fillStyle='white';if(silhouette) lg.fill(new Path2D(silhouette));
else {lg.beginPath();lg.ellipse(0,0,rx,ry,0,0,TAU);lg.fill()}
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
 pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,W,H);
 if(t>spec.speak+.64)return;
 pen.setTransform(cam.z,0,0,cam.z,cam.tx,cam.ty);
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
function buildMask(matte){
 const m=cv(),g=ctx(m,true);g.drawImage(matte,0,0,W,H);
 // Remove stand-alone starter stamps from the former depth matte.
 const erase={cal01:[939,160,105],cal03:[1264,154,104],cal04:[470,473,94],cal09:[312,263,95],cal10:[1020,120,69]};
 if(erase[id]){let [x,y,r]=erase[id];let d=g.createRadialGradient(x,y,r*.65,x,y,r*1.27);d.addColorStop(0,'#000');d.addColorStop(1,'#0000');g.fillStyle=d;g.fillRect(x-2*r,y-2*r,4*r,4*r)}
 return m;
}
function createGlass(photo,mask,extension) {
 const surface=cv(),gl=surface.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
 if(!gl)throw Error('WebGL 2 unavailable');
 const debug=gl.getExtension('WEBGL_debug_renderer_info');if(debug && typeof send==='function') send('device '+gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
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
 #define PROP ${({cal03:1,cal04:2,cal09:3,cal10:4})[id]||0}
 const vec2 S=vec2(1920.,${H.toFixed(1)});
 const vec2 focus=vec2(${spec.focus.map(x=>x.toFixed(2))});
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
    v=3.34+abs(x-.69)*2.7+.68*abs(y-.68)+.22*abs(sin(17.*x+2.*y));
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
    v=3.81+.85*(1.-y)+abs(x-.61)*1.36+.2*cos(floor((p.x-.36*p.y)/161.)*1.54)+.23*inkNoise;
 #elif NO==17
    v=3.53+1.89*y+.29*sin(.022*p.x)+.16*sin(.061*p.x)+.44*inkNoise;
 #elif NO==18
    v=3.72+1.14*(.87*y+x)+.19*cos(40.*(x-y*.37))+.92*inkNoise;
 #elif NO==19
    v=3.20+1.84*x+.72*y-.16*sin(floor(x*8.-.48*y)*2.3)+.17*inkNoise;
 #elif NO==20
    v=3.65+1.12*(1.-y)+.0011*abs(d.x)+.25*sin(x*43.)+.62*inkNoise;
 #elif NO==21
    v=3.11+1.47*(1.-x)+1.05*(1.-y)+.27*sin(15.*y-6.*x)+.95*inkNoise;
 #elif NO==22
    vec2 z=p-vec2(1015.,143.);
    v=3.52+.00168*length(z*vec2(1.,.87))+.23*inkNoise;
 #elif NO==23
    vec2 z=p-vec2(1190.,1056.);
    v=3.67+.00145*length(z*vec2(.89,1.25))+.072*cos(45.*y)+.17*inkNoise;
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
    v=3.47+.00137*length((p-vec2(1520.,441.))*vec2(.92,1.06))+.66*inkNoise+.09*sin(19.*y);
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
  #if NO==13 || NO==19 || NO==12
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
  #elif NO==16 || NO==11
   float lane=mod(t*.50,2.7)-.56;
   col+=ambient*vec3(1.,.96,.79)*(.13*hill(x+.26*y-lane,.043)+.08*hill(x+.26*y-lane+.073,.009))*shield;
  #elif NO==20 || NO==22
   light=hill(y-.58,.38)*(.51+.25*sin(1.74*t+p.x*.008)+.24*sin(3.1*t));
   col+=shield*ambient*vec3(.14,.074,.025)*light;
  #elif NO==29
   col+=vec3(.52,.25,1.)*hill(length(p-vec2(1470.,350.)),511.)*ambient*shield*(.07+.076*cos(t*1.74));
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
 vec2 pixel=vec2(gl_FragCoord.x,S.y-gl_FragCoord.y),uv=pixel/S;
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
 #if NO==19
  spread=max(spread,(t-2.12)*.72-distance((p-vec2(430.,479.))*vec2(.0013,.0028),vec2(0.)));
 #endif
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
 float dist2=length(p-look);
 float focusBody=c(-.31,.38,t-action);
 float approach=c(1.57,3.7,t);
 float actor=max(focusBody,c(endPen-.36,endPen+.18,t));
 float diffuse=1.-c(40.,260.,track);
 float lag=c(-.23,.42,t-action-.16);
 float localTone=max(pulse,max(.69*lag*diffuse,.27*focusBody));
 float finish=max(localTone,max(back,actor*subject));
 #if NO==29
 float silhouettePass=hill(length((p-vec2(1550.,387.))*vec2(.71,1.)),333.)*window(1.18,2.03,3.96,5.,t);
 finish=max(finish,.75*silhouettePass);
 #endif
 float cross=c(.79,1.75,t)*c(-.20,.11,t-action+.56);
 float almost=hill(radial-.81,.59);
 float contour=edges(p);
 // Limit the amount of background texture in intimate closeups.
 float fine=contour*(.58*cross+.36*almost*c(.74,1.36,t)+.59*pin*c(.21,1.14,t));
 float thread=sat(ink*(1.-c(2.73,4.41,t))+fine)*c(0.,.19,t);
 vec3 pigment=mix(base,writing,thread);
 #if NO==19
  pigment=mix(pigment,vec3(.11,.31,.32),thread*.29);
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
 gl.useProgram(prog);gl.viewport(0,0,W,H);
 const U=s=>gl.getUniformLocation(prog,s);
 const cameraU=U('camera'),clockU=U('clock');
 function texture(unit,name,src,mip=false){
   gl.activeTexture(gl.TEXTURE0+unit);let x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);
   let repeat=unit===4?gl.REPEAT:gl.CLAMP_TO_EDGE;
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   if(unit===4)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,src);
   else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
   if(mip)gl.generateMipmap(gl.TEXTURE_2D);
   gl.uniform1i(U(name),unit);
 }
 texture(0,'plate',photo);texture(1,'matte',mask,true);texture(2,'pad',extension,true);
 texture(4,'grain',Uint8Array.from({length:65536},(_,i)=>rand(i+22)*255));texture(3,'strokes',ink);
 return function(t,cam){
   if(t<4.56)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,ink);
   gl.uniform3f(cameraU,cam.tx,cam.ty,cam.z);gl.uniform1f(clockU,t);
   gl.drawArrays(gl.TRIANGLES,0,3);return surface;
 };
}
function rgb(hex){return 'vec3('+hex.match(/[0-9a-f]{2}/gi).map(x=>(parseInt(x,16)/255).toFixed(5)).join(',')+')'}
'use strict';
const {sin,cos,pow,abs}=Math;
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
const hill2=(d,k)=>Math.exp(-d*d/k/k);

function living(g,t) {
  g.save();
  const full=curve(4.42,5.92,t);
  // Moving dust in the paper grain, then glints illuminated by the active light source.
  for(let i=0;i<77;i++){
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
    for(let i=0;i<22;i++){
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
    const weather=curve(R?1.05:1.73,R?2.05:3.25,t)*.34+.56*full;
    if(R){
      g.lineCap='round';
      for(let i=0;i<142;i++){
        const z=.28+rand(227+i),x0=rand(533+i)*2120,y=fract(rand(2+i)+t*(.50+z*.57))*1200-100;
        let x=x0-.105*y;
        let near=i%7===0;
        if(!near&&abs(x-1159)<273&&y>110)continue;
        g.strokeStyle=full>.67?'#e7f8ff':'#80afce';
        g.lineWidth=(near?1.4:.91)*z;
        g.globalAlpha=weather*(.14+.46*z)*(near?.85:.62);
        g.beginPath();g.moveTo(x,y);g.lineTo(x-3.83*z,y+32*z);g.stroke();
      }
      for(let i=0;i<19;i++){
        let a=fract(t*(.66+.48*rand(853+i))+.38*i);
        let x=rand(703+i)*1970,y=1038+46*rand(314+i);
        g.strokeStyle='#c6ebff';g.lineWidth=1.8;g.globalAlpha=full*.56*(1-a)**2;
        g.beginPath();g.ellipse(x,y,87*a+1,9*a,.04,0,TAU);g.stroke();
      }
      g.globalAlpha=1;
    }
    for(let i=0;i<(S?53:21);i++){
      let p=rand(i+699),z=.32+.89*rand(i+431),speed=R?1:.74;
      let x=fract(rand(i+304)+t*(S?.039:-.037)*z)*2140-115+48*sin(1.8*t*z+i);
      let y=fract(rand(i+527)+t*(.079+.031*z)*speed)*1260-110+36*sin(t*1.9+p*TAU);
      let a=weather*(.55+.39*p);
      if(R&&x<645&&y<545||S&&x>1194&&y>491)a*=.18;
      if(R&&x>918&&x<1399&&y<722||S&&x>610&&x<1040&&y<586)a*=.22;
      leaf(g,x,y,z*(i%7===0?1.29:.7),p*TAU+1.89*t,z*3*t+i,a,S);
    }
    if(S){
      let d=t-4.26,j=win(-.1,.53,1.21,2.51,d);
      for(let i=0;i<24;i++){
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
function blade(g,x,y,r,a,alpha){
 g.save();g.translate(x,y);g.rotate(a);g.scale(r*.9,r*(.51+.21*cos(a)));
 const grad=g.createLinearGradient(-1,0,1,0);grad.addColorStop(0,'#528b55');grad.addColorStop(.62,'#b6d46c');grad.addColorStop(1,'#fff2b0');
 g.globalAlpha*=alpha;g.fillStyle=grad;g.fill(new Path2D('M-1 0 Q-.25 -1.27 1 0 Q-.17 1.17 -1 0'));
 g.strokeStyle='#f4ffdb';g.lineWidth=.048;g.stroke(new Path2D('M-1 0 Q-.27 .14 1 0'));g.restore();
}
function motifAction(g,t,c) {
 const fade=(a,b,d,e)=>win(a,b,d,e,t);
 const step=(a,b)=>curve(a,b,t);
 const trace=(d,u,color,w=2,dotted=false)=>{
  if(u<=0)return;
  const path=new Path2D(d);let p=document.createElementNS('http://www.w3.org/2000/svg','path');
  p.setAttribute('d',d);const len=p.getTotalLength(),l=u*len;
  g.save();g.setLineDash([l,3800]);g.strokeStyle=color;g.lineWidth=w;g.stroke(path);
  let pt=p.getPointAtLength(l);
  if(dotted){g.setLineDash([]);dots(g,pt.x,pt.y,w*2.3,'white');flash(g,pt.x,pt.y,13,.93,color)}
  g.restore();
 };
 function star(x,y,r,brightness=1,col='#fff3c2'){
   g.save();g.translate(x,y);g.rotate(.33*sin(t*1.5));flash(g,0,0,r,brightness,col);g.restore();
 }
 function wings(x,y,w,a){
   g.save();g.translate(x,y);g.rotate(a);g.scale(w,w);
   for(let i of [-1,1]){
     g.save();g.scale(i*(.69+.45*cos(19*t+i*.16)),1);
     let grad=g.createLinearGradient(0,0,23,-8);
     grad.addColorStop(0,'#b19bee');grad.addColorStop(.53,'#f7d6f8');grad.addColorStop(1,'white');
     g.fillStyle=grad;g.fill(new Path2D('M0 0 C3 -16 31 -30 24 -8 Q22 -1 11 1 C28 12 3 24 0 0'));
     g.strokeStyle='#fff8eecc';g.lineWidth=.73;g.stroke(new Path2D('M0 1Q7 -9 21 -15M0 0L11 11'));g.restore();
   }g.restore();
 }
 g.save();g.setTransform(c.z,0,0,c.z,c.tx,c.ty);g.lineCap=g.lineJoin='round';
 const a=fade(.68,1.12,2.45,3.4),u=step(.85,2.39);
 switch(id){
 case 'camera':{
   g.save();g.translate(1402,747);g.rotate(-.27);g.scale(.72,1);
   let snap=fade(1.34,1.77,1.78,2.15);
   g.globalAlpha=a*.94;
   arc(g,0,0,24,0,TAU*u,1,'#c8f8ff');
   for(let j=0;j<8;j++){
      g.rotate(pi/4);g.save();g.rotate((1-snap)*.056+u*.16);
      g.fillStyle=j%2?'#476899c0':'#b9e3ff90';
      g.beginPath();g.moveTo(22,0);g.arc(0,0,22,0,.795);
      g.lineTo(14-12*snap,4);g.lineTo(10-8*snap,-8);g.fill();g.restore();
   }
   star(-10,-11,37,snap,'#d1f9ff');g.restore();
   g.globalAlpha=fade(2.04,2.52,3.51,4.16)*.9;
   let zoom=1.27-step(2.14,3.32)*.29;
   g.translate(1054,532);g.scale(zoom,zoom);g.strokeStyle='white';g.shadowColor='#31538c';g.shadowBlur=7;g.lineWidth=3.3;
   for(const k of [1,-1])for(const h of [1,-1]){
     g.beginPath();g.moveTo(k*440,h*287);g.lineTo(k*492,h*287);g.lineTo(k*492,h*232);g.stroke();
   }break;
 }
 case 'map':{
   g.globalAlpha=fade(.76,1.27,2.84,3.57);
   let walk=step(1.02,2.50);
   trace('M1189 759 Q1192 779 1220 796 L1265 796 Q1278 795 1288 813 L1305 845 Q1337 846 1362 827 Q1385 805 1413 798',walk,'#fb9a38',3,true);
   trace('M1189 759 Q1192 779 1220 796 L1265 796 Q1278 795 1288 813 L1305 845 Q1337 846 1362 827 Q1385 805 1413 798',walk,'#fff4c3',1.15);
   for(let [x,y,delay] of [[1181,746,1.07],[1305,845,1.64],[1413,798,2.17]]){
    g.save();let p=step(delay,delay+.54);g.globalAlpha*=sin(p*pi);
    arc(g,x,y,9+p*27,0,TAU,1.7,'#fff4af');g.restore()
   } break;
 }
 case 'letter':{
   let q=step(1.1,3.92);
   g.globalAlpha=fade(.91,1.64,3.41,4.08);
   let x=1011+222*q+38*sin(9*q),y=725-486*q+11*sin(18*q);
   g.shadowBlur=9;g.shadowColor='#9a5bc1';wings(x,y,.48+.65*q,-.23+sin(7*q)*.6);
   star(935,778,14,fade(.82,1.24,1.28,1.98));break;
 }
 case 'cal01':{
   g.globalAlpha=a;
   for(let j=0;j<3;j++){
     g.save();let f=clamp((t-.97-j*.24)/1.03);
     g.globalAlpha*=sin(f*pi)*.85;
     arc(g,1326,542,13+f*56,-.61,1.33,1.4,'#79e1e6');arc(g,1281,539,18+f*53,1.87,3.64,.9,'#ffffff');
     g.restore();
   }
   star(1355,530,17,fade(1.01,1.29,1.54,2.36),'#aaffff');
   g.globalAlpha=fade(2.13,2.74,3.05,4.11);
   trace('M1701 375 C1653 294 1741 274 1741 335 C1744 405 1600 393 1635 319 Q1668 251 1736 301',step(2.16,3.18),'#fffeef',4);
   break;
 }
 case 'cal02':{
   let p=step(.81,3.54);
   leaf(g,674+266*p-21*sin(9*p),202-62*sin(5.6*p)+267*p*p,.85+.61*p,-2.94+7*p,6*p,a,1);
   star(682,211,10,fade(.88,1.16,1.24,1.71),'#ffbddf');
   for(let i=0;i<9;i++){
     let t0=clamp((t-2.91-i*.133)/1.19); if(t0===0||t0===1)continue;
     leaf(g,-180+2200*t0,118+131*i-350*t0+125*sin(i+TAU*t0),3.2+rand(18+i)*2.85,9*t0+i,.9*i+6*t0,sin(pi*t0)*.71,1);
   }break;
 }
 case 'cal03':{
   let v=clamp((t-.45)/1.5);
   g.globalAlpha=fade(.39,.69,1.54,1.99);
   g.translate(1476-387*v,41+218*v);g.rotate(-.49);
   const z=g.createLinearGradient(0,0,260,0);
   z.addColorStop(0,'white');z.addColorStop(.3,'#83f9ffce');z.addColorStop(1,'#569cff00');
   g.fillStyle=z;g.beginPath();g.moveTo(-7,0);g.lineTo(212,-5);g.lineTo(298,0);g.lineTo(185,4);g.fill();
   star(0,0,32,1,'#76e9ff');break;
 }
 case 'cal04':{
   g.globalAlpha=a;
   const f=step(.86,1.53);
   trace('M1181 749Q1193 723 1225 730Q1244 738 1244 751',f,'#fffeb9',1.86,true);
   for(let [x,y,s,d] of [[1180,690,12,1.23],[1238,687,15,1.46],[1101,488,40,2.14],[1141,549,26,2.25],[1338,762,19,1.80]]){
      star(x,y,s,fade(d-.12,d+.14,d+.19,d+.55),'#ffd748');
   }break;
 }
 case 'cal05':{
   g.globalAlpha=a;let k=step(.81,1.34);
   trace('M830 918 L862 883 L858 917 L919 956',k,'#fff4db',1.56,true);
   for(let side of [-1,1]){
      g.save();g.translate(860,912);g.rotate(.055);g.scale(1,side);
      g.globalAlpha*=.78*fade(.82,1.38,1.67,2.27);
      g.fillStyle=side>0?'#c94460':'#fa7892';
      g.beginPath();g.moveTo(-18,0);g.lineTo(53,-(21+17*cos((t-1.28)*5)));g.lineTo(23,1);g.fill();
      g.restore();
   }
   star(775,511,20,fade(2.31,2.62,2.76,3.21));break;
 }
 case 'cal06': {
    // A shifting band of afternoon light across a sleeping face.
    g.globalAlpha=.78*fade(1.16,1.80,3.08,4.21);
    const shine=step(1.22,3.97);
    g.save();g.translate(566+shine*349,403);g.rotate(-.48);
    let light=g.createLinearGradient(-60,0,54,0);
    light.addColorStop(0,'#fff0bb00');light.addColorStop(.38,'#fff3c568');light.addColorStop(.65,'#fffbdf98');light.addColorStop(1,'#ffe7c200');
    g.fillStyle=light;g.fillRect(-60,-376,114,860);g.restore();
    for(let i=0;i<16;i++){
      const x=531+rand(173+i)*430+24*t,y=444-43*t-130*rand(i+307);
      star(x,y,3+rand(31+i)*4,.6*sin(1.88*t+i)**2);
    } break;
 }
 case 'cal07': {
   g.globalAlpha=fade(.82,1.18,2.74,3.44);
   trace('M758 595 Q691 537 616 571',step(.79,1.41),'#fffef9',1.79,true);
   trace('M615 571 Q579 562 539 511 C506 468 440 510 448 476 Q458 437 364 427',step(1.24,2.45),'#c5ba7b',1.8,true);
   star(191,412,53,fade(2.18,2.37,2.46,2.95),'#72eaff');
   // A camera flash in the students' group photo through the window.
   mist(g,188,411,21+171*step(2.18,2.68),'#ffffee95','#e3fefc00');
   break;
 }
 case 'cal08':{
   for(let j=0;j<6;j++){
      let x=991+13*j,y=691-12*sin(j*.69);
      star(x,y,9,fade(.87+.08*j,1.13+.08*j,1.36+.08*j,1.6+.08*j),'#ffbb5b');
   }
   g.globalAlpha=fade(.97,1.38,2.1,3.4);
   trace('M993 717 Q999 594 1050 616 Q1065 625 1053 673',step(1.04,1.92),'#ffda90',1.92,true);
   for(let j=0;j<10;j++){
      let v=clamp((t-1.63-j*.075)/1.65);
      let x=1022+42*sin(j*7+v*4)+301*cos(j*43)*v,y=698-424*v;
      g.save();g.globalAlpha*=sin(pi*v);mist(g,x,y,17,'#ffe591','#ff6c1200');dots(g,x,y,2.4,'white');g.restore();
   }break;
 }
 case 'cal09':{
   g.globalAlpha=fade(.68,1.07,3.09,3.84);
   let drop=step(1.01,1.83);
   g.save();g.globalAlpha*=sin(pi*drop);
   dots(g,1588+7*drop,868+21*drop,1.78,'#fff');g.restore();
   star(1597,896,10,fade(1.4,1.66,1.81,2.16),'#91ddf4');
   trace('M1588 932Q1544 941 1571 829 C1592 667 1484 585 1492 485 Q1495 393 1601 327',step(1.80,3.3),'#8ae8ef',3,true);
   break;
 }
 case 'cal10':{
   g.globalAlpha=fade(1.13,1.56,3.27,4.22);
   star(973,205,9,fade(1.03,1.26,1.32,1.70));
   let p=step(1.27,2.29);let x=976+42*p,y=191-62*p;
   star(x,y,12+.42*p,1,'#fff5da');
   arc(g,1018,129,37,1.9,1.9+TAU*step(1.71,2.46),.81,'#ffe6ad');
   g.globalAlpha*=step(1.62,2.26);mist(g,1018,129,118,'#ffe8bcad','#fff4be00');
   for(let j=0;j<5;j++){
     let k=clamp((t-2.17-j*.24)/1.33);
     leaf(g,1324+171*j-k*620,69+470*k+80*sin(TAU*k+j),.87+rand(j+118)*1.05,5*k+j,5*k+3*j,sin(pi*k)*.93,0)
   }break;
 }
 case 'cal11':{
   for(let [x,y,d,r] of [[1192,142,0,8.5],[1097,140,.18,4.5],[1266,130,.61,5.5],[992,107,.86,5.1]]){
     let form=step(.44+d,1.22+d),age=Math.max(0,t-1.29-d);
     let h=y+r*1.08+age*47+age*age*153;
     if(h>1087||form<=0)continue;
     droplet(g,x-11*age,h,r*form,1+hill2(age-.03,.078)*.53,.98);
     star(x-r*.4,h-3,1.5*r,fade(.52+d,.9+d,1.31+d,1.55+d),'#a6e3ff');
   }
   for(let j=0;j<4;j++){
      let k=clamp((t-3.56-j*.18)/1.72);
      if(!k||k===1)continue;
      g.save();g.translate(1166,1056);g.scale(1,.113);
      g.globalAlpha=sin(pi*k)*.87;
      arc(g,0,0,622*k,0,TAU,9*(1-k)+1,j%2?'#c0e6f5':'#fffdf2');g.restore();
   } break;
 }
 case 'cal12':{
   g.globalAlpha=fade(.64,1.13,2.89,3.84);
   let k=step(.64,1.48);
   trace('M1229 637L1244 647L1256 642L1258 656L1269 665L1254 671L1248 679L1239 669L1225 666L1232 652Z',k,'#ffb749',1.72,true);
   star(1244,656,20,fade(.93,1.37,1.63,2.06));
   trace('M1233 664 Q1197 630 1149 680 Q1096 707 1050 623 Q970 529 1052 455 Q1122 416 1263 414',step(1.41,2.99),'#fff8ca',2.3,true);
   break;
 }
 case 'bubble':{
   g.save();g.globalAlpha=fade(.68,1.24,2.12,2.92);
   sphere(g,862,494,199,true,.76,t);
   star(755,347,36,fade(.91,1.23,1.46,1.84),'#a4edff');
   g.restore();
   let k=step(2.99,4.94);
   if(k>0&&k<1){
    g.save();g.globalAlpha=fade(2.95,3.35,3.94,4.66)*.82;
    let radius=206+1120*k*k;
    for(let j=0;j<9;j++){
       let span=.695*(1-step(3.91+j*.035,4.52));
       let a=j*TAU/9+.19*k;
       if(span>0)arc(g,862,494,radius+8*sin(3*t+j),a,a+span,2.3+5*k,j%2?'#ffc9ee':'#baf6ff');
    }g.restore();
    for(let i=0;i<32;i++){
      let a=TAU*i/32+.05*sin(t+i),r=196+(740+rand(55+i)*650)*k*k;
      sphere(g,862+cos(a)*r,494+sin(a)*r-65*k,4+rand(i+15)*19,i%4===0,fade(3.41,3.94,4.14,4.84)*.84,t)
    }
   }break;
 }
 case 'dawn':{
   let k=step(.77,3.51);
   g.globalAlpha=fade(.71,1.16,3.17,3.84);
   star(480,887,12,fade(.88,1.19,1.42,1.86),'#e8ffe5');
   let x=682+70*sin(k*4.8)-51*k,y=827-495*k;
   sphere(g,x,y,23+k*17,true,.85,t);
   star(602,328,31,fade(2.79,3.32,3.39,3.77),'#91dbff');
   break;
 }
 case 'summer':{
   g.globalAlpha=fade(.91,1.47,3.12,3.79);
   trace('M211 642Q205 559 184 521Q168 539 131 513',step(.88,1.37),'#fefecc',1.45);
   for(let i=0;i<9;i++){
     let u=clamp((t-1.18-i*.077)/2.07);
     if(u<=0||u>=1)continue;
     g.save();g.translate(190+u*870,524+13*i-214*u+61*sin(u*7+i));g.rotate(9*u+i);
     g.globalAlpha*=sin(pi*u);g.fillStyle='#fffbee';g.scale(.41+.36*cos(16*u+i),.64);g.fill(bloom);g.restore();
   }
   break;
 }
 case 'twins':{
   let p=step(1.19,2.8);
   g.globalAlpha=fade(.84,1.22,2.91,3.53);
   trace('M1061 317L1084 302L1101 292L1114 260L1140 244 L1197 184',step(.94,1.55),'#fc95ae',2.9,true);
   trace('M1061 317L1033 324L1014 299L978 282L950 316L935 317L901 359',step(.94,1.55),'#8de6ff',2.6,true);
   trace('M1063 302 L1160 365 L1260 337 L1349 281',p,'#ffd1dd',2.04,true);
   trace('M1063 302 L1131 456 L1310 561 L1415 488',p,'#9bbaff',2.04,true);
   break;
 }
 case 'fantasy':{
   let e=step(1.16,2.98);
   g.globalAlpha=fade(.86,1.44,2.67,3.55);
   for(let i=0;i<8;i++){
      let q=i*.41-3.14;
      let k=clamp((t-1.12-i*.065)/1.84);
      g.save();g.translate(1327+214*k+(k*50+27)*cos(q),545-213*k+95*k*sin(q));
      g.rotate(q-1.42+.19*k);g.scale(1.02+1.99*k,1.24+k*3.37);
      g.globalAlpha*=sin(k*pi)*.42;g.fillStyle='#130d32';g.fill(bloom);g.restore();
   }
   trace('M1319 547Q1301 491 1245 455Q1160 430 1129 358Q1080 318 966 385',e,'#e5d4fe',1.22,true);
   break;
 }
 }
 g.restore();
 if(id==='camera'){
   g.save();g.globalAlpha=.33*fade(3.25,3.43,3.47,3.84);g.fillStyle='white';g.fillRect(0,0,W,H);g.restore();
 }
}
function titles(g,t,voices){
 if(t<spec.speak-.43)return;
 const right=recipe.side==='right',w=452,x=right?W-94-w:94,y=H-68;
 const silent=voices.length!==2;
 if(silent) voices=[{by:'',text:'',seconds:0},{by:'',text:'',seconds:0}];
 const late=spec.speak+voices[0].seconds+spec.gap;
 const v=t<late-.085?voices[0]:voices[1],at=v===voices[0]?spec.speak:late;
 const show=curve(spec.speak-.42,spec.speak+.06,t);
 const opacity=win(at-.061,at+.11,at+v.seconds-.011,at+v.seconds+.159,t);
 const pr=clamp(t/(spec.end-.32));
 const tone=recipe.accent;
 g.save();
 g.globalAlpha=show;g.translate(right?W-104:104,H-59);
 g.scale(1,.61);mist(g,0,-32,861,'#080c20ec','#11162c00');
 g.scale(1,1/.61);g.translate(right?-w+10:-10,-9);
 const text=v.text;
 const lines=[];
 const family='"Microsoft YaHei UI","Microsoft YaHei",sans-serif';
 const font='500 33px '+family;
 g.font=font;
 if(g.measureText(text).width<=w+15)lines.push(text);
 else{
   let n=Math.min(Math.round(text.length*.54),13);
   for(let l=Math.min(13,text.length-2);l>=Math.max(3,text.length-14);l--)if(/[,，。？、…！]/.test(text[l-1])){n=l;break}
   if(/[,，。？、…！]/.test(text[n]))n++;lines.push(text.slice(0,n),text.slice(n));
 }
 g.lineCap=g.lineJoin='round';
 g.shadowColor='#010619dc';g.shadowBlur=5;g.shadowOffsetY=1;
 g.fillStyle=g.strokeStyle='#fff';g.lineWidth=2.65;
 g.save();g.translate(0,-51);g.scale(1.13,1.13);g.stroke(logo);g.restore();
 g.font='600 38px "Segoe UI",Arial';g.fillText('Codex',52,-20);
 g.font='500 23px Consolas,monospace';g.textAlign='right';g.fillText(Math.floor(pr*100)+'%',w,-20);
 g.textAlign='left';g.shadowBlur=0;g.shadowOffsetY=0;g.lineWidth=4.1;
 g.strokeStyle='#ffffff62';g.beginPath();g.moveTo(1,0);g.lineTo(w,0);g.stroke();
 let bright=g.createLinearGradient(0,0,w,0);bright.addColorStop(0,tone);bright.addColorStop(1,'white');
 g.strokeStyle=bright;g.beginPath();g.moveTo(1,0);g.lineTo(w*pr,0);g.stroke();flash(g,w*pr,0,10,.78,tone);
 if(!silent&&opacity>0){
    g.globalAlpha=show*opacity;g.translate(0,4*(1-opacity));
    g.shadowColor='#080b18ec';g.shadowBlur=6;g.shadowOffsetY=1;
    const yy=-93-(lines.length-1)*44;
    g.font='600 24px '+family;g.fillStyle=tone;g.fillText(v.by,0,yy-51);
    let len=g.measureText(v.by).width;
    g.fillStyle=tone+'c0';g.fillRect(len+16,yy-61,41,1.5);
    g.fillStyle='#fff';g.strokeStyle='#0d112560';g.lineWidth=1.8;g.font=font;
    lines.forEach((s,i)=>{g.strokeText(s,0,yy+44*i,w+16);g.fillText(s,0,yy+44*i,w+16)});
 }
 g.restore();
}
function finish(g,t,c,voices){
 if(R||S||B)living(g,t);else scenery(g,t,c);
 motifAction(g,t,c);
 titles(g,t,voices);
}
function scenery(g,t,c){
 const [x,y]=spec.focus,D=spec.drift;
 const kind=spec.front, open=win(.51,1.23,2.37,3.23,t);
 g.save();
 let full=curve(3.31,5.37,t),live=curve(1.2,2.7,t)*.10+full*.73;
 if(!live){g.restore();return}
 const count=D==='snow'?76:D==='butterfly'?8:D==='binary'?14:D==='prism'?17:D==='meteor'?8:40;
 const edge=1-curve(5.83,6.65,t);
 for(let i=0;i<count;i++){
   let a=rand(i+75),b=rand(i+120),d=rand(i+256),z=.28+1.11*d;
   let X=W*fract(a+.01*z*t)+32*sin(i+t*1.1),Y=H*fract(b+t*.065*z);
   let opacity=live*win(0,77,H-72,H,Y)*(.4+.53*b);
   if(recipe.month){
      let grid=recipe.side==='left'?X>1160:X<724;
      if(['cal06','cal10','cal11'].includes(id)?grid&&Y<570:grid&&Y>510) opacity*=.14;
   }
   if(abs(X-spec.pivot[0])<292&&Y>151&&Y<558)opacity*=.28;
   g.save();g.globalAlpha=opacity;
   if(D==='wisteria'||D==='maple'||D==='leaves'){
     if(D==='wisteria'){
       g.translate(X,Y);g.rotate(t*z+7*a);g.scale(.34+.52*z,.79*z);g.fillStyle=i%2?'#dcb6ff':'#ac94e2';g.fill(bloom);
     } else if(D==='leaves') blade(g,X,Y,13*z,i+t*z,.68); else leaf(g,X,Y,.62*z,i+t*z,2*t+i,1,false);
   } else if(D==='meteor'){
     const u=fract(b+t*(.27+.19*z));
     X=560+1180*a-862*u;Y=435*u-45;
     g.globalAlpha=live*win(0,.14,.7,.97,u)*.8;
     g.translate(X,Y);g.rotate(-.48);let trail=g.createLinearGradient(0,0,187,0);
     trail.addColorStop(0,'#e6fdff');trail.addColorStop(1,'#81bbff00');g.fillStyle=trail;g.fillRect(0,0,187,z*2);
     flash(g,1,1,13*z,.98,'#a0edff');
   } else if(D==='shutter'||D==='prism'){
     Y=H*fract(b-t*.043*z);sphere(g,X,Y,(5+z*z*(D==='prism'?19:9)),i%4===0,.68,t);
   } else if(D==='butterfly'){
     let act=1+sin(t*11+i)*.67;
     g.translate(170+1304*a+64*cos(t+i),H*fract(.96*b-t*.049)+25*sin(t*2+i));
     g.rotate(-.5+.24*sin(t*3+i));g.scale(act*z*.73,z*.81);
     for(let side of [-1,1]){g.save();g.scale(side,1);g.fillStyle=i%3?'#ffdcf4':'#fbffff';g.fill(new Path2D('M0 0 C-34 -51 -28 -7 -13 1 C-27 11 -8 21 -2 6Z'));g.restore()}
   } else if(D==='lantern'||D==='train'||D==='pollen'){
     Y=H*fract(b-.049*z*t);g.translate(X,Y);
     mist(g,0,0,z*(D==='lantern'?21:13),'#ffe490bc','#ffa44300');
     dots(g,0,0,z*2.42,'#fffae1');
   } else if(D==='tickets'||D==='confetti'){
     g.translate(X,Y);g.rotate(t*d*3+i);g.scale(cos(4*d*t+i),1);g.fillStyle=['#ffb479','#fbffc9','#92dfec','#ffd8db'][i%4];g.fillRect(-4*z,-9*z,8*z,18*z);
   } else if(D==='snow'){
     dots(g,X,Y,2.85*z,'#ffffff');
     if(i%6===0)flash(g,X,Y,11*z,.67,'#aeedffbb');
   } else flash(g,X,Y,z*(9+8*sin(i+3*t)),.89,spec.meter+'72');
   g.restore();
 }
 if(D==='binary'||D==='stars'||D==='train'||D==='prism'){
    g.globalAlpha=full*.34;
    mist(g,1140+600*cos(t*.78),180+119*sin(t*.8),595,spec.accent+'74',spec.secondary+'00');
 }
 if(D==='shutter'&&t>4.6&&t<5.8){
    g.globalAlpha=.065*win(4.66,4.88,4.90,5.48,t);g.fillStyle='white';g.fillRect(0,0,W,H);
 }
 if(id==='letter'&&t>5.62){g.globalAlpha=curve(5.62,6.52,t);g.fillStyle='white';g.shadowBlur=5;g.shadowColor='#29283e';g.font='500 23px "Microsoft YaHei UI"';g.textAlign='right';g.fillText(recipe.credit,W-70,H-42)}
 g.restore();
}
buildInk(art);
const render=createGlass(photo,buildMask(mask),lens);
const out=cv(),g=ctx(out);g.imageSmoothingQuality='high';
function draw(t){
 const cam=camera(t);
 if(t<4.48)trace(t,cam);
 g.drawImage(render(t,cam),0,0);finish(g,t,cam,voices);
}
return {out,draw,spec,W,H};
}
async function readPlate(id,url) {
 const img=new Image();img.src=url;await img.decode();
 if(id==='letter'&&img.naturalWidth===8000&&img.naturalHeight===5347){
   return createImageBitmap(img,0,0,8000,4560,{resizeWidth:3840,resizeHeight:2189,resizeQuality:'high'});
 }
 return img;
}
