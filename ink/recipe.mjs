/** Portable data, shared by the browser and the local stdio renderer.
 * No URLs, executable callbacks, media bytes or absolute paths. */
import {defaultText,limit,supports} from './hand.mjs?v=2';
import {names,autograph} from './autographs.mjs?v=2';
import {palettes,ornaments} from './library.mjs?v=2';
import {defaultTurn,timeline,transitions} from './turns.mjs?v=take2';
import {isTravel} from './travel.mjs?v=take2';

export const schema='tide-ink/2';
export const sizes=['1920x1080','2560x1440','3840x2160','1920x1200','1080x1920','2160x3840','2160x2160'];
export const options={
 turn:transitions.map(([id])=>id),signature:names,palette:palettes.map(([name])=>name),
 ornament:Object.keys(ornaments),paper:['auto','night','ivory'],ending:['hold','dark','light','photo'],
 duration:[5,6.5,8,10,12],linger:[0,1,2,4],cue:['start','write','turn','show'],resolution:sizes,fps:[30,60]
};
export const maxDraftBytes=1024*1024;
const allowed=new Set(['schema','text','strokes','colors','weight','size','image','audio',...Object.keys(options)]);
const check=(ok,message)=>{if(!ok)throw Error(message)};
export function fileName(value){
 check(typeof value==='string'&&value.length<=180&&!!value.trim()&&value===value.trim()
   &&!/[\\/:*?"<>|\u0000-\u001f\u007f]/u.test(value)&&!value.startsWith('.')&&!value.endsWith('.')
   &&!/^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|$)/i.test(value),'请只填写素材的文件名，不含路径。');
 return value
}
function strokes(lines){
 check(Array.isArray(lines)&&lines.length>0&&lines.length<=1500,'笔画为空或超过 1500 笔。');
 let n=0;
 return lines.map(row=>{
  check(Array.isArray(row)&&row.length>0&&(n+=row.length)<=24000,'请精简签名至 24000 个采样点以内。');
  return row.map(p=>{
   check(Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<=65536),'签名坐标无效。');
   return p.map(x=>Math.round(x*1000)/1000)
  })
 })
}
export function recipe(data={}){
 check(data&&typeof data==='object'&&!Array.isArray(data)&&Object.getPrototypeOf(data)===Object.prototype,'需要一份手写开场方案。');
 for(const k of Object.keys(data))check(allowed.has(k),'这个字段无法识别，请检查方案格式。');
 check(data.schema===undefined||data.schema===schema,'不支持这个版本的方案。');
 for(const [k,set] of Object.entries(options))if(data[k]!==undefined)check(set.includes(data[k]),'方案选项无效 · '+k);
 const take={schema};
 check(['text','signature','strokes'].filter(k=>data[k]!==undefined).length<=1,'请只选一种签名来源。');
 if(data.signature!==undefined)take.signature=data.signature;
 else if(data.strokes!==undefined)take.strokes=strokes(data.strokes);
 else{
  const text=data.text===undefined?defaultText:data.text;
  check(typeof text==='string'&&text.length<=limit&&text.trim()&&supports(text),'请输入 1 至 64 个英文字符、数字或常用标点。中文请用签名模板或手写。');
  take.text=text.trim()
 }
 check(!(data.palette&&data.colors),'请选择配色或自调颜色中的一种。');
 if(data.colors!==undefined){
  check(Array.isArray(data.colors)&&data.colors.length>=2&&data.colors.length<=7&&data.colors.every(x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x)),'需要 2 至 7 个六位十六进制颜色。');
  take.colors=data.colors.slice()
 }else take.palette=data.palette??options.palette[0];
 for(const [k,a,b] of [['size',50,135],['weight',55,170]]){
  const v=data[k]===undefined?100:data[k];
  check(Number.isInteger(v)&&v>=a&&v<=b&&v%5===0,'签名大小和笔触请使用范围内 5 的倍数。');
  take[k]=v
 }
 take.turn=data.turn??defaultTurn;
 take.ornament=data.ornament??'none';take.paper=data.paper??'auto';
 take.ending=data.ending??(data.image?'photo':isTravel(take.turn)?'hold':'light');
 take.duration=data.duration??8;
 take.linger=take.ending==='photo'?(data.linger??2):0;
 take.resolution=data.resolution??sizes[0];take.fps=data.fps??60;
 if(data.image!==undefined){
  check(take.ending==='photo','选择图片时，请将结尾设为 photo。');take.image=fileName(data.image)
 }
 if(data.audio!==undefined)take.audio=fileName(data.audio);
 take.cue=data.cue??(take.ending==='photo'?'show':'start');
 return take
}
export function readRecipe(json){
 check(typeof json==='string'&&json.length<=maxDraftBytes,'方案应小于 1 MB。');
 let data;
 try{data=JSON.parse(json.replace(/^\uFEFF/,''))}catch{throw Error('无法读取 JSON 格式的方案。')}
 check(data?.schema===schema,'请选择潮绘 2.0 的 .tide.json 文件。');
 return recipe(data)
}
export function combine(seed,changes){
 const next={...seed};
 for(const keys of [['text','signature','strokes'],['colors','palette']]){
  if(keys.some(k=>changes[k]!==undefined))for(const key of keys)delete next[key]
 }
 if(changes.ending&&changes.ending!=='photo')delete next.image;
 if(changes.image&&!changes.ending)next.ending='photo';
 if(next.ending==='photo'&&seed.ending!=='photo')delete next.linger;
 return recipe({...next,...changes})
}
export function settings(r,picture){
 const free=r.signature?autograph(r.signature):r.strokes;
 const colors=r.colors??palettes.find(row=>row[0]===r.palette)[1];
 return {text:r.text||'',free,colors,ornament:r.ornament,scale:r.size/100,weight:r.weight/100,paper:r.paper,
  duration:r.duration,turn:r.turn,ending:r.ending,picture}
}
export const titleOf=r=>r.signature||r.text?.replace(/\s+/g,' ')||'手写签名';
export function timing(r){
 const [width,height]=r.resolution.split('x').map(Number);
 const duration=r.duration+r.linger,fps=r.fps,frames=Math.round(duration*fps);
 const offset=r.duration*timeline(r.turn).cues[r.cue];
 return {duration,width,height,fps,frames,offset}
}
