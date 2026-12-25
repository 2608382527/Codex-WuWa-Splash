// Chao Hui 1.1 | All positions in the drawing plane are expressed in a 1920-wide reference frame.
// An ink atlas carries the subject in red. It never needs to leave the local machine.
function createFilm(id,recipe,photo,art,mask,voices){
'use strict';
const N=({bubble:0,cal11:1,cal02:2})[id]??(10+[...id].reduce((v,c)=>v+c.charCodeAt(0),0)),
 W=1920,H=recipe.custom?1080:Math.round((id==='fantasy'?1280:id==='letter'?1094:1080)/2)*2,
 B=N===0,R=N===1,S=N===2,pi=Math.PI,TAU=2*pi,
 clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)), lerp=(a,b,t)=>a+(b-a)*t,
 curve=(a,b,x)=>{const s=clamp((x-a)/(b-a));return s*s*(3-2*s)},
 ease=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*t*(t*(t*6-15)+10)},
 win=(a,b,c,d,t)=>curve(a,b,t)*(1-curve(c,d,t)),
 fract=x=>x-Math.floor(x),rand=i=>fract(43758.5453123*Math.sin((i+N*473)*12.9898)),
 smoothstep=curve;

const m=recipe.motion;
const spec={title:recipe.title,focus:m.detail,point:B?[862,495]:R?[1142,113]:S?[678,245]:m.detail,pivot:m.center,
 zoom:m.zoom,close:B?[863,407]:R?[1140,206]:S?[683,239]:m.detail,
 ink:'#3c3649',paper:'#fbf6f2',accent:m.colors[0],secondary:m.colors[1],meter:recipe.accent,
 speak:m.penEnd,gap:recipe.gap||.30,front:m.front,drift:m.drift,radius:m.radius};
const hold=voices.length===2?voices[0].seconds+spec.gap+voices[1].seconds:3.65;
spec.end=Math.max(8.04,spec.speak+hold+.91);
const cv=(w=W,h=H)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),
 ctx=(c,cpu=false)=>c.getContext('2d',{willReadFrequently:cpu});
