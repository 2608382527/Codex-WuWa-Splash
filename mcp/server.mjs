import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {z} from 'zod';
import {join} from 'node:path';
import {setPriority,constants} from 'node:os';
import {transitions,timeline} from '../ink/turns.mjs';
import {ornaments} from '../ink/library.mjs';
import {options,timing} from '../ink/recipe.mjs';
import {input,renders,prepare,inventory,resolveRecipe,savePlan,verifyMedia} from './workspace.mjs';

if(process.env.TIDE_ECO!=='0'){
 process.env.RAYON_NUM_THREADS='1';
 try{setPriority(0,constants.priority.PRIORITY_LOW)}catch{/* Some hosts control priority. */}
}
const server=new McpServer({name:'tide-splash',version:'2.0.0-dev.1'});
const file=z.string().min(1).max(180).regex(/^[^\\/:*?"<>|]+$/);
const pick=key=>z.enum(options[key]);
const opts={
 draft:file.optional().describe('input 内的 .tide.json 方案文件名。下列可选字段可覆盖方案。'),
 text:z.string().max(64).optional().describe('英文、数字及常用标点，默认 hello world。文字、笔迹模板和签名图片三选一。'),
 signature:pick('signature').optional().describe('内置中文或图画签名。'),
 signatureImage:file.optional().describe('input 内的 PNG、JPG、WebP 签名，按笔画提取。'),
 threshold:z.number().int().min(-80).max(80).optional(),
 turn:pick('turn').optional().describe('night 跟笔横移，astral 穿越星群，sea 俯冲入水，petals 追随蝴蝶，signal 旋转拉远，summit 升空观月。默认 night。'),
 palette:pick('palette').optional(),colors:z.array(z.string().regex(/^#[0-9A-Fa-f]{6}$/)).min(2).max(7).optional(),
 paper:pick('paper').optional(),ornament:pick('ornament').optional(),
 size:z.number().int().min(50).max(135).multipleOf(5).optional().describe('签名大小百分比'),
 weight:z.number().int().min(55).max(170).multipleOf(5).optional().describe('笔触粗细百分比'),
 ending:pick('ending').optional().describe('一镜到底默认 hold，停在各自场景里的图标。可选 dark、light 或 photo。'),
 image:file.optional().describe('input 内的收尾图片。PNG、JPG 或 WebP，仅在 photo 使用。'),
 audio:file.optional().describe('input 内的原声。默认无声，不生成配音。'),
 removeAudio:z.boolean().optional().describe('明确移除已有方案中的音轨。'),
 cue:pick('cue').optional().describe('原声入点，start 从头，write 写完，turn 镜头出发，show 落版。'),
 duration:z.union(options.duration.map(n=>z.literal(n))).optional().describe('开场时长，秒。'),
 linger:z.union(options.linger.map(n=>z.literal(n))).optional().describe('图片额外停留，秒。'),
 resolution:pick('resolution').optional().describe('默认 1920x1080，最高 3840x2160 或 2160x3840。'),
 fps:z.union([z.literal(30),z.literal(60)]).optional()
};
const reply=(data,extra=[])=>({content:[{type:'text',text:JSON.stringify(data)},...extra],structuredContent:data});
const fail=message=>({isError:true,content:[{type:'text',text:message}]});
let busy=false;
function tool(name,title,description,fields,readonly,action){
 server.registerTool(name,{title,description,inputSchema:z.object(fields).strict(),annotations:{
  readOnlyHint:readonly,destructiveHint:false,idempotentHint:readonly,openWorldHint:false
 }},async(args,request)=>{
  if(busy&&name!=='tide_catalog')return fail('已有任务进行中，请等待完成或取消后再试。');
  const lock=name!=='tide_catalog';
  if(lock)busy=true;
  try{
   await prepare();
   request.signal.throwIfAborted();
   return await action(args,request)
  }catch(e){return fail(request.signal.aborted?'已取消。':e.message||'请检查本地文件或参数。')}
  finally{if(lock)busy=false}
 })
}
tool('tide_catalog','潮绘 · 镜头与素材','列出镜头、签名、配色、尺寸与工作目录。仅在明确要求时列出 input 中的文件名。',
 {includeFiles:z.boolean().optional()},true,async({includeFiles})=>reply({
  input,renders,eco:process.env.TIDE_ECO!=='0',...(includeFiles?{files:await inventory()}:{}),
  cameras:transitions.map(([turn,label,description])=>({turn,label,description})),
  signatures:options.signature,palettes:options.palette,ornaments:Object.fromEntries(Object.entries(ornaments).map(([k,[v]])=>[k,v])),
  resolutions:options.resolution,durations:options.duration,fps:options.fps
 }));
function summary(r){
 const {duration,width,height,fps,offset}=timing(r);
 return {turn:r.turn,ending:r.ending,duration,width,height,fps,
  ...(r.audio?{audioStart:+offset.toFixed(4)}:{}),
  markers:timeline(r.turn).cuts.slice(0,4).map(t=>+(r.duration*t).toFixed(3))}
}
tool('tide_plan','潮绘 · 保存方案','在 input 创建独立的 .tide.json。可导入网页，或交给预览与导出工具。不会合成视频。',opts,false,async args=>{
 const r=await resolveRecipe(args),draft=await savePlan(r);
 return reply({draft,file:join(input,draft),...summary(r)})
});
tool('tide_preview','潮绘 · 看分镜','只在本机绘制分镜 PNG。传入 at 可查看某一秒，未指定时返回六格分镜。',{...opts,at:z.number().min(0).max(16).optional()},true,async({at,...args})=>{
 const r=await resolveRecipe(args);
 const {preview}=await import('./render.mjs');
 const {image,stamps}=await preview(r,at);
 return reply({...summary(r),stamps},[{type:'image',mimeType:'image/png',data:image.toString('base64')}])
});
tool('tide_export','潮绘 · 导出视频与启动包','本机 CPU 合成 H.264 MP4、方案和可选的 Codex ZIP。写入 renders 新目录，保留既有启动器。checkOnly 可只校验素材、尺寸和音频时点。',
 {...opts,bundle:z.boolean().optional().describe('默认同时生成 ZIP。'),checkOnly:z.boolean().optional()},false,
 async({bundle=true,checkOnly=false,...args},req)=>{
  const r=await resolveRecipe(args);
  if(checkOnly){await verifyMedia(r);return reply({checked:true,...summary(r),bundle})}
  const {render}=await import('./render.mjs');
  const progressToken=req._meta?.progressToken;
  const progress=progressToken===undefined?null:(progress,total)=>req.sendNotification({
   method:'notifications/progress',params:{progressToken,progress,total,message:'潮绘 · '+Math.round(100*progress/total)+'%'}
  });
  return reply(await render(r,{bundle,signal:req.signal,progress}))
 });
await server.connect(new StdioServerTransport());
