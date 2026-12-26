import {presets} from './styles.mjs?v=anime1';
import {stories} from './direction.mjs?v=anime1';
import {effects,motions,blends,newLayer} from './overlays.mjs?v=anime1';
const $=id=>document.getElementById(id);
const key='tide.personal.v1',version='tide-recipe/1';
const num=(x,f=0,lo=0,hi=1)=>Number.isFinite(x)?Math.max(lo,Math.min(hi,x)):f;
const point=p=>[num(p?.[0],.5),num(p?.[1],.5)];
const pick=(dict,k,otherwise)=>typeof k==='string'&&Object.hasOwn(dict,k)?k:otherwise;
const indices=arr=>[...new Set(Array.isArray(arr)?arr.filter(n=>Number.isInteger(n)&&n>=0&&n<=11):[])].sort((a,b)=>a-b);
// Recipes are data only. Do not serialize any audio, image, URL, caption, layer
// file name, author or path, even when importing someone else's JSON.
export function validateRecipe(s){
 if(s?.format!==version||!Object.hasOwn(presets,s.style)||!Array.isArray(s.ink)||!Array.isArray(s.subject))
  throw Error('请选用潮绘导出的个人模板 JSON。');
 const controls={rate:num(s.rate,100,85,140),density:num(s.density,100,0,150),match:s.match!==false,side:s.side==='right'?'right':'left'};
 const layers=(Array.isArray(s.layers)?s.layers:[]).slice(0,20).flatMap(l=>{
  if(!l||!pick(effects,l.type,null))return [];
  const shots=indices(l.shots);if(!shots.length)return [];
  return [{shots,type:l.type,auto:l.auto===true,hidden:l.hidden===true,opacity:num(l.opacity,76,0,100),
   depth:l.depth==='back'?'back':'front',speed:num(l.speed,100,10,250),x:num(l.x,50,0,100),y:num(l.y,50,0,100),
   scale:num(l.scale,100,5,230),angle:num(l.angle,0,-180,180),motion:pick(motions,l.motion,'still'),blend:pick(blends,l.blend,'source-over')}];
 });
 let timing=null;
 if(Array.isArray(s.timing?.clips)){
  timing={v:2,beat:s.timing.beat!==false,avoid:s.timing.avoid===true,
   clips:s.timing.clips.slice(0,8).filter(c=>c&&Number.isInteger(c.index)&&c.index>=0&&c.index<8).map(c=>({
    index:c.index,start:num(c.start,null,0,44),offset:num(c.offset,0,-44,44),gain:num(c.gain,1,0,2),
    fadeIn:num(c.fadeIn,0,0,16),fadeOut:num(c.fadeOut,0,0,16)
   }))};
 }
 return {format:version,name:String(s.name||presets[s.style].name).trim().slice(0,32)||'个人模板',style:s.style,
  story:pick(stories,s.story,'ink'),ink:point(s.ink),subject:point(s.subject),
  bridge:Array.isArray(s.bridge)?point(s.bridge):null,voiceCut:s.voiceCut===true,
  formation:['seam','facets','values','rim'].includes(s.formation)?s.formation:'auto',
  route:['branch','curtain','spark','tide'].includes(s.route)?s.route:'auto',secondary:Array.isArray(s.secondary)?point(s.secondary):null,radius:num(s.radius,115,50,200),strength:num(s.strength,58,0,100),
  ...controls,layers,timing};
}
export function instantiate(recipe){
 const s=validateRecipe(recipe);
 return {...s,layers:s.layers.map(l=>newLayer(l.type,l.shots,l))};
}
export function download(blob,name){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
export function toSRT(plan){
 const stamp=t=>{
  const n=Math.round(t*1000),p=(v,n=2)=>String(v).padStart(n,'0');
  return p(Math.floor(n/3600000))+':'+p(Math.floor(n/60000)%60)+':'+p(Math.floor(n/1000)%60)+','+p(n%1000,3);
 };
 return plan.clips.filter(c=>c.text.trim()).sort((a,b)=>a.captionStart-b.captionStart)
 .map((c,i)=>[i+1,stamp(c.captionStart)+' --> '+stamp(c.captionStart+c.seconds),c.text.trim(),''].join('\r\n')).join('\r\n');
}
export function mountRecipes({snapshot,apply,guard}){
 const dialog=$('recipes'),list=$('recipeList'),result=$('recipeStatus');
 let sets=[];
 try{sets=JSON.parse(localStorage.getItem(key)||'[]').slice(0,20).map(validateRecipe)}catch{sets=[]}
 function write(){
  try{localStorage.setItem(key,JSON.stringify(sets));return true}catch{return false}
 }
 function render(){
  list.replaceChildren();
  if(!sets.length){list.textContent='还没有个人模板。可保存当前设计，或打开别人分享的 JSON。';return}
  for(const [i,s] of sets.entries()){
   const row=document.createElement('div');row.className='recipe-row';
   const summary=document.createElement('div'),title=document.createElement('strong'),desc=document.createElement('small');
   title.textContent=s.name;desc.textContent=stories[s.story][0]+' · '+presets[s.style].name+' · '+s.layers.length+' 层动效';
   summary.append(title,desc);row.append(summary);
   for(const [label,fn] of [
    ['套用',()=>{apply(instantiate(s),$('recipeTiming').checked,$('recipeCamera').checked);dialog.close()}],
    ['导出',()=>download(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}),'潮绘-'+s.name.replace(/[<>:"/\\|?*]/g,'_')+'.json')],
    ['删除',()=>{if(confirm('从本机移除「'+s.name+'」？')){sets.splice(i,1);render();result.textContent=write()?'已从本机移除。':'浏览器存储不可用。'}}]
   ]){
    const b=document.createElement('button');b.textContent=label;b.onclick=guard(fn);row.append(b);
   }
   list.append(row);
  }
 }
 function save(data){
  const recipe=validateRecipe(data);
  if(sets.length>=20){result.textContent='已保存 20 个模板，请导出并移除不常用的模板后重试。';return}
  sets.unshift(recipe);render();result.textContent=write()?'已保存「'+recipe.name+'」，换图后仍可套用。':'本机存储不可用，请导出 JSON。';
 }
 $('saveRecipe').onclick=guard(()=>save({...snapshot(),format:version,name:$('recipeName').value}));
 $('loadRecipe').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{
   if(file.size>65536)throw Error('文件超过 64 KB，请选择模板 JSON。');
   save(JSON.parse(await file.text()));
  }catch(err){result.textContent=err instanceof SyntaxError?'文件内容无效，请选择模板 JSON。':err.message}
 };
 $('closeRecipes').onclick=()=>dialog.close();
 return {open(){
  const state=snapshot();$('recipeName').value=presets[state.style].name+' · '+stories[state.story][0];
  result.textContent='仅保存运镜、模板、配色开关、动效与对白时间。图片、录音、字幕原文和图片图层留在作品中。';
  render();dialog.showModal();
 }};
}