function camera(t){
 const un= ease(1.62,3.83,t),open=curve(-.5,1.85,t), k=(1-un),j=curve(3.78,4.38,t)-curve(4.38,5.35,t);
 const z=1+((spec.zoom-1)+.25*(1-open))*k+.035*j+.008*curve(6,10,t);
 let x=lerp(960,spec.close[0],k)+15*k*(1-open)+6*j,y=lerp(H/2,spec.close[1],k)+(B?80:S?18:0)*open*k;
 if(!B&&!R&&!S){x=clamp(x,960/z,1920-960/z);y=clamp(y,H/(2*z),H-H/(2*z));}
 if(R)y=Math.max(540/z,540/z+1*k);
 return {z,x,y,tx:960-z*x,ty:H/2-z*y}
}
const ink=cv(), pen=ctx(ink);let strokes=[],locals=[];
function buildInk(art) {
 const leads=art.first.filter(p=>p.length>1).map((p,i)=>["M"+p.map(pt=>pt.join(",")).join(" L"),i<2?2.7:1.8]);
 locals=leads.map(([d,w],i)=>{
    const el=document.createElementNS("http://www.w3.org/2000/svg","path");el.setAttribute("d",d);
    const length=el.getTotalLength();
    return {path:new Path2D(d),w,start:i*.098-.025,end:i*.098+.17+Math.min(.21,length/2000),length}
 });
 const scale=W/art.w;
 strokes=art.lines.map(([strength,rad,len,points],i)=>{
    const p=new Path2D(),x=points[0]*scale,y=points[1]*scale;
    p.moveTo(x,y);
    for(let j=2;j+3<points.length;j+=2) p.quadraticCurveTo(points[j]*scale,points[j+1]*scale,(points[j]+points[j+2])*.5*scale,(points[j+1]+points[j+3])*.5*scale);
    p.lineTo(points[points.length-2]*scale,points[points.length-1]*scale);
    let r=Math.hypot(x-spec.point[0],y-spec.point[1]);
    let local=r<spec.radius*1.20;
    let start=local?.37+.84*rand(i+1):1.63+1.65*clamp((r-60)/1100)+.24*(rand(i+10)-.5);
    let end=Math.min(spec.speak-.035,start+.18+Math.min(.21,len*.0012));
    return {path:p,w:Math.min(2.6,.68+1.42*strength+Math.min(len/140,.6)),start,end,length:len*scale+2}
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
     pen.globalAlpha=close?.99:.87;pen.lineWidth=p.w*(close?1.28:1.04)/(cam.z**(close?.31:.37));pen.stroke(p.path)
   }
 }
}
function buildMask(img,matte) {
 let m=cv(),g=ctx(m,true);g.drawImage(matte,0,0,W,H);let rgb=g.getImageData(0,0,W,H);let d=rgb.data;
 for(let i=0;i<d.length;i+=4){
    let a=d[i]/255,x=(i>>2)%W,y=Math.floor((i>>2)/W);
    a=curve(B?.125:.24,B?.83:.78,a);
    // A seed outside the subject belongs to the paint pass, not the hovering portrait.
    if(id==='cal03'&&x>1140&&x<1382&&y<240)a=0;
    if(id==='cal04'&&(x<645||x>1541&&x<1634))a=0;
    if(id==='cal09'&&x<571&&y<510)a=0;
    if(id==='cal10'&&x>979&&x<1057&&y<148)a=0;
    d[i]=Math.round(255*a);
    d[i+1]=d[i+2]=0;d[i+3]=255;
 }
 g.putImageData(rgb,0,0);g.fillStyle='#ff0000';
 // Soft signed-distance profile, and a border extension for surfaces exposed as the subject lifts.
 let w=960,h=H/2,size=w*h,tmp=cv(w,h),tg=ctx(tmp,true);
 tg.drawImage(m,0,0,w,h);let a=tg.getImageData(0,0,w,h).data;
 tg.drawImage(img,0,0,w,h);let photo=tg.getImageData(0,0,w,h);
 let owner=new Int32Array(size),dist=new Float32Array(size),inner=new Uint8Array(size);
 function set(i,j,v){if(dist[i]>dist[j]+v){dist[i]=dist[j]+v;owner[i]=owner[j]}}
 for(let i=0;i<size;i++){inner[i]=a[i*4]>67;dist[i]=inner[i]?10000:0;owner[i]=i}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=y*w+x;if(!inner[i])continue;if(x)set(i,i-1,1);if(y){set(i,i-w,1);if(x)set(i,i-w-1,1.41);if(x<w-1)set(i,i-w+1,1.41)}}
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){let i=y*w+x;if(!inner[i])continue;if(x<w-1)set(i,i+1,1);if(y<h-1){set(i,i+w,1);if(x)set(i,i+w-1,1.41);if(x<w-1)set(i,i+w+1,1.41)}}
 let ext=tg.createImageData(w,h),e=ext.data;
 for(let i=0;i<size;i++){
   let j=owner[i],x=i%w,y=(i/w)|0;
   let ox=j%w,oy=(j/w)|0;
   let k=clamp(Math.round(oy+(oy-y)*4/(dist[i]+.1)),0,h-1)*w+clamp(Math.round(ox+(ox-x)*4/(dist[i]+.1)),0,w-1);
   if(inner[k])k=j;
   for(let c=0;c<3;c++)e[i*4+c]=photo.data[k*4+c];e[i*4+3]=255;
 }
 tg.putImageData(ext,0,0);
 let r=g.getImageData(0,0,W,H),b=r.data;
 for(let i=0;i<W*H;i++){let j=((i%W)>>1)+w*Math.floor(i/(W*2));b[i*4+1]=Math.min(255,dist[j]*3.3);b[i*4+2]=inner[j]*255}
 g.putImageData(r,0,0);
 return [m,tmp];
}
// One wave equation per composition. Return a signed distance in design pixels.
function envelope(style){
 return ({
   iris:'r*(.87+.105*cos(8.*a+3.*u))+40.*sin(8.*a-u*5.)',
   fold:'abs(d.x+.23*d.y)*.80+abs(d.y)*.72+39.*abs(sin(.014*d.x+u))',
   butterfly:'r*(.85+.17*cos(4.*a+.36)+.06*sin(8.*a+u))-.11*abs(d.x)+56.*sin(d.y*.015-3.*u)',
   frost:'abs(d.y+.26*d.x)*.91+.43*abs(d.x)+51.*cos(d.x*.024+1.3*u)+74.*cloud',
   meteor:'.33*abs(d.x)+.87*abs(d.y+.44*d.x)+86.*sin(d.y*.032+d.x*.014)+37.*cos(.063*d.y+.027*d.x)',
   glass:'r*.80+46.*sin(floor((p.x+.43*p.y)/114.)*2.21)+58.*cos(floor((p.y-.24*p.x)/168.)*.95)',
   wisteria:'.92*(p.y-70.)+.24*abs(d.x)+96.*sin(p.x*.019)+57.*cos(.072*p.x)+88.*cloud',
   canopy:'.69*r+.32*d.y+72.*sin(.019*d.x+.021*d.y+1.8*u)+147.*cloud',
   slats:'abs(d.x+.46*d.y)*.85+abs(d.y)*.24+48.*sin(floor((d.x+.46*d.y)/128.)*1.8)',
   lantern:'.74*(S.y-p.y)+.54*abs(d.x)+83.*sin(.027*d.x+u)+127.*cloud',
   crystal:'r*(.85+.17*abs(cos(3.*a))+.08*abs(sin(9.*a)))+46.*cloud',
   moon:'length((p-vec2(1020.,174.))*vec2(1.,.89))+.022*d.x+10.*sin(a*8.+u*9.)',
   window:'max(abs(d.x+.12*d.y)*1.08,abs(d.y-.1*d.x)*1.43)+22.*cos(.023*d.x)',
   prism:'r*(.85+.13*cos(6.*a+u)) + 64.*sin(floor(a*5.09)*2.+u*2.)',
   breeze:'.55*(p.x-60.)+abs(d.y)*.29+84.*cos(d.y*.014-u*3.)+87.*cloud',
   twilight:'min(length(d-vec2(260.,-20.)),length(d+vec2(342.,-95.)))*1.22+65.*sin(a*4.+r*.021-u*3.)',
   nebula:'r*(.83+.16*sin(3.*a+.007*r-3.*u)) +102.*cloud'
 })[style]||'r';
}
'use strict';
function createGlass(photo,mask,extension) {
 const surface=cv(),gl=surface.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
 if(!gl)throw Error('WebGL 2 unavailable');
 const debug=gl.getExtension('WEBGL_debug_renderer_info');if(debug) send('device '+gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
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
 vec3 paper(vec2 p,vec2 uv){
    float gt=n(p*1.04),grain2=n(p*.286);
    float cloud=.72*n(p*.0024)+.19*n(p*.024)+.09*grain2;
    vec2 l=uv-.5;
    vec3 base=mix(page,vec3(1.),.63-.55*dot(l,l));
    base+=.022*(gt-.5)+.014*(grain2-.5);
    base-=dot(l,l)*.064;
    base=mix(base,mix(tint,aqua,c(-.65,.83,l.x+l.y)),(.048+.22*dot(l,l))*cloud);
    return base;
 }
 vec2 project(vec2 p, float t) {
    // Perspective push. Two portraits have independently damped arrival and trailing hair.
    float onset=endPen-.24;
    float s=c(onset,onset+.60,t);
    float alive=c(4.28,5.58,t);
    vec2 d=p-pivot;
    float late=0.,layer=1.,soft=0.;
    vec2 root=pivot;
    #if NO==0
      soft=(1.-c(280.,549.,p.y))*(1.-c(709.,764.,p.x)) + c(550.,746.,p.y)*(1.-c(611.,827.,p.x));
      late=.103*soft;
      layer=1.08-.50*c(1080.,1540.,p.x);
      vec2 heart=vec2(564.,479.);
    #elif NO==1
      float girl=c(402.,595.,p.y)*c(1030.,1154.,p.x);
      root=mix(vec2(1043.,608.),vec2(1264.,789.),girl);
      late=.103*(1.-girl);
      layer=mix(.75,1.17,girl);
      soft=c(1295.,1509.,p.x)*c(540.,788.,p.y);
      vec2 heart=mix(vec2(1030.,320.),vec2(1240.,719.),girl);
    #elif NO==2
      float left=1.-c(816.,903.,p.x);
      root=mix(vec2(965.,598.),vec2(748.,603.),left);
      late=.124*(1.-left);
      layer=mix(.86,1.11,left);
      soft=(1.-c(656.,753.,p.x))*c(486.,652.,p.y);
      vec2 heart=mix(vec2(956.,457.),vec2(759.,457.),left);
    #else
      float side=c(-.34,.26,d.x/660.);
      soft=c(168.,442.,abs(d.x))*c(-120.,279.,d.y);
      late=.056*side+.078*soft;
      layer=1.03-.15*side;
      vec2 heart=pivot-vec2(28.,107.);
    #endif
    float now=t-late;
    float hit=window(onset,onset+.63,onset+.64,onset+1.43,now);
    float spring=window(onset+1.37,onset+1.66,onset+1.67,onset+2.,now);
    float lift=hit-.059*spring;
    float depth=layer*lift;
    float u=now-4.;
    float breathe=sin(3.02*u-.26);
    float height=M(p).g;
    vec2 v=p-root;
    // foreshortening of the paper plane, plus parallax of the raised surface
    float z=1.+depth*(.145-.068*v.y/795.+.042*v.x/970.) + .012*s+.0019*alive;
    vec2 pan=vec2(${B?'-23.':R?'19.':'-15.'},${R?'-35.':'-23.'})*depth;
    pan+=vec2(2.4*sin(u*1.57),2.05*cos(2.46*u))*alive;
    float roll=${B?'-0.025':R?'0.018':'-0.022'}*depth+.0019*sin(1.81*u)*alive;
    mat2 turn=mat2(cos(roll),sin(roll),-sin(roll),cos(roll));
    vec2 q=root+turn*(v-pan)/z;
    float chest=hill(length((p-heart)*vec2(1.,.83)),204.);
    q-=vec2(.8,-2.63)*chest*breathe*alive;
    q-=soft*vec2(4.8*cos(.6+u*2.23+.004*p.y),3.35*sin(1.91*u+.012*p.x))*alive;
    q+=vec2(.92,1.1)*height*chest*depth;
    #if NO==2
      float greet=hill(length((p-vec2(676.,229.))*vec2(1.5,1.)),87.);
      q.x-=greet*(2.96*sin((t-1.18)*8.3)*window(1.2,1.48,2.09,2.6,t)+1.1*alive*sin(3.54*u));
    #endif
    return q;
 }
 vec3 behind(vec2 p) {
    vec3 under=P(p);
    float hole=c(.009,.46,M(p).r);
    return mix(under,textureLod(pad,p/S,2.1).rgb,hole);
 }
 vec3 tide(vec3 ground,vec2 p,float t) {
    // A pair of travelling surface waves. An angular swell develops into
    // an irregular lip, caustics and trailing strands in screen space.
    float dt=t-4.55;
    vec2 d=(p-pivot)*vec2(1.,1.21);
    vec2 dir=normalize(d+vec2(.02));
    float angle=atan(d.y,d.x);
    float r=length(d);
    float R=-12.+1400.*(1.-pow(1.-sat(dt/2.25),1.31));
    float a=fbm(dir*3.55+vec2(.62*t,2.4)+p*.0017);
    float b=fbm((p-dir*R*.70)/50.+dir*11.3+2.8*a);
    float m=fbm((p+dir*(a*55.-R*.47))/13.+b*3.);
    float k=c(0.,180.,R);
    float wave=r-R+k*((a-.5)*251.+(b-.5)*87.+(m-.5)*16.
              +36.*sin(5.*angle+dt*3.)+17.*sin(11.*angle+dt*1.85));
    float zone=hill(wave+6.,155.)*k;
    float ridge=hill(wave,31.)*k;
    float face=c(-12.,30.,-wave);
    float spin=sin(.091*wave+4.*a+1.3*m);
    vec2 flow=dir*(20.*spin+16.)+vec2(-dir.y,dir.x)*(m-.5)*55.;
    vec2 samplePt=p+flow*zone;
    vec3 bg=behind(samplePt);
    float glimmer=hill(wave+91.,62.)*k;
    vec3 water=mix(aqua,tint,c(.21,.80,.68*a+.32*(.5+.5*sin(3.6*angle+dt*1.5))));
    water=mix(water,aqua,.18+.12*spin);
    vec3 color=mix(ground,bg,c(-108.,137.,-wave)*.97+.03*c(-2.,2.,-wave));
    color=mix(color,water,sat(.34*zone+.40*ridge+.13*glimmer));
    float wake=wave+32.+61.*b+13.*sin(17.*angle+dt*7.)+36.*(m-.52);
    float thread=hill(wake,2.7)+.63*hill(wake+24.*a+12.,1.5);
    float crest=hill(wave,4.+3.1*b)+.73*hill(wave-18.-48.*(m-.27),1.82);
    float foam=c(.52,.8,m*.85+.15*n(p*.51))*hill(wave,47.)*2.;
    color+=k*(.37*thread+.49*crest+.34*foam)*mix(vec3(1.),water,.29);
    color+=.074*water*zone+.105*ridge;
    color=mix(color,behind(p),c(6.55,7.09,t));
    return color;
 }
 vec3 unfurl(vec3 base,vec2 p,float t) {
    float u=sat((t-4.52)/2.18);
    vec2 d=(p-pivot)*vec2(1.,1.16);
    float r=length(d);
    float a=atan(d.y,d.x+.001);
    float cloud=fbm((p+vec2(32.*t,-28.*t))*.007)-.5;
    float fine=fbm(.031*p+cloud)-.5;
    float shape=${envelope(spec.front)};
    float front=shape+40.*cloud+23.*fine-mix(-235.,1495.,(1.-pow(1.-u,1.39)));
    float folded=sin(.040*front+6.*cloud);
    float line=hill(front+13.,5.7)*.31+hill(front+66.+35.*fine,1.9)*.46;
    float lip=hill(front,54.);
    float reveal=c(-134.,88.,-front);
    vec2 e=normalize(vec2(.1)+d);
    vec3 col=behind(p+e*(9.*folded+5.)*lip);
    vec3 pigment=mix(tint,aqua,.5+.45*sin(.011*shape+a*3.+4.*u+4.*cloud));
    vec3 outColor=mix(base,col,reveal);
    outColor=mix(outColor,pigment,lip*.37+hill(front-48.,90.)*.106);
    outColor+=mix(pigment,vec3(1.),.6)*(line+.12*lip+.11*hill(front+57.,42.));
    return mix(base,mix(outColor,behind(p),c(.88,1.,u)),c(.01,.19,u));
 }
 void main(){
    float t=clock;
    vec2 uv=vec2(gl_FragCoord.x,S.y-gl_FragCoord.y)/S;
    vec2 pixel=uv*S;
    vec2 p=(pixel-camera.xy)/camera.z;
    vec2 q=project(p,t);
    vec4 mask=M(q);
    float a=mask.r;
    #if NO>2
       float itemRadius=${spec.radius.toFixed(1)};
       float localReveal=(1.-c(itemRadius*.54,itemRadius*1.12,distance(point,p)))*window(1.01,1.21,3.03,3.89,t);
       a=max(a,localReveal);
    #endif
    float pen=t<4.46?texture(strokes,uv).a:0.;
    vec3 paperCol=paper(pixel,uv);
    vec3 dark=penColor;
    vec3 ground=paperCol;
    if(t<6.87) {
      float e=edges(p);
      float rad=distance(p,point);
      float dry=fbm(p*.021)*.77+.23*n(p*.125);
      float weave=rad+(dry-.5)*124.;
      float wind=window(1.92,2.95,4.98,6.54,t)*c(weave-160.,weave+90.,(t-1.62)*554.);
      float localRadius=${(B?230:R?240:S?66:spec.radius).toFixed(2)};
      float cut=(1.-c(localRadius*.64,localRadius+12.,rad))*c(.87,1.63,t)*M(p).r;
      float density=sat(.84*pen+e*(.29*wind+.59*cut));
      float match=window(.0,.32,3.48,4.30,t);
      ground=mix(paperCol,mix(dark,tint,.14),density*match);
      ground=mix(ground,mix(P(p),paperCol,.68),wind*.45*(.42+.74*dry));
      ground=mix(ground,paperCol,.61*c(endPen-.34,endPen+.35,t)*M(p).r);
      float arc=(t-1.10)*${B?290:R?304:104}.;
      float warm=hill(weave-arc,42.)*window(1.,1.38,1.95,2.37,t);
      ground=mix(ground,tint,warm*.19);
      ground=mix(ground,aqua,.05*wind);
    }
    // Echo isolated props into the background until the weather takes over.
    if(t>2.06&&t<6.88){
      float keep=window(2.06,2.86,5.52,6.88,t);
      vec2 delta=p-point;
      float lineKeep=0.;
      #if PROP==1
        lineKeep=hill(delta.x,198.)*hill(delta.y+.44*delta.x,29.);
      #elif PROP==2
        lineKeep=hill(length((delta-vec2(0.,-4.))*vec2(.69,1.)),108.);
      #elif PROP==3
        lineKeep=hill(length((delta-vec2(-10.,27.))*vec2(.83,1.)),124.);
      #elif PROP==4
        lineKeep=1.-c(31.,51.,length(delta));
      #endif
      ground=mix(ground,P(p),keep*lineKeep);
    }
    if(t>4.55) {
      ground=t>7.09?behind(p):${B||R||S?"tide":"unfurl"}(ground,p,t);
      if(NO<3 && t<7.08){vec4 spray=texture(strokes,uv);ground=mix(ground,spray.rgb,spray.a);}
    }
    float d=distance(q,point);
    float line=0.;float show=1.;float wash=0.;
    if(t<4.14){
       float variation=fbm(q*.016)*.77+.23*n(q*.153)-.5;
       #if NO==0
         float detail=length((q-vec2(862.,496.))*vec2(1.,1.09));
         float front=distance(q,focus)+(variation*90.);
         float small=(1.-c(198.,219.,detail))*c(front-42.,front+46.,(t-1.09)*535.);
       #elif NO==1
         float detail=max(abs(q.x-1144.)*.77,(q.y-8.)*.85);
         float front=distance(q,focus)+variation*50.;
         float small=(1.-c(178.,229.,detail))*c(front-27.,front+37.,(t-1.08)*331.);
       #elif NO==2
         float detail=length((q-vec2(678.,248.))*vec2(1.22,.74));
         float front=distance(q,focus)+variation*21.;
         float small=(1.-c(43.,71.,detail))*c(front-18.,front+18.,(t-1.10)*142.);
       #else
         float roc=${spec.radius.toFixed(1)};
         float detail=length(q-point);
         float front=detail+34.*variation;
         float small=(1.-c(roc*.7,roc*1.16,detail))*c(front-22.,front+31.,(t-1.04)*roc*1.8);
       #endif
       float f=(t-2.1)*${B?585:R||S?620:740}.-d-variation*122.;
       float expand=c(-69.,39.,f)*c(2.,2.24,t);
       show=max(small,expand);
       show=max(show,c(endPen-.22,endPen+.02,t));
       line=(.68*edges(q)+.85*pen)*c(-28.,24.,(t-1.69)*549.-d-variation*68.);
       line=sat(line)*c(1.65,2.06,t)*(1.-show*.97);
       wash=(hill(f,43.)*c(2.08,2.32,t)+hill(front-(t-1.12)*${(B?535:R?331:S?142:spec.radius*1.8).toFixed(1)},21.)*window(1.1,1.21,1.73,2.15,t))*(1.-c(3.71,3.96,t));
       ground=mix(ground,mix(paperCol,dark,line),.83*a*line);
    }
    float pulse=window(endPen-.24,endPen+.39,endPen+.40,endPen+1.21,t);
    float hover=window(1.31,1.77,2.0,2.61,t);
    float occlusion=c(2.55,3.66,t)*(1.-c(4.94,5.97,t));
    if(occlusion>0.){
       vec2 off=vec2(12.,25.)*(.44+1.50*pulse);
       float sh=0.;
       for(int i=0;i<6;i++){
         float angle=float(i)*1.047198;
         sh+=textureLod(matte,(q-off+vec2(cos(angle),sin(angle))*10.)/S,4.25).r;
       }
       ground=mix(ground,penColor,(.17+.145*pulse)*occlusion*sh/6.);
    }
    vec2 h=vec2(2.75,0.);
    float rim=sat(a-.4*(M(q+h).r+M(q+h.yx).r)-.12*(M(q-h).r+M(q-h.yx).r));
    vec3 col=P(q);
    float specular=hill(q.x+.32*q.y-((t-3.17)*980.),94.);
    col+=tint*specular*.13*pulse;
    col=mix(col,vec3(.995),.15*wash);
    col+=mix(aqua,tint,uv.x)*(.84*pulse+.29)*rim;
    col+=mix(aqua,tint,.48)*.046*pulse*(1.-mask.g);
    #if NO==0
      vec2 orb=(q-vec2(863.,498.))/vec2(208.,199.);
      float lens=length(orb);
      float inside=1.-c(.86,.99,lens);
      float halo=hill(lens-.96,.031);
      float life=c(1.15,1.68,t);
      float kick=hover+.28*c(4.18,5.26,t);
      vec2 o=q+inside*orb*(11.+6.*cos(t*3.))*kick;
      vec3 glass=P(o);
      glass+=vec3(.43,.75,1.)*hill(lens-.88,.048)*.37;
      glass+=vec3(.98,.86,.91)*hill(orb.x*.67+orb.y+.73-.98*sin((t-1.65)*2.),.079)*.22;
      col=mix(col,glass,sat(inside*.94*life));
      col+=vec3(.47,.81,1.)*(.32*halo+.11*inside)*life*(.28+.72*kick);
    #elif NO==1
      float canopy=1.-c(132.,166.,q.y);
      float flash=hill(q.x-.3*q.y-(t-.8)*840.,78.);
      col+=vec3(.74,.89,1.)*.31*canopy*flash;
    #endif
    float alive=c(4.37,6.18,t);
    col+=vec3(.99,.81,.72)*alive*.049*hill(uv.x+.43*uv.y-.69-.33*sin(.87*t),.119);
    vec3 finalCol=mix(ground,col,a*show);
    finalCol=mix(finalCol,paperCol, .86*(1.-c(0.,.18,t)));
    frame=vec4(clamp(finalCol,0.,1.),1.);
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
   if(t<7.1)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,ink);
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
function surf(g,t) {
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
 const dt=t-4.55,R0=1400*(1-(1-clamp(dt/2.25))**1.31)-12;
 if(R0<45||dt>2.47)return;
 const alpha=win(.045,.36,1.84,2.42,dt);
 g.save();g.translate(...spec.pivot);g.scale(1,1/1.21);
 g.lineCap='round';g.lineJoin='round';
 const cold=B?'#90ddfb':R?'#88cefa':'#84dfdf',warm=B?'#ffbce4':R?'#ffbb71':'#ff9ec9';
 // Curving, tapered crests with whitecaps and transparent inner wakes.
 for(let i=0;i<16;i++){
   const a=i*2.4+dt*(i%2?.119:-.134),d=R0*(.82+.37*rand(i+11)),b=.65+rand(13+i)*.8;
   g.save();g.rotate(a);g.translate(d,0);g.scale(b,(i%2?1:-1)*b);
   const w=.92+.30*sin(dt*3.6+i*2.34), k=clamp(R0/420)*(.65+.28*cos(i*.4+dt*4));
   g.scale(k,k*w);let fill=g.createLinearGradient(-144,14,87,-40);
   fill.addColorStop(0,cold+'00');fill.addColorStop(.62,(i%3?cold:warm)+'99');fill.addColorStop(.89,'#ffffffb0');fill.addColorStop(1,'#fffdfaf0');
   g.globalAlpha=alpha*.86;g.fillStyle=fill;
   const crest=new Path2D('M-160 269 C-54 142 -78 26 13 -20 C75 -52 44 -106 50 -135 C63 -94 73 -85 107 -97 C88 -80 75 -67 76 -42 C76 9 10 -3 -1 45 C-9 92 -66 195 -160 269 Z');
   g.fill(crest);g.globalAlpha=alpha*.92;g.strokeStyle='#ffffffdf';g.lineWidth=3.6;g.stroke(new Path2D('M-151 258 C-40 126 -73 22 13 -20 Q76 -55 50 -135 M45 -13 C77 -35 49 -52 106 -96'));
   g.globalAlpha=alpha*.80;g.lineWidth=2;g.stroke(new Path2D('M-172 240 C-75 123 -92 53 -31 -4 Q12 -47 9 -68 M-115 275 C12 154 -30 99 67 43 Q85 32 88 4'));
   g.fillStyle='#ffffffbf';g.fill(new Path2D('M-101 182 Q-44 92 -34 55 Q-23 15 18 4 Q-8 14 -22 63 Q-46 119 -101 182Z'));
   g.restore();
 }
 for(let i=0;i<178;i++){
   let v=rand(700+i),a=TAU*rand(900+i),d=R0*(.88+.49*v)+67*sin(a*7+dt*2.2);
   let x=d*cos(a),y=d*sin(a)+dt*dt*80-30,r=1.1+5.8*rand(412+i)**3;
   g.save();g.translate(x,y);g.rotate(a+.071*dt);g.scale(1+1.29*v,1);
   g.globalAlpha=alpha*(.64+.34*rand(i+6))*curve(100,300,d);
   dots(g,0,0,r+.92,i%2?cold:warm);dots(g,-r*.15,-r*.19,r*.71,'#fffffff5');g.restore();
 }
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
function opening(g,t,c) {
 if(t>4.53)return;
 g.save();g.setTransform(c.z,0,0,c.z,c.tx,c.ty);
 const a=win(.26,1.22,2.28,3.6,t);
 let [x,y]=spec.focus;
 if(B){
    g.save();g.globalAlpha=a*.73;
    // Moving reflection across the newly coloured glass.
    sphere(g,864,498,204,true,curve(1.38,1.83,t)*.67,t);
    flash(g,857,338,17+33*curve(.8,1.41,t),win(.22,.79,1.37,2.14,t),'#a9dcffce');
    flash(g,970,436,47,win(1.24,1.64,1.88,2.33,t),'#f9badaae');g.restore();
    for(let i=0;i<7;i++){
      const p=clamp((t-1.28-i*.068)/1.8), ang=i*2.4+1.50;
      let d=194+p*128;
      sphere(g,865+cos(ang)*d,499+sin(ang)*d-p*58,(5+rand(i+29)*18)*curve(0,.25,p),i%3===0,win(.01,.21,.51,.98,p)*.9,t)
    }
 } else if(R) {
    for(let [x,y,delay,k] of [[1247,134,0,1],[1008,116,.25,.71],[1331,98,.53,.64],[1079,140,.73,.75],[1206,142,1.02,.61]]) {
      let u=t-1.27-delay;
      let down=Math.max(0,u-.47);
      let r=6.15*k*curve(-.10,.33,u);
      if(u>-.1&&down<1.08){
        let Y=y+1.34*r+140*down+530*down*down;
        droplet(g,x-down*23,Y,r,1+hill2(u-.42,.09)*.57,1-curve(.47,.92,down));
        flash(g,x-2,Y-.8,11*k,win(.18,.35,.42,.60,u),'#8fc9ecb0');
      }
    }
 } else {
   const k=win(.68,1.22,2.48,3.69,t);
   let u=clamp((t-.52)/2.49);
   let x=689+134*(u-.39)+14*sin(9*u),y=201-42*sin(2.8*u)+102*u*u;
   leaf(g,x,y,.72,1.96+4.17*u,3.8*u,k,1);
   for(let i=0;i<7;i++){
      let d=(t-i*.125)*.62;
      leaf(g,660+115*cos(i*2.21+.51*d)-35*sin(d*2),178+61*d+83*sin(i*1.89),.26+.37*rand(28+i),i+d,d*2.37+i,k*.85,1);
   }
   flash(g,678,209,10,win(1.1,1.38,1.53,1.85,t),'#f495b1dd');
 }
 g.restore();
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
    g.globalAlpha=(.22+.55*full)*power*curve(.38,1.3,t);
    dots(g,x,y,z*3.2,full>.8?'#fffceb':(i%2?spec.accent:spec.secondary));
    if(i%8===1&&full>.02)flash(g,x,y,z*15,full,'#fff8d3a9');
  }
  g.globalAlpha=1;
  let opening=curve(3.26,4.45,t);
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
      let d=t-4.82,j=win(-.1,.53,1.21,2.51,d);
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
function titles(g,t,voices){
  if(t<spec.speak-.45)return;
  const x=recipe.side==='right'?(B?1464:1392):100,y=H-69,w=B?365:426;
  const a=curve(spec.speak-.42,spec.speak+.21,t);
  if(!voices.length) voices=[{seconds:100,text:'',by:''},{seconds:0,text:'',by:''}];
  let late=spec.speak+voices[0].seconds+spec.gap;
  let last=t>=late-.091;let voice=voices[+last];
  const on=last?late:spec.speak;
  const f=win(on-.066,on+.119,on+voice.seconds-.006,on+voice.seconds+.155,t);
  const pr=clamp((t-.17)/(spec.end-.54));
  g.save();g.globalAlpha=a;
  const night=curve(B?5.29:5.34,B?5.77:5.90,t);
  g.save();g.globalAlpha=a*night*.93;g.translate(recipe.side==='right'?1859:59,H-23);
  g.scale(1,.642);mist(g,0,0,823,'#0b1129d6','#11142b00');
  mist(g,B?-160:160,-115,558,'#0a112bb9','#0c183300');g.restore();
  g.translate(x,y+16*(1-a));
  const white=night>.46?'#ffffff':'#13182a';
  const lit=night>.46?spec.meter:(B?'#823359':R?'#853918':'#9e3456');
  g.shadowColor=night>.46?'#071127cc':'#ffffffdb';g.shadowBlur=5;g.shadowOffsetY=1;
  g.lineJoin=g.lineCap='round';g.lineWidth=2.75;g.fillStyle=g.strokeStyle=white;
  g.save();g.translate(0,-53);g.scale(1.17,1.17);g.stroke(logo);g.restore();
  g.font='600 39px "Segoe UI",Arial';g.fillText('Codex',53,-21);
  g.font='500 24px Consolas, monospace';g.textAlign='right';g.fillText(Math.floor(pr*100)+'%',w,-21);
  g.shadowBlur=0;g.shadowOffsetY=0;g.textAlign='left';
  g.lineWidth=4.2;g.strokeStyle=night<.55?'#1f2b5344':'#ffffff59';g.beginPath();g.moveTo(1,0);g.lineTo(w,0);g.stroke();
  let grad=g.createLinearGradient(0,0,w*pr,0);grad.addColorStop(0,lit);grad.addColorStop(1,white);
  g.strokeStyle=grad;g.beginPath();g.moveTo(1,0);g.lineTo(w*pr,0);g.stroke();
  flash(g,w*pr,0,13,.84*night,spec.meter);
  g.globalAlpha=f*a;
  if(f>0){
     g.translate(0,7*(1-f));g.font='600 24px "Microsoft YaHei UI", sans-serif';
     g.shadowColor=night>.46?'#071023ed':'#ffffffef';g.shadowBlur=5;g.shadowOffsetY=1;
     g.fillStyle=lit;g.fillText(voice.by,1,-140);
     let len=g.measureText(voice.by).width;
     g.lineWidth=1.6;g.strokeStyle=lit+'ae';g.beginPath();g.moveTo(len+17,-149);g.lineTo(len+59,-149);g.stroke();
     g.fillStyle=white;g.font='500 35px "Microsoft YaHei UI",sans-serif';g.lineWidth=2.1;g.strokeStyle=night>.46?'#0b1c3672':'#ffffffbb';
     g.strokeText(voice.text,0,-87,w+20);g.fillText(voice.text,0,-87,w+20);
  }
  g.restore();
}
function finish(g,t,c,voices) {
  if(N<3){opening(g,t,c);living(g,t)}else scenery(g,t,c);titles(g,t,voices);
  // Match cut into paper on the next proof. Hold 100% before the cut.
  if(t>spec.end-.16){g.save();g.globalAlpha=.67*curve(spec.end-.16,spec.end,t);g.fillStyle=spec.paper;g.fillRect(0,0,W,H);g.restore()}
}
function scenery(g,t,c){
 const [x,y]=spec.focus,D=spec.drift;
 const kind=spec.front, open=win(.51,1.23,2.37,3.23,t);
 g.save();
 if(open>0){
   g.save();g.setTransform(c.z,0,0,c.z,c.tx,c.ty);
   g.translate(x,y);g.globalAlpha=open;
   const k=curve(1.03,1.99,t);
   let r=spec.radius;
   if(['iris','moon','prism','twilight'].includes(kind)){
     g.rotate(t*.53);g.globalAlpha*=.84;
     for(let j=0;j<4;j++) arc(g,0,0,r*(.5+j*.095+.04*sin(3*t+j)),j*1.57,j*1.57+1.05*k,1.3,j%2?'#fff':spec.accent);
     if(kind==='iris')flash(g,9,-6,94,win(1.51,1.69,1.74,2.04,t),'#e5fefff7');
   }
   for(let j=0;j<9;j++){
      let a=TAU*rand(j+81)+k*.48,d=r*(.35+rand(j+761)*.53)*(.37+.71*k);
      flash(g,d*cos(a),d*sin(a),r*(.035+.12*rand(997+j)),k*(.65+.35*sin(t*7+j)),spec.secondary+'a9');
   }
   if(D==='meteor'){
     g.rotate(-.47);const tail=g.createLinearGradient(0,0,330,0);
     tail.addColorStop(0,'white');tail.addColorStop(1,'#afefff00');
     g.fillStyle=tail;g.fillRect(-44*k,0,380,3.1);flash(g,-44*k,0,31,k,'#a0edff');
   }else if(D==='tickets'||D==='page'){
     for(let j=0;j<3;j++){
        g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.moveTo(-34,0);g.bezierCurveTo(3,-34,37,13,89*k,7+14*j);g.stroke();
     }
   }
   g.restore();
 }
 let full=curve(3.67,5.68,t),live=curve(1.2,2.7,t)*.21+full*.77;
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
     } else leaf(g,X,Y,(D==='maple'?.63:.43)*z,i+t*z,2*t+i,1,false);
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
   } else if(D==='tickets'||D==='confetti'||D==='page'){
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
    g.globalAlpha=.29*win(4.66,4.88,4.90,5.48,t);g.fillStyle='white';g.fillRect(0,0,W,H);
 }
 if(id==='letter'&&t>5.62){g.globalAlpha=curve(5.62,6.52,t);g.fillStyle='white';g.shadowBlur=5;g.shadowColor='#29283e';g.font='500 23px "Microsoft YaHei UI"';g.textAlign='right';g.fillText(recipe.credit,W-70,H-42)}
 g.restore();
}
buildInk(art);
const [matte,extension]=buildMask(photo,mask);
const render=createGlass(photo,matte,extension);
const out=cv(),g=ctx(out);g.imageSmoothingQuality='high';
function draw(t){
   const cam=camera(t);
   if(t<=4.55)trace(t,cam);
   else if(t<7.10&&N<3)surf(pen,t);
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
