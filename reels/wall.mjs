import {works} from './catalog.mjs?v=anime1';
const $=id=>document.getElementById(id);
const el=(tag,name='',className='')=>{const e=document.createElement(tag);e.className=className;e.textContent=name;return e};
const btn=(label,click)=>{const b=el('button',label);b.type='button';b.onclick=click;return b};
const groups=['精选','月历','达妮娅','特别篇'];
const upstream=[
 ['守岸人 · 扫描','jiang050504/codex-shorekeeper-theme/releases/tag/v3.0.0'],
 ['鸣潮 · 心月狐','gaojiayou39-svg/Codex-Intro-Shuffle/blob/main/portable/media/xinyuehu.mp4'],
 ['爱弥斯 · 星瞳回眸','gaojiayou39-svg/Codex-Intro-Shuffle/blob/main/portable/media/startup.mp4'],
 ['爱弥斯 · 飞行雪绒','Hksl66/codex-startup-flying-fluff/releases/tag/v1.0.0'],
 ['流萤 · 回眸','xtdf0224-boop/firefly-harness/tree/main/public/boot'],
 ['尤诺 · 抽卡短版','MrKLLM/DeepSeek-Iuno-Widget-Desktop/tree/main/assets/intro']
];
const poster=w=>{const img=el('img');img.loading='lazy';img.src='./reels/'+w.id+'-thumb.jpg';img.alt='';return img};
const title=w=>w.label+' · '+w.title;
const toCard=w=>{
 const b=el('button');b.setAttribute('aria-label',title(w));Object.assign(b.dataset,{reel:w.id,voice:w.speaker,time:w.duration.toFixed(2)});return b;
};
function list(group){
 const rows=works.filter(w=>group==='全部'||group===w.group);
 if(group==='月历')rows.sort((a,b)=>a.id.localeCompare(b.id));
 return rows;
}
export function mountWall({show,pick,apply,sites}){
 const dialog=$('library'),catalogue=$('reelList'),filters=$('reelFilters');
 function play(w){if(dialog.open)dialog.close();show(toCard(w));$('listen').click()}
 const tabs=$('featuredTabs'),root=$('featuredCards');
 let selected='精选';
 function render(g){
  selected=g;
  for(const b of tabs.querySelectorAll('[data-type]'))b.setAttribute('aria-pressed',g===b.dataset.type);
  root.replaceChildren(...(g==='精选'?works.slice(0,6):list(g)).map(w=>{
   const card=el('article','', 'work-tile');
   const p=btn('',()=>play(w)),meta=el('div'),more=btn('用封面',()=>pick(w.id));
   p.setAttribute('aria-label','播放'+title(w));p.dataset.play=w.id;
   p.append(poster(w),el('span','▶  '+w.duration.toFixed(1)+'s'));
   more.title='查看封面与两句对白';more.className='small-link';
   const label=el('button',w.title);label.onclick=()=>play(w);label.title=title(w);
   const info=el('small',w.label+(w.label===w.speaker?'':' · '+w.speaker));
   const block=el('div');block.append(label,info);meta.append(block,more);card.append(p,meta);return card;
  }));
 }
 for(const g of groups){const b=btn(g,()=>render(g));b.dataset.type=g;tabs.append(b)}
 tabs.append(btn('二次元站点 ↗',sites));
 render(selected);
 $('allReels').onclick=()=>$('moreFilms').click();
 const search=el('input'),menu=el('select');
 search.type='search';search.placeholder='搜标题、角色、台词或起笔细节';search.setAttribute('aria-label','搜索成片');
 for(const g of ['全部',...groups.slice(1)])menu.add(new Option(g+' · '+list(g).length,g));
 menu.setAttribute('aria-label','作品分类');filters.append(search,menu);
 const normalized=s=>s.normalize('NFKC').toLowerCase().replace(/\s/g,'');
 function fill(){
  const q=normalized(search.value);
  const rows=list(menu.value).filter(w=>normalized([title(w),w.note,w.speaker,...w.lines.map(l=>l.text),w.group==='月历'?Number(w.id.slice(3))+'月':''].join(' ')).includes(q));
  catalogue.replaceChildren(...rows.map(w=>{
   const row=el('div');
   const info=btn(title(w),()=>play(w));
   info.append(el('small',w.speaker+' · '+w.duration.toFixed(1)+' 秒 · 从'+w.note+'起笔'));
   const choose=btn('用同款',()=>{dialog.close();apply(w.style)});
   const image=btn('',()=>play(w));image.append(poster(w));image.setAttribute('aria-label','播放'+title(w));
   row.append(image,info,choose);return row;
  }));
  if(!rows.length)catalogue.append(el('p','没有匹配的成片，换一个角色或分类试试。'));
 }
 search.oninput=menu.onchange=fill;fill();
 const links=el('div','','related-projects');
 for(const [label,path] of upstream){
  const a=el('a',label+' ↗');a.target='_blank';a.href='https://github.com/'+path;a.rel='noopener noreferrer';links.append(a)
 }
 catalogue.after(el('h3','其他开场 · 前往原项目'),links);
 return {open(id){const work=works.find(w=>w.id===id);if(!work)return;show(toCard(work))}};
}
