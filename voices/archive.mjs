// Keep the original File as the backing store. Only inflate metadata and selected takes.
const MiB=1024*1024;
const audio=/\.(wav|mp3|m4a|ogg|oga|flac|aac|opus|webm)$/i;
const metadata=/\.(json|jsonl|csv|tsv|list|txt|lab)$/i;
export const accepts='.zip,.wav,.mp3,.m4a,.ogg,.oga,.flac,.aac,.opus,.webm,.json,.jsonl,.csv,.tsv,.list,.lab,.txt';
const utf8=new TextDecoder('utf-8',{fatal:true});
function decodeBytes(bytes){
 try{return utf8.decode(bytes)}
 catch{return new TextDecoder('gb18030').decode(bytes)}
}
const base=path=>path.slice(path.lastIndexOf('/')+1);
const folder=path=>path.slice(0,path.lastIndexOf('/')+1);
const stem=name=>name.replace(/\.[^.]+$/,'');
const clean=value=>typeof value==='string'?value.replace(/[\u0000-\u001f]/g,' ').trim().normalize('NFC'):'';
function safeName(value){
 const path=clean(value).replace(/\\/g,'/').replace(/^(\.\/)+/,'');
 return path.length>512||/^(?:\/|[A-Za-z]:)|(?:^|\/)(?:\.\.?|__MACOSX|\.DS_Store|\._[^/]*)(?:\/|$)/i.test(path)?'':path;
}
function fileOf(blob,name){
 if(blob.name===name)return blob;
 const ext=name.split('.').pop().toLowerCase();
 const codec={mp3:'mpeg',m4a:'mp4',oga:'ogg',opus:'ogg'}[ext]||ext;
 return new File([blob],name,{type:'audio/'+codec});
}

const table=Uint32Array.from({length:256},(_,n)=>{
 for(let b=0;b<8;b++)n=n&1?0xedb88320^(n>>>1):n>>>1;
 return n;
});
function crc32(bytes){
 let x=-1;
 for(const b of bytes)x=(x>>>8)^table[(x^b)&255];
 return (~x)>>>0;
}
async function slice(file,start,length){
 if(start<0||start+length>file.size)throw Error('ZIP 内容不完整，请重新下载。');
 return new Uint8Array(await file.slice(start,start+length).arrayBuffer());
}
async function zipEntries(file){
 // This release uses GB18030 names, data descriptors and a regular ZIP32 directory.
 const tailSize=Math.min(65557,file.size),tail=await slice(file,file.size-tailSize,tailSize);
 const end=new DataView(tail.buffer);
 let i=tail.length-22;
 while(i>=0&&(end.getUint32(i,true)!==0x06054b50||i+22+end.getUint16(i+20,true)!==tail.length))i--;
 if(i<0)throw Error('未能读取 ZIP 目录，请检查文件是否完整。');
 const count=end.getUint16(i+10,true),size=end.getUint32(i+12,true),offset=end.getUint32(i+16,true);
 if(end.getUint32(i+4,true)||count>30000||size>16*MiB||offset===0xffffffff)
  throw Error('请选择普通 ZIP 语音包，分卷或 ZIP64 请先解压后导入文件夹。');
 const directory=await slice(file,offset,size),index=new DataView(directory.buffer);
 const entries=[];
 for(let n=0,p=0;n<count;n++){
  if(p+46>size||index.getUint32(p,true)!==0x02014b50)throw Error('ZIP 目录损坏，请重新下载。');
  const word=d=>index.getUint16(p+d,true),long=d=>index.getUint32(p+d,true);
  const flags=word(8),method=word(10),crc=long(16),packed=long(20),length=long(24);
  const start=long(42),nameLength=word(28),next=p+46+nameLength+word(30)+word(32);
  if(next>size)throw Error('ZIP 目录不完整。');
  const path=safeName(decodeBytes(directory.subarray(p+46,p+46+nameLength)));
  p=next;
  if(!path||(!audio.test(path)&&!metadata.test(path))||!length)continue;
  if(flags&1)throw Error('请先解压加密的 ZIP，再选择语音文件夹。');
  if(![0,8].includes(method))throw Error('请先解压此压缩格式，再导入文件夹。');
  if(length>24*MiB||packed>25*MiB)continue;
  entries.push({path,length,async bytes(){
   const header=new DataView((await slice(file,start,30)).buffer);
   if(header.getUint32(0,true)!==0x04034b50)throw Error('ZIP 文件头损坏。');
   const pos=start+30+header.getUint16(26,true)+header.getUint16(28,true);
   const data=await slice(file,pos,packed);
   const raw=method===0?data:(await import('../vendor/zip.mjs')).inflateSync(data,{out:new Uint8Array(length)});
   if(raw.length!==length||crc32(raw)!==crc)throw Error('文件校验失败，请重新下载语音包。');
   return raw;
  }});
 }
 return entries;
}

