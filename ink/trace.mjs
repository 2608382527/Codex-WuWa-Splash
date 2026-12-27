// A local, bounded trace for ink on a plain background. This estimates a
// reading order, since a bitmap has no information about actual pen lifts.
function bitmap(rgba,w,h,adjustment){
 const gray=new Uint8Array(w*h),hist=new Uint32Array(256);
 let edge=0,n=0,alpha=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4;
  if(rgba[i+3]<48)alpha++;
  if(x>1&&y>1&&x<w-2&&y<h-2)continue;
  edge+=rgba[i]*.299+rgba[i+1]*.587+rgba[i+2]*.114;n++
 }
 const transparent=alpha>w*h*.2,light=edge/n>127;
 let sum=0;
 for(let j=0;j<gray.length;j++){
  const i=4*j,v=rgba[i]*.299+rgba[i+1]*.587+rgba[i+2]*.114;
  const value=transparent?rgba[i+3]:Math.round((light?255-v:v)*rgba[i+3]/255);
  gray[j]=value;hist[value]++;sum+=value;
 }
 let threshold=128,peak=0,left=0,num=0;
 for(let i=0;i<255;i++){
  left+=hist[i]*i;num+=hist[i];if(!num||num===gray.length)continue;
  const score=(left*gray.length-sum*num)**2/(num*(gray.length-num));
  if(score>peak){threshold=i;peak=score}
 }
 const boundary=Math.min(251,Math.max(6,threshold-adjustment));
 let count=0;
 for(let i=0;i<gray.length;i++){
  const x=i%w;
  gray[i]=Number(i>=w&&i<gray.length-w&&x!==0&&x!==w-1&&gray[i]>boundary);
  count+=gray[i]
 }
 if(count<8)throw Error('没有识别到笔迹。试试深色签名配白底，或透明底的图片。');
 if(count>w*h*.49)throw Error('画面太满，请导入纯色或透明背景上的签名。');
 return gray;
}

// Thin both sides of a stroke in alternating passes, preserving connectivity.
function thin(img,w){
 const work=new Uint32Array(img.length);
 for(let step=0;step<80;step++){
  let total=0;
  for(let pass=0;pass<2;pass++){
   let n=0;
   for(let k=w+1;k<img.length-w-1;k++){
    if(!img[k])continue;
    const a=img[k-w],b=img[k-w+1],c=img[k+1],d=img[k+w+1],e=img[k+w],f=img[k+w-1],g=img[k-1],h=img[k-w-1];
    const neighbors=a+b+c+d+e+f+g+h;
    if(neighbors<2||neighbors>6)continue;
    if(pass===0?c*e*(a+g):a*g*(c+e))continue;
    const arcs=(!a&&b)+(!b&&c)+(!c&&d)+(!d&&e)+(!e&&f)+(!f&&g)+(!g&&h)+(!h&&a);
    if(arcs===1)work[n++]=k;
   }
   for(let i=0;i<n;i++)img[work[i]]=0;
   total+=n
  }
  if(!total)break;
 }
}
function pathsOf(img,w,h,original){
 const offsets=[1,w+1,w,w-1,-1,-w-1,-w,1-w];
 const vertices=new Map(),all=[];
 const dot=i=>offsets.filter(d=>original[i+d]).length>=5;
 for(let x=1;x<w-1;x++)for(let y=1;y<h-1;y++){
  const i=y*w+x;
  if(!img[i])continue;
  let bits=0;
  for(let k=0;k<8;k++){
   if(!img[i+offsets[k]])continue;
   if((k&1)&&(img[i+offsets[k-1]]||img[i+offsets[(k+1)%8]]))continue;
   bits|=1<<k
  }
  if(bits)vertices.set(i,bits);
  else if(dot(i))all.push([[x,y]])
 }
 if(all.length>360)throw Error('背景噪点太多，请用纯色或透明底的签名。');
 for(const endsOnly of [true,false]){
  for(const [i] of vertices){
   let bits=vertices.get(i);
   if(endsOnly&&(bits&(bits-1)))continue;
   while(bits){
    const points=[];
    let k=i,prev=-1;
    do{
     points.push([k%w,Math.floor(k/w)]);
     const next=vertices.get(k);
     let dir=-1,best=10;
     for(let d=0;d<8;d++){
      const diff=prev===-1?0:Math.min(Math.abs(d-prev),8-Math.abs(d-prev));
      if((next&(1<<d))&&diff<best){dir=d;best=diff}
     }
     if(dir===-1)break;
     vertices.set(k,next&~(1<<dir));k+=offsets[dir];prev=dir;
     vertices.set(k,vertices.get(k)&~(1<<((dir+4)%8)));
    }while(true);
    if(points.length>=3||(points.length===2&&dot(i)))all.push(points);
    if(all.length>360)throw Error('细节太多了。请只保留签名，去掉纸张纹理和照片背景。');
    bits=vertices.get(i)
   }
  }
 }
 if(!all.length)throw Error('没有找到清晰的线条。请换一张对比度高的签名。');
 // Arrange independent marks from left to right. The last pen stroke
 // should start the exit on the right, even if a loop was traced last.
 for(const p of all)if(p[0][0]>p.at(-1)[0])p.reverse();
 return all.sort((a,b)=>a[0][0]-b[0][0]||a[0][1]-b[0][1]);
}
export function trace(rgba,w,h,adjustment=0){
 if(!(w>3&&h>3)||w*h>350000||rgba.length!==w*h*4)throw Error('签名图尺寸不正确。');
 const img=bitmap(rgba,w,h,adjustment);
 const original=img.slice();thin(img,w);
 const paths=pathsOf(img,w,h,original);
 const unit=480/w;
 return paths.map(points=>{
  // Smooth pixel stair-steps but keep both endpoints.
  const line=[];
  for(let i=0;i<points.length;i+=2){
   const [x,y]=points[i],p=points[i-1]||points[i],q=points[i+1]||points[i];
   line.push(i===0||i===points.length-1?[x*unit,y*unit]:
      [(p[0]+2*x+q[0])*unit/4,(p[1]+2*y+q[1])*unit/4])
  }
  if(points.length%2===0)line.push(points.at(-1).map(v=>v*unit));
  return line
 });
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 self.onmessage=({data:{rgba,w,h,adjustment}})=>{
  try{self.postMessage({paths:trace(rgba,w,h,adjustment)})}
  catch(error){self.postMessage({error:error.message})}
 }
}
