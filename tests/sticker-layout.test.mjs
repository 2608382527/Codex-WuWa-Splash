import test from 'node:test';
import assert from 'node:assert/strict';
import {stickerSites} from '../sticker-layout.mjs';

const marks={ink:[.68,.89],bridge:[.63,.93],subject:[.59,.65],layers:[]};
test('the party respects both faces in the cropped map poster',()=>{
 const sites=stickerSites({width:1920,height:1080,rect:[0,0,1,1]},marks,6,'map',[.21,0,.79,.79]);
 for(const {x,y,scale} of sites)for(const [cx,cy,a,b] of [[28,50,11,14],[72,41,12,16]]){
  const dx=Math.abs(x-(cx-21)/.79)-a/.79;
  const dy=Math.abs(y-cy/.79)-b/.79;
  assert.ok(Math.hypot(Math.max(0,dx),Math.max(0,dy)*9/16)>scale/2);
 }
});
test('every supported aspect leaves the footer clear and keeps stickers apart',()=>{
 for(const [width,height] of [[3840,2160],[2160,3840],[2160,2160],[2520,1080],[1920,1200]]){
  const sites=stickerSites({width,height,rect:[0,0,1,1]},marks,6);
  for(const [i,{x,y,scale}] of sites.entries()){
   assert.ok(x>=scale/2&&x<=100-scale/2);
   assert.ok(y>=scale/2*width/height&&y<=76-scale/2*width/height);
   for(const other of sites.slice(0,i))assert.ok(Math.hypot(x-other.x,(y-other.y)*height/width)>(scale+other.scale)/2);
  }
 }
});
