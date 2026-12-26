// Short speech only. The text author and the speaker may differ. Recheck both
// records before enabling a clip. A search result alone would not tell us the
// rights on a recording. https://en.wiki.tatoeba.org/articles/show/using-the-tatoeba-corpus
const catalog=[
 [8769317,1283522,'bunbuku','要去吗？'],
 [13563757,1283539,'kuwasiku','站起来！'],
 [13549381,1283533,'LeviHighway','辛苦了。'],
 [13563769,1283541,'kuwasiku','那就回见。']
];
const api='https://api.tatoeba.org/v1/';
const cache=new Map();
async function entry([id,record,writer,translation],signal,json,audioFile){
 if(cache.has(id))return cache.get(id);
 const response=await json(api+'sentences/'+id+'?include=audios',128*1024,signal);
 const s=response?.data??response;
 const voice=s.audios?.find(a=>a.id===record);
 if(!voice||s.id!==id||s.is_unapproved||s.license!=='CC BY 2.0 FR'||voice.license!=='CC BY 4.0'||
  (s.owner?.username??s.owner)!==writer||voice.author!=='fal'||voice.attribution_url!=='https://tatoeba.org/user/profile/fal'||
  typeof s.text!=='string'||!s.text.length||s.text.length>20||/[<>\x00-\x1f]/.test(s.text))return;
 const name=record+'.mp3',source='https://tatoeba.org/en/sentences/show/'+id;
 const credit={
  title:s.text,author:'录音 fal · 文字 '+writer,source:'Tatoeba',url:source,
  license:'录音 CC BY 4.0 · 文字 CC BY 2.0 FR',
  notice:['录音 #'+record+' · fal · '+voice.attribution_url,'https://creativecommons.org/licenses/by/4.0/',
   '句子 #'+id+' · '+writer+' · '+source,'https://creativecommons.org/licenses/by/2.0/fr/',
   '录音已混入视频，原句用于可编辑字幕。若修改台词、音量或时长，请在分享时说明。'].join('\n')
 };
 let cached;
 const item={file:'tatoeba-'+name,text:s.text,translation,tags:'日语',local:true,credit,
  async get(signal){
   signal.throwIfAborted();
   if(cached)return cached;
   const blob=await audioFile(api+'audios/'+record+'/file',signal,name);
   cached=blob;return blob;
  }};
 cache.set(id,item);return item;
}
export async function japanese(signal,json,audioFile){
 const rows=await Promise.allSettled(catalog.map(v=>entry(v,signal,json,audioFile)));
 signal.throwIfAborted();
 const found=rows.map(r=>r.value).filter(Boolean);
 if(!found.length)throw Error('未查到可核对文字和录音许可的日语短句，请稍后再试。');
 return found;
}
