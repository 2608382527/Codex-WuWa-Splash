import {openSource} from './lib/media.mjs?v=anime1';
import {posterConstruction,makeConstruction} from './construction.mjs?v=anime1';
import {stories,renderStory} from './direction.mjs?v=anime1';
import {depthPlanes} from './anime-camera.mjs?v=anime1';
import {traceStill} from './trace.mjs';
import {presets} from './styles.mjs?v=anime1';
import {cropped} from './quality.mjs?v=anime1';
import {applySubject} from './ai/index.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t)};
const canvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
const modes={dissolve:'柔和叠化',sweep:'斜向接力',slide:'画册推移',shutter:'双叶揭幕',cut:'直接切镜'};
// A specific second focal point is more useful than a random second pan.
export function chooseOpening(info){
 const {story}=info.composition;
 if(story==='split')return 'manga';
 if(story==='aperture'&&info.key==='meteor')return 'starlight';
 return story==='ink'||!stories[story]?'build':story;
}
const keys=Object.keys(stories).filter(k=>k!=='ink');
// Choose boundaries in ascending media time. Never ripple a manually placed
// subtitle or silently retime audio to make a shot fit a beat.
export function arrange(rows,plan,sync='voice',seconds=2.85){
 const weights=rows.map(r=>clamp(+r.weight||1,.65,1.6)),sum=weights.reduce((x,y)=>x+y,0);
 const end=Math.max(plan.end,Math.min(44.9,sum*seconds+.4,45)),n=rows.length;
 const candidates=(sync==='voice'?plan.starts:sync==='beat'?[...(plan.rhythm?.accents||[]),...(plan.rhythm?.pauses||[]),...plan.starts]:[]).filter(Number.isFinite).sort((a,b)=>a-b);
 const edges=[0],minimum=Math.min(1.24,end/(n+1));
 let accumulated=0;
 for(let i=1;i<n;i++){
  accumulated+=weights[i-1];
  const lo=edges[i-1]+minimum,hi=end-minimum*(n-i);
  const ideal=clamp(end*accumulated/sum,lo,hi);
  const near=candidates.filter(t=>t>=lo&&t<=hi&&Math.abs(t-ideal)<=Math.min(1.55,.39*end/n)).sort((a,b)=>Math.abs(a-ideal)-Math.abs(b-ideal))[0];
  edges.push(near??ideal)
 }
 edges.push(end);
 return {end,cuts:edges,parts:rows.map((row,i)=>({...row,from:edges[i],to:edges[i+1],duration:edges[i+1]-edges[i]}))};
}
async function media(item){
 if(item.image)return item.image;
 const io=await openSource(item.file);
 try{return cropped(await io.render(item.page||1),item.crops?.[item.page]||posterConstruction(item.credit)?.rect)}
 finally{await io.dispose()}
}
function thumbnail(image,budget){
 const scale=Math.min(1,1440/Math.max(image.width,image.height),Math.sqrt(budget/(image.width*image.height)));
 const small=canvas(Math.max(1,Math.round(image.width*scale)),Math.max(1,Math.round(image.height*scale)));
 const g=small.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(image,0,0,small.width,small.height);return small
}
function plate(image,w,h){
 const k=Math.min(w/image.width,h/image.height),rw=k*image.width,rh=k*image.height,x=(w-rw)/2,y=(h-rh)/2;
 const c=canvas(w,h),g=c.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#faf8f2';g.fillRect(0,0,w,h);
 if(x>1||y>1){
  const b=canvas(360,Math.round(h*360/w)),u=b.getContext('2d'),f=Math.max((b.width+36)/image.width,(b.height+36)/image.height);
  u.filter='blur(9px) brightness(.74)';u.drawImage(image,(b.width-image.width*f)/2,(b.height-image.height*f)/2,image.width*f,image.height*f);
  g.drawImage(b,0,0,w,h);g.fillRect(x,y,rw,rh);
 }
 g.drawImage(image,x,y,rw,rh);
 return {photo:c,rect:[x/w,y/h,rw/w,rh/h],map:p=>[x+rw*p[0],y+rh*p[1]]}
}
function makeShot(image,row,width,height){
 const w=Math.min(1440,width),h=Math.round(w*height/width);
 const low=plate(image,w,h);
 const {photo,rect,map}=low,marks=row.points,key=row.story;
 const palette=presets[row.style]||presets.spring,[paper,inkTone,accent]=palette.direction[7];
 const source=width>w?plate(image,width,height).photo:photo;
 const f=map(marks.ink),m=map(marks.subject),b=map(marks.bridge),d=map(marks.secondary);
 let drawInk,planes;
 if(key==='build'||key==='depth'){
  const [art,mask]=traceStill(photo,{start:[f[0]/w,f[1]/h]});
  if(marks.matte&&!marks.off)applySubject({mask,rect},marks.matte);
  if(key==='build')drawInk=makeConstruction({photo,mask,art,source,focus:f,bridge:b,frame:m,radius:w*.066,
   inkTone,paper,accent,id:palette.base||row.style,route:marks.route,segmented:!!marks.matte&&!marks.off,formation:marks.formation,motif:marks.motif});
  if(key==='depth')planes=depthPlanes(photo,mask,source)
 }
 const detail={source,x:0,y:0,w,h};
 function paint(g,time,env){
  const t=clamp((time-row.from)/row.duration,0,1)*6.94;
  g.save();g.scale(env.W/w,env.H/h);
  if(drawInk)drawInk(g,t);
  else renderStory(g,photo,t,null,key,m,f,d,115,accent,detail,{...env,accent,planes,time});
  g.restore();
 }
 return {paint,dispose(){planes?.release();source.width=photo.width=1;drawInk=planes=null}}
}

