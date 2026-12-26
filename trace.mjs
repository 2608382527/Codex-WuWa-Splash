// Runtime fallback for a local still without an artist-prepared ink atlas.
// Working at 960 pixels keeps the first frame independent of source resolution.
export function traceStill(photo,profile){
 const w=960,h=Math.min(1500,Math.max(90,Math.round(w*photo.height/photo.width)));
 const atlas=document.createElement('canvas');atlas.width=w;atlas.height=h;
 const g=atlas.getContext('2d',{willReadFrequently:true});
 g.drawImage(photo,0,0,w,h);
 const frame=g.getImageData(0,0,w,h),data=frame.data,n=w*h;
 const lum=new Float32Array(n),edge=new Uint8Array(n),seeds=[];
 const [cx,cy]=profile.start||profile.focus;
 const x0=Math.round(w*cx),y0=Math.round(h*cy);
 for(let i=0;i<n;i++)lum[i]=.28*data[4*i]+.61*data[4*i+1]+.11*data[4*i+2];
 const norm=q=>Math.round(255*Math.max(0,Math.min(1,q)));
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
  if(x>1&&x<w-2&&y>1&&y<h-2){
    const a=lum[i+1]-lum[i-1],b=lum[i+w]-lum[i-w];
    if(a*a+b*b>635){edge[i]=Math.min(255,Math.sqrt(a*a+b*b));seeds.push(i)}
  }
  const dx=x/w-cx,dy=y/h-cy;
  const grain=.028*Math.sin(.032*x+.014*y)+.012*Math.cos(.071*y-.05*x);
  const radius=Math.sqrt(dx*dx*2.5+dy*dy*.77)+grain;
  const c=i*4;
  data[c]=norm((.47-radius)*7);data[c+1]=norm(radius*1.6+grain);data[c+2]=norm(.88*radius+.12*y/h+grain);data[c+3]=255;
 }
 g.putImageData(frame,0,0);
 const d=i=>Math.hypot(i%w-x0,Math.floor(i/w)-y0);
 const lines=[];
 for(const seed of seeds){
   if(!edge[seed])continue;
   let i=seed,pts=[],power=edge[seed],prev=w;
   while(pts.length<152){
     pts.push(i%w,Math.floor(i/w));edge[i]=0;
     let next=0,best=0;
     for(const offset of [1,-1,w,-w,w-1,w+1,1-w,-1-w]){
       const v=edge[i+offset]*(prev===offset?1.4:1);
       if(v>best){best=v;next=offset}
     }
     if(!next)break;
     i+=next;prev=next;
   }
   if(pts.length>6)lines.push([.16+.84*power/255,d(seed),pts.length/2,pts]);
 }
 lines.sort((a,b)=>a[1]-b[1]);
 const first=lines.slice(0,6).map(row=>{
    const r=[];for(let j=0;j<row[3].length;j+=2)r.push([row[3][j]*1920/w,row[3][j+1]*1920/w]);return r
 });
 return [{w,h,x:x0,y:y0,first,lines:lines.slice(0,4300)},atlas];
}
