import assert from 'node:assert/strict';
import test from 'node:test';
import {createCanvas} from '@napi-rs/canvas';
import {createInk} from '../ink/pen.mjs';
import {travelling,travelTimeline} from '../ink/travel.mjs';

function film(width,height,turn,options={}){
 const canvas=createCanvas(width,height);
 const draw=createInk(canvas,{duration:1,turn,ending:'hold',...options});
 const g=canvas.getContext('2d');
 return t=>{
  draw(t);
  return g.getImageData(0,0,width,height).data
 }
}
function difference(a,b){
 let d=0;
 for(let i=0;i<a.length;i+=4){
  d+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
 }
 return d/(a.length*.75)
}
function inkContrast(data,w,h){
 const r=Math.round(Math.min(w,h)*.079);
 let lo=255,hi=0;
 for(let y=h/2-r;y<=h/2+r;y++)for(let x=w/2-r;x<=w/2+r;x++){
  const i=4*(y*w+x),value=data[i]*.3+data[i+1]*.6+data[i+2]*.1;
  lo=Math.min(value,lo);hi=Math.max(value,hi)
 }
 return hi-lo
}

test('seeking the six takes is deterministic and preserves the terminal at the last frame',()=>{
 for(const [w,h] of [[384,216],[216,384],[256,256]]){
  const posters=[];
  for(const [key] of travelling){
   const paint=film(w,h,key),{shots}=travelTimeline(key);
   const arrive=paint(shots[2]),end=paint(1);
   paint(.02);paint(shots[0]);paint(shots[1]);
   assert.equal(difference(arrive,paint(shots[2])),0,key+' depends on playback order');
   assert.ok(inkContrast(end,w,h)>98,key+' lost the central >_');
   for(const p of posters)assert.ok(difference(p,end)>7,'the final scenes should be distinguishable');
   posters.push(end)
  }
 }
});
test('flight and formation cues have no cuts, even for a light paper signature',()=>{
 for(const [turn] of travelling){
  const paint=film(256,144,turn,{text:'Good night!',paper:'ivory',colors:['#161328','#283254']});
  for(const t of travelTimeline(turn).cuts.slice(1,-1)){
   assert.ok(difference(paint(t-1/960),paint(t+1/960))<12,turn+' has a discontinuity near '+t)
  }
 }
});
test('custom end images cover both portrait and landscape without letterboxing',()=>{
 const picture=createCanvas(80,24),g=picture.getContext('2d');
 g.fillStyle='#40adef';g.fillRect(0,0,80,24);
 for(const [turn] of travelling)for(const [w,h] of [[176,320],[320,180]]){
  const paint=film(w,h,turn,{picture,ending:'photo'});
  paint(.914);const pixels=paint(.998);
  for(const p of [0,w-1,w*(h-1),w*h-1,w*h/2+w/2])
   assert.deepEqual(Array.from(pixels.slice(p*4,p*4+4)),[64,173,239,255],turn)
 }
});
