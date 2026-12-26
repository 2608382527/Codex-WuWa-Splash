// The entire collection is drawn here. t is a media timestamp in seconds,
// never a wall clock. size is the side length of a square centred on x,y.
export const stickers={
 feather:{name:'白羽团子',bg:'#dbf3ff'},
 mochi:{name:'糯米兔',bg:'#ffe6ed'},
 peach:{name:'桃桃喵',bg:'#ffebd4'},
 sprout:{name:'豆芽啵',bg:'#def5d5'},
 cloud:{name:'雨绵绵',bg:'#e4e5ff'},
 sleep:{name:'晚安月',bg:'#dedaf6'},
 bubble:{name:'泡泡啾',bg:'#d2f7f0'},
 cheer:{name:'元气星',bg:'#fff1c8'}
};
const {sin,cos,PI}=Math,TAU=PI*2,ink='#473c61',milk='#fffef9';
const pathCache=new Map();
const frac=n=>n-Math.floor(n);
const kinds=Object.keys(stickers);
export function drawSticker(g,id='feather',t=0,x=0,y=0,size=128){
 if(!Object.hasOwn(stickers,id))id='feather';
 const k=kinds.indexOf(id),v=t*(3.4+.15*k),bounce=sin(v),blink=Math.abs(frac((t+.23*k)/3.3)-.46);
 const outline='#4e4267';
 const [top,bottom,edge]=[
   ['#ffffff','#d1ebff','#abe2ff'],['#fffefc','#ffdded','#fb9eb9'],
   ['#ffedae','#ffab8c','#f37869'],['#fcffd7','#b0ed99','#89d978'],
   ['#f8feff','#bbc5fe','#97b1ff'],['#f9eeff','#c9b2ff','#b082ed'],
   ['#eeffff','#74e1db','#55b9ca'],['#fff9ac','#ffbd48','#ff9a52']
 ][k];
 function finish(p,fill,stroke=outline,w=4){
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(stroke&&w){g.lineWidth=w;g.strokeStyle=stroke;g.stroke(p)}
 }
 function path(d,...args){
  if(!pathCache.has(d))pathCache.set(d,new Path2D(d));
  finish(pathCache.get(d),...args);
 }
 function dot(a,b,r,s,fill,stroke=null,w=4,angle=0){
  g.beginPath();g.ellipse(a,b,r,s,angle,0,TAU);
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}
 }
 function star(a,b,s,c){
  g.save();g.translate(a,b);g.scale(s,s);
  path('M0 -1 Q.14 -.12 .83 0 Q.12 .12 0 1 Q-.12 .12 -.83 0 Q-.12 -.12 0 -1Z',c,null);g.restore();
 }
 function pair(fn){
  for(const side of [-1,1]){g.save();g.scale(side,1);fn(side);g.restore()}
 }
 function ball(a,b,r){
  dot(a,b,r,r,'#b8fcffab','#68b1c9',2.5);
  dot(a-r*.28,b-r*.35,r*.35,r*.19,'#fff',null,0,-.55);
 }
 g.save();
 g.translate(x,y);g.scale(size/240,size/240);g.lineJoin='round';g.lineCap='round';
 g.translate(0,7+(k===7?-13*Math.abs(sin(v*1.21)):k===5?2:7)*bounce);
 g.rotate(k===5?-.17+.025*bounce:k===3?.128*sin(v*.6):.047*sin(v*.71+k));
 const squash=k===5?.035*sin(v*.51):k===7?.065*sin(v*2.42):.023*bounce;
 g.scale(1-squash,1+squash);
 const body=g.createLinearGradient(0,-50,0,67);body.addColorStop(0,top);body.addColorStop(.65,top);body.addColorStop(1,bottom);
 if(k===0){
  pair(side=>{
   g.translate(51,17);g.rotate(.32*sin(v*2.1));
   path('M1 8 C22 13 42 -29 55 -30 C62 -21 49 2 43 7 Q59 3 55 14 Q53 26 34 26 Q44 38 27 40 Q8 40 1 26Z',body);
   path('M14 19 Q30 20 40 9',null,'#a1ccf2',3);
  });
  g.save();g.rotate(.14*sin(v));
  path('M-20 -50 C-27 -78 -2 -94 31 -99 L23 -82 L36 -86 C31 -63 20 -49 7 -48Z','#86d3fb');
  path('M-7 -53 Q-1 -75 17 -86',null,'#fff',4);g.restore();
 }else if(k===1){
  pair(side=>{
   g.translate(32,-34);g.rotate(.23+.2*sin(v*1.36+side));
   dot(0,-32,20,42,milk,outline);dot(0,-35,10,30,'#ffbad6');
  });
 }else if(k===2){
  pair(()=>{
   path('M16 -42 Q40 -74 55 -78 Q69 -49 58 -20Z','#ffbf8e');
   path('M36 -47 L51 -65 L54 -35Z','#f9969e',null);
  });
  g.save();g.translate(53,40);g.rotate(.4*sin(v));
  path('M2 20 Q45 15 33 -7 C15 -46 59 -44 53 -3 Q52 38 11 38Z',bottom);g.restore();
 }else if(k===3){
  g.save();g.rotate(.17*sin(v));
  path('M0 -44 Q-7 -67 5 -82',null,outline,7);
  path('M-2 -67 Q-43 -53 -55 -94 Q-6 -103 -2 -67Z','#95e56b');
  path('M0 -70 Q13 -106 51 -95 Q46 -58 0 -70Z','#6ac879');
  path('M-29 -83 L-4 -69 L28 -83',null,'#e2ffb3',3);g.restore();
 }else if(k===4){
  for(let i=0;i<5;i++){
   const a=frac(t*1.62+.32*i);
   g.save();g.globalAlpha*=sin(a*PI);g.translate((i-2)*38-7*a,47+49*a);
   path('M0 -11 Q-14 8 0 10 Q14 8 0 -11Z','#79c4f7','#596eb0',2);g.restore();
  }
 }else if(k===5){
  path('M44 -72 C-8 -15 34 50 89 24 C72 68 39 80 -4 63 C-81 36 -33 -74 44 -72Z','#ffda72');
 }else if(k===6){
  for(let i=0;i<5;i++){
   const a=frac(.61*t+i*.4);
   g.save();g.globalAlpha*=sin(PI*a);
   ball((i%2?1:-1)*(81+11*sin(v*.58+i)),46-140*a,10+i*1.7);g.restore();
  }
 }else{
  for(let i=0;i<10;i++){
   const f=frac(t*1.02+i*.39),a=(i%2?1:-1)*(67+f*31);
   g.save();g.translate(a,-44+f*108-45*sin(f*PI));g.rotate(i+v);g.globalAlpha*=sin(PI*f);
   g.fillStyle=['#f5838f','#6ab9df','#9fc85e'][i%3];g.fillRect(-4,-8,8,16);g.restore();
  }
 }
 if(k===4)path('M-55 53 C-106 44 -97 -18 -65 -23 Q-62 -62 -28 -55 C-10 -94 51 -79 52 -39 Q93 -39 86 -2 C114 40 55 71 28 54 Q0 75 -26 53 Q-40 60 -55 53Z',body);
 else if(k===7)path('M-21 -49 Q0 -107 22 -52 L36 -34 Q105 -32 70 4 L55 18 Q74 85 35 67 L0 52 L-34 68 Q-73 87 -55 18 L-72 4 Q-103 -32 -35 -34Z',body);
 else path('M-69 10 C-71 -35 -45 -59 -2 -59 C45 -60 73 -30 69 12 Q67 68 0 68 Q-66 68 -69 10Z',body);
 if(k===5){
  path('M-67 -13 Q-47 -92 7 -78 Q47 -81 68 -36 L42 -44 Q-8 -68 -67 -13Z','#9779df');
  path('M-66 -12 Q-24 -64 47 -42 L54 -26 Q-11 -50 -63 3Z','#e8d7ff');
  dot(67,-36+4*sin(v),14,14,'#fff6cc',outline,3);
 }else if(k===2){
  path('M-15 -55 Q-12 -23 -4 -55 M3 -55 Q7 -28 11 -55',edge,null);
  pair(()=>{path('M50 12 L77 6 M50 20 L75 25',null,outline,3)});
 }else if(k===6){
  dot(-37,-34,15,6,'#fff',null,0,-.46);
  dot(-12,-42,5,4,'#fff');
 }
 // Different expressions use a shared eye direction and blink envelope.
 pair(side=>{
  dot(41,20,12,6,'#ff96adbb');
  if(k===5||k===7||k===2||(k===6&&side===1&&sin(v)>.18)){
   path(k===5?'M14 4 Q24 15 36 4':'M14 7 Q24 -10 35 7',null,ink,5);
  }else{
   const open=.09+.91*Math.min(1,blink*37);
   g.save();g.translate(25,3);g.scale(1,open);
   dot(0,0,9,13,ink);dot(0,6,6,4,'#967ab5');dot(-side*2,-5,3.6,4,milk);g.restore();
  }
  if(k===4){
   path('M13 -16 Q25 -13 34 -24',null,ink,3);
   const f=frac(t*1.18+side*.22);dot(29,17+20*f,4,4+3*f,'#80c6f7');
  }
 });
 if(k===2||k===0){
  path('M-11 14 Q-6 25 0 16 Q7 24 11 14',null,ink,3.5);
  if(k===2)dot(0,11,4,2.8,'#b25763');
 }else if(k===5){
  dot(0,22,4,3+sin(v),ink);
  for(let i=0;i<2;i++){
   const a=frac(t*.66+i*.5);
   g.save();g.globalAlpha*=sin(a*PI);g.translate(77+11*a,-31-57*a);g.scale(.6+.4*a,.6+.4*a);
   path('M-10 -10 H9 L-10 10 H10',null,'#67559e',6);g.restore();
  }
 }else if(k===4)path('M-9 27 Q0 16 9 27',null,ink,4);
 else if(k===6){dot(0,15,7,6,ink);ball(0,21,11+5*sin(v))}
 else {path('M-12 14 Q0 18 12 14 Q11 34 0 34 Q-11 34 -12 14Z','#f47789',ink,3.4);dot(0,28,5.7,3,'#ffc4c7')}
 if([1,2,3,7].includes(k))pair(side=>{
  const jump=k===7?17+18*sin(v*1.7):k===3&&side===1?14+12*sin(v*1.55):5*sin(v+side);
  dot(k===7?65:43,42-jump,13,16,top,outline,3.6,side*.26);
 });
 if(k===0||k===1||k===3||k===7){
  star(81,-52,11+4*bounce,'#ffb937');star(-79,-27,9-4*bounce,'#ffce4b');
  star(-68,-52,7+3*bounce,'#fff2cd');
 }
 g.restore();
}
