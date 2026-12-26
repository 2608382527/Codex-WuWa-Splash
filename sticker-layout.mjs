// The poster coordinates refer to the uncropped frame. Protect the eyes and
// expressions on both sides of a group, even when segmentation selects one.
const portraits={
 cal01:[[48,27,5,8],[45,45,5,7],[69,45,5,8]],
 cal02:[[40,35,4,6],[50,35,4,6]],cal03:[[59,40,4,7],[78,16,5,8]],
 cal04:[[47,30,5,7],[68,44,6,10]],cal05:[[32,27,4,6],[45,37,5,7]],
 cal06:[[36,28,6,9],[65,45,4,6]],cal07:[[50,43,5,7],[73,21,5,8]],
 cal08:[[47,26,4,6],[59,25,4,6],[75,31,4,6]],
 cal09:[[12,30,3,5],[41,33,3,5],[66,37,7,9]],
 cal10:[[49,15,4,6],[60,23,4,6],[83,10,4,6]],
 cal11:[[52,17,4,6],[63,57,5,7]],cal12:[[42,18,5,7],[74,37,7,10]],
 map:[[28,50,11,14],[72,41,12,16]],
 camera:[[26,42,9,11],[47,69,6,8],[53,32,5,6],[77,47,10,12]],
 letter:[[38,23,5,7],[48,54,6,8],[28,64,4,7]],
 bubble:[[34,34,7,11]],twins:[[47,26,6,8],[66,67,5,8]],
 dawn:[[47,19,6,9],[27,73,6,8]],summer:[[46,27,6,9]],
 fantasy:[[53,29,7,10]]
};

// A single small pass per click. Estimate the cost of covering an area using
// edges, warm highlights and foreground probability. No frame-by-frame search.
function detailField(photo,rect,matte){
 const w=132,h=Math.round(w*photo.height/photo.width);
 const c=Object.assign(document.createElement('canvas'),{width:w,height:h});
 const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';
 g.drawImage(photo,0,0,w,h);
 const p=g.getImageData(0,0,w,h).data;
 const l=new Float32Array(w*h),field=new Float32Array(w*h);
 for(let i=0;i<l.length;i++){
  const r=p[i*4],green=p[i*4+1],b=p[i*4+2];
  l[i]=(r+2*green+b)/4;
  if(r>155&&r>green+7&&green>b-5&&green-b<62&&r-green<78)field[i]+=.9;
  if(matte){
   const x=((i%w+.5)/w-rect[0])/rect[2],y=((Math.floor(i/w)+.5)/h-rect[1])/rect[3];
   if(x>=0&&x<1&&y>=0&&y<1)field[i]+=2.6*matte.alpha[Math.floor(y*matte.height)*matte.width+Math.floor(x*matte.width)]/255;
  }
 }
 for(let i=w+1;i<l.length-w-1;i++)
  field[i]+=Math.min(2,Math.hypot(l[i+1]-l[i-1],l[i+w]-l[i-w])/47);
 return (x,y,r)=>{
  const a=Math.round(w*x/100),b=Math.round(h*y/100),s=Math.ceil(w*r/100);
  let sum=0,n=0;
  for(let dy=-s;dy<=s;dy+=2)for(let dx=-s;dx<=s;dx+=2){
   if(dx*dx+dy*dy>s*s)continue;
   sum+=field[(b+dy)*w+a+dx]||0;n++;
  }
  return sum/Math.max(1,n);
 };
}

export function stickerSites({width,height,rect,photo},marks,count,id,view=[0,0,1,1]){
 const aspect=width/height,guards=[],occupied=[],sites=[];
 const cost=photo?detailField(photo,rect,marks.off?null:marks.matte):()=>0;
 const protect=([u,v],a,b,weight)=>guards.push([100*(rect[0]+u*rect[2]),100*(rect[1]+v*rect[3]),a*rect[2],b*rect[3],weight]);
 for(const [x,y,rx,ry] of portraits[id]||[])
  protect([(x/100-view[0])/view[2],(y/100-view[1])/view[3]],rx/view[2],ry/view[3],110);
 for(const p of [marks.ink,marks.bridge,marks.subject,marks.secondary]){
  if(p)protect(p,5,8,20);
 }
 for(const l of marks.layers||[])if(!l.hidden&&(l.type==='image'||l.type.startsWith('sticker_')))
  occupied.push([l.x,l.y,l.scale/2]);
 const targets=[[13,26],[87,32],[83,64],[15,63],[38,15],[65,16]];
 for(let j=0;j<count;j++){
  const scale=Math.round((j?11:14)*Math.min(1.48,1.78/aspect)),r=scale/2;
  const [u,ty]=targets[j%targets.length],tx=marks.subject[0]>.5?u:100-u;
  let best=Infinity,choice;
  for(let y=Math.ceil(r*aspect+3);y<=76-r*aspect;y+=3)for(let x=Math.ceil(r+2);x<=98-r;x+=3){
   let score=4*cost(x,y,r)+Math.hypot(x-tx,(y-ty)/aspect)*.095;
   // Reserve the bottom quarter for subtitles and the Codex indicator.
   for(const [cx,cy,a,b,penalty] of guards){
    const d=Math.hypot(Math.max(0,Math.abs(cx-x)-a),Math.max(0,Math.abs(cy-y)-b-1.5)/aspect);
    if(d<r+2)score+=penalty*(1+(r+2-d)/(r+2));
   }
   for(const [cx,cy,s] of occupied){
    const d=Math.hypot(cx-x,(cy-y)/aspect);
    score+=Math.max(0,r+s+4-d)*12;
   }
   if(score<best){choice={x,y,scale};best=score}
  }
  sites.push(choice);occupied.push([choice.x,choice.y,r]);
 }
 return sites;
}
