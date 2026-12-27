import {moments,travelTimeline} from './travel.mjs?v=take2';
import {clamp,ease,lerpColor,shell,tau} from './film-tools.mjs?v=take2';
import {cosmos} from './cosmos.mjs?v=take2';
import {tide} from './tidal.mjs?v=take2';
import {bloom} from './bloom.mjs?v=take2';
import {circuit} from './terminal.mjs?v=take2';
import {moonrise} from './moonrise.mjs?v=take2';

const artists={astral:cosmos,sea:tide,petals:bloom,signal:circuit,summit:moonrise};

// These masks only run when a separate end plate was requested. In the
// default hold each camera comes to rest in its own world.
function exit(g,key,w,h,open,plate){
 const rr=Math.hypot(w,h)*.66,base=.146;
 const r=base+rr*open*open;
 g.save();
 if(key==='signal'){
  const x=w*(.095+open*.53),y=h*(.012+open*open*.55);
  g.beginPath();g.rect(-x,-y,2*x,2*y);g.closePath()
 }else if(key==='petals'){
  shell(g,r,(x,y,a)=>{
   const s=1+.083*(1-open)*Math.cos(6*a-8*open);return [x*s,y*s]
  })
 }else if(key==='sea'){
  g.beginPath();
  for(let i=0;i<=180;i++){
   const a=tau*i/180,k=r+.011*(1-open)*Math.sin(13*a+25*open);
   g.lineTo(k*Math.cos(a),k*Math.sin(a))
  }
  g.closePath()
 }else{
  g.beginPath();g.arc(0,0,r,0,tau)
 }
 g.clip();g.setTransform(1,0,0,1,0,0);
 g.globalAlpha=ease(0,.42,open);plate();g.restore()
}

export function makeTake({g,width,height,turn,ivory,colors,ending,plate,drawText,tx,ty,type,size,mx,my,pen}){
 const unit=Math.min(width,height),w=width/unit,h=height/unit;
 const {write}=travelTimeline(turn).cues;
 const ink=colors.map(c=>ivory?lerpColor(c,'#f7fcff',.64):c);
 const font={type,size:size/unit,mx,my,pen:pen/unit};
 const s={g,w,h,unit,ink,colors,font,write,tx:tx/unit,ty:ty/unit,
  span:type.width*size/unit,tall:type.height*size/unit,
  paper(t){
   if(!ivory)return;
   g.save();g.globalAlpha=.94*(1-ease(write+.008,write+.18,t));
   g.fillStyle='#fffaf2';g.fillRect(-w/2,-h/2,w,h);g.restore()
  },
  signature(t,{x=0,y=0,scale=1,rotation=0,opacity=1,stretch=1,tint}={}){
   if(opacity<=0||scale<=0)return;
   g.save();g.translate(x,y);g.rotate(rotation);g.scale(scale/unit,scale*stretch/unit);
   g.globalAlpha*=clamp(opacity);
   drawText(t*.54/write,0,tint);g.restore()
  }
 };
 const paint=artists[turn](s);
 return t=>{
  if(ending!=='hold'&&t>=moments.finish){plate();return}
  g.save();g.translate(width*.5,height*.5);g.scale(unit,unit);g.lineCap=g.lineJoin='round';
  paint(t);
  if(ending!=='hold'&&t>moments.open)exit(g,turn,w,h,ease(moments.open,moments.finish,t),plate);
  g.restore()
 }
}
