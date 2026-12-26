import {presets} from './styles.mjs?v=anime1';
import {stories} from './direction.mjs?v=anime1';
import {newLayer,effects,allShots} from './overlays.mjs?v=anime1';

const openings=[
 [/(漫画|漫剪|三格|漫格|日漫|manga|comic)/,'manga'],
 [/(立体|空间|景深|视差|2\.?5d|3d|parallax)/,'depth'],
 [/(拼合色块|拼色|由暗|暗部|逆光|勾边|接笔|塑形|逐物|局部|轮廓|勾勒|勾线|线条|描边|素描|手绘|画出|生长|逐笔|构建|一笔|局部.*显色)/,'build'],
 [/(旧版描线|经典描线|原版线稿)/,'ink'],[/(拍立得|相纸|定格|快门)/,'portrait'],
 [/(火车|车窗|列车|电车|新干线)/,'trainride'],[/(花形|樱花开|花朵|开花|花瓣开|落樱开幕)/,'bloom'],
 [/(折扇|扇面|扇骨|团扇|和风)/,'fan'],[/(推门|障子|纸门|拉门)/,'gate'],
 [/(故障|电子|赛博|信号|破碎|像素|朋克|glitch)/,'glitch'],
 [/(斜切|光刃|百叶|斜线|切片|碎片)/,'slats'],[/(星图|连星|星座|星海|星空)/,'starlight'],
 [/(电影胶卷|放映|胶片|胶卷|老电影)/,'filmstrip'],[/(手账|手帐|翻页|翻书|书页|画册)/,'page'],
 [/(倒影|湖面|水镜|水面)/,'lake'],[/(一镜|漫游|平移|推镜|运镜)/,'travel'],
 [/(光圈|摄像机|虹膜|圆形)/,'aperture'],[/(分屏|双窗|两格|双人|双视角)/,'split'],
 [/(对白|对拍|节奏|卡点|跟声|追镜)/,'cue']
];
const palettes=[
 [/樱|春天|春日|粉色|粉红|告白|恋爱|浪漫|粉白/,'spring'],[/紫|藤花/,'wisteria'],
 [/雪|冬日|纯白|清冷/,'snow'],[/雨|湿|水滴/,'rain'],[/星|银河|夜空/,'meteor'],
 [/灯|黄昏|温暖|金色|橙/,'lantern'],[/枫|秋天|红叶/,'maple'],[/水|湖|蓝|海|波浪/,'ripple'],
 [/极光|北极/,'aurora'],[/林|树|草地|清新|绿/,'grove'],[/赛博|电子|数码|故障/,'binary'],
 [/墨|黑白|漫画|素描|手绘/,'ink'],[/蝴蝶/,'butterfly'],[/光棱|水晶|棱镜/,'prism'],
 [/彩纸|派对|嘉年华|活泼|可爱|庆典/,'confetti'],[/羽毛|天空|云/,'feather'],[/萤/,'fireflies']
];
const layers=[
 [/花瓣|樱花|落樱/,'petals'],[/枫叶|红叶/,'leaf'],[/烟雾|雾气|薄雾/,'veil'],[/飘雪|雪花|下雪/,'flakes'],
 [/雨丝|细雨|下雨|秋雨/,'shower'],[/纸鹤/,'crane'],[/天灯|孔明灯|灯笼/,'lanterns'],
 [/碎晶|碎片/,'facets'],[/星环/,'orbit'],[/光刃|刀光/,'cleave'],[/绸带|水引/,'ribbon'],
 [/集中线/,'impact'],[/流星/,'trail'],[/涟漪|波纹/,'ripple'],[/斜阳|阳光|光束/,'ray'],[/萤火/,'firefly'],
 [/魔法阵|法阵/,'sigil'],[/星光|星芒/,'spark'],[/柔光/,'glow'],[/漏光/,'leak'],
 [/小猫|猫咪|猫猫/,'sticker_peach'],[/贴纸|团子|小鸟|白羽/,'sticker_feather']
];
const muted=/不要|不想|不加|拒绝|没有|别加|去掉|无须|不用|去除|无|别|关闭/;
const first=(list,s)=>list.map(([reg,id])=>[s.search(reg),id]).filter(a=>a[0]>=0).sort((a,b)=>a[0]-b[0])[0]?.[1];
const options=[
 '逐笔画出物件，沿花枝向上显色，最后落下樱花',
 '三格漫画开场，第二句对白切镜，结尾飞出纸鹤',
 '秋雨里的车窗，慢慢拉远，黄昏时亮起天灯',
 '2.5D 空间景深，轻微视差，最后加一点萤火',
 '复古胶片，开头漏光，后段加一只可爱的小猫',
 '故障信号重构，节奏紧凑，最后用刀光收尾',
 '星座连线，蓝色夜空，画面右上飘过流星',
 '水面倒影，水纹荡开，最后聚成魔法阵'
];
const phrases=s=>s.toLowerCase().normalize('NFKC').replace(/\s/g,'').replace(/(\d)\.(?=\d)/g,'$1').split(/[.,!，！、。；;\n]|然后|(?=最后再)|接着|但是|改成|再用|再来|改用|只要|而是|(?=结尾|后段|收尾|最后)/g).filter(Boolean);
export function designWords(words,advice,variant=0){
 const raw=words.trim(),parts=phrases(raw),yes=[],no=[];
 for(const part of parts){
  const i=part.search(muted);
  if(i<0){yes.push(part);continue}
  if(i)yes.push(part.slice(0,i));no.push(part.slice(i));
 }
 const inc=yes.join('，'),exc=no.join('，');
 const allowed=list=>list.filter(([reg])=>!reg.test(exc));
 const shot=first(allowed(openings),inc),paint=first(allowed(palettes),inc);
 const fallback=[advice?.composition?.story,'build','manga','depth','portrait','page','starlight','aperture'].filter(k=>k&&(!exc||!openings.some(([reg,id])=>id===k&&reg.test(exc))));
 const story=shot||fallback[variant%fallback.length]||'travel';
 const layerlist=[];
 for(const part of yes){
  for(const [reg,id] of allowed(layers)){
   if(!reg.test(part)||layerlist.some(l=>l.type===id)||layerlist.length>=5)continue;
   if(!Object.hasOwn(effects,id))continue;
   const span=/最后|结尾|末尾|后段|收尾|结束|尾声/.test(part)?[8,11]:/开头|开始|开场|一开始|第一笔/.test(part)?[0,3]:/第二句|中间|中段|显色/.test(part)?[4,8]:[0,11];
   const sticker=id.startsWith('sticker_');
   if(sticker&&id==='sticker_feather'&&layerlist.some(l=>l.type==='sticker_peach'))continue;
   layerlist.push({type:id,span,x:/左/.test(part)?16:/右/.test(part)||sticker?84:50,y:/下/.test(part)?74:/上/.test(part)||sticker?24:50});
  }
 }
 const motion=/对白|重音|跟声|节奏|卡点|对拍|第二句|起音|跟随声音/;
 const voiceCut=(motion.test(inc)||story==='cue')&&!motion.test(exc);
 const matched=!!(shot||paint||layerlist.length||voiceCut||no.length);
 const skipParticles=/粒子|特效|花瓣|樱花|下雪|贴纸|飘雪|星光|下雨|雨丝|流星|飘落|枫叶/.test(exc);
 const candidates=[paint,presets['scene_'+story]?.base,advice?.key,'feather','grove','ink'].filter(k=>k&&presets[k]&&!palettes.some(([r,c])=>c===k&&r.test(exc)));
 const style=matched&&variant===0?candidates[0]:candidates[variant%candidates.length];
 return {matched,key:style||'spring',story,voiceCut,layerlist,
  formation:/由暗|暗部|塑形/.test(inc)?'values':/拼色|色块|拼合/.test(inc)?'facets':/逆光|勾边/.test(inc)?'rim':/轮廓|接笔/.test(inc)?'seam':'auto',
  strength:/轻微|安静|一点点|微弱|缓慢/.test(inc)?26:/强烈|明显|大幅/.test(inc)?90:58,
  route:/花枝|向上/.test(inc)?'branch':/雨帘|垂落/.test(inc)?'curtain':/亮点|亮处/.test(inc)?'spark':/水|波浪/.test(inc)?'tide':'auto',
  rate:/慢|静谧|舒缓|悠闲/.test(inc)?88:/快速|利落|紧凑|急速|燃|快节奏/.test(inc)?126:100,
  density:skipParticles||/极简|干净/.test(inc)?0:/梦幻|满屏|丰富|浓郁/.test(inc)?130:/少|一点|淡|安静|极少/.test(inc)?40:75,
  side:/字幕靠右|右侧字幕|字幕在右/.test(inc)?'right':/字幕靠左|左侧字幕|字幕在左/.test(inc)?'left':advice?.composition?.side||'left'
 };
}
export function conceptLayers(m,opt){
 const keep=m.layers.filter(l=>!l.concept||l.shots.some(i=>m.locked.includes(i)));
 const extras=opt.layerlist.map(({type,span:[from,to],x,y})=>newLayer(type,allShots.filter(i=>i>=from&&i<=to&&!m.locked.includes(i)),
   {concept:true,x,y,opacity:type.startsWith('sticker_')?100:63})).filter(l=>l.shots.length);
 if(keep.length+extras.length>20)throw Error('保留现有图层后超过 20 层，请先在「图层」里整理。');
 return keep.concat(extras);
}
export function mountConcept({get,build,apply,pause,guard}){
 const $=id=>document.getElementById(id),pane=$('promptPane');
 const dlg=$('motionDialog'),view=$('motionScreen'),ctx=view.getContext('2d');
 pane.innerHTML='<select aria-label="选一个描述示例" id="samplePrompt"><option value="">找一句灵感，或直接写在下面</option></select><textarea id="words" rows="3" maxlength="180" aria-label="描述你想要的开场" placeholder="比如三格漫画开场，第二句切镜，最后飘下樱花"></textarea><div class="line"><small>本机按关键词组合镜头与动效</small><button id="fromWords" class="primary">生成模板</button></div><div role="status" id="conceptNote"></div>';
 for(const s of options)$('samplePrompt').add(new Option(s,s));
 $('samplePrompt').onchange=e=>{if(e.target.value)$('words').value=e.target.value};
 let loop,current,preview,words='',variant=0;
 const stop=()=>{cancelAnimationFrame(loop);preview?.dispose?.();preview=null};
 function show(copy){
  const {scene,advice,marks}=get();if(!scene)return;
  pause();stop();
  const opt=current=copy||designWords(words,advice,variant);
  if(!copy&&!opt.matched)$('conceptNote').textContent='没有匹配到具体镜头词，按原画构图先试一版。可试「漫画、扇面、手账、景深、星空」。';
  else $('conceptNote').textContent='';
  preview=build(opt);
  const {film}=preview;
  const ratio=scene.width/scene.height;
  view.width=Math.round(800*Math.min(1,ratio));view.height=Math.round(view.width/ratio);
  $('motionTitle').textContent=stories[opt.story][0]+' · '+presets[opt.key].name;
  const parts=[stories[opt.story][1],opt.rate/100+'× 运镜',opt.voiceCut?'跟随对白切镜':'',...(opt.layerlist||[]).map(l=>effects[l.type][0]+(l.span[0]>=8?'（收尾）':''))].filter(Boolean);
  $('motionDetail').textContent=(!copy&&!opt.matched?'按原图推荐 · ':'')+parts.join(' · ')+'。预演仅看画面，使用后可听原声。';
  if(!dlg.open)dlg.showModal();
  let start,last=-100;
  const frame=now=>{
   if(!dlg.open||!preview)return;
   if(!document.hidden&&now-last>41){start??=now;last=now;
    const at=((now-start)/1000)%film.spec.end;
    film.draw(at);ctx.drawImage(film.out,0,0,view.width,view.height);
   }loop=requestAnimationFrame(frame)
  };
  loop=requestAnimationFrame(frame);
 }
 function check(){return get().scene&&!get().busy}
 $('motionHelp').onclick=guard(()=>{if(check()){variant=0;words='';show(get().copy)}});
 $('fromWords').onclick=guard(()=>{
  if(!check())return;words=$('words').value.trim();variant=0;
  if(!words){$('words').focus();$('conceptNote').textContent='写一句开场想法，或从上面选一句试试。';return}
  show();
 });
 $('tryAnother').onclick=guard(()=>{
  variant++;
  if(words)show();
  else {const list=Object.keys(stories),story=list[(list.indexOf(current.story)+1)%list.length];
   show({...get().copy,story,key:presets['scene_'+story]?.base||get().copy.key})}
 });
 $('adopt').onclick=guard(()=>{dlg.close();stop();apply(current)});
 dlg.querySelector('[data-dismiss]').onclick=()=>dlg.close();
 dlg.addEventListener('close',stop);
}
