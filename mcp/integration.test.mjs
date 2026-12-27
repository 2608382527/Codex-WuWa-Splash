import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,readdir,rmdir,unlink} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {recipe,readRecipe} from '../ink/recipe.mjs';

const server=fileURLToPath(new URL('./server.mjs',import.meta.url));
async function use(run){
 const home=await mkdtemp(join(tmpdir(),'tide-stdio-'));
 const client=new Client({name:'tide-test',version:'2.0.0'});
 const env={TIDE_HOME:home,TIDE_ECO:'1'};
 if(process.env.TIDE_FFMPEG)env.TIDE_FFMPEG=process.env.TIDE_FFMPEG;
 const transport=new StdioClientTransport({command:process.execPath,args:[server],env,stderr:'inherit'});
 try{
  await client.connect(transport);
  const call=(name,args={})=>client.callTool({name,arguments:args},undefined,{timeout:120000});
  const ok=async(name,args)=>{
   const r=await call(name,args);assert.ok(!r.isError,r.content[0].text);
   return r.structuredContent
  };
  await run({client,call,ok,home})
 }finally{
  await client.close();
  // Only the fixture tree, created above. Do not follow directory links.
  async function clean(root){
   for(const e of await readdir(root,{withFileTypes:true})){
    const p=join(root,e.name);
    if(e.isDirectory()&&!e.isSymbolicLink())await clean(p);else await unlink(p)
   }
   await rmdir(root)
  }
  await clean(home)
 }
}

test('Codex can inspect and revise a browser draft over stdio without encoding',()=>use(async({client,call,ok,home})=>{
 const names=(await client.listTools()).tools.map(x=>x.name).sort();
 assert.deepEqual(names,['tide_catalog','tide_export','tide_plan','tide_preview']);
 const cat=await ok('tide_catalog');assert.equal(cat.eco,true);
 assert.equal(cat.cameras.length,13);assert.equal(cat.files,undefined);
 assert.equal(cat.input,join(home,'input'));
 const base=recipe({signature:'菲比',turn:'astral',palette:'星砂',duration:6.5});
 await writeFile(join(cat.input,'你好.tide.json'),JSON.stringify(base));
 const p=await ok('tide_plan',{draft:'你好.tide.json',turn:'sea',size:115});
 const roundtrip=readRecipe(await readFile(p.file,'utf8'));
 assert.deepEqual(roundtrip,{...base,turn:'sea',size:115});
 assert.ok((await ok('tide_catalog',{includeFiles:true})).files.includes(p.draft));
 const check=await ok('tide_export',{draft:p.draft,checkOnly:true,resolution:'3840x2160'});
 assert.equal(check.width,3840);assert.equal(check.turn,'sea');assert.equal(check.duration,6.5);
 for(const invalid of [{turn:'bad'},{draft:'../p.tide.json'},{image:'https://example.org/no.png'},{size:146},
  {text:'a',signature:'心动'},{audio:'missing.wav'},{draft:'missing.tide.json'},{ending:'photo'},{unknown:true}]){
  assert.ok((await call('tide_export',{...invalid,checkOnly:true})).isError)
 }
 assert.deepEqual(await readdir(cat.renders),[]);
 const snapshot=await call('tide_preview',{draft:p.draft});
 assert.ok(!snapshot.isError,snapshot.content[0].text);
 assert.equal(snapshot.structuredContent.stamps.length,6);
 assert.ok(snapshot.content[1].data.startsWith('iVBORw0KGgo'))
}));

test('optional real FFmpeg integration includes the portable launcher package',
 {skip:process.env.TIDE_RENDER_TEST!=='1'},()=>use(async({ok,home})=>{
 const film=await ok('tide_export',{text:'hello world',duration:5,fps:30});
 assert.equal(film.turn,'night');assert.equal(film.audio,false);
 assert.ok(film.video.startsWith(join(home,'renders')));
 const bytes=await readFile(film.video);
 assert.equal(bytes.toString('ascii',4,8),'ftyp');
 const zip=await readFile(film.bundle);
 assert.ok(zip.includes(Buffer.from('Web/shows/dawn.mp4')));
 assert.ok(zip.includes(Buffer.from('manifest.json')));
 assert.deepEqual(readRecipe(await readFile(film.draft,'utf8')),recipe({text:'hello world',duration:5,fps:30}))
}));
