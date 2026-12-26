// An editor session owns one low-resolution alpha layer. The full-size
// photograph and the animation renderer never change during a brush stroke.
export function openRetouch(src,matte,commit){
 const $=id=>document.getElementById(id);
 const dialog=$('retouch'),view=$('paint'),w=matte.width,h=matte.height;
 view.width=w;view.height=h;
 const ctx=view.getContext('2d'),cached=document.createElement('canvas');
 cached.width=w;cached.height=h;cached.getContext('2d').drawImage(src,0,0,w,h);
 const layer=document.createElement('canvas');layer.width=w;layer.height=h;
 const g=layer.getContext('2d',{willReadFrequently:true});
 let tool=0,pointer,prev,saved=[],frame=0,dirty=false;
 function render(){frame=0;ctx.drawImage(cached,0,0);ctx.drawImage(layer,0,0)}
 function update(values){
  const data=g.createImageData(w,h);
  for(let i=0;i<values.length;i++){
   const u=4*i;data.data[u]=8;data.data[u+1]=46;data.data[u+2]=51;data.data[u+3]=Math.round((255-values[i])*.78);
  }
  g.putImageData(data,0,0);render();
 }
 function save(){
  if(saved.length===8)saved.shift();
  saved.push(g.getImageData(0,0,w,h));$('paintUndo').disabled=false;dirty=true;
 }
 function choose(n){tool=n;$('paintAdd').setAttribute('aria-pressed',n===0);$('paintRemove').setAttribute('aria-pressed',n===1)}
 function dab(e){
  const rect=view.getBoundingClientRect(),x=(e.clientX-rect.left)*w/rect.width,y=(e.clientY-rect.top)*h/rect.height;
  const r=+$('brush').value*Math.min(w,h)/1000;
  const [px,py]=prev||[x,y],steps=Math.max(1,Math.ceil(Math.hypot(x-px,y-py)/Math.max(.6,r*.4)));
  g.globalCompositeOperation=tool?'source-over':'destination-out';
  for(let j=1;j<=steps;j++){
   const cx=px+(x-px)*j/steps,cy=py+(y-py)*j/steps;
   const col=g.createRadialGradient(cx,cy,0,cx,cy,r);
   col.addColorStop(0,'#082e33');col.addColorStop(.62,'#082e33');col.addColorStop(1,'#082e3300');
   g.fillStyle=col;g.fillRect(cx-r,cy-r,2*r,2*r);
  }
  prev=[x,y];if(!frame)frame=requestAnimationFrame(render);
 }
 view.onpointerdown=e=>{
  if(pointer!=null||e.button!==0||!e.isPrimary)return;
  save();pointer=e.pointerId;view.setPointerCapture(pointer);dab(e);
 };
 view.onpointermove=e=>{if(pointer===e.pointerId)dab(e)};
 view.onpointercancel=view.onpointerup=view.onlostpointercapture=e=>{
  if(pointer===e.pointerId){pointer=prev=null}
 };
 $('paintAdd').onclick=()=>choose(0);$('paintRemove').onclick=()=>choose(1);
 $('paintUndo').disabled=true;
 $('paintUndo').onclick=()=>{
  if(!saved.length)return;
  g.putImageData(saved.pop(),0,0);$('paintUndo').disabled=!saved.length;render();
 };
 $('paintCancel').onclick=()=>dialog.close();
 $('paintApply').onclick=()=>{
  if(!dirty){dialog.close();return}
  const d=g.getImageData(0,0,w,h).data,alpha=new Uint8Array(w*h);
  for(let i=0;i<alpha.length;i++)alpha[i]=Math.max(0,Math.round(255-d[i*4+3]/.78));
  dialog.close();commit({...matte,alpha});
 };
 dialog.onclose=()=>{
  cancelAnimationFrame(frame);view.width=cached.width=layer.width=1;saved=[];
  view.onpointerdown=view.onpointermove=view.onpointerup=view.onpointercancel=view.onlostpointercapture=null;
  for(const id of ['paintAdd','paintRemove','paintUndo','paintCancel','paintApply'])$(id).onclick=null;
  dialog.onclose=null;
 };
 choose(0);update(matte.alpha);dialog.showModal();
}
