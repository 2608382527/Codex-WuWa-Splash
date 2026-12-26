import {presets} from '../styles.mjs?v=studio4';

// Scene vocabulary and a second group of less literal, mood-related terms.
const scenes={
 spring:['春 樱 花 风 新 温暖','一起 见面 身边 邀请 欢迎 来到 你好 梦想 希望 明天'],
 wisteria:['紫 藤 花 香 影 月','画 梦 悄 温柔 静 听 秘密'],
 meteor:['流星 星 银河 夜 宇宙 天空','愿 光 轨迹 绽放 飞 照耀'],
 ripple:['水 泡沫 海 潮 浪 波 涟漪','梦 漂浮 蓝 听 回声 轻 流'],
 lantern:['灯 火 光 明亮 暖 夕阳','愿 团聚 归来 祝福 夜 寻找'],
 snow:['雪 冰 冬 寒 冷 霜 白','静 温暖 抱 休息 晨 陪'],
 maple:['秋 叶 枫 红 风 凋','相逢 告别 岁月 路 再会 过去 昨天'],
 rain:['雨 伞 水 云 天气 淋','听 安静 陪 等 阳光 温暖'],
 shutter:['拍 照 镜头 镜 记录 回忆','记住 笑 看 瞬间 准备'],
 orbit:['星 轨道 宇宙 天空 星海','远方 航行 出发 冒险 同行'],
 grove:['树 叶 林 绿 花 草 自然','阳光 风 生长 生命 希望 成长'],
 aurora:['极光 夜 空 星 光 北','梦 闪耀 约定 守护 奇迹'],
 prism:['棱镜 镜 光 色 彩 晶','闪耀 美丽 亮 绽放 碎'],
 ink:['画 墨 纸 笔 字 山 水','书 故事 落下 想象 静'],
 butterfly:['蝶 花 翅 飞 舞','风 欢迎 美丽 一起 梦'],
 fireflies:['萤 夜 夏 光 闪 星','晚安 静 秘密 温柔 陪'],
 train:['列车 旅行 旅途 车站 开拓 路','出发 走吧 同行 伙伴 明天 之旅'],
 confetti:['庆典 祝 贺 快乐 开心 惊喜 礼物','笑 欢迎 朋友 一起 好耶 棒'],
 binary:['数据 像素 代码 信号 系统 启动 机体','能量 就绪 准备 任务 模式 目标'],
 feather:['羽 云 风 飞翔 飞 空 翅','自由 轻 蓝 远方 旅行']
};
const openings=/初奏|问候|入队|初次见面|编入队伍|招呼|见面|你好|准备|走吧|来了|听我|看[看我]|[？?]$/;
const closings=/约定|愿望|愿你|愿这|保护|同行|祝福|出发|一起|再见|再会|谢谢|相信|明天|希望|未来|[吧啦哦~！!]$/;
const downbeat=/受击|重伤|力竭|倒下|倒地|濒死|无法战斗|受重击|受伤|受到攻击|战败|牺牲|死亡|死去|去死|绝望|烦恼/;
const hostile=/进攻|战场|战斗|战役|为战|宣战|开战|敌人|消灭|歼灭|摧毁|毁灭|攻击|杀死|击杀|击破|斩杀|开火|起爆|警戒|瞄准|狙击|发射|轰击|兵装|该死|殆尽|打倒|危险|终止|就位|待命|等待指示/;
const combat=/战斗开始|战斗胜利|战技|普攻|重击|进战|攻击|发现敌方|回合开始|回合待机|回复生命|重回战斗/;
const teamTarget=/(?:队伍编成|编入队伍|编队|入队|组队|同队|加入队伍)[\s·•‧.：:—-]+(.+)$/;
function recipient({tags='',text}){
 // Keep numbered entries such as 入队·一. They normally address the listener.
 const target=tags.match(teamTarget)?.[1].trim();
 if(target&&!/^(?:其|第)?[一二三四五六七八九十0-9]+$/.test(target))return target;
 const named=tags.match(/与(.+?)(?:编队|组队|同队|入队)|关于(?!自己|自我)(.+)$/);
 if(named)return named[1]||named[2];
 return text.match(/^(?:你好[，,])?([^，。？！、：\s]{1,9}(?:先生|女士|小姐|老师|前辈|殿下|大人))(?=[，。？！、：\s])/)?.[1]||'';
}
function matches(line,terms){
 return terms.split(' ').reduce((sum,word)=>sum+(line.includes(word)?1:0),0);
}
const plain=text=>text.replace(/[\s\p{P}\p{S}]/gu,'');
export function usable(lines){
 return lines.filter(line=>typeof line.text==='string').map(line=>({
  ...line,duration:Math.max(0,Number(line.duration)||0),text:line.text.trim(),tags:String(line.tags||'')
 })).filter(line=>line.text&&plain(line.text)&&line.text.length<=48&&line.duration<=16);
}

