import {test} from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {works} from '../reels/catalog.mjs';
import {posterConstruction} from '../construction.mjs';
import {guides} from '../art/guides/links.mjs';
import {stories} from '../direction.mjs';
import {presets} from '../styles.mjs';
import {effects} from '../overlays.mjs';
import {designWords} from '../concept.mjs';
import {validateRecipe,toSRT} from '../recipes.mjs';
import {buildMethod,buildMethods,surfaceMap,paintOrder} from '../surfaces.mjs';
import {arrange,chooseOpening} from '../short-film.mjs';

test('each picture determines its own opening independently of queue position',()=>{
 const pick=(story,key)=>chooseOpening({composition:{story},key});
 assert.equal(pick('aperture','meteor'),'starlight');
 assert.equal(pick('aperture','shutter'),'aperture');
 assert.equal(pick('split','spring'),'manga');
 assert.equal(pick('travel','maple'),'travel');
 for(const k of ['build','ink','unknown'])assert.equal(pick(k,'rain'),'build');
});
import {planDialogue} from '../timeline.mjs';
import {exportProfile} from '../resolution.mjs';

test('20 directed covers have legal in-frame anchors, paired voice cues and finished files',()=>{
 assert.equal(new Set(works.map(w=>w.id)).size,20);
 for(const w of works){
  const route=posterConstruction({source:'潮绘 · 公开成片封面',title:w.title});
  assert.equal(route.work.id,w.id);assert.equal(route.labels.length,4);
  assert.ok(route.points.flat().every(x=>x>0&&x<1));
  assert.ok(route.rect[0]+route.rect[2]<=1.0001);
  assert.equal(w.lines.length,2);
  assert.ok(w.lines.every(l=>l.start>=0&&l.seconds>0&&l.start+l.seconds<=w.duration+.05&&l.text));
  assert.ok(presets[w.style]);
  for(const ext of ['.mp4','.jpg','-thumb.jpg'])assert.ok(statSync(new URL('../reels/'+w.id+ext,import.meta.url)).size>1000);
 }
 assert.equal(posterConstruction({title:works[0].title}),null);
 assert.equal(new Set(guides.map(g=>g.id)).size,36);
 assert.ok(guides.every(g=>new URL(g.credit.url).protocol==='https:'));
});
test('each structural preset resolves to an opening and an existing colour recipe',()=>{
 assert.equal(Object.keys(stories).length,19);
 assert.equal(Object.keys(presets).length,35);
 const structures=Object.values(presets).filter(p=>p.opening);
 assert.equal(new Set(structures.map(p=>p.opening)).size,15);
 assert.ok(structures.every(p=>stories[p.opening]&&presets[p.base]));
 assert.equal(Object.keys(effects).filter(k=>k.startsWith('sticker_')).length,8);
});
test('keywords support fractional dimensions, voice, negative effects and late cues',()=>{
 const d=designWords('三格漫画，第二句切镜，最后再飘落樱花，不要贴纸');
 assert.equal(d.story,'manga');assert.equal(d.voiceCut,true);
 assert.ok(d.layerlist.some(l=>l.type==='petals'&&l.span[0]===8));
 assert.ok(d.layerlist.every(l=>!l.type.startsWith('sticker_')));
 assert.equal(designWords('2.5D').story,'depth');
 assert.equal(designWords('由暗塑形，画出衣袖').formation,'values');
 assert.equal(designWords('勾勒轮廓，背景像波浪').route,'tide');
});
test('formation order distinguishes separate fields and honours a manual selection',()=>{
 assert.equal(buildMethod('auto','cal11','rain'),'seam');
 assert.equal(buildMethod('rim','cal11','rain'),'rim');
 const pix=new Uint8ClampedArray(4*24*16);
 for(let i=0;i<24*16;i++)pix.fill((i%24<8||i%24>=16)?38:204,i*4,i*4+4);
 const map=surfaceMap({},pix,24,16);
 const orders=Object.keys(buildMethods).map(k=>paintOrder(map,k));
 for(const flow of orders)assert.ok(flow.every(v=>v>=0&&v<=1));
 assert.notEqual(map.phase[3],map.phase[20]);
 assert.equal(map.phase[3],map.phase[6]);
 assert.equal(new Set(orders.map(o=>o[3])).size,orders.length);
});
test('recipes preserve drawing, voice and sticker choices without file contents',()=>{
 const out=validateRecipe({format:'tide-recipe/1',style:'spring',story:'build',formation:'rim',ink:[.2,.3],
  subject:[.6,.5],bridge:[.32,.22],voiceCut:true,route:'branch',layers:[
  {type:'sticker_peach',shots:[2,1,7],file:'personal.wav'},{type:'image',shots:[1],file:'private.png'}],
  timing:{clips:[{index:7,start:19,text:'private line'}]}});
 assert.equal(out.story,'build');assert.deepEqual(out.bridge,[.32,.22]);assert.equal(out.formation,'rim');
 assert.ok(out.voiceCut);assert.equal(out.layers[0].type,'sticker_peach');
 assert.equal(out.timing.clips[0].index,7);assert.doesNotMatch(JSON.stringify(out),/private|personal/);
});
test('zero to eight cues retain identity with reverse order, overlaps and avoidance',()=>{
 assert.equal(planDialogue([],3.84).clips.length,0);
 const clips=Array.from({length:8},(_,i)=>({index:i,text:'line'+i,seconds:1.5}));
 assert.equal(planDialogue(clips,3.8).clips[0].start,3.8);
 const custom={clips:clips.map(({index})=>({index,start:7-index}))};
 const mixed=planDialogue(clips,3.8,custom);
 assert.deepEqual(mixed.starts,[7,6,5,4,3,2,1,0]);
 assert.ok(mixed.captionOverlap>0);assert.match(toSRT(mixed),/line7/);
 const avoid=planDialogue(clips,3.8,{...custom,avoid:true});
 assert.equal(avoid.captionOverlap,0);assert.ok(avoid.end<=45);
});
test('multi-image schedule follows cues or beats, preserves order and bounds',()=>{
 const plan={starts:[2.81,5.79],end:8.7,rhythm:{accents:[3.05],pauses:[5.59]}};
 for(let n=2;n<=12;n++)for(const mode of ['even','beat','voice']){
  const rows=Array.from({length:n},(_,i)=>({index:n-i-1,weight:i%3===0?1.5:.7}));
  const seq=arrange(rows,plan,mode,3.8);
  assert.equal(seq.parts.length,n);assert.equal(seq.cuts[0],0);assert.equal(seq.cuts.at(-1),seq.end);
  assert.ok(seq.parts.every((s,i)=>s.duration>=1.23&&s.index===n-i-1));
  assert.ok(seq.end<=45);
 }
 const trio=[{},{},{}];
 assert.deepEqual(arrange(trio,plan,'voice').cuts.slice(1,-1),plan.starts);
 assert.deepEqual(arrange(trio,plan,'beat').cuts.slice(1,-1),[3.05,5.79]);
});
test('horizontal, vertical, square and high frame rates fit the export budget',()=>{
 for(const dims of ['3840x2160','2160x3840','2160x2160','2560x1440','1440x2560']){
  const p=exportProfile(dims,60,10);
  assert.equal(p.width+'x'+p.height,dims);assert.ok(p.high);
  assert.ok(p.bitrate>exportProfile(dims,30).bitrate);
 }
 assert.throws(()=>exportProfile('5000x4000',60));assert.throws(()=>exportProfile('1920x1081',30));
});
