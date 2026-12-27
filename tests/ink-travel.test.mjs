import {test} from 'node:test';
import assert from 'node:assert/strict';
import {track,travelling,isTravel,posterTime,motion,pointAt,badgePath,moments} from '../ink/travel.mjs';
import {recipe,settings,sizes,timing,combine,readRecipe,schema,fileName} from '../ink/recipe.mjs';
import {lettering,measure} from '../ink/hand.mjs';
import {transitions,timeline} from '../ink/turns.mjs';
import {starCamera} from '../ink/cosmos.mjs';
import {waterCamera,lakeFit} from '../ink/tidal.mjs';
import {blossomCamera} from '../ink/bloom.mjs';
import {chipCamera} from '../ink/terminal.mjs';
import {lunarCamera} from '../ink/moonrise.mjs';
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' != '+y);

test('night keeps its continuous tip, tangent and rightward camera stop',()=>{
 assert.deepEqual(transitions.slice(0,6),travelling);
 const key='night';
 for(const size of sizes){
  const [width,height]=size.split('x').map(Number);
  for(const source of [{text:'hello world'},{signature:'菲比'},{text:'Stay\ncurious!',ornament:'moon'},{strokes:[[[450,0],[20,100]]]}]){
   const conf=settings(recipe({...source,size:135,weight:170,turn:key}));
   const word=lettering(conf.text,conf.free,{aspect:width/height,ornament:conf.ornament});
   const {tx:x,ty:y}=measure(word,width,height,conf.scale,conf.weight,!!conf.free);
   const path=track({width,height,x,y}),{route,end,r}=path;
   assert.deepEqual(pointAt(route,0),[x,y]);
   const a=pointAt(route,route.len),b=pointAt(badgePath,0),c=pointAt(badgePath,badgePath.len);
   close(a[0],end+r*b[0]);close(a[1],r*b[1]);close(c[0],b[0]);close(c[1],b[1]);
   const prev=route.points.at(-2),next=badgePath.points[1];
   const da=Math.atan2(a[1]-prev[1],a[0]-prev[0]),db=Math.atan2(next[1]-b[1],next[0]-b[0]);
   assert.ok(Math.abs(da-db)<.05,'entry tangent should match');
   let last=motion(path,0);
   for(let i=0;i<=300;i++){
    const t=i/300,m=motion(path,t);
    assert.ok(m.camera+1e-7>=last.camera&&m.camera<=end+1e-6);
    assert.ok(m.head+1e-7>=last.head&&m.trim<=m.head+1e-6);
    if(t<moments.launch)close(m.camera,0);
    if(t<moments.join)close(m.length,0);
    if(t>=moments.launch&&t<moments.join){
     const [px,py]=pointAt(route,m.head);
     assert.ok(Math.abs(px-m.camera)<width*.49&&Math.abs(py)<height*.49,key+' loses the pen in '+size)
    }
    last=m
   }
   close(last.camera,end);close(last.length,badgePath.len);close(last.trim,route.len);
   close(motion(path,moments.join).head,route.len);
   close(motion(path,moments.close).camera,end)
  }
 }
});
test('each camera has its own edit points, preview poses and audio cues',()=>{
 const movements=new Set(),formations=new Set(),departures=new Set();
 for(const [turn] of travelling){
  assert.ok(isTravel(turn));
  const {labels,cues,cuts,shots,samples}=timeline(turn,'hold');
  movements.add(labels[1]);formations.add(labels[2]);departures.add(cues.turn);
  assert.ok(cues.write<=shots[0]&&shots[0]<cues.turn);
  assert.ok(cues.turn<posterTime(turn)&&posterTime(turn)<cuts[3]);
  assert.equal(samples.length,6);
  for(const [i,p] of samples.entries())assert.ok(p>=0&&p<=1&&(!i||p>samples[i-1]));
  for(const key of ['turn','write','show'])close(timing(recipe({turn,duration:8,cue:key})).offset,8*cues[key]);
  for(const ending of ['hold','photo','dark','light']){
   const alt=timeline(turn,ending);
   assert.equal(alt.labels[3],ending==='hold'?'定格':'落版');
   for(const [i,p] of alt.shots.entries())assert.ok(cuts[i]<=p&&p<cuts[i+1])
  }
 }
 assert.deepEqual([movements.size,formations.size,departures.size],[6,6,6]);
 for(const bad of ['page','constructor','toString','__proto__'])assert.equal(isTravel(bad),false)
});
test('camera projections have different axes and arrive at the intended viewing angles',()=>{
 let last={star:0,pitch:0,lift:0,truck:0,roll:0};
 for(let j=0;j<=480;j++){
  const t=j/480,sky=starCamera(t),sea=waterCamera(t),tree=blossomCamera(t),chip=chipCamera(t),moon=lunarCamera(t);
  assert.ok(sky.z>=last.star&&sea.pitch>=last.pitch&&tree.lift>=last.lift&&moon.truck>=last.truck&&chip.roll<=last.roll+1e-10);
  assert.ok(sky.z-last.star<.046&&sea.pitch-last.pitch<.016&&tree.lift-last.lift<.012&&moon.truck-last.truck<.015);
  for(const x of [-.462,.462])for(const y of [-.462,.462]){
   const xy=chip.project(x,y,.075);
   assert.ok(xy.every(a=>Number.isFinite(a)&&Math.abs(a)<3));
  }
  last={star:sky.z,pitch:sea.pitch,lift:tree.lift,truck:moon.truck,roll:chip.roll}
 }
 assert.ok(starCamera(1).z>4&&starCamera(.6).roll>.36);
 assert.ok(waterCamera(0).horizon>0&&waterCamera(1).horizon<-.5);
 close(waterCamera(.603).focusY,0);close(waterCamera(1).squash,1);
 assert.ok(blossomCamera(.59).bank<-.14&&blossomCamera(1).x>1&&blossomCamera(1).y>.65);
 assert.ok(chipCamera(.534).pitch>1&&chipCamera(.581).zoom<.6);
 close(chipCamera(1).roll,-Math.PI/2);close(chipCamera(1).pitch,0);
 const [x,y]=chipCamera(1).project(0,.28,.086);close(y,0);assert.ok(x>.2);
 for(const size of sizes){
  const [width,height]=size.split('x').map(Number),unit=Math.min(width,height),h=height/unit;
  const a=lunarCamera(0,h,width/unit),b=lunarCamera(.9,h,width/unit);
  assert.ok(a.y<-.5*h&&a.radius<b.radius);close(b.x,0);close(b.y,0);
  for(const tall of [.115*h,.38*h,.72*h]){
   const pen=.03*h,{scale,y}=lakeFit(tall,pen,h);
   assert.ok(y-(tall+pen)*scale/2>-.465*h&&y+(tall+pen)*scale/2<.119*h)
  }
 }
});
test('drafts survive a web to MCP round trip with local original audio',()=>{
 const r=recipe({text:'Hello again!',audio:'原声 01.wav',image:'二月.png',cue:'show',turn:'petals',duration:5});
 assert.deepEqual(readRecipe(JSON.stringify(r)),r);
 assert.equal(r.ending,'photo');
 const t=timing(r);
 assert.equal(t.frames,420);close(t.offset,4.58);
 const changed=combine(r,{signature:'菲比',ending:'hold',turn:'summit',resolution:'3840x2160',colors:['#024abc','#defabc']});
 assert.ok(!changed.text&&!changed.palette&&!changed.image&&!changed.linger);
 assert.ok(settings(changed).free.length>2);
 assert.equal(timing(changed).width,3840);
 assert.equal(recipe().ending,'hold');assert.equal(recipe({turn:'page'}).ending,'light');
 assert.equal(readRecipe(JSON.stringify(recipe({strokes:[[[10.11111,3],[0,4]]]}))).strokes[0][0][0],10.111)
});
test('invalid or external draft assets and unbounded inputs never reach the renderer',()=>{
 for(const name of ['.hidden','a/../../b.png','x:y','../pic','aux.png',String.raw`a\b.jpg`,'https://example.org/a.jpg','x.\n'])
  assert.throws(()=>fileName(name));
 for(const bad of [{turn:'__proto__'},{text:'x'.repeat(65)},{signature:'unknown'},{strokes:[[]]},{strokes:[[[1,Infinity]]]},{strokes:[[[-70000,0]]]},{strokes:[Array(24001).fill([1,1])]},{text:'h',signature:'菲比'},{text:' '},{colors:['#fff','#000']},{size:6000},{duration:24},{fps:120},{image:'a.jpg',ending:'light'},{bad:true}])
  assert.throws(()=>recipe(bad));
 assert.throws(()=>readRecipe('{}'));
 assert.throws(()=>readRecipe('{"schema":"'+schema+'","__proto__":{}}'));
 assert.throws(()=>readRecipe('x'.repeat(1024*1024+1)))
});
