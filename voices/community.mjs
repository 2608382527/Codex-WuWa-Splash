// Fixed, manually checked links. Only request a selected article's source text.
// No wiki HTML, files, external URLs or media paths are imported from a page.
const bilibili='https://wiki.biligame.com/',prts='https://prts.wiki';
const banned=/歌曲|演唱|哼唱|唱歌|歌词|哼歌|歌谣|背景音乐|音乐欣赏|独唱|合唱|吟唱|清唱|BGM|OST|♪|♫|特殊触摸/i;
const cache=new Map();
function parse(type,raw){
 const seen=new Set(),rows=[];
 function add(tags,value){
  const text=value?.trim().replace(/\s+/g,' ');
  if(!text||text.length>48||!/\p{Script=Han}/u.test(text)||seen.has(text)||
    /[<>{}|\[\]#=\u0000-\u001f]|https?:|&\w+;|待补|暂无/.test(text+tags)||banned.test(text+tags))return;
  seen.add(text);rows.push({text,tags:tags.trim().slice(0,40)});
 }
 if(type==='arknights'){
  const labels=new Map();
  for(const line of raw.split('\n')){
   const title=line.match(/^\|标题(\d+)=([^\r\n]{1,40})/);
   if(title)labels.set(title[1],title[2]);
   const row=line.match(/^\|台词(\d+)=\{\{VoiceData\/word\|中文\|([^{}|]+)\}\}/);
   if(row)add(labels.get(row[1])||'交谈',row[2]);
  }
 }else if(type==='zspms'){
  for(const [,tags,text] of raw.matchAll(/\{\{语音\|正文\|中\|\d+\|([^|\n]+)\|([^|{}\n]+)\}\}/g))add(tags,text);
 }else if(type==='zzz'){
  for(const [,tags,text] of raw.matchAll(/^!\s+([^=|\r\n]+)\r?\n\| ([^\r\n]+)/gm))add(tags,text);
 }else if(type==='blhx'){
  for(const [,tags,text] of raw.matchAll(/^\|([^\n=|]+)台词=([^\r\n]+)/gm)){
   if(!/舰船型号|彩蛋|血量告急/.test(tags))add(tags,text);
  }
 }else if(type==='reverse1999'){
  for(const [,tags,text] of raw.matchAll(/^\|本色语音([^\n=|]+)=([^\r\n]+)/gm))add(tags,text.split(/[￥¥]/)[0]);
 }
 return rows;
}

export function community(json){
 function directory(type,name,roles,suffix=''){
  const speakers=roles.split(' ');
  const domain=type==='arknights'?prts:bilibili+type;
  const page=name=>type==='zzz'?'雅/语音':name+suffix;
  const has=name=>speakers.includes(name)&&(type!=='zzz'||name==='星见雅');
  const source=name=>{
   if(type==='zzz'&&!has(name))return 'https://zzz.mihoyo.com/main/character';
   return domain+(type==='arknights'?'/w/':'/')+page(has(name)?name:speakers[0]).split('/').map(encodeURIComponent).join('/');
  };
  return {name,speakers,source,kind:'caption',has,
   async load(speaker,signal){
    if(!has(speaker))return [];
    const key=type+'/'+speaker;
    if(cache.has(key))return cache.get(key);
    const params=new URLSearchParams({origin:'*',action:'parse',prop:'wikitext',page:page(speaker),format:'json',formatversion:2});
    const data=await json(domain+'/api.php?'+params,384*1024,signal);
    const raw=data?.parse?.wikitext;
    const rows=typeof raw==='string'?parse(type,raw):[];
    if(!rows.length)throw Error('暂未读到这位角色的短句。可查看原站、手填字幕或导入自己的录音。');
    if(cache.size>=12)cache.delete(cache.keys().next().value);
    cache.set(key,rows);
    return rows;
   }
  };
 }
 return {
  zzz:directory('zzz','绝区零','星见雅 艾莲 安比 妮可 朱鸢 简 比利 青衣 浅羽悠真 可琳 伊芙琳'),
  arknights:directory('arknights','明日方舟','阿米娅 凯尔希 陈 德克萨斯 能天使 白面鸮 史尔特尔 逻各斯 维什戴尔 缄默德克萨斯 银灰 令','/语音记录'),
  zspms:directory('zspms','战双帕弥什','露西亚·鸦羽 露西亚·誓焰 露西亚·深红囚影 露西亚·黎明 丽芙·极昼 丽芙·仰光 比安卡·深痕 比安卡·真理 赛琳娜·幻奏 里·超刻 曲·启明 薇拉·绯耀','/语音'),
  reverse1999:directory('reverse1999','重返未来：1999','苏芙比 星锑 十四行诗 牙仙 槲寄生 伽菈波那 柏林以东 兔毛手袋 红弩箭 露西 葛天 伊索尔德'),
  blhx:directory('blhx','碧蓝航线','企业 贝尔法斯特 柴郡 拉菲 独角兽 能代 俾斯麦 欧根亲王 胡德 圣地亚哥 可畏 埃塞克斯')
 };
}
