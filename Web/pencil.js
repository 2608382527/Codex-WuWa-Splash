const Pencil=(()=>{
function schedule(p,r,k){
 const x=p[0]*1920/art.w,y=p[1]*1920/art.w,near=r*1920/art.w;
 let travel=near;
 if(special){
  // A second wave follows the composition, never the calendar grid.
  const tx=art.x*1920/art.w,ty=art.y*1920/art.w;
  const axis=Math.atan2(548-ty,950-tx);
  const along=(x-tx)*Math.cos(axis)+(y-ty)*Math.sin(axis);
  const cross=Math.abs((y-ty)*Math.cos(axis)-(x-tx)*Math.sin(axis));
  travel=Math.min(near,Math.abs(along)*.53+cross*.95+80);
 }
 if(id==='bubble')travel=Math.min(near,Math.abs(Math.hypot(x-860,y-505)-208)*1.55+near*.36+70);
 if(id==='summer')travel=Math.min(near,Math.abs(y-590+(x-290)*.64)*1.4+near*.53+70);
 if(id==='twins')travel=Math.min(near,Math.hypot(x-1386,y-494)+235);
 if(id==='dawn')travel=Math.min(near,Math.abs(y-330+(x-605)*.67)*1.2+near*.61+50);
 return .77+Math.min(3.57,1.68*Math.log1p(travel/70)/Math.log(4.1)+.32*(k%13)/13);
}

const clamp=x=>Math.max(0,Math.min(1,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x));
let art,tracks,active;
function curve(points){
 const p=new Path2D();p.moveTo(points[0],points[1]);
 for(let j=2;j<points.length-2;j+=2)p.quadraticCurveTo(points[j],points[j+1],(points[j]+points[j+2])/2,(points[j+1]+points[j+3])/2);
 p.lineTo(points.at(-2),points.at(-1));return p;
}
let pigment,fields;
async function prepareWash(){
 const read=async url=>{const img=new Image();img.src=url;await img.decode();return img};
 [pigment,fields]=await Promise.all([read(photoPath),read('ink/'+id+'.png').catch(()=>null)]);
 if(id==='letter'&&pigment.naturalWidth===8000&&pigment.naturalHeight===5347){
   // The physical illustration occupies the top of the supplied print. Keep its credit in the composition.
   const bit=await createImageBitmap(pigment,0,0,8000,4560,{resizeWidth:3840,resizeHeight:2189,resizeQuality:'high'});
   const img=document.createElement('canvas');img.width=bit.width;img.height=bit.height;
   img.getContext('2d').drawImage(bit,0,0);bit.close();pigment=img;
 }

}
function wash(el){
 const surface=document.createElement('canvas');
 surface.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 const gl=surface.getContext('webgl',{alpha:true,antialias:false,depth:false,premultipliedAlpha:false});
 if(!gl)return null;
 const program=gl.createProgram();
 function add(type,src){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(program,s);gl.deleteShader(s);
 }
 add(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 st;void main(){gl_Position=vec4(p,0.,1.);st=vec2(p.x,-p.y)*.5+.5;}');
 add(gl.FRAGMENT_SHADER,[
 'precision highp float; varying vec2 st; uniform sampler2D photo,atlas; uniform vec4 uv;uniform float t;uniform vec3 light;',
 'void main(){',
 ' vec2 xy=uv.xy+uv.zw*st;',
 ' vec3 f=texture2D(atlas,xy).rgb, c=texture2D(photo,xy).rgb;',
 // Soft local fronts overlap. Only a light stain precedes the main background.
 ' float a=4.34+.97*f.g, b=5.36+.87*f.b;',
 ' float pen=smoothstep(a,a+.91,t);',
 ' float pigment=smoothstep(a+.09,a+.81,t);',
 ' float air=smoothstep(5.04,6.42,t);',
 ' float bloom=smoothstep(b,b+.87,t);',
 ' float sky=mix(.12*air,1.,bloom);',
 ' float subject=mix(pen,pigment,.32);',
 ' float amount=mix(sky,subject,f.r);',
 ' float haze=mix(smoothstep(b-.19,b+.53,t),pen,f.r);',
 ' float wash=amount+.105*haze*(1.-amount);',
 ' vec3 pale=mix(c,light,.42);',
 ' vec3 col=mix(pale,c,smoothstep(.0,.89,wash));',
 ' gl_FragColor=vec4(col,wash);',
 '}'].join('\n'));
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
 const loc=k=>gl.getUniformLocation(program,k);
 gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
 [pigment,fields].forEach((im,i)=>{
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
   gl.uniform1i(loc(i?'atlas':'photo'),i);
 });
 const colors={bubble:[.66,.81,1],dawn:[1,.78,.44],summer:[.85,.91,.51],twins:[1,.49,.72],fantasy:[.81,.62,1]};
 gl.uniform3fv(loc('light'),special?accentRGB(special[1]):colors[id]);
 const time=loc('t'),rect=loc('uv');
 el.appendChild(surface);
 const draw=(t,width,height,...crop)=>{
   if(gl.isContextLost())return false;
   if(surface.width!==width||surface.height!==height){
    surface.width=width;surface.height=height;gl.viewport(0,0,width,height)
   }
   gl.uniform1f(time,t);gl.uniform4fv(rect,crop);gl.drawArrays(gl.TRIANGLES,0,3);
   return true;
 };
 draw.release=()=>{
   surface.remove();
   gl.getExtension('WEBGL_lose_context')?.loseContext();
 };
 return draw;
}

async function load(){
 const [_,planned]=await Promise.all([prepareWash(),readJSON('ink/'+id+'.json').catch(()=>null)]);
 if(planned&&fields)art=planned;
 else{
   await script('trace.js');
   [art,fields]=traceStill(pigment,recipe);
 }
 const first=art.first.map((p,k)=>({a:.018+k*.14,b:.365+k*.14,p:p.flatMap(([x,y])=>[x*art.w/1920,y*art.w/1920]),weight:k<2?5:3}));
 const lines=art.lines.map(([power,r,len,p],k)=>{
   const a=schedule(p,r,k);
   const b=Math.min(4.78,a+.12+.42*Math.min(1,len/205));
   return {a,b,p,weight:Math.min(4,Math.floor(power*3.6+(r<95?.85:0)))};
 });

 tracks=first.concat(lines).sort((a,b)=>a.a-b.a);
 for(const s of tracks){
  s.path=curve(s.p);
  let d=[0];for(let j=2;j<s.p.length;j+=2)d.push(d.at(-1)+Math.hypot(s.p[j]-s.p[j-2],s.p[j+1]-s.p[j-1]));
  s.dist=d;
 }
}
function partial(s,q){
 const d=s.dist,goal=q*d.at(-1);let i=1;
 while(i<d.length-1&&d[i]<goal)i++;
 let f=(goal-d[i-1])/Math.max(.001,d[i]-d[i-1]),p=s.p.slice(0,i*2);
 for(let k=i*2;k<i*2+2;k++)p.push(s.p[k-2]+(s.p[k]-s.p[k-2])*f);
 return curve(p);
}
function stop(){if(active){cancelAnimationFrame(active.raf);active.dispose();active.el.remove();active=null}}
function play(parent,pos,after,onInk){
 stop();
 let el=document.createElement('div');
 el.style.cssText='position:absolute;inset:0;z-index:20;overflow:hidden;pointer-events:none;background:radial-gradient(ellipse at 46% 42%,#fffefa,#f9f7f4 67%,#ede9e5)';
 const canvas=document.createElement('canvas');canvas.style.cssText='display:block;width:100%;height:100%';
 el.append(canvas);parent.append(el);
 const ctx=canvas.getContext('2d');
 const {w,h,x,y}=art;
 let render=null,settled=false,spoken=false;
 if(fields)try{render=wash(el)}catch(e){console.warn(e)}

 const batches=Array.from({length:6},()=>new Path2D());
 let time=0,previous=-1,head=0,live=[],width=0,height=0,called=false;
 let backing=null,layer=null,freeze=false;
 const density=Math.min(3100/w,1.7);
 const run=active={el,raf:0,dispose:()=>{if(render)render.release()}};
 const widths=[.94,1.14,1.32,1.49,1.61,1.92],alphas=[.47,.61,.71,.79,.86,.93];
 function paint(t){
   let W=el.clientWidth,H=el.clientHeight,ratio=Math.min(devicePixelRatio,2880/W,1800/H);
   if(!settled&&(width!==W||height!==H)){canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);width=W;height=H;freeze=false}
   const base=Math.max(W/w,H/h),u=clamp((t-.16)/4.62);
   // C2 easing at both ends, blended with cubic to limit peak speed.
   const progress=.64*smooth(u)+.36*u*u*u*(10+u*(-15+6*u));
   const zoom=Math.exp(Math.log(recipe.zoom)*(1-progress));
   const scale=base*zoom;
   const ox=(W-base*w)*pos[0],oy=(H-base*h)*pos[1];
   const focusX=W*.49+(ox+x*base-W*.49)*progress,focusY=H*.46+(oy+y*base-H*.46)*progress;
   const cx=Math.max(W-w*scale,Math.min(0,focusX-x*scale)),cy=Math.max(H-h*scale,Math.min(0,focusY-y*scale));
   if(!settled&&(t<4.83||!freeze)){
   freeze=t>=4.83;
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
   ctx.setTransform(scale*ratio,0,0,scale*ratio,cx*ratio,cy*ratio);
   ctx.lineCap='round';ctx.lineJoin='round';
   const weight=Math.pow(Math.max(1,zoom-(zoom-1)*smooth((t-1.72)/1.14)),-.53)*Math.pow(w/1920,.7);
   while(head<tracks.length&&tracks[head].a<=t)live.push(tracks[head++]);
   const growing=Array.from({length:6},()=>new Path2D());
   live=live.filter(s=>{
     if(t>=s.b){batches[s.weight].addPath(s.path);return false}
     growing[s.weight].addPath(partial(s,(t-s.a)/(s.b-s.a)));return true
   });
   if(t>=2.86){
     if(!backing){
       backing=document.createElement('canvas');
       backing.width=Math.round(w*density);backing.height=Math.round(h*density);
       layer=backing.getContext('2d');layer.scale(density,density);layer.lineCap=layer.lineJoin='round'
     }
     for(let j=0;j<6;j++){
       layer.strokeStyle='rgba(40,31,51,'+alphas[j]+')';layer.lineWidth=widths[j]*weight;
       layer.stroke(batches[j]);batches[j]=new Path2D()
     }
     ctx.drawImage(backing,0,0,w,h)
   }
   for(let j=0;j<batches.length;j++){
     ctx.strokeStyle='rgba(40,31,51,'+alphas[j]+')';ctx.lineWidth=widths[j]*weight;
     ctx.stroke(batches[j]);ctx.stroke(growing[j]);
   }
   if(t<3.25&&id==='fantasy'){
    ctx.globalAlpha=.43*smooth(t/.38)*(1-smooth((t-1.45)/1.8));
    ctx.strokeStyle='#7f6877';ctx.lineWidth=.43*weight;
    for(let j=0;j<7;j++){
     const a=j*1.69+.18,b=clamp((t-j*.115)*1.6),l=(35+j*14)*b;
     ctx.beginPath();ctx.moveTo(x+Math.cos(a)*l,y+Math.sin(a)*l);
     ctx.lineTo(x-Math.cos(a)*l*.75+9*j,y-Math.sin(a)*l*.65-4*j);ctx.stroke()
    }
    ctx.globalAlpha=1;
   }
   }
   if(t>=4.25){
    canvas.style.opacity=1-.54*smooth((t-4.63)/2.13);
    if(!settled&&t>=7.11&&pigment){
      settled=true;
      pigment.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:'+pos[0]*100+'% '+pos[1]*100+'%';
      el.appendChild(pigment);
      if(render)render.release();
      render=null;canvas.remove();canvas.width=canvas.height=1;
      if(backing)backing.width=backing.height=1;
      backing=layer=null;tracks=[];fields=null;
    }
    const ok=settled||render&&render(t,canvas.width,canvas.height,-cx/(w*scale),-cy/(h*scale),W/(w*scale),H/(h*scale));
    if(!ok){
     const q=smooth((t-4.25)/2.84);
     el.style.maskImage='radial-gradient(circle at '+focusX+'px '+focusY+'px,transparent '+Math.max(0,155*q-49)+'%,black '+(155*q+.01)+'%)';
    }
    el.style.opacity=1-smooth((t-7.10)/.32);
   }
 }
 function frame(now){
   if(active!==run)return;
   if(!time)time=now;
   let t=(now-time)*.001;
   if(Math.floor(t*60)>previous||t>=7.43){
     previous=Math.floor(t*60);paint(t);
     if(!spoken&&t>=4.78){spoken=true;onInk()}
     if(t>=7.12&&!called){called=true;if(after)after()}
   }
   if(t<7.44)run.raf=requestAnimationFrame(frame);else stop()
 }
 // The native window can spend a few frames off-screen. Start its clock
 // only after the host has positioned the window and accepted this shot.
 const begin=e=>{
   if(e.data!=='present')return;
   chrome.webview.removeEventListener('message',begin);
   if(active===run)run.raf=requestAnimationFrame(frame)
 };
 chrome.webview.addEventListener('message',begin);return true
}
return {load,play,stop,plate:()=>pigment,active:()=>!!active};
})();
