import ids from './rail-catalog.mjs';

// Keep only a small index in Pages. Read one public Chinese dialogue table
// when a visitor selects a character. Never insert upstream markup into the DOM.
const leaders=['流萤','三月七','黄泉','卡芙卡','砂金','花火','丹恒','景元','银狼','镜流'];
const speakers=[...new Set([...leaders.filter(k=>ids[k]),...Object.keys(ids).sort((a,b)=>a.localeCompare(b,'zh-CN'))])];
const source=s=>'https://www.miyoushe.com/sr/wiki/'+(ids[s]?'content/'+ids[s]+'/detail':'');
const cache=new Map();
export function parseLines(payload){
 const blocks=payload?.data?.content?.rpg_new_tmp_content?.modules||[];
 const block=blocks.flatMap(m=>m.components||[]).find(b=>b.componentId==='role_voice');
 if(!block)return [];
 const zh=JSON.parse(block.data).list.find(g=>g.tabName==='中');
 const lines=[],seen=new Set();
 for(const row of zh?.table||[]){
  const text=String(row.content||'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
  const url=String(row.audioUrl||'');
  if(!/^https:\/\/act-upload\.mihoyo\.com\/sr-wiki\/[A-Za-z0-9_/-]+\.(?:wav|ogg|mp3)$/i.test(url))continue;
  if(!text||text.length>48||seen.has(text)||/演唱|歌唱|唱歌|哼唱|歌词|歌曲|歌谣|♪|♫|作曲/.test(row.name+text))continue;
  seen.add(text);
  lines.push({text,url,file:url.split('/').pop(),tags:(row.type||'')+' '+(row.name||''),title:row.name||'对白',get:null});
 }
 return lines;
}
export default {name:'崩坏：星穹铁道',source,speakers,download:'',
 async load(speaker,signal){
  if(!Object.hasOwn(ids,speaker))throw Error('请选择星穹铁道角色。');
  if(cache.has(speaker))return cache.get(speaker);
  const url='https://act-api-takumi-static.mihoyo.com/common/blackboard/sr_wiki/v1/content/info?app_sn=sr_wiki&content_id='+ids[speaker];
  const res=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
  if(!res.ok)throw Error('暂时连不上开拓者笔记，可改用本地语音。');
  const lines=parseLines(await res.json());
  if(!lines.length)throw Error('暂未读到可用的中文对白，请重选角色或导入本地语音。');
  if(cache.size>=5)cache.delete(cache.keys().next().value);
  cache.set(speaker,lines);
  return lines;
 }
};
