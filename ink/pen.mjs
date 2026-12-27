import {isTravel,badgePath,track,motion,pointAt,moments} from './travel.mjs?v=2.0';
import {landscape,light,star} from './scenery.mjs?v=2.0';
import {byLength,defaultText,lettering,measure,sample} from './hand.mjs?v=2';
import {palettes} from './library.mjs?v=2';
import {cap,ease as curve,colorsOn as stops,defaultTurn,exitPoint,reveal,timeline} from './turns.mjs?v=2.0';
export {defaultText,lettering,supports} from './hand.mjs?v=2';
export {palettes} from './library.mjs?v=2';
export const sections=timeline(defaultTurn).cuts;
const {hypot,min,max,sin,cos,PI}=Math,lerp=(a,b,t)=>a+(b-a)*t;

function slice(g,path,from,to){
 let last;
 const a=path.points;
 if(from<=0){last=a[0];g.moveTo(last[0],last[1])}
 for(let i=1;i<a.length;i++){
  const p=a[i-1],q=a[i];
  if(q[2]<from)continue;
  if(!last){
   const u=(from-p[2])/(q[2]-p[2]);g.moveTo(lerp(p[0],q[0],u),lerp(p[1],q[1],u));
  }
  if(q[2]<=to){g.lineTo(q[0],q[1]);last=q}
  else{
   const u=(to-p[2])/(q[2]-p[2]);last=[lerp(p[0],q[0],u),lerp(p[1],q[1],u)];
   g.lineTo(...last);break;
  }
 }
 if(a.length===1)g.lineTo(a[0][0]+.03,a[0][1]);
 return last
}
function outline(){
 // Rounded lobes, with matched tangents across the last seam.
 const points=[];
 for(let i=0;i<=420;i++){
  const a=i/420*PI*2+PI*.61,phase=Math.cos(6*(a+.14));
  const r=.988-.127*Math.pow((1+phase)/2,1.67);
  points.push([cos(a)*r,sin(a)*r]);
 }
 return byLength(points)
}
const ring=outline();
function cloud(g,r,end=1,start=0){
 g.save();g.scale(r,r);g.beginPath();slice(g,ring,start*ring.len,end*ring.len);g.closePath();g.restore()
}
function cursor(g,s,k,ink){
 g.save();g.scale(s,s);g.lineCap=g.lineJoin='round';g.lineWidth=.092;g.strokeStyle=ink;
 const u=curve(0,.7,k)*2;
 if(u>0){
  g.beginPath();g.moveTo(-.37,-.27);
  if(u<1)g.lineTo(-.37+.22*u,-.27+.27*u);
  else{g.lineTo(-.15,0);g.lineTo(-.15-.22*(u-1),.27*(u-1))}
  g.stroke()
 }
 if(k>.57){g.beginPath();g.moveTo(-.02,.267);g.lineTo(-.02+.39*curve(.57,1,k),.267);g.stroke()}
 g.restore();
}
function logo(g,r,colors,only){
 g.save();g.lineJoin=g.lineCap='round';
 cloud(g,r);g.strokeStyle=stops(g.createLinearGradient(-r,0,r,0),colors);g.lineWidth=r*.091;
 g.fillStyle=only?'#0a0b15':'#131621';g.fill();g.stroke();
 cursor(g,r,1,'#fff');g.restore()
}
function endPlate(g,w,h,ending,picture,colors,old){
 g.save();
 if(ending==='photo'&&picture){
  const z=max(w/picture.width,h/picture.height),a=z*picture.width,b=z*picture.height;
  g.fillStyle='#11131c';g.fillRect(0,0,w,h);g.imageSmoothingQuality='high';g.drawImage(picture,(w-a)/2,(h-b)/2,a,b);
 }else if(ending==='hold'){
  g.fillStyle='#080912';g.fillRect(0,0,w,h);g.translate(w/2,h/2);
  logo(g,min(w*.125,h*.13),colors,true)
 }else{
  const dark=ending==='dark';
  g.fillStyle=dark?'#090b10':'#fafafa';g.fillRect(0,0,w,h);
  const s=min(w*.126,h*.122);
  g.translate(w/2,h/2);g.fillStyle=dark?'#fafafa':'#16181c';
  g.font='600 '+s+'px "Segoe UI",system-ui,sans-serif';
  g.textAlign='center';g.textBaseline='alphabetic';
  const bounds=g.measureText('Codex'),r=.54*s,gap=s*.27;
  g.fillText('Codex',old?0:r+gap/2,(bounds.actualBoundingBoxAscent-bounds.actualBoundingBoxDescent)*.5);
  if(!old){g.translate(-(bounds.width+gap)/2,0);logo(g,r,colors,false)}
 }
 g.restore()
}

