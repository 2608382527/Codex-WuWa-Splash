// Original landscape. Deterministic so previews, replays and exports share the same plate.
export function example(){
 const page=document.createElement('canvas');page.width=2880;page.height=1620;
 const c=page.getContext('2d');c.scale(1.5,1.5);
 let seed=9371;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const gradient=(y,h,...colors)=>{const f=c.createLinearGradient(0,y,0,h);colors.forEach((v,i)=>f.addColorStop(i/(colors.length-1),v));return f};
 const shape=(commands,fill,stroke,width=1)=>{
  const p=new Path2D(commands);
  if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
 };
 function dot(x,y,r,color,h=r,a=0){c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,h,a,0,2*Math.PI);c.fill()}
 function fill(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 fill(0,0,1920,1080,gradient(0,790,'#6aafb3','#bbd9d2','#feeed1','#ffcc9a'));
 let halo=c.createRadialGradient(1120,347,10,1120,347,665);
 halo.addColorStop(0,'#fff2c9dd');halo.addColorStop(1,'#fff3c500');fill(0,0,1920,1080,halo);
 dot(1158,332,192,gradient(157,503,'#f8744e','#ff995e','#ffcf85'));
 c.lineCap='round';c.lineJoin='round';
 for(let j=0;j<23;j++){
  const x=rnd()*2070-180,y=33+rnd()*505;
  for(let k=0;k<8;k++)dot(x+rnd()*250-250,y+rnd()*46-30,28+rnd()*205,'#fff9de4c',1+rnd()*5);
 }
 function ridge(base,amps,color,period,off,weight=1){
  const y=x=>base-(.45+.58*Math.sin(x/period+off)+.1*Math.sin(x/43+off)+.06*Math.sin(x/14)+.026*Math.sin(x/6))*amps;
  c.beginPath();c.moveTo(-5,850);
  for(let x=-5;x<=1930;x+=4)c.lineTo(x,y(x)+rnd()*6);
  c.lineTo(1930,850);c.closePath();c.fillStyle=color;c.fill();
  for(let j=0;j<750;j++){
   let x=rnd()*1920,h=(4+rnd()*25)*weight;
   dot(x,y(x)+h*.62,h*.2,'#ffffdd14',h*1.2,.38);
  }
 }
 ridge(670,246,gradient(390,722,'#719fa2','#e8d8be'),150,2);
 ridge(715,264,gradient(356,750,'#377889','#aac0ad'),217,.95);
 ridge(722,135,gradient(450,787,'#236576','#93b5a7'),167,3.86);
 fill(0,707,1920,380,gradient(711,1090,'#ffdfae','#88bcb2','#367d83','#194f60'));
 for(let i=0;i<1780;i++){
  let x=1920*rnd(),y=707+380*rnd(),k=Math.abs(x-1158)/(43+(y-705)*.48);
  dot(x,y,(y-633)*(.02+.13*rnd()),k<rnd()*1.79?'#ffe6abbe':rnd()>.53?'#fff7c635':'#16465a24',.45+rnd()*1.8);
 }
 for(let side of [0,1]){
  c.save();if(side){c.translate(1920,50);c.scale(-.89,.93)}
  shape('M-10 278 Q112 310 205 445T432 573 L600 700 805 726 Q500 766 0 779Z',gradient(378,800,'#225469','#388282'));
  shape('M0 415Q70 442 105 520L183 555 210 619 408 718 640 758 380 800 0 822Z',gradient(400,842,'#13384d','#164f5a'));
  for(let i=0;i<270;i++){
    let x=600*rnd(),y=476+(.48*x)+Math.sin(x/57)*25+rnd()*55;
    if(y>762)continue;
    const h=8+rnd()**3*101;
    shape('M'+x+' '+(y-h)+'l'+(-h*.23)+' '+(h*1.15)+'h'+h*.46+'Z',i%2?'#184555a9':'#103c4aba');
  }
  c.restore()
 }
 // A distant pavilion and its bridge
 c.save();c.translate(1490,586);c.scale(.82,.82);
 for(let i=0;i<3;i++){
  c.save();c.translate(0,-i*42);c.scale(1-.18*i,1);
  fill(-48,0,96,52,'#254853');for(let j=-36;j<=36;j+=12)fill(j,3,4,22,'#ffc37b');
  shape('M-94 -20Q-46 -3 0 -54Q42 -5 95 -20Q70 8 0 3Q-68 9 -94 -20','#183e4a','#d5be8b',2);
  c.restore();
 }
 fill(-2,-180,4,55,'#1d4c52');dot(0,-165,6,'#1d4c52');c.restore();
 // Folded paper boat
 shape('M925 874 L1024 895 1142 868 1089 919 965 914Z','#e87647','#863e34',1.6);
 shape('M950 876 L1031 784 1067 876 1023 896Z','#fff4d1','#dbac81',1.7);
 shape('M1031 784 L1023 896 1067 876Z','#e4b78a');
 shape('M925 874 L1024 895 1089 919 965 914Z','#ffac5f');
 dot(1040,923,116,'#ffde929c',2);
 // Flying cranes. Ink on the outer primary feathers, red crowns and gold beaks.
 function crane(x,y,s,a){
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
  shape('M-75 10L-211 38M-66 14L-173 53',null,'#172f3d',4);
  shape('M-31 -9 Q-78 -88 -146 -120 Q-244 -172 -331 -172 L-242 -123 Q-176 -65 -108 9Z','#b9d6d3','#264962',2);
  shape('M-331 -172Q-265 -183 -167 -132L-228 -131 -202 -109 -260 -123 -232 -101 -301 -136 -256 -132Z','#123747');
  shape('M-134 18Q-110 -33 -39 -19C38 -2 89 -34 156 -76Q204 -104 235 -76C210 -68 197 -68 173 -57Q52 33 -44 35Q-97 35 -134 18Z','#fff9e3','#163c48',3);
  shape('M-136 18Q-166 49 -189 47L-153 25 -197 37Q-188 18 -115 -9L-66 -12Z','#172e3c');
  shape('M135 -51Q179 -96 209 -84L228 -75Q204 -78 186 -62L161 -49 122 -31Z','#173443');
  shape('M222 -78L319 -62 229 -69Z','#d08947','#4f4437',1.7);
  dot(211,-80,6,'#fff3be');dot(211,-80,3,'#151c25');dot(200,-91,22,'#df4936',6,-.06);
  shape('M-81 0C-24 -142 -1 -255 164 -324Q118 -275 119 -247Q117 -156 52 -101L67 -104Q39 -46 -21 -6Q-55 13 -81 0Z','#fff7df','#234957',2);
  for(let j=0;j<10;j++)shape('M'+(-65+j*8)+' '+(-12-j*6)+'Q'+(-9+j*11)+' '+(-113-j*6)+' '+(38+j*8)+' '+(-230+j*4),null,'#9cbfbdad',2.2);
  shape('M45 -235Q90 -301 184 -341L119 -275 198 -315 120 -252 187 -274 115 -220 157 -231 92 -185 100 -219 77 -212 86 -254Z','#183544');
  c.restore()
 }
 crane(1332,449,.28,.06);crane(1450,402,.16,-.08);crane(852,502,.91,.065);
 // Maple branches frame the sky
 for(let side=0;side<2;side++){
  c.save();if(side){c.translate(1920,17);c.scale(-.69,.74)}
  shape('M-29 116Q114 167 249 94T545 25Q404 41 286 110Q128 206 -12 162Z','#12353e');
  shape('M114 139Q320 196 468 139 M221 120Q360 77 436 39 M7 139Q140 250 279 261 M344 100Q553 61 644 -19',null,'#254044',7);
  for(let j=0;j<515;j++){
   const x=rnd()*636,y=rnd()*278*(1-x/675)+Math.sin(x/58)*35+24;
   c.save();c.translate(x,y);c.rotate(4*rnd()-1);let z=.2+rnd()*.96;c.scale(z,z);
   shape('M0 2L-14 8 -11 0 -24 -9 -9 -7 -13 -23 -3 -13 1 -33 6 -13 19 -23 14 -5 25 -8 12 3 16 10Z',['#133f44','#15394c','#245258','#ce5635','#ea7942','#f5ad59'][Math.floor(rnd()*6)]);
   c.restore();
  }
  c.restore()
 }
 for(let j=0;j<60;j++){
   const x=rnd()*1920,y=180+rnd()*770;if(x>540&&x<1320&&y<560)continue;
   dot(x,y,3+rnd()*14,j%2?'#ffaf5f':'#df5937',1.8+rnd()*3,rnd()*3)
 }
 // Fine paper grain
 for(let i=0;i<74000;i++)fill(rnd()*1920,rnd()*1080,rnd()*3+.6,1,i%2?'#10374712':'#fffee529');
 return page;
}
