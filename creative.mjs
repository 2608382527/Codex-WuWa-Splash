import {presets} from './styles.mjs?v=studio4';
const $=id=>document.getElementById(id);
const keys=Object.keys(presets);
const create=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b};
export function templateStrip(onSelect){
 const sample=$('styles').firstElementChild;
 let active='spring',group='精选',stars=[];
 const pref='tide.favorite.styles';
 try{stars=JSON.parse(localStorage.getItem(pref)||'[]').filter(s=>keys.includes(s))}catch{}
 const groups=['精选',...new Set(keys.map(k=>presets[k].category)),'收藏'];
 const list=()=>group==='精选'?keys.slice(0,6):group==='收藏'?stars:keys.filter(k=>presets[k].category===group);
 function render(){
  for(const b of $('categories').children)b.setAttribute('aria-pressed',b.textContent===group);
  const buttons=list().map(key=>{
   const b=sample.cloneNode(true),p=presets[key];b.dataset.style=key;
   b.title=p.description;
   const icon=b.querySelector('img');
   icon.onerror=()=>{icon.hidden=true;b.classList.add('missing-thumb')};
   icon.onload=()=>{icon.hidden=false;b.classList.remove('missing-thumb')};
   icon.src='./art/'+key+'.svg';
   b.querySelector('span').textContent=p.name;b.setAttribute('aria-pressed',active===key);
   b.onclick=()=>onSelect(key);return b;
  });
  $('styles').replaceChildren(...buttons);
  const f=stars.includes(active);
  $('favorite').setAttribute('aria-pressed',f);$('favorite').textContent=f?'★ 已收藏':'☆ 收藏当前';
  $('styleNote').textContent=!buttons.length?'点击「收藏当前」将模板放到这里。':presets[active].name+' · '+presets[active].description+'。';
 }
 $('styleCount').textContent=keys.length+' 款';
 $('categories').replaceChildren(...groups.map(g=>create(g,()=>{group=g;render()})));
 $('favorite').onclick=()=>{
  stars=stars.includes(active)?stars.filter(k=>k!==active):[active,...stars];
  try{localStorage.setItem(pref,JSON.stringify(stars))}catch{}
  render();
 };
 window.addEventListener('online',()=>{if($('styles').querySelector('.missing-thumb'))render()});
 render();
 return key=>{
  active=key;
  if(!list().includes(key))group=presets[key].category;
  render();
 };
}

export const plans={
 cal02:['spring','从挥手的指尖起笔，让樱花沿着手势铺开。'],
 cal11:['rain','先勾出伞骨，借伞沿落下的雨丝带出红枫。'],
 bubble:['ripple','从泡泡里的高光开始，让水纹推开背景。']
};
export function helpers({pick,show,pause,apply}){
 for(const [trigger,panel] of [['howInstall','installation'],['voiceHelp','voicesGuide'],['moreFilms','library']]){
  const dialog=$(panel);
  $(trigger).onclick=()=>{pause();dialog.showModal()};
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target!==dialog)return;
   const r=dialog.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()};
 }
 $('startVoices').onclick=()=>{$('voicesGuide').close();if(!$('audio').checked)$('audio').click();$('voicePicker').scrollIntoView({block:'center'})};
 $('copySetup').onclick=async()=>{
  try{await navigator.clipboard.writeText($('installText').value);$('copySetup').textContent='已复制，粘贴给 Codex 即可'}
  catch{$('installText').select();$('copySetup').textContent='已选中，请手动复制'}
 };
 const movie=$('localFilm');let local=[],pos=0,blob;
 function release(){
  movie.pause();movie.removeAttribute('src');movie.load();movie.hidden=true;
  if(blob)URL.revokeObjectURL(blob);blob=null;
 }
 function use(i){
  release();pos=i;blob=URL.createObjectURL(local[i]);movie.src=blob;movie.hidden=false;
  for(const [j,b] of Array.from($('localList').children).entries())b.setAttribute('aria-pressed',j===i);
  movie.play().catch(()=>{});
 }
 $('myFilms').onchange=e=>{
  if(!e.target.files.length)return;
  local=Array.from(e.target.files);e.target.value='';
  $('localList').replaceChildren(...local.map((item,i)=>create(item.name,()=>use(i))));use(0);
 };
 movie.onended=()=>{if(pos+1<local.length)use(pos+1)};
 $('library').onclose=()=>{release();local=[];$('localList').replaceChildren()};
 const cards=Array.from($('shelf').children);
 for(const card of cards){
  const [key,idea]=plans[card.dataset.reel];
  const row=document.createElement('div'),poster=card.querySelector('img').cloneNode();
  const title=card.getAttribute('aria-label');
  const b=create(title+'  ·  '+card.dataset.time+'s',()=>{$('library').close();show(card);$('listen').click()});
  const note=document.createElement('small');note.textContent=idea;b.append(note);
  const choose=create('用同款',()=>{$('library').close();apply(key);pick()});
  row.append(poster,b,choose);$('reelList').append(row);
 }
}

