import {createFilm} from './film.mjs?v=anime1';
import {traceStill} from './trace.mjs';
import {presets} from './styles.mjs?v=anime1';
const cv=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));

// Select a legible group of edges at a small scale. The user can override both
// this detail and the wider centre of visual weight, in original image coordinates.
export function suggest(src){
 const w=144,h=100,c=cv(w,h).getContext('2d',{willReadFrequently:true});
 c.fillStyle='#f8f6ed';c.fillRect(0,0,w,h);c.drawImage(src,0,0,w,h);
 const p=c.getImageData(0,0,w,h).data;
 const lum=new Float32Array(w*h),score=new Float32Array(w*h);
 for(let i=0;i<lum.length;i++)lum[i]=(p[4*i]*.26+p[4*i+1]*.64+p[4*i+2]*.10);
 let total=0,mx=0,my=0;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=y*w+x,weight=Math.max(0,1-1.8*((x/w-.5)**2+(y/h-.43)**2));
  const edge=Math.min(130,Math.hypot(lum[i-1]-lum[i+1],lum[i-w]-lum[i+w]));
  const v=score[i]=edge*weight*weight;
  total+=v;mx+=x*v;my+=y*v;
 }
 let best=0,ink=[.5,.42];
 for(let y=9;y<h-9;y+=2)for(let x=9;x<w-9;x+=2){
  let v=0;for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++)v+=score[(y+j)*w+x+i]/(10+i*i+j*j);
  if(v>best){best=v;ink=[x/w,y/h]}
 }
 return {ink,subject:total?[clamp(mx/total/w,.13,.87),clamp(my/total/h,.13,.87)]:[.5,.5]};
}
export function prepare(src,dimensions,points){
 const [width,height]=dimensions.split('x').map(Number),w=1920,h=Math.round(w*height/width);
 const photo=cv(w,h),p=photo.getContext('2d',{willReadFrequently:true});
 p.fillStyle='#f7f5ee';p.fillRect(0,0,w,h);p.imageSmoothingQuality='high';
 const fit=Math.min(w/src.width,h/src.height),fw=src.width*fit,fh=src.height*fit;
 const rect=[(w-fw)/2/w,(h-fh)/2/h,fw/w,fh/h];
 if(fw<w-1||fh<h-1){
  const b=cv(480,Math.round(h/4)),q=b.getContext('2d');
  const k=Math.max((b.width+46)/src.width,(b.height+46)/src.height);
  q.filter='blur(10px) brightness(.82)';q.drawImage(src,(b.width-src.width*k)/2,(b.height-src.height*k)/2,src.width*k,src.height*k);
  p.drawImage(b,0,0,w,h);p.fillRect((w-fw)/2,(h-fh)/2,fw,fh);
 }
 p.drawImage(src,(w-fw)/2,(h-fh)/2,fw,fh);
 const xy=point=>point.map((n,i)=>rect[i]+n*rect[i+2]);
 const ink=xy(points.ink),subject=xy(points.subject);
 const [art,mask]=traceStill(photo,{start:ink});
 // Nudge the matte toward the contours nearest the chosen subject. Edge
 // weights stop the colour advancing uniformly over busy backgrounds.
 const a=mask.width,b=mask.height,g=mask.getContext('2d');
 const pixels=g.getImageData(0,0,a,b),d=pixels.data;
 const field=cv(a,b).getContext('2d',{willReadFrequently:true});field.drawImage(photo,0,0,a,b);
 const rgb=field.getImageData(0,0,a,b).data;
 const cx=clamp(Math.floor(a*subject[0]),0,a-1),cy=clamp(Math.floor(b*subject[1]),0,b-1);
 const energy=new Float32Array(a*b),inf=1e5;energy.fill(inf);energy[cy*a+cx]=0;
 const dx=1/(a*clamp(.32*rect[2],.09,.34)),dy=1/(b*clamp(.59*rect[3],.15,.61));
 function dist(i,j,step){
  const u=4*i,v=4*j,delta=Math.abs(rgb[u]-rgb[v])+Math.abs(rgb[u+1]-rgb[v+1])+Math.abs(rgb[u+2]-rgb[v+2]);
  return energy[j]+step*(1+Math.min(4,.016*delta));
 }
 for(let pass=0;pass<2;pass++){
  for(let i=0;i<a*b;i++)energy[i]=Math.min(energy[i],i%a?dist(i,i-1,dx):inf,i>=a?dist(i,i-a,dy):inf);
  for(let i=a*b-1;i>=0;i--)energy[i]=Math.min(energy[i],(i+1)%a?dist(i,i+1,dx):inf,i+a<a*b?dist(i,i+a,dy):inf);
 }
 for(let i=0;i<a*b;i++){
  const x=i%a,y=Math.floor(i/a),radial=Math.hypot((x-cx)*dx,(y-cy)*dy);
  const k=energy[i]*.40+radial*.60+.023*Math.sin(.12*x+.018*y);
  d[i*4]=255*clamp((1.32-k)*1.95);
 }
 g.putImageData(pixels,0,0);
 if(art.lines.length){
  const first=art.lines.filter(r=>r[1]<68&&r[2]>=8).sort((u,v)=>u[1]-v[1]+.18*(Math.min(v[2],105)-Math.min(u[2],105)));
  if(first.length>2)art.first=first.slice(0,9).map(([, , ,coords])=>{
   const line=[];for(let i=0;i<coords.length;i+=2)line.push([coords[i]*w/a,coords[i+1]*w/a]);return line;
  });
 }
 // Hold the already decoded source by reference. Camera close-ups can sample
 // its real detail without allocating another full-resolution texture.
 const detail=fit<1?{source:src,x:(w-fw)/2,y:(h-fh)/2,w:fw,h:fh}:null;
 return {width,height,w,h,photo,detail,rect,ink,subject,art,mask};
}
export function filmFor(scene,style,radius,side,dialogue,tints,rate=1,density=1,direct={}){
 const {photo,art,mask,w,h,ink,subject}=scene;
 const recipe=structuredClone(presets[style]);
 if(tints){
  recipe.direction[7][2]=tints[0];recipe.motion.colors=tints.slice(0,2);recipe.accent=tints[2];
 }
 recipe.rate=rate;recipe.density=density;
 recipe.side=side;recipe.motion.center=[subject[0]*w,subject[1]*h];
 recipe.motion.detail=[ink[0]*w,ink[1]*h];
 recipe.motion.radius=radius;
 recipe.motion.zoom=clamp(520/radius*(style==='wisteria'?1.14:style==='meteor'?.9:1),2.55,8.6);
 return createFilm(recipe.base||style,recipe,photo,art,mask,dialogue,direct,scene.detail);
}