export function mountSequence(root,{guard,inputs,analyze,notify,seek,name,busy}){
 let state=null,prepared=[],schedule,queueRef=null;
 let version=0,live=null,picking=false;
 const el=(tag,label='')=>{const x=document.createElement(tag);x.textContent=label;return x};
 const button=(label,fn)=>{const b=el('button',label);b.onclick=guard(fn);return b};
 const menu=(label,set,val,fn)=>{
  const s=el('select');s.setAttribute('aria-label',label);
  for(const [k,n] of Object.entries(set))s.add(new Option(n,k));s.value=val;
  s.onchange=guard(()=>fn(s.value));return s;
 };
 function fresh(){
  const items=inputs();
  state={enabled:false,sync:'voice',method:'dissolve',seconds:2.85,
   rows:items.map((q,index)=>{
    const story=q.marks?.[q.page]?.story;
    return {index,story:keys.includes(story)?story:'build',weight:1,pending:!keys.includes(story)};
   })}
 }
 function closeShots(){
  live?.dispose();live=null;version++;
 }
 function release(){
  closeShots();
  for(const entry of prepared)entry?.thumb&&(entry.thumb.width=1);
  prepared=[];schedule=null;
 }
 function load(saved){
  const items=inputs();
  release();queueRef=items;fresh();
  if(saved?.rows?.length===items.length&&new Set(saved.rows.map(r=>r.index)).size===items.length&&saved.rows.every(r=>items[r.index]&&keys.includes(r.story)))state=structuredClone(saved);
 }
 function reset(){
  if(queueRef!==inputs()||state?.rows.length!==inputs().length)load(null);
  render();
 }
 async function cache(){
  const items=inputs(),budget=Math.min(1.62e6,10e6/items.length);
  for(const [i,item] of items.entries()){
   if(items!==inputs())throw Error('图片队列已更新，请再试一次。');
   const c=prepared[i];
   if(c&&c.page===item.page&&c.crop===item.crops?.[item.page])continue;
   const image=await media(item),thumb=thumbnail(image,budget);
   const info=analyze({...item,image:thumb},item.marks?.[item.page]||{});
   const {points,labels,work}=info.route;
   const suggested=chooseOpening(info);
   const row=state.rows.find(r=>r.index===i);
   if(row?.pending){
    row.story=(!item.autoStyle&&presets[item.style]?.opening)||suggested;
    delete row.pending;
   }
   prepared[i]={page:item.page,crop:item.crops?.[item.page],thumb,style:info.key,labels,suggested,
    marks:{motif:work?.id,ink:points[0],bridge:points[1],subject:points[2],secondary:info.composition.secondary||points[2]}};
   if(c?.thumb)c.thumb.width=1;
  }
 }
 async function enable(on=true,silent=false){
  if(picking||busy()&&!silent)return;
  if(on&&inputs().length<2)return;
  picking=true;
  try{
   if(on){
    const b=root.querySelector('#joinPhotos');
    if(b){b.disabled=true;b.textContent='准备分镜…'}
    await cache()
   }
   state.enabled=on;closeShots();render();
   if(!silent)notify(on);
  }catch(e){release();state.enabled=false;render();throw e}
  finally{picking=false}
 }
 function render(){
  const inputsNow=inputs();root.replaceChildren();root.hidden=inputsNow.length<2;
  if(root.hidden)return;
  const top=el('div');top.className='line';
  const count=inputsNow.length;
  const label=el('b',state.enabled?'多图叙事 · '+count+' 幕':count+' 张图，可以讲一个故事');
  const toggle=button(state.enabled?'回到单图':'合成一支短片',()=>enable(!state.enabled));
  toggle.id='joinPhotos';toggle.setAttribute('aria-pressed',state.enabled);
  top.append(label,toggle);root.append(top);
  if(!state.enabled)return;
  const change=()=>{closeShots();notify(true)};
  const controls=el('div');controls.className='narrative-tools';
  controls.append(menu('场景之间的转场',modes,state.method,v=>{state.method=v;change()}),
   menu('换图时机',{voice:'对白起音切镜',beat:'按重音切镜',even:'按时长均分'},state.sync,v=>{state.sync=v;change()}),
   menu('镜头节奏',{'2.1':'紧凑','2.85':'自然','3.8':'舒缓'},String(state.seconds),v=>{state.seconds=+v;change()}));
  const arrangeAll=key=>{
   for(const row of state.rows)row.story=key||prepared[row.index].suggested;
   render();change()
  };
  const actions=el('div');actions.className='scene-arrange';
  const byImage=button('按每张图安排开场',()=>arrangeAll(null));
  const drawAll=button('全片逐物成画',()=>arrangeAll('build'));
  byImage.title='根据各幕主体、构图和光线，重新选择每张图的开场';
  drawAll.title='每一幕从各自的细节起笔，按轮廓接笔，塑造主体，再铺开环境';
  actions.append(byImage,drawAll);
  const frames=el('div');frames.className='narrative-rows';
  function move(i,step){
   const j=i+step;
   if(!state.rows[j])return;
   [state.rows[j],state.rows[i]]=[state.rows[i],state.rows[j]];
   render();change()
  }
  const choices=Object.fromEntries(keys.map(k=>[k,stories[k][0]]));
  for(const [i,row] of state.rows.entries()){
   const e=el('article'),item=inputsNow[row.index],jump=button('',()=>seek(schedule.parts[i].from+Math.min(1,.48*schedule.parts[i].duration)));
   const thumb=prepared[row.index]?.thumb,poster=thumb?plate(thumb,240,135).photo:canvas(240,135);
   const text=el('small',timeLabel(i));text.className='clip-time';
   jump.append(poster,text);jump.title='定位到第 '+(i+1)+' 幕';
   const title=el('b',name(item));title.title=title.textContent;
   const motion=menu('第'+(i+1)+'幕开场',choices,row.story,v=>{row.story=v;render();change()});
   const length=menu('第'+(i+1)+'幕占比',{'1':'标准','.7':'短','1.5':'长'},row.weight===.7?'.7':String(row.weight),v=>{row.weight=+v;change()});
   const left=button('←',()=>move(i,-1)),right=button('→',()=>move(i,1));
   left.disabled=!i;right.disabled=i===count-1;
   left.setAttribute('aria-label','第'+(i+1)+'幕提前');right.setAttribute('aria-label','第'+(i+1)+'幕后移');
   const ends=el('div');ends.append(left,length,right);e.append(jump,title,motion,ends);
   const data=prepared[row.index];
   if(row.story==='build'&&data){
    const hand=item.marks?.[item.page]?.manual;
    const path=el('p',hand?'沿用自选起笔和接笔位置':data.labels.join(' → '));
    path.className='hint';e.append(path);
   }
   frames.append(e)
  }
  const hint=el('p','每幕单独分析构图、光色与起笔，再共用当前图的贴纸、字幕和声音。点击缩略图可跳转，换开场保留顺序和时长。');
  hint.className='hint';
  root.append(actions,controls,frames,hint)
 }
 function timeLabel(i){
  const r=schedule?.parts[i];
  return r?(i+1)+' · '+r.from.toFixed(1)+' – '+r.to.toFixed(1)+' s':'第 '+(i+1)+' 幕';
 }
 function layout(plan){
  if(!state?.enabled)return null;
  const order=state.rows.map(row=>{
   const item=inputs()[row.index],data=prepared[row.index];
   const points={...data.marks,...item.marks?.[item.page]};
   if(Math.hypot(points.ink[0]-data.marks.ink[0],points.ink[1]-data.marks.ink[1])>.002)points.motif=null;
   return {...row,style:item.autoStyle?data.style:item.style,points}
  });
  const next=arrange(order,plan,state.sync,state.seconds);
  const key=JSON.stringify([next.cuts,order.map(r=>[r.story,r.style,r.points.motif,r.points.ink,r.points.subject,r.points.bridge,r.points.secondary,r.points.off,r.points.route,r.points.formation])]);
  if(key!==schedule?.key||order.some((r,i)=>r.points.matte!==schedule?.parts[i]?.points.matte))closeShots();
  schedule={...next,key};
  plan.end=schedule.end;
  root.querySelectorAll('.clip-time').forEach((e,i)=>{e.textContent=timeLabel(i)});
  return schedule;
 }
 function create(width,height,exporting){
  const cache=new Map(),parts=schedule.parts,edge=state.method,clips=inputs().slice();
  let blend;
  function current(t){
   let n=0;while(n<parts.length-1&&t>=parts[n].to)n++;
   const overlap=edge==='cut'?0:Math.min(.46,parts[n].duration*.23);
   const k=n&&overlap?smooth((t-parts[n].from)/overlap):1;
   return {n,k,active:k<1?[n-1,n]:[n]};
  }
  function trim(active){
   for(const [i,shot] of cache)if(!active.includes(i)){shot.dispose();cache.delete(i)}
  }
  const seed=(i,img)=>cache.set(i,makeShot(img,parts[i],width,height));
  return {version,width,height,
   async prime(time,signal){
    const {active}=current(time);trim(active);
    for(const i of active)if(!cache.has(i)){
     signal.throwIfAborted();
     const raw=await media(clips[parts[i].index]);
     signal.throwIfAborted();seed(i,raw)
    }
   },
   label(t){const {n}=current(t);return (n+1)+' · '+stories[parts[n].story][0]},
   draw(g,time,env){
    const {W,H}=env,{n,k,active}=current(time);trim(active);
    for(const i of active)if(!cache.has(i))seed(i,prepared[parts[i].index].thumb);
    const paint=i=>cache.get(i).paint(g,time,env);
    if(k<1){
     paint(n-1);g.save();
     if(edge==='slide')g.translate(W*(1-k),0);
     else if(edge==='sweep'){
      const x=(1.3*k-.15)*W;g.beginPath();g.moveTo(0,0);g.lineTo(x+.15*W,0);g.lineTo(x-.15*W,H);g.lineTo(0,H);g.closePath();g.clip()
     }else if(edge==='shutter'){
      g.beginPath();g.rect((1-k)*W/2,0,k*W,H);g.clip()
     }else{
      // Some openings set their own alpha. Flatten them before compositing.
      const tmp=blend??=canvas(g.canvas.width,g.canvas.height),tc=tmp.getContext('2d');
      tc.setTransform(tmp.width/W,0,0,tmp.height/H,0,0);tc.clearRect(0,0,W,H);cache.get(n).paint(tc,time,env);
      g.globalAlpha=k;g.drawImage(tmp,0,0,W,H);g.restore();
      return {z:1,tx:0,ty:0}
     }
     paint(n);g.restore()
    }else paint(n);
    return {z:1,tx:0,ty:0};
   },
   dispose(){trim([]);if(blend){blend.width=1;blend=null}}
  };
 }
 return {enabled:()=>!!state?.enabled,config:()=>state?structuredClone(state):null,
  load,reset,enable,layout,release,
  async restore(saved){
   load(saved);render();if(state?.enabled)await enable(true,true)
  },
  get version(){return version},
  preview(w,h){
   if(!state?.enabled)return null;
   if(!live||live.width!==w||live.height!==h){closeShots();live=create(w,h,false)}
   return live
  },
  export(w,h){return state?.enabled?create(w,h,true):null},
  updateOpen(key,idx){if(!state?.enabled)return;const row=state.rows.find(r=>r.index===idx);if(row){row.story=key==='ink'?'build':key;render();closeShots()}}
 };
}