// A tiny colour / edge survey. Positions stay in source coordinates; no
// bitmap, filename, facial data or image descriptor leaves this function.
export function survey(image,primary,matte){
 const w=120,h=80,c=document.createElement('canvas');c.width=w;c.height=h;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,w,h);
 const data=ctx.getImageData(0,0,w,h).data,lum=new Float32Array(w*h);
 let light=0,tone=0,sat=0,green=0,pink=0,purple=0;
 for(let i=0;i<w*h;i++){
  const r=data[4*i],g=data[4*i+1],b=data[4*i+2];
  light+=lum[i]=.26*r+.64*g+.10*b;tone+=r-b;sat+=Math.max(r,g,b)-Math.min(r,g,b);
  green+=g>r+8&&g>b+8;pink+=r>g+16&&b>g+4;purple+=b>g+24&&r>g+9;
 }
 const n=w*h;
 const [name,key]=light/n<78?(tone>0?['暖色夜景','lantern']:['深色夜景','meteor']):
 sat/n<22?(light/n>185?['浅色留白','snow']:['低饱和','ink']):
 green/n>.18?['林间绿意','grove']:purple/n>.11?['紫色光影','wisteria']:pink/n>.095?['粉色柔光','spring']:
 tone/n>37?['金橙暖色','maple']:tone/n< -24?['蓝调光影','ripple']:light/n>177?['明亮日光','butterfly']:['中性光影','shutter'];
 const picks=[];
 for(let y=9;y<h-9;y+=3)for(let x=10;x<w-10;x+=3){
  let edge=0,variance=0;const point=[x/w,y/h];
  const density=matte?matte.alpha[Math.floor(y/h*matte.height)*matte.width+Math.floor(x/w*matte.width)]/255:1;
  if(density<.08)continue;
  for(let j=-4;j<=4;j++)for(let i=-5;i<=5;i++){
   const k=(y+j)*w+x+i;
   edge+=Math.min(92,Math.hypot(lum[k+1]-lum[k-1],lum[k+w]-lum[k-w]));
   variance+=Math.abs(lum[k]-lum[y*w+x]);
  }
  const dist=Math.hypot(point[0]-primary.subject[0],point[1]-primary.subject[1]);
  picks.push({point,score:(edge+.24*variance)*(.5+.5*density)/(1+dist)});
 }
 const spots=[primary.ink];
 for(const {point} of picks.sort((a,b)=>b.score-a.score)){
  if(spots.every(([x,y])=>Math.hypot(x-point[0],.72*(y-point[1]))>(matte?.105:.16)))spots.push(point);
  if(spots.length===4)break;
 }
 if(matte&&spots.length<3){
  const all=survey(image,primary);
  for(const point of all.spots){
   if(spots.every(([x,y])=>Math.hypot(x-point[0],y-point[1])>.13))spots.push(point);
   if(spots.length>=4)break;
  }
 }
 return {name,key,spots};
}
