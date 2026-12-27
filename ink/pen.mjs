import {extras} from './letters.mjs';

// Each stroke follows the centre of a pen, not the outline of a font.
// The joins at the x-height are tangent to the next letter.
const l='M0 -15 C17 -32 41 -76 36 -94 C32 -111 17 -95 11 -67 C2 -24 6 20 37 -8 L44 -15';
const a='M0 -15 C6 -22 11 -52 31 -52 C42 -52 43 -40 40 -37 C39 -51 30 -57 18 -48 C3 -36 0 0 15 0 C30 0 41 -29 44 -49 C39 -27 32 23 64 -15';
const glyphs={...extras,
 h:[66,'M0 -15 C23 -39 43 -93 32 -100 C18 -108 11 -66 7 -40 L1 -1 C12 -30 25 -58 39 -51 C54 -44 28 0 47 0 Q52 0 66 -15'],
 e:[49,'M0 -15 C25 -16 44 -53 25 -52 C2 -51 -3 1 21 1 Q35 1 49 -15'],
 l:[44,l],
 o:[59,'M0 -15 C9 -25 10 -52 29 -52 C9 -52 0 0 22 0 C44 0 54 -52 29 -52 C15 -52 43 -5 59 -15'],
 w:[86,'M0 -15 C9 -24 17 -47 15 -51 C10 -39 4 0 19 0 C34 0 42 -41 43 -51 C37 -33 30 0 47 0 C66 0 76 -53 65 -52 C56 -51 60 -11 86 -15'],
 r:[51,'M0 -15 C13 -27 24 -60 16 -57 C8 -54 9 -37 32 -44 C36 -45 40 -48 37 -42 C26 -19 21 0 33 0 Q40 0 51 -15'],
 d:[68,a.slice(0,a.indexOf(' C39 -27'))+' C49 -72 58 -104 52 -101 C45 -98 36 -32 39 -10 C40 5 53 3 68 -15'],
 c:[49,'M0 -15 C8 -22 16 -64 31 -50 C37 -45 34 -32 31 -36 C33 -43 32 -51 26 -51 C10 -51 0 0 21 0 Q33 1 49 -15'],
 a:[64,a],
 m:[90,'M0 -15 Q13 -31 15 -51 L6 0 C15 -28 25 -52 36 -52 C48 -52 37 -18 35 0 C46 -30 52 -52 62 -52 C80 -52 51 1 71 1 Q79 1 90 -15'],
 x:[55,'M0 -15 C9 -24 12 -52 21 -52 C33 -52 26 0 39 0 Q45 0 55 -15 M47 -52 Q21 -23 6 0'],
 y:[60,'M0 -15 Q12 -31 13 -51 C2 -14 5 0 17 0 C30 0 44 -33 44 -51 C41 -33 33 46 10 46 C-12 46 14 13 33 3 Q48 -3 60 -15'],
 C:[83,'M70 -65 C93 -99 66 -111 40 -92 C6 -67 -5 0 30 0 C55 0 71 -18 83 -35'],
 J:[67,'M3 -75 C44 -113 82 -107 52 -46 C37 -13 13 17 1 8 C-17 -7 40 -4 67 -15']
};
export const defaultText='hello world';
export const supports=s=>[...s].every(c=>c===' '||Object.hasOwn(glyphs,c));
export const palettes=[
 ['光谱',['#ff587e','#ff9760','#ffda71','#98eb92','#62d9ff','#ad99ff','#fc79d1']],
 ['晚霞',['#ff965d','#ffc598','#ff9ca2','#f371ba','#c08dff']],
 ['潮汐',['#54e3b2','#aaffe9','#5fdafa','#8a97ff','#dfacff']],
 ['月白',['#e4e6ff','#feffff','#d5efff','#f1ebff']]
];
export const sections=[0,.6,.721,.867,1];
const {hypot,min,max,sin,cos,PI}=Math,cap=t=>min(1,max(0,t)),lerp=(a,b,t)=>a+(b-a)*t;
const curve=(a,b,t)=>{const u=cap((t-a)/(b-a));return u*u*(3-2*u)};
function byLength(points){
 let n=0,prev;
 const ps=[];
 for(const p of points){
  const d=prev?hypot(p[0]-prev[0],p[1]-prev[1]):0;
  if(d<.0001&&prev)continue;
  n+=d;ps.push([p[0],p[1],n]);prev=p;
 }
 return {points:ps,len:n}
}
export function sample(d,offset=0){
 const tokens=d.match(/[MLCQZ]|-?(?:\d*\.)?\d+/g);
 let i=0,path,paths=[],last;
 const pair=()=>[+tokens[i++]+offset,+tokens[i++]];
 while(i<tokens.length){
  const cmd=tokens[i++];
  if(cmd==='M'){last=pair();paths.push(path=[last]);continue}
  if(cmd==='Z'){path.push(last=path[0]);continue}
  if(cmd==='L'){path.push(last=pair());continue}
  if(!['C','Q'].includes(cmd))throw Error('笔画路径不完整');
  const a=last,b=pair(),c=pair(),e=cmd==='C'?pair():c;
  const steps=max(10,Math.ceil((hypot(a[0]-b[0],a[1]-b[1])+hypot(b[0]-c[0],b[1]-c[1])+hypot(c[0]-e[0],c[1]-e[1]))*.47));
  for(let j=1;j<=steps;j++){
   const t=j/steps,u=1-t;
   path.push([0,1].map(k=>cmd==='C'?a[k]*u**3+3*b[k]*u*u*t+3*c[k]*u*t*t+e[k]*t**3:a[k]*u*u+2*b[k]*u*t+c[k]*t*t));
  }
  last=e;
 }
 return paths
}
export function lettering(text,free){
 let paths=[],x=0;
 if(free?.length)paths=free.map(line=>line.map(([x,y])=>[x,y]));
 else{
  if(!supports(text))throw Error('这里支持英文、数字和常见标点。中文签名请使用手写板。');
  let prev='';
  for(const ch of text.trim()){
   if(/[A-Z]/.test(prev)&&/[A-Z]/.test(ch))x+=9;
   if(/[0-9]/.test(prev)&&/[0-9]/.test(ch))x+=6;
   prev=ch;
   if(ch===' '){x+=43;continue}
   const [width,d]=glyphs[ch];
   for(const p of sample(d,x)){
    const end=paths.at(-1)?.at(-1);
    if(end&&hypot(p[0][0]-end[0],p[0][1]-end[1])<.02)paths.at(-1).push(...p.slice(1));
    else paths.push(p);
   }
   x+=width;
  }
 }
 const lines=paths.filter(p=>p.length).map(byLength);
 if(!lines.length)throw Error('先写下一句话或签名。');
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,total=0;
 for(const line of lines){
  line.start=total;total+=max(1,line.len);line.stop=total;total+=18;
  for(const [x,y] of line.points){x0=min(x0,x);y0=min(y0,y);x1=max(x1,x);y1=max(y1,y)}
 }
 return {x0,x1,y0,y1,width:max(1,x1-x0),height:max(1,y1-y0),lines,total:total-18}
}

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
const stops=(gradient,colors)=>{colors.forEach((c,i)=>gradient.addColorStop(i/(colors.length-1),c));return gradient};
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
function endPlate(g,w,h,ending,picture){
 if(ending==='photo'&&picture){
  const z=max(w/picture.width,h/picture.height),a=z*picture.width,b=z*picture.height;
  g.fillStyle='#11131c';g.fillRect(0,0,w,h);g.imageSmoothingQuality='high';g.drawImage(picture,(w-a)/2,(h-b)/2,a,b);return;
 }
 const dark=ending==='dark';
 g.fillStyle=dark?'#090b10':'#fafafa';g.fillRect(0,0,w,h);
 const s=min(w*.1,h*.137);
 g.translate(w/2,h/2);g.fillStyle=dark?'#fafafa':'#16181c';g.font='600 '+s+'px "Segoe UI", system-ui, sans-serif';
 g.textAlign='center';g.textBaseline='alphabetic';
 const bounds=g.measureText('Codex');
 g.fillText('Codex', 0,(bounds.actualBoundingBoxAscent-bounds.actualBoundingBoxDescent)*.5);
}
export function createInk(canvas,{text=defaultText,free,colors=palettes[0][1],weight=1,ending='light',picture,duration=8}={}){
 const g=canvas.getContext('2d',{alpha:false}),w=canvas.width,h=canvas.height;
 const type=lettering(text,free);
 const size=min(w*.665/type.width,h*.171/type.height,min(w,h)*.00212);
 const mx=(type.x0+type.x1)/2,my=(type.y0+type.y1)/2;
 const R=min(w*.112,h*.116),pen=min(.017*h,max(min(w,h)*.004,8.1*size))*weight;
 const tip=type.lines.at(-1).points.at(-1);
 const tx=(tip[0]-mx)*size,ty=(tip[1]-my)*size,ax=ring.points[0][0]*R,ay=ring.points[0][1]*R;
 // Finish the word with a flourish and trace back below the baseline.
 const sx=Math.min(tx+R*.88,w*.449),sy=ty+R*.43;
 const flourish=byLength(sample(['M',tx,ty,'C',tx+R*.35,ty-R*.35,sx,ty+R*.16,sx,sy,
  'C',sx,sy+R*.9,R*.75,ay+R*.46,ax,ay].map(v=>typeof v==='number'?v.toFixed(3):v).join(' '))[0]);
 const bg=g.createRadialGradient(w*.52,h*.39,0,w*.52,h*.39,max(w,h)*.68);
 bg.addColorStop(0,'#0d0e19');bg.addColorStop(.65,'#06070f');bg.addColorStop(1,'#030409');
 function draw(time){
  const t=cap(time/duration);
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle=bg;g.fillRect(0,0,w,h);
  g.save();g.translate(w/2,h/2);g.lineCap=g.lineJoin='round';
  const linear=(a,b)=>stops(g.createLinearGradient(a,0,b,0),colors);
  const progress=cap((t-.019)/.501);
  const travel=type.total*(.83*progress+.17*curve(0,1,progress));
  const sweep=curve(.59,.705,t);
  if(sweep<1){
   g.save();g.scale(size,size);g.translate(-mx,-my);
   g.strokeStyle=linear(type.x0,type.x1);g.lineWidth=pen/size;g.globalAlpha=1-.82*sweep;
   g.beginPath();let pt;
   const start=curve(.59,.705,t)*type.total;
   for(const line of type.lines){
    if(travel<=line.start||start>=line.stop)continue;
    pt=slice(g,line,max(0,start-line.start),travel-line.start);
   }
   g.stroke();
   if(pt&&progress<1){
    const rg=g.createRadialGradient(pt[0],pt[1],0,pt[0],pt[1],34);
    rg.addColorStop(0,'#fff8eb55');rg.addColorStop(1,'#ffced800');
    g.fillStyle=rg;g.fillRect(pt[0]-34,pt[1]-34,68,68)
   }
   g.restore()
  }
  if(t>.52&&t<.768){
   const left=curve(.684,.768,t),right=curve(.52,.732,t);
   g.save();g.globalAlpha=1-curve(.73,.768,t);
   const grad=g.createLinearGradient(sx,0,ax,0);
   g.strokeStyle=stops(grad,[colors.at(-1),colors[0],colors[1],colors[2]||colors[0]]);
   g.lineWidth=lerp(pen,R*.091,right);
   g.beginPath();slice(g,flourish,left*flourish.len,right*flourish.len);g.stroke();g.restore()
  }
  if(t>=.717){
   const reveal=ending==='hold'?0:curve(.864,.963,t),grow=curve(.836,.93,t);
   const r=R*(1+.12*grow-.042*Math.sin(PI*curve(.81,.863,t)))+reveal**2*hypot(w,h)*.71;
   const k=curve(.717,.803,t);
   if(t>.818&&reveal<1){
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
    g.globalAlpha=opacity;cursor(g,r,curve(.782,.829,t),'#ffffff');g.globalAlpha=1
   }
   if(reveal>0){
    g.save();cloud(g,max(.001,r*(1-(1-reveal)**6)-R*.034));g.clip();g.translate(-w/2,-h/2);
    endPlate(g,w,h,ending,picture);g.restore();
   }
   if(reveal<1){
    g.save();g.scale(r,r);g.lineWidth=R*.092/r;g.strokeStyle=linear(-1,1);
    g.beginPath();slice(g,ring,0,k*ring.len);if(k>=1)g.closePath();g.stroke();g.restore();
   }
  }
  g.restore()
 }
 return draw;
}
