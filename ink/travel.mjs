// Shot clock shared by scrubbing, thumbnails, audio, WebCodecs and stdio.
import {byLength} from './hand.mjs?v=2';
const {sin,cos,PI,min,max,pow}=Math;
const clamp=x=>min(1,max(0,x));
const smooth=x=>x*x*(3-2*x);
export const travelling=[
 ['night','一笔入夜','紧跟笔锋向右滑行，一笔勾出图标。'],
 ['astral','星轨穿行','沿纵深穿越星环，星群在前方聚合。'],
 ['sea','镜海潮汐','俯身追随一滴墨，水纹折射出水下的图标。'],
 ['petals','樱风回廊','随蝶向左上绕过花枝，花瓣在空中绽成印记。'],
 ['signal','光速脉冲','转动镜头拉远，电路板上的像素逐排翻起。'],
 ['summit','云上追月','从山谷升上云端，月蚀逆光映出剪影。']
];
export const isTravel=key=>Object.hasOwn(plans,key);
export const moments={write:.438,launch:.471,join:.695,close:.811,badge:.861,open:.892,finish:.978};
const {launch,join,close}=moments;
// write, depart, begin formation, formation preview, flight preview, poster.
const plans={
 night: [.438,.471,.695,.777,.611,.528,'追笔','勾勒'],
 astral:[.342,.388,.611,.738,.531,.675,'穿星','聚星'],
 sea:   [.369,.414,.603,.722,.535,.678,'俯冲','浮现'],
 petals:[.352,.404,.641,.736,.552,.720,'追蝶','花开'],
 signal:[.308,.355,.581,.702,.505,.704,'旋退','点阵'],
 summit:[.375,.413,.665,.769,.568,.721,'升空','月蚀']
};
export const posterTime=key=>plans[key]?.[5];
export function travelTimeline(key='night',ending='hold'){
 const [write,depart,reveal,assemble,flight,,travelLabel,logoLabel]=plans[key];
 const hold=ending==='hold';
 return {
  shots:[(write+depart)/2,flight,hold?assemble:.872,.988],
  cuts:[0,depart,reveal,moments.open,1],cues:{start:0,write,turn:depart,show:.916},
  labels:['签名',travelLabel,hold?logoLabel:'成标',hold?'定格':'落版'],
  samples:[write*.64,(write+depart)/2,flight,(flight+reveal)/2,assemble,hold ? .916:.988]
 }
}

// Only the original night take has a continuous pen-to-badge spline.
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

export function track({width:w,height:h,x,y}){
 const r=min(w*.15,h*.145),end=w*1.32;
 const [a,b]=badgePath.points[0],targetX=end+r*a,targetY=r*b;
 const dx=targetX-x,span=min(h,w*.77);
 const points=[];
 for(let i=0;i<=600;i++){
  const u=i/600,v=1-u;
  // Hermite interpolation with the actual entry tangent of the six-lobe mark.
  const h0=y+(targetY-y)*smooth(u)-min(dx*.47,span*.52)*u*v*v+dx*Math.tan(.14)*v*u*u;
  const dy=(.046*sin(u*PI*2.48-1.46))*span*16*u*u*v*v;
  points.push([x+dx*u,h0+dy])
 }
 points[600]=[targetX,targetY];
 return {width:w,height:h,x,y,r,end,route:byLength(points)}
}
export function motion(path,t){
 const {width:w,x,end,route}=path;
 const u=clamp((t-launch)/(join-launch));
 const lag=.115*w,dist=end-lag;
 const slow=.8;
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
