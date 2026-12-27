import {imageSize} from 'image-size';
import {join,resolve,dirname,extname} from 'node:path';
import {homedir} from 'node:os';
import {lstat,realpath,mkdir,open,readdir,writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {fileName,combine,maxDraftBytes,readRecipe} from '../ink/recipe.mjs';
import {trace} from '../ink/trace.mjs';

export const home=resolve(process.env.TIDE_HOME||join(homedir(),'TideSplash'));
export const input=join(home,'input'),renders=join(home,'renders');
export const ffmpeg=process.env.TIDE_FFMPEG||'ffmpeg';
const MiB=1024**2;
const bitmaps=/\.(png|jpe?g|webp)$/i;
const audioType={'.mp3':'mp3','.wav':'wav','.m4a':'mov','.ogg':'ogg','.opus':'ogg','.aac':'aac','.flac':'flac'};
export async function prepare(){
 await mkdir(home,{recursive:true});
 for(const dir of [input,renders]){
  await mkdir(dir,{recursive:true});
  const info=await lstat(dir);
  if(!info.isDirectory()||info.isSymbolicLink()||dirname(await realpath(dir))!==await realpath(home))
   throw Error('请使用独立的 input 和 renders 文件夹，不能使用链接。')
 }
}
export async function inventory(){
 const files=await readdir(input,{withFileTypes:true});
 return files.filter(f=>f.isFile()&&!f.name.startsWith('.')&&(bitmaps.test(f.name)||/\.tide\.json$/i.test(f.name)||Object.hasOwn(audioType,extname(f.name).toLowerCase()))).map(f=>f.name).sort().slice(0,120)
}
async function bytes(name,limit){
 const path=join(input,fileName(name));
 const meta=await lstat(path).catch(()=>null);
 if(!meta?.isFile()||meta.isSymbolicLink()||meta.nlink!==1||dirname(await realpath(path))!==await realpath(input))
  throw Error('请把素材文件直接放入 input 文件夹 · '+name);
 if(!(meta.size>0&&meta.size<=limit))throw Error('文件为空或超过 '+limit/MiB+' MB · '+name);
 const handle=await open(path,'r');
 try{
  const check=await handle.stat();
  if(check.size!==meta.size||check.ino!==meta.ino||check.dev!==meta.dev)throw Error('读取期间文件已更改。');
  return await handle.readFile()
 }finally{await handle.close()}
}
async function imageBytes(name){
 if(!bitmaps.test(name))throw Error('本地渲染支持 PNG、JPG、WebP。其他格式请先通过网页转换。');
 const buf=await bytes(name,50*MiB);
 const dimensions=imageSize(buf);
 const {width:w,height:h,type}=dimensions;
 if(!['jpg','png','webp'].includes(type)||!(w>0&&h>0&&w*h<=64000000&&Math.max(w/h,h/w)<=100))
  throw Error('请选择 6400 万像素以内的 PNG、JPG 或 WebP。');
 return buf
}
export async function bitmap(name){
 const buf=await imageBytes(name);
 const {createCanvas,loadImage}=await import('@napi-rs/canvas');
 const img=await loadImage(buf);
 if(Math.max(img.width,img.height)<=4096)return img;
 const ratio=4096/Math.max(img.width,img.height);
 const result=createCanvas(Math.round(img.width*ratio),Math.round(img.height*ratio));
 const ctx=result.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,result.width,result.height);
 return result
}
export async function sound(name){
 const format=audioType[extname(fileName(name)).toLowerCase()];
 if(!format)throw Error('原声请使用 WAV、MP3、M4A、AAC、OGG、Opus 或 FLAC。');
 const data=await bytes(name,12*MiB),head=data.toString('latin1',0,16);
 const header={wav:head.startsWith('RIFF')&&head.slice(8,12)==='WAVE',
  mp3:head.startsWith('ID3')||(data[0]===255&&(data[1]&224)===224),aac:head.startsWith('ID3')||(data[0]===255&&(data[1]&240)===240),
  mov:head.slice(4,8)==='ftyp',ogg:head.startsWith('OggS'),flac:head.startsWith('fLaC')||head.startsWith('ID3')};
 if(!header[format])throw Error('原声格式与扩展名不匹配。请检查文件。');
 return {format,data}
}
export async function verifyMedia(r){
 if(r.ending==='photo'){
  if(!r.image)throw Error('请选择收尾图片。');
  await imageBytes(r.image)
 }
 if(r.audio)await sound(r.audio)
}
async function fromSignature(name,threshold){
 const source=await bitmap(name),scale=Math.min(780/source.width,420/source.height);
 const w=Math.round(source.width*scale)+4,h=Math.round(source.height*scale)+4;
 const {createCanvas}=await import('@napi-rs/canvas');
 const ctx=createCanvas(w,h).getContext('2d');
 ctx.imageSmoothingQuality='high';ctx.drawImage(source,0,0,w,h);
 return trace(ctx.getImageData(0,0,w,h).data,w,h,threshold)
}
export async function resolveRecipe({draft,signatureImage,threshold=0,removeAudio=false,...changes}){
 let base={};
 if(draft!==undefined){
  if(!/\.tide\.json$/i.test(draft))throw Error('只支持 .tide.json 方案。');
  base=readRecipe((await bytes(draft,maxDraftBytes)).toString('utf8'))
 }
 if(signatureImage!==undefined)changes.strokes=await fromSignature(signatureImage,threshold);
 if(removeAudio){
  if(changes.audio!==undefined)throw Error('添加和移除原声只能选择一项。');
  delete base.audio
 }
 return combine(base,changes)
}
export async function savePlan(r){
 const name=r.turn+'-'+randomUUID().slice(0,8)+'.tide.json',data=JSON.stringify(r);
 if(Buffer.byteLength(data)>maxDraftBytes)throw Error('方案超过 1 MB，请精简签名。');
 await writeFile(join(input,name),data,{flag:'wx',mode:0o600});
 return name
}