function flick(g,w,h,x,y,t,pen,colors){
 if(t<=0)return;
 const travel=cap(t),n=56; // A single tapered shape avoids seams at partial opacity.
 g.save();g.lineCap='round';g.lineJoin='round';g.globalAlpha*=1-curve(1,1.44,t);
 const gradient=g.createLinearGradient(x,y,w,y);
 g.fillStyle=stops(gradient,[colors.at(-1),colors.at(-1),colors[0]]);
 let [a,b]=[x,y];const side=[];
 g.beginPath();
 for(let i=1;i<=n;i++){
  const s=i/n*travel;
  const [px,py]=exitPoint(w,h,x,y,s);
  const dx=px-a,dy=py-b,k=.5*max(.65,pen*(1-.94*s))/max(.001,hypot(dx,dy));
  if(i===1){g.moveTo(x+dy*k,y-dx*k);side.push([x-dy*k,y+dx*k])}
  g.lineTo(px+dy*k,py-dx*k);side.push([px-dy*k,py+dx*k]);a=px;b=py
 }
 for(let i=side.length-1;i>=0;i--)g.lineTo(...side[i]);
 g.closePath();g.fill();
 if(t<1){
  const r=min(w,h)*.036,glow=g.createRadialGradient(a,b,0,a,b,r);
  glow.addColorStop(0,'#fffdf4f0');glow.addColorStop(.2,colors[0]+'90');glow.addColorStop(1,colors.at(-1)+'00');
  g.fillStyle=glow;g.fillRect(a-r,b-r,r*2,r*2)
 }
 g.restore();
}
export function needsPaper(colors){
 return colors.every(c=>{
  const [r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  return .299*r+.587*g+.114*b<105
 })
}
export function createInk(canvas,{text=defaultText,free,colors=palettes[0][1],weight=1,
  scale=1,ornament='none',turn=defaultTurn,paper='auto',ending='light',picture,duration=8}={}){
 const g=canvas.getContext('2d',{alpha:false}),w=canvas.width,h=canvas.height;
 const type=lettering(text,free,{aspect:w/h,ornament});
 const {size,mx,my,tx,ty,pen}=measure(type,w,h,scale,weight,!!free?.length);
 const walk=isTravel(turn)?track({width:w,height:h,x:tx,y:ty,key:turn}):null;
 const old=turn==='loop',R=min(w*.112,h*.116);
 const linear=(a,b)=>stops(g.createLinearGradient(a,0,b,0),colors);
 const plate=()=>endPlate(g,w,h,ending,picture,colors,old||!!walk);
 const bg=g.createRadialGradient(w*.52,h*.39,0,w*.52,h*.39,max(w,h)*.68);
 const ivory=paper==='ivory'||(paper==='auto'&&needsPaper(colors));
 bg.addColorStop(0,ivory?'#fffdfa':'#0d0e19');bg.addColorStop(.65,ivory?'#f7f4f0':'#06070f');bg.addColorStop(1,ivory?'#f1ede9':'#030409');
 const ax=ring.points[0][0]*R,ay=ring.points[0][1]*R;
 const sx=min(tx+R*.88,w*.474),sy=ty+R*.43;
 const flourish=old?byLength(sample(['M',tx,ty,'C',tx+R*.35,ty-R*.35,sx,ty+R*.16,sx,sy,
  'C',sx,sy+R*.9,R*.75,ay+R*.46,ax,ay].map(v=>typeof v==='number'?v.toFixed(3):v).join(' '))[0]):null;
 function drawText(t,sweep=0){
  const progress=cap((t-.019)/(old ? .501 : .521));
  const travel=type.total*(.83*progress+.17*curve(0,1,progress));
  if(sweep>=1)return;
  g.save();g.scale(size,size);g.translate(-mx,-my);
  g.strokeStyle=linear(type.x0,type.x0+type.width);g.lineWidth=pen/size;g.globalAlpha*=1-.82*sweep;
  g.beginPath();let pt;
  const start=sweep*type.total;
  for(const line of type.lines){
   if(travel<=line.start)break;
   if(start>=line.stop)continue;
   pt=slice(g,line,max(0,start-line.start),travel-line.start);
  }
  g.stroke();
  if(pt&&progress<1){
   const r=max(28,3*pen/size),rg=g.createRadialGradient(pt[0],pt[1],0,pt[0],pt[1],r);
   rg.addColorStop(0,'#fff8eb55');rg.addColorStop(1,'#ffced800');
   g.fillStyle=rg;g.fillRect(pt[0]-r,pt[1]-r,2*r,2*r)
  }
  g.restore();
 }
 function loopBack(t){
  g.save();g.translate(w/2,h/2);g.lineCap=g.lineJoin='round';
  drawText(t,curve(.59,.705,t));
  if(t>.52&&t<.768){
   const left=curve(.684,.768,t),right=curve(.52,.732,t);
   g.save();g.globalAlpha=1-curve(.73,.768,t);
   const grad=g.createLinearGradient(sx,0,ax,0);
   g.strokeStyle=stops(grad,[colors.at(-1),colors[0],colors[1],colors[2]||colors[0]]);
   g.lineWidth=lerp(pen,R*.091,right);
   g.beginPath();slice(g,flourish,left*flourish.len,right*flourish.len);g.stroke();g.restore()
  }
  if(t>=.717){
   const open=ending==='hold'?0:curve(.864,.963,t),grow=curve(.836,.93,t);
   const r=R*(1+.12*grow-.042*Math.sin(PI*curve(.81,.863,t)))+open**2*hypot(w,h)*.71;
   const k=curve(.717,.803,t);
   if(t>.818&&open<1){
    for(let i=0;i<4;i++){
     const u=cap((t-.831-.009*i)/.112);
     if(!u||u>=1||ending==='hold')continue;
     cloud(g,R+u*u*hypot(w,h)*.78);
     g.globalAlpha=.35*sin(PI*u);g.strokeStyle=linear(-r,r);
     g.lineWidth=max(1.25,R*.032);g.stroke()
    }
    g.globalAlpha=1
   }
   const opacity=curve(.791,.818,t)*(ending==='hold'?1:1-curve(.858,.882,t));
   if(opacity>0){
    g.globalAlpha=opacity;cursor(g,r,curve(.782,.829,t),ivory?'#182030':'#ffffff');g.globalAlpha=1
   }
   if(open>0){
    g.save();cloud(g,max(.001,r*(1-(1-open)**6)-R*.034));g.clip();g.translate(-w/2,-h/2);
    plate();g.restore();
   }
   if(open<1){
    g.save();g.scale(r,r);g.lineWidth=R*.092/r;g.strokeStyle=linear(-1,1);
    g.beginPath();slice(g,ring,0,k*ring.len);if(k>=1)g.closePath();g.stroke();g.restore();
   }
  }
  g.restore()
 }
 function longTake(t){
  if(t>=moments.finish&&ending!=='hold'){plate();return}
  const m=motion(walk,t),{r,end,route}=walk;
  const cx=w/2-m.camera,cy=h/2;
  const night=curve(.43,.685,t),shine=curve(.40,.57,t)*(1-curve(.744,.879,t));
  if(ivory&&night>0){
   g.save();g.fillStyle='#070812';g.globalAlpha=night;g.fillRect(0,0,w,h);g.restore()
  }
  landscape(g,walk,m,t,colors,shine);
  g.save();g.translate(cx,cy);g.lineCap=g.lineJoin='round';
  if(cx+type.width*size/2+pen>=0)drawText(t*(.54/moments.write));
  if(t<moments.launch){g.restore();return}
  const markColors=needsPaper(colors)?colors.map(c=>{
   return '#'+[1,3,5].map(k=>Math.round(143+parseInt(c.slice(k,k+2),16)*.437).toString(16).padStart(2,'0')).join('')
  }):colors;
  if(m.trim<m.head){
   const line=g.createLinearGradient(tx,ty,end+badgePath.points[0][0]*r,badgePath.points[0][1]*r);
   stops(line,[colors.at(-1),...markColors.slice(1).reverse(),markColors[0]]);
   g.beginPath();slice(g,route,m.trim,m.head);
   g.strokeStyle=line;g.lineWidth=lerp(pen,r*.083,curve(.47,.694,t));
   if(turn==='sea'){
    g.save();g.globalAlpha=.15*shine;
    // The reflected wake belongs to the foreground water, not a second pen.
    g.beginPath();
    for(let j=0;j<route.points.length;j+=4){
     const [x,y,l]=route.points[j];if(l<m.trim||l>m.head)continue;
     const yy=.33*h-y*.44+sin(x/h*119+t*43)*r*.056;
     g.moveTo(x,yy);g.lineTo(x+.018*w,yy)
    }
    g.lineWidth=r*.019;g.stroke();g.restore();
    g.beginPath();slice(g,route,m.trim,m.head)
   }
   if(turn!=='night'){
    g.save();g.globalAlpha=.085;g.lineWidth*=3.8;g.stroke();g.restore()
   }
   g.stroke()
  }
  let [px,py]=pointAt(route,m.head);
  g.translate(end,0);
  const open=ending==='hold'?0:curve(moments.open,moments.finish,t);
  const radius=r+open**2*hypot(w,h)*.69;
  if(t>=moments.join){
   if(open>0){
    g.save();cloud(g,radius*.987);g.clip();g.translate(-(end+cx),-cy);plate();g.restore()
   }
   g.save();g.scale(radius,radius);
   const stroke=g.createLinearGradient(badgePath.points[0][0],-1,.12,1);
   g.strokeStyle=stops(stroke,markColors);
   g.lineWidth=r*.083/radius;
   g.beginPath();slice(g,badgePath,0,m.length);if(m.ring>=1)g.closePath();
   g.stroke();g.restore();
   const [x,y]=pointAt(badgePath,m.length);px=end+x*radius;py=y*radius;
   if(t>.788&&open<.1){
    g.globalAlpha=curve(.788,.813,t)*(1-curve(.885,.907,t));
    cursor(g,r,curve(.788,moments.badge,t),'#ffffff');g.globalAlpha=1
   }
  }
  g.translate(-end,0);
  if(t<moments.close+.019){
   const alpha=curve(.471,.486,t)*(1-curve(.803,.830,t));
   const tone=markColors.at(-1);
   light(g,px,py,r*.305,tone,.49*alpha);
   g.fillStyle='#fffef6';g.globalAlpha=alpha;
   g.beginPath();g.arc(px,py,r*.039,0,2*PI);g.fill();
   if(turn!=='night')star(g,px,py,r*.112,.8)
  }
  g.restore()
 }
 return function draw(time){
  const t=cap(time/duration),u=cap((t-.645)/.24);
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
  if(!old&&!walk&&u>=1){plate();return}
  g.fillStyle=bg;g.fillRect(0,0,w,h);
  if(walk){longTake(t);return}
  if(old){loopBack(t);return}
  const pull=turn==='page' ? .092*curve(.615,.88,t) : 0;
  g.save();g.translate(w*(.5+pull),h/2);g.lineCap=g.lineJoin='round';
  if(turn==='dissolve')g.globalAlpha=1-curve(.02,.49,u);
  drawText(t);
  if(turn!=='dissolve'&&turn!=='orbit'&&t>.595&&t<.80)
   {g.translate(-w/2,-h/2);flick(g,w,h,tx+w/2,ty+h/2,(t-.595)/.138,pen,colors)}
  g.restore();
  reveal(g,w,h,u,turn,colors,plate,w/2+tx,h/2+ty)
 }
}
