import {test} from 'node:test';
import assert from 'node:assert/strict';
import {track,travelling,motion,pointAt,badgePath,moments} from '../ink/travel.mjs';
import {recipe,settings,sizes,timing,combine,readRecipe,schema,fileName} from '../ink/recipe.mjs';
import {lettering,measure} from '../ink/hand.mjs';
import {transitions} from '../ink/turns.mjs';
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' != '+y);

test('rightward single takes are first and continuous at tip, ring and camera stop',()=>{
 assert.deepEqual(transitions.slice(0,6),travelling);
 for(const [key] of travelling)for(const size of sizes){
  const [width,height]=size.split('x').map(Number);
  for(const source of [{text:'hello world'},{signature:'菲比'},{text:'Stay\ncurious!',ornament:'moon'},{strokes:[[[450,0],[20,100]]]}]){
   const conf=settings(recipe({...source,size:135,weight:170,turn:key}));
   const word=lettering(conf.text,conf.free,{aspect:width/height,ornament:conf.ornament});
   const {tx:x,ty:y}=measure(word,width,height,conf.scale,conf.weight,!!conf.free);
   const path=track({width,height,x,y,key}),{route,end,r}=path;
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
test('every journey follows a distinct contour',()=>{
 const pc=travelling.map(([key])=>track({width:1920,height:1080,x:460,y:40,key}).route.points[250][1]);
 assert.equal(new Set(pc).size,travelling.length)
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