function score(line,scene,style,observed,target){
 const {text,tags,duration}=line,all=tags+' '+text,[literal,mood]=scene;
 // Usually the words spoken matter more than a label such as “星魂激活”.
 let value=matches(text,literal)*11+matches(text,mood)*5+matches(tags,literal)*1.5;
 if(observed)value+=Math.min(4,matches(text,observed[0])*2.6+matches(text,observed[1])*1.2);
 const length=plain(text).length;
 value+=length>=5&&length<=17?5:length<3?-9:length>28?-5:0;
 if(duration)value-=Math.abs(duration-(style==='PV'?2.2:3.1))*1.7;
 if(target)value-=50;
 if(downbeat.test(all))value-=65;
 if(hostile.test(text))value-=42;
 if(combat.test(tags))value-=28;
 if(/解放|技能|终结技|秘技|异能/.test(tags))value-=style==='PV'?3:11;
 if(/战利品|补给|解谜|天赋|冲刺/.test(tags))value-=10;
 if(/问候|闲聊|闲谈|见面|初奏|入队|故事|闲趣|心声|感知|滑翔|祝福/.test(tags))value+=3;
 if(style==='手绘'&&/闲聊|闲谈|日常|爱好|故事|闲趣|心声|感知/.test(tags))value+=4;
 if(style==='电影'&&/入队|初奏|理想|突破|见面|滑翔/.test(tags))value+=3;
 if(style==='PV'&&/晋阶|满级|行迹激活|突破/.test(tags))value+=3;
 if(line.url||typeof line.get==='function')value+=14;
 return value;
}
// Build a short list for each position before scoring pairs. This bounds the
// work even for very large folders with thousands of unclassified takes.
export function suggestPair(lines,key,{fixed=[null,null],previous=[],sceneKey=''}={}){
 const scene=scenes[key]||scenes.spring,style=presets[key]?.direction[0]||'电影';
 const observed=sceneKey!==key&&Object.hasOwn(scenes,sceneKey)?scenes[sceneKey]:null;
 const candidates=lines.map((line,index)=>{
  const target=recipient(line);
  const value=score(line,scene,style,observed,target)-(previous.includes(line)?18:0);
  const all=line.tags+' '+line.text;
  const hello=/问候|初次见面|初奏/.test(line.tags),bye=/道别|告别/.test(line.tags);
  const first=value+(hello?11:bye?-16:openings.test(all)?7:0);
  const second=value+(hello?-12:bye?4:closings.test(all)?5:0);
  return {line,index,target,caption:plain(line.text),values:[first,second]};
 });
 const ranked=[0,1].map(i=>{
  if(fixed[i])return [{line:fixed[i],index:-1,target:recipient(fixed[i]),caption:plain(fixed[i].text),values:[0,0]}];
  return candidates.slice().sort((x,y)=>y.values[i]-x.values[i]).slice(0,64);
 });
 let best=-Infinity,pair;
 for(const a of ranked[0])for(const b of ranked[1]){
  if(a.line===b.line||a.line.file&&a.line.file===b.line.file||a.caption===b.caption)continue;
  const total=(a.line.duration||0)+(b.line.duration||0);
  if(total>16)continue;
  const adjacent=a.index>=0&&b.index===a.index+1;
  const mismatch=a.target&&b.target&&a.target!==b.target;
  const repeatedHello=/问候|初次见面/.test(a.line.tags)&&/问候|初次见面/.test(b.line.tags);
  const abrupt=/问候|初次见面/.test(a.line.tags)&&/道别|告别/.test(b.line.tags);
  const value=a.values[0]+b.values[1]+(adjacent?2:0)-Math.abs(total-5.6)*.45-(mismatch?60:0)-(repeatedHello||abrupt?20:0);
  if(value>best){best=value;pair=[a.line,b.line]}
 }
 if(pair)return pair;
 if(fixed.some(Boolean))return fixed.slice();
 return [ranked[0][0]?.line||null,null];
}
