// Find long, connected pen strokes in the selected detail at a higher resolution
// than the full-scene timing map. No full-size per-frame edge detection.
export function detailStrokes(photo,focus,radius){
 const [cx,cy]=focus,W=photo.width,H=photo.height;
 const side=Math.max(98,Math.min(W*.32,radius*2.08)),K=210;
 const res=side/K,x0=cx-side/2,y0=cy-side/2;
 const canvas=Object.assign(document.createElement('canvas'),{width:K,height:K});
 const g=canvas.getContext('2d',{willReadFrequently:true});
 g.drawImage(photo,x0,y0,side,side,0,0,K,K);
 const pixels=g.getImageData(0,0,K,K).data;
 const N=K*K,l=new Float32Array(N),dx=new Float32Array(N),dy=new Float32Array(N),m=new Float32Array(N);
 const edge=new Float32Array(N),candidates=[];
 for(let i=0;i<N;i++)l[i]=(pixels[i*4]+2*pixels[i*4+1]+pixels[i*4+2])*.25;
 for(let y=1;y<K-1;y++)for(let x=1;x<K-1;x++){
  const i=y*K+x;
  if(x0+x*res<2||x0+x*res>W-2||y0+y*res<2||y0+y*res>H-2)continue;
  dx[i]=(2*(l[i+1]-l[i-1])+l[i-K+1]-l[i-K-1]+l[i+K+1]-l[i+K-1])*.25;
  dy[i]=(2*(l[i+K]-l[i-K])+l[i+K-1]-l[i-K-1]+l[i+K+1]-l[i-K+1])*.25;
  m[i]=Math.hypot(dx[i],dy[i]);
 }
 const dist=i=>Math.hypot(i%K-K/2,(i/K|0)-K/2);
 for(let y=2;y<K-2;y++)for(let x=2;x<K-2;x++){
  const i=y*K+x;
  if(m[i]<10||dist(i)>K*.49)continue;
  const a=Math.abs(dx[i]),b=Math.abs(dy[i]),step=a>b*2.35?1:b>a*2.35?K:dx[i]*dy[i]>0?K+1:K-1;
  if(m[i]<m[i-step]||m[i]<=m[i+step])continue;
  edge[i]=m[i];candidates.push(i);
 }
 candidates.sort((i,j)=>edge[j]-edge[i]);
 const offsets=[];
 for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)if(x||y)offsets.push([x+y*K,x,y,Math.hypot(x,y)]);
 function walk(seed,sign){
  let i=seed,u=-dy[i]*sign/m[i],v=dx[i]*sign/m[i];
  const line=[];
  while(line.length<124){
   let best=-1,top=.14,nu,nv;
   for(const [offset,x,y,d] of offsets){
    const j=i+offset;if(!(edge[j]>0))continue;
    const straight=(u*x+v*y)/d;if(straight<.22)continue;
    const parallel=(dx[j]*dx[i]+dy[j]*dy[i])/(m[j]*m[i]);
    if(parallel<.14)continue;
    const score=.43*straight+.38*parallel+.19*Math.min(1,m[j]/86)-.23*(d-1);
    if(score>top){best=j;top=score;nu=x/d;nv=y/d}
   }
   if(best<0)break;
   edge[best]=0;u=u*.26+nu*.74;v=v*.26+nv*.74;i=best;line.push(i);
  }
  return line;
 }
 const groups=[];
 for(const seed of candidates){
  if(!edge[seed])continue;
  edge[seed]=0;
  const row=[...walk(seed,-1).reverse(),seed,...walk(seed,1)];
  if(row.length<7)continue;
  let near=K,avg=0;
  for(const i of row){near=Math.min(near,dist(i));avg+=m[i]}
  const strength=Math.min(1,avg/row.length/94);
  const score=near+dist(row[row.length>>1])*.25-Math.min(row.length,74)*.22-strength*9;
  groups.push({row,near,strength,score});
 }
 groups.sort((a,b)=>a.score-b.score);
 const chosen=[],taken=new Uint8Array(N);
 for(const {row,near,strength} of groups){
  if(chosen.length>=30||chosen.length>=4&&near>68)break;
  if(row.filter(i=>taken[i]).length>.56*row.length)continue;
  if(dist(row[0])>dist(row.at(-1)))row.reverse();
  for(const i of row)for(let j=-2;j<=2;j++)taken.fill(1,i+j*K-2,i+j*K+3);
  const path=new Path2D(),coords=[];
  let length=0,px,py;
  for(const [idx,i] of row.entries()){
   if(idx%2&&idx<row.length-1)continue;
   const x=x0+(i%K+.5)*res,y=y0+((i/K|0)+.5)*res;
   if(!idx)path.moveTo(x,y);
   else{
    path.quadraticCurveTo(px,py,(px+x)*.5,(py+y)*.5);
    length+=Math.hypot(x-px,y-py);
   }
   coords.push([x,y,length]);px=x;py=y;
  }
  path.lineTo(px,py);
  const n=chosen.length,start=n<5?-.046+.096*n:.435+(n-5)*.0145;
  chosen.push({path,length,coords,start,end:start+Math.min(.318,.128+length/W*3.45),power:.46+.54*strength,strength:n<5?.96:.79,lead:true});
 }
 return chosen;
}
export function glint(g,line,at,accent,q){
 const row=line.coords,d=line.length*at;
 let i=1;while(i<row.length-1&&row[i][2]<d)i++;
 const [x1,y1,a]=row[i-1],[x2,y2,b]=row[i],u=Math.min(1,(d-a)/(b-a||1));
 const x=x1+(x2-x1)*u,y=y1+(y2-y1)*u;
 g.save();g.globalAlpha=Math.sin(at*Math.PI)**.6;
 g.translate(x,y);g.scale(1/q,1/q);g.fillStyle=accent;
 g.shadowColor=accent;g.shadowBlur=7;
 g.beginPath();g.arc(0,0,4.6,0,Math.PI*2);g.fill();
 g.fillStyle='#fffbf4';g.beginPath();g.arc(0,0,2.4,0,Math.PI*2);g.fill();
 g.restore();
}
