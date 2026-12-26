// Run with node --test tests/camera.test.mjs. No assets or browser required.
import test from 'node:test';
import assert from 'node:assert/strict';
import {renderStory} from '../direction.mjs';

function frame(width,height,a,b,t){
 const line=[];
 const ctx={
  drawImage(_,x,y,w,h){
   assert.ok(x<=1e-6 && y<=1e-6 && x+w>=width-1e-6 && y+h>=height-1e-6,'camera exposed the canvas');
  },
  save(){},restore(){},beginPath(){line.length=0},closePath(){},clip(){},stroke(){},
  moveTo(...p){line.push(p)},lineTo(...p){line.push(p)}
 };
 const point=([x,y])=>[width*x,height*y];
 const camera=renderStory(ctx,{width,height},t,null,'split',point([.54,.48]),point(a),point(b),95,'#fff');
 return {ctx,line,camera};
}
test('close, vertical, diagonal and edge shots have disjoint source regions',()=>{
 const w=1920;
 for(const h of [810,1080,1200,1920,3414]){
  for(const [a,b] of [
   [[.41,.34],[.51,.35]],[[.94,.75],[.95,.12]],[[.38,.26],[.65,.77]],
   [[.76,.13],[.27,.81]],[[0,0],[1,1]],[[.02,.1],[.14,.08]]
  ]){
   const i=Math.abs(a[1]-b[1])*h>Math.abs(a[0]-b[0])*w?1:0;
   for(let n=0;n<=41;n++){
    const {ctx,line,camera}=frame(w,h,a,b,n/10);
    const {left,right,clip}=camera.split;
    assert.equal(left.z,right.z);
    clip(ctx,true);
    const [p,q,,edge]=line;
    clip(ctx,false);
    assert.deepEqual(line.slice(0,2),[p,q]);
    assert.equal(edge[i],0);
    assert.equal(line[3][i],i?h:w);
    // Inverse-project the shared diagonal onto the two equal-scale crops.
    const slope=(q[i]-p[i])/(q[1-i]-p[1-i]);
    const offset=[left.tx-right.tx,left.ty-right.ty];
    assert.ok(offset[i]-slope*offset[1-i]>=-1e-6,'repeated area across split');
   }
  }
 }
});
test('coincident focus points and the final wide frame have no divider',()=>{
 assert.equal(frame(1920,1080,[.5,.5],[.51,.49],.3).camera.split,undefined);
 const {camera}=frame(1920,1080,[.3,.4],[.8,.7],6.2);
 assert.deepEqual(camera,{tx:0,ty:0,z:1});
});
