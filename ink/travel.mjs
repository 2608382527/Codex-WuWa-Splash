// The text, travelling line and terminal live on the same strip of paper.
// All coordinates here are world coordinates; the camera is applied once.
import {byLength} from './hand.mjs?v=2';
const {sin,cos,PI,min,max,pow,exp}=Math;
const clamp=x=>min(1,max(0,x));
const smooth=x=>x*x*(3-2*x);
export const travelling=[
 ['night','一笔入夜','跟着笔锋向右移动，最后一笔连成 Codex。'],
 ['astral','星轨穿行','穿过星群，在新星点亮时绕出图标。'],
 ['sea','镜海潮汐','笔尖掠过海面，水光在身后散开。'],
 ['petals','樱风回廊','花枝从近处掠过，笔锋乘着花瓣抬升。'],
 ['signal','光速脉冲','沿着心跳起伏，加速冲过刻度线。'],
 ['summit','云上追月','越过山脊，沿月光落笔。']
];
export const isTravel=key=>travelling.some(([name])=>name===key);
export const moments={write:.438,launch:.471,join:.695,close:.811,badge:.861,open:.892,finish:.978};
const {launch,join,close}=moments;
export const travelTimeline=()=>({
 shots:[.451,.611,.877,.988],cuts:[0,launch,join,.892,1],
 cues:{start:0,write:moments.write,turn:launch,show:.916},
 labels:['签名','追笔','成标','落版']
});
function badge(){
 const points=[];
 for(let i=0;i<=480;i++){
  const a=PI*(2*i/480-.5)-.14;
  const r=.988-.127*pow((1+cos(6*(a+.14)))/2,1.67);
  points.push([cos(a)*r,sin(a)*r])
 }
 return byLength(points)
}
export const badgePath=badge();

function deviation(key,u){
 const bell=(at,s)=>exp(-(((u-at)/s)**2));
 switch(key){
  case 'astral':return -.205*sin(u*PI*2.18+.63);
  case 'sea':return .094*sin(PI*(u*3.6-.9))+.145;
  case 'petals':return .18*cos(u*PI*2.62+.83);
  case 'signal':return .052*bell(.31,.04)-.213*bell(.39,.025)+.183*bell(.444,.032)-.08*bell(.54,.045)-.1*bell(.69,.029)+.071*bell(.737,.022);
  case 'summit':return .19*sin(u*PI*1.57+1.12)-.05;
  default:return .046*sin(u*PI*2.48-1.46);
 }
}
export function track({width:w,height:h,x,y,key}){
 const r=min(w*.15,h*.145),end=w*1.32;
 const [a,b]=badgePath.points[0],targetX=end+r*a,targetY=r*b;
 const dx=targetX-x,span=min(h,w*.77);
 const points=[];
 for(let i=0;i<=600;i++){
  const u=i/600,v=1-u;
  // Hermite interpolation with the actual entry tangent of the six-lobe mark.
  const h0=y+(targetY-y)*smooth(u)-min(dx*.47,span*.52)*u*v*v+dx*Math.tan(.14)*v*u*u;
  const dy=deviation(key,u)*span*16*u*u*v*v;
  points.push([x+dx*u,h0+dy])
 }
 points[600]=[targetX,targetY];
 return {width:w,height:h,x,y,r,key,end,route:byLength(points)}
}
export function motion(path,t){
 const {width:w,x,end,route,key}=path;
 const u=clamp((t-launch)/(join-launch));
 const lag=.115*w,dist=end-lag;
 const slow=key==='summit' ? .9 : key==='signal' ? .62 : .8;
 const cameraStop=2*lag*(join-launch)/(slow*dist);
 const settle=clamp((t-join)/cameraStop);
 const camera=dist*u*u*((3-slow)-(2-slow)*u)-max(0,-x)*5*u*u*(1-u)*(1-u)+lag*settle*(2-settle);
 const step=u*(.32+u*(1.47-.79*u));
 const index=step*600,lo=min(599,Math.floor(index)),f=index-lo;
 const p=route.points[lo],q=route.points[lo+1];
 const head=p[2]+(q[2]-p[2])*f;
 const ring=clamp((t-join)/(close-join));
 const length=badgePath.len*ring*(1+.14*ring*(1-ring));
 const trim=route.len*smooth(clamp((t-join+.014)/.144));
 return {camera,head,trim,length,ring,progress:u}
}
export function pointAt(line,distance){
 const points=line.points;
 let a=0,b=points.length-1;
 while(b-a>1){const mid=(a+b)>>1;if(points[mid][2]<distance)a=mid;else b=mid}
 const p=points[a],q=points[b],f=clamp((distance-p[2])/(q[2]-p[2]));
 return [p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f]
}
