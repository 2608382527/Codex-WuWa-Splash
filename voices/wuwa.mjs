// Character names only. The project hosts neither community recordings nor transcripts.
// Version 0.1 manifest: https://github.com/xiyunyun/wuwa_full_character_voice_share/blob/0.1/voices/manifest.json
const project='xiyunyun/wuwa_full_character_voice_share';
const speakers='爱弥斯|锁暝|达妮娅|守岸人|今汐|长离|椿|散华|白芷|凌阳|折枝|釉瑚|珂莱塔|绯雪|洛瑟菈|穗穗|炽霞|安可|莫特斐|布兰特|露帕|嘉贝莉娜|莫宁|景燃|卡卡罗|吟霖|渊武|相里要|奥古斯塔|卜灵|丽贝卡|心|秧秧|秋水|忌炎|鉴心|夏空|卡提希娅|尤诺|仇远|西格莉卡|清宵|漂泊者·衍射 ♂|漂泊者·衍射 ♀|维里奈|灯灯|菲比|赞妮|千咲|琳奈|陆·赫斯|露西|莉莉|桃祈|丹瑾|洛可可|坎特蕾拉|弗洛洛|秧秧·玄翎'.split('|');
const metadata=new Map();
async function read(url,signal,api=false){
 const headers=api?{Accept:'application/vnd.github.raw+json'}:{};
 const response=await fetch(url,{signal,headers,credentials:'omit',referrerPolicy:'no-referrer'});
 if(!response.ok)throw Error('语音源暂时不可用，请稍后重试或导入本地包。');
 return response;
}
async function readMetadata(root,contents,signal){
 const direct=new AbortController(),abort=()=>direct.abort();
 const timer=setTimeout(abort,5500);
 signal?.addEventListener('abort',abort,{once:true});
 try{
  return await (await read(root+'meta.json',direct.signal)).json();
 }catch{
  signal?.throwIfAborted();
  return (await read(contents+'meta.json?ref=0.1',signal,true)).json();
 }finally{
  clearTimeout(timer);signal?.removeEventListener('abort',abort);
 }
}
// The alternative is only for an explicit preview. It never supplies the editor's takes.
async function listenBackup(url,signal){
 const response=await read(url,signal,true);
 const blob=await response.blob();
 if(blob.size>24*1024**2||await blob.slice(0,4).text()!=='OggS')throw Error('未能读取此条原声。');
 return new Blob([blob],{type:'audio/ogg'});
}
export default {
 name:'鸣潮',speakers,
 source:'https://github.com/'+project+'/releases/tag/0.1',
 download:'https://github.com/'+project+'/releases/download/0.1/voices.zip',
 size:'135 MB',
 async load(speaker,signal){
  if(!speakers.includes(speaker))throw Error('请选择角色。');
  if(metadata.has(speaker))return metadata.get(speaker);
  const root='https://raw.githubusercontent.com/'+project+'/0.1/voices/'+encodeURIComponent(speaker)+'/';
  const contents='https://api.github.com/repos/'+project+'/contents/voices/'+encodeURIComponent(speaker)+'/';
  const data=await readMetadata(root,contents,signal);
  if(data.name!==speaker||!Array.isArray(data.lines))throw Error('角色索引不匹配，请使用本地包。');
  const rows=data.lines.filter(r=>/^(日常语音|战斗语音)\/[^/\\]+\.ogg$/i.test(r.file)&&
   !/唱歌|哼歌|哼唱|清唱|歌唱|歌声|吟唱|演唱|背景音乐|音乐欣赏|BGM|OST|♪|♫/i.test(r.title+r.text)).map(r=>{
    const file=r.file.split('/').map(encodeURIComponent).join('/');
    return {file:r.file,text:r.text,duration:r.duration,tags:r.category+' '+r.title,
     url:root+file,listenBackup:signal=>listenBackup(contents+file+'?ref=0.1',signal)};
   });
  metadata.set(speaker,rows);
  return rows;
 }
};