function columns(line,separator){
 const out=[];
 let quoted=false,value='';
 for(let i=0;i<line.length;i++){
  if(line[i]==='"'){
   if(quoted&&line[i+1]==='"'){i++;value+='"'}else quoted=!quoted;
  }else if(line[i]===separator&&!quoted){out.push(value);value=''}
  else value+=line[i];
 }
 return [...out,value].map(clean);
}
function readRows(text,path){
 if(/\.jsonl$/i.test(path))return text.split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line));
 if(/\.json$/i.test(path)){
  const data=JSON.parse(text);
  if(Array.isArray(data))return data;
  if(!data||typeof data!=='object')return [];
  const rows=data.lines||data.voices||data.items||data.data;
  if(Array.isArray(rows))return rows.map(r=>({...r,by:r?.by||r?.speaker||r?.character||data.speaker||data.name||data.character}));
  return Object.entries(data).filter(([key])=>audio.test(key)).map(([file,v])=>typeof v==='string'?{file,text:v}:{file,...v});
 }
 const lines=text.split(/\r?\n/).filter(v=>v.trim());
 if(!lines.length)return [];
 const sep=lines[0].includes('\t')?'\t':lines[0].includes('|')?'|':',';
 const fields=columns(lines[0],sep);
 const header=fields.some(s=>/^(file|path|audio|filename|文件|文件名|音频)$/i.test(s));
 if(!header&&!audio.test(fields[0]))return [];
 if(header)lines.shift();
 return lines.map(line=>{
  const values=columns(line,sep);
  if(!header)return {file:values[0],by:values.length>2?values[1]:'',text:values.at(-1)};
  return Object.fromEntries(fields.map((k,i)=>[k.toLowerCase(),values[i]]));
 });
}
function inferSpeaker(path,known,fallback){
 const pieces=folder(path).split('/').filter(Boolean).reverse();
 const filename=stem(base(path));
 return pieces.find(part=>known.has(part))||[...known].find(part=>filename.startsWith(part+'-')||filename.startsWith(part+'_'))||
  pieces.find(part=>!/^(voices?|audio|wav|ogg|mp3|cn|zh|zh-cn|中文|汉语|语音|日常语音|战斗语音|音频|台词)$/i.test(part))||fallback||'本地录音';
}
const catalogName=path=>base(path).toLowerCase().replace(/ \(\d+\)(?=\.[^.]+$)/,'');
// For loose WAV files we need only a small RIFF header to screen out long clips.
// When the format is unfamiliar, leave duration checking to the normal decoder.
async function wavSeconds(file){
 if(!file||file.size<44||!file.name.toLowerCase().endsWith('.wav'))return 0;
 const head=new DataView(await file.slice(0,4096).arrayBuffer());
 if(head.getUint32(0)!==0x52494646||head.getUint32(8)!==0x57415645)return 0;
 let rate=0;
 for(let p=12;p+8<=head.byteLength;){
  const tag=head.getUint32(p),size=head.getUint32(p+4,true);
  if(tag===0x666d7420&&size>=16&&p+24<=head.byteLength)rate=head.getUint32(p+16,true);
  if(tag===0x64617461&&rate&&size>0&&p+8+size<=file.size)return size/rate;
  p+=8+size+(size%2);
 }
 return 0;
}
// Every reference in a user manifest must resolve to another selected file.
// Untrusted URLs in manifests are never fetched.
async function readGroup(entries,known,fallback,signal,catalog){
 const files=new Map(),byName=new Map(),texts=new Map(),mapped=new Map();
 let bytes=0;
 for(const entry of entries){
  const {path,length}=entry;
  if(!path||!length)continue;
  if(audio.test(path)&&length<=24*MiB){
   if(files.has(path))throw Error('有重名的录音，请改用文件夹导入。');
   files.set(path,entry);
   const name=base(path);
   byName.set(name,byName.has(name)?null:entry);
  }
 }
 if(!files.size)return [];
 for(const item of entries){
  signal?.throwIfAborted();
  if(!metadata.test(item.path)||item.length>4*MiB)continue;
  bytes+=item.length;
  if(bytes>48*MiB)throw Error('字幕索引过大，请分角色导入。');
  const text=decodeBytes(await item.bytes());
  let rows;
  try{rows=readRows(text,item.path)}catch{continue}
  if(!rows.length&&/\.(txt|lab)$/i.test(item.path))texts.set(stem(item.path),clean(text));
  for(const r of rows){
   if(!r||typeof r!=='object')continue;
   const path=safeName(r.file||r.path||r.filename||r.audio||r.audio_path||r.wav||r['文件']||r['文件名']||r['音频']);
   if(!path)continue;
   const found=files.get(folder(item.path)+path)||files.get(path)||byName.get(base(path));
   if(!found)continue;
   const by=clean(r.by||r.speaker||r.character||r['角色']||r['说话人']);
   const caption=clean(r.text||r.subtitle||r.transcript||r.transcription||r['字幕']||r['台词']||r['语音内容']);
   const duration=+(r.duration||r.seconds||r['时长'])||0;
   mapped.set(found.path,{by,text:caption,duration,tags:[r.category,r.title,r.emotion,r.tags,r['分类']].filter(Boolean).join(' ')});
  }
 }
 const result=[];
 for(const [path,entry] of files){
  signal?.throwIfAborted();
  const indexed=catalog.get(catalogName(path));
  const row=mapped.get(path)||indexed;
  // Never use a raw server file ID as a subtitle for the wrong character.
  if(!row&&!texts.has(stem(path))&&/^[a-f\d]{24,}(?:[_-]\d+)?\.(wav|ogg|mp3)$/i.test(catalogName(path)))continue;
  const by=row?.by||(indexed&&fallback)||inferSpeaker(path,known,fallback);
  const label=stem(base(path)).replace(/^\d+[\s._-]+/,'');
  const text=row?row.text:texts.get(stem(path))||label;
  const duration=row?.duration||await wavSeconds(entry.file);
  // Some archives use empty captions for breath sounds and combat grunts.
  if(!text||duration>16||text.length>48)continue;
  result.push({by,file:path,text,duration,tags:row?.tags||label,local:true,catalogFile:indexed?.file,
   get:async signal=>{
    signal?.throwIfAborted();
    const blob=entry.file||new Blob([await entry.bytes()]);
    signal?.throwIfAborted();
    return fileOf(blob,base(path));
   }});
 }
 return result;
}
export async function importVoices(input,{speakers=[],speaker='',signal,catalog=[]}={}){
 const plain=[],groups=[],known=new Set(speakers);
 const index=new Map(catalog.filter(row=>row.file).map(row=>[catalogName(row.file),row]));
 for(const file of input){
  const path=safeName(file.webkitRelativePath||file.name);
  if(!path)continue;
  if(/\.zip$/i.test(path))groups.push(await zipEntries(file));
  else if(audio.test(path)||metadata.test(path))plain.push({file,path,length:file.size,bytes:async()=>new Uint8Array(await file.arrayBuffer())});
 }
 if(plain.length)groups.push(plain);
 const bank=new Map();
 for(const entries of groups){
  const rows=await readGroup(entries,known,speaker,signal,index);
  for(const line of rows){
   if(!bank.has(line.by))bank.set(line.by,[]);
   bank.get(line.by).push(line);
  }
 }
 if(!bank.size&&catalog.length)throw Error('没有匹配到可用的短语音。请核对角色和原文件名，单句不超过 16 秒、24 MB 和 48 字。');
 if(!bank.size)throw Error('没找到可用的短语音。请导入含录音的 ZIP 或文件夹，单句不超过 16 秒、24 MB 和 48 字。');
 return bank;
}
