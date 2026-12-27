import test from 'node:test';
import assert from 'node:assert/strict';
import {lettering,measure,limit,supports,wrap} from '../ink/hand.mjs';
import {palettes,ornaments,suggestions} from '../ink/library.mjs';
import {trace} from '../ink/trace.mjs';
import {autograph,names} from '../ink/autographs.mjs';
import {needsPaper} from '../ink/pen.mjs';
import {classics,defaultTurn,exitPoint,foldGeometry,timeline,transitions} from '../ink/turns.mjs';

const sizes=[[1920,1080],[3840,2160],[1080,1920],[1920,1200],[2160,2160]];
test('classic page keeps its original swipe direction',()=>{
 assert.equal(classics[0][0],'page');
 for(const [w,h] of sizes){
  let last=[-Infinity,-Infinity,-Infinity,-Infinity];
  for(let i=0;i<=300;i++){
   const p=i/300;
   const [pen]=exitPoint(w,h,w*.83,h*.46,p);
   const {top,control,bottom,lip}=foldGeometry(w,h,p);
   const coords=[pen,top,control,bottom];
   assert.ok(coords.every((x,k)=>Number.isFinite(x)&&x>=last[k]));
   if(i===0)assert.ok(Math.max(top,control,bottom)+lip<=0);
   if(i===300)assert.ok(Math.min(...coords)>w);
   last=coords
  }
 }
});
test('each animation uses ordered frames and audio cues, including the original loop',()=>{
 assert.equal(defaultTurn,'night');
 assert.equal(classics.length,7);
 assert.equal(new Set(transitions.map(row=>row[0])).size,13);
 for(const [key] of transitions){
  const {cuts,shots,cues}=timeline(key);
  assert.equal(shots.length,4);
  for(const [i,time] of shots.entries())assert.ok(cuts[i]<=time&&time<cuts[i+1]);
  const {start,write,turn,show}=cues;
  assert.ok(start===0&&write>0&&write<turn&&turn<show&&show<1)
 }
 assert.equal(timeline('loop').cues.show,.9);
});
test('all suggestions, with their matching ornaments, can be drawn',()=>{
 assert.ok(suggestions.flatMap(([,items])=>items).length>=27);
 for(const [,items] of suggestions)for(const [word,,ornament] of items){
  assert.ok(supports(word)&&word.length<=limit);
  assert.ok(ornament in ornaments);
  assert.ok(Number.isFinite(lettering(word,null,{ornament}).total));
 }
 assert.equal(palettes.length,18);
 assert.equal(needsPaper(['#14141b','#000000']),true);
 assert.equal(needsPaper(palettes[0][1]),false);
});
test('long names and explicit breaks stay in frame at maximum size and thickness',()=>{
 const long='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz012345678901';
 assert.equal(limit,64);
 assert.equal(wrap(long).join(''),long);
 assert.deepEqual(wrap('hello\nworld'),['hello','world']);
 assert.throws(()=>lettering(long+'x'));
 for(const [w,h] of sizes)for(const text of [long,'hello world','A','@','.','Hi!\nGood morning, Rover!','X'.repeat(limit)]){
  const word=lettering(text,null,{aspect:w/h,ornament:'comet'});
  const {size,pen}=measure(word,w,h,1.35,1.7);
  assert.ok(word.width*size+pen<w&&word.height*size+pen<h)
 }
});
test('all eight handwritten samples have explicit, finite pen paths',()=>{
 assert.equal(names.length,8);
 for(const name of names){
  const paths=autograph(name),word=lettering('',paths,{ornament:'heart'});
  assert.ok(paths.length>3);
  assert.ok(word.lines.length>paths.length);
  assert.ok(Number.isFinite(word.total));
 }
});

test('ink dots survive thinning but isolated noise is ignored',()=>{
 const w=80,h=54,buf=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if((x-26)**2+(y-12)**2<=16 || (x>23&&x<29&&y>21&&y<43) || (x===50&&y===10))buf[4*(y*w+x)+3]=255;
 }
 const lines=trace(buf,w,h);
 assert.equal(lines.length,2);
 assert.ok(lines.some(l=>l.length===1));
});
test('image signatures trace both polarities and transparency',()=>{
 const w=80,h=54;
 for(const bg of [255,0,'transparent']){
  const pixels=new Uint8ClampedArray(w*h*4);
  for(let k=0;k<w*h;k++){
   const x=k%w,y=Math.floor(k/w);
   const line=x>8&&x<71&&y>15&&y<20,lum=bg===255?+!line*255:+line*255;
   pixels.set([lum,lum,lum,bg==='transparent'&&!line?0:255],k*4)
  }
  const result=trace(pixels,w,h);
  assert.ok(result.length>0);
  assert.ok(lettering('',result).width>300)
 }
 assert.throws(()=>trace(new Uint8ClampedArray(w*h*4),w,h));
});
