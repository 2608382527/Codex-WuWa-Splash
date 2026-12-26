import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {works} from '../reels/catalog.mjs';
import {savedPoster} from '../reels/saved-posters.mjs';
if(!globalThis.crypto)globalThis.crypto=webcrypto;
test('saved full and thumbnail posters retain the safe gallery framing on import',async()=>{
 for(const {id} of works)for(const suffix of ['','-thumb']){
  const bytes=await readFile(new URL('../reels/'+id+suffix+'.jpg',import.meta.url));
  assert.equal(await savedPoster(new Blob([bytes])),id);
  bytes[bytes.length >> 1]^=1;
  assert.equal(await savedPoster(new Blob([bytes])),null);
 }
});
test('unrelated files are not scanned or cropped',async()=>{
 let read=false;
 assert.equal(await savedPoster({name:'map.jpg',size:111,arrayBuffer(){read=true}}),null);
 assert.equal(read,false);
});
