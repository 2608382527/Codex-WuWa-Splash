const $=id=>document.getElementById(id);
const trims=new WeakMap();
// Flag only continuous, near-black, opposing margins. Never crop automatically.
function detectBars(image){
 if(trims.has(image))return trims.get(image);
 const width=320,height=240,c=Object.assign(document.createElement('canvas'),{width,height});
 const ctx=c.getContext('2d',{willReadFrequently:true});
 ctx.fillStyle='white';ctx.fillRect(0,0,width,height);ctx.drawImage(image,0,0,width,height);
 const pixels=ctx.getImageData(0,0,width,height).data;
 function edge(horizontal,rev){
  const a=horizontal?height:width,b=horizontal?width:height;
  let n=0;
  for(;n<a*.4;n++){
   let bright=0;
   for(let i=0;i<b;i++){
    const v=rev?a-1-n:n,pos=4*(horizontal?v*width+i:i*width+v);
    if(Math.max(pixels[pos],pixels[pos+1],pixels[pos+2])>14)bright++;
   }
   if(bright>b*.016)break;
  }
  return n>=2&&n<a*.4?n/a:0;
 }
 let x=edge(false,false),r=edge(false,true),y=edge(true,false),b=edge(true,true);
 if(!x||!r)x=r=0;
 if(!y||!b)y=b=0;
 const rect=x||y?[x,y,1-x-r,1-y-b]:null;
 trims.set(image,rect);return rect;
}
export function cropped(image,rect){
 if(!rect)return image;
 const [x,y,w,h]=rect.map((v,i)=>Math.round(v*(i%2?image.height:image.width)));
 const canvas=Object.assign(document.createElement('canvas'),{width:w,height:h});
 canvas.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);
 return canvas;
}
export function applyRepair(image,issues,marks){
 const rect=issues.find(item=>item.rect)?.rect;
 if(!rect)return;
 const xy=p=>p.map((n,i)=>Math.min(.998,Math.max(.002,(n-rect[i])/rect[i+2])));
 return {image:cropped(image,rect),rect,marks:{ink:xy(marks.ink),subject:xy(marks.subject)}};
}
export function inspect({image,scene,plan,mix,enabled}){
 const checks=[],rect=detectBars(image);
 const padded=scene.rect.some((v,i)=>i<2&&v>.001);
 checks.push(rect?{rect,warn:true,message:'原图两侧或上下可能有黑边，可裁去后再检查。'}:{message:padded?'画幅不同，已用原图虚化填满留边':'画面已铺满，未发现成对黑边'});
 const missing=plan.clips.filter(v=>!v.buffer);
 if(enabled&&(!plan.clips.length||missing.length)){
  checks.push({warn:true,sound:true,message:missing.length?missing.map(v=>'第'+(v.index+1)+'句').join('、')+'未配录音，将只显示字幕。':'已开启声音，尚未添加对白，导出将无声。'});
 }else checks.push({message:mix?plan.clips.length+' 句录音已就绪，已对齐时间轴':'未开启声音，本次导出无声'});
 checks.push({message:plan.clips.some(v=>Array.from(v.text).length>14)?'长字幕已自动折行，最多三行':'字幕在安全区域内'});
 const end=plan.clips.at(-1);
 const warn=plan.end>45||!!end&&end.start+end.seconds>plan.end-.15;
 checks.push({message:warn?'请在时间轴缩短对白或提前入场。':'时长 '+plan.end.toFixed(2)+' 秒 · 已预留收尾画面',warn});
 if(!window.VideoEncoder||!window.VideoFrame)checks.push({warn:true,message:'当前浏览器缺少视频编码能力，建议改用新版桌面 Edge 或 Chrome。'});
 const fix=$('fix');fix.hidden=!rect;fix.textContent='裁去检测到的黑边';
 $('health').replaceChildren(...checks.map(row=>{
  const li=document.createElement('li');li.textContent=row.message;li.dataset.warn=String(!!row.warn);return li;
 }));
 return checks;
}
