/** Loopback-only preview of the static worktree. No MCP or render endpoint. */
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat,realpath} from 'node:fs/promises';
import {extname,join,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
const root=await realpath(fileURLToPath(new URL('../',import.meta.url)));
const types={'.css':'text/css','.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.json':'application/json','.woff2':'font/woff2','.woff':'font/woff','.onnx':'application/octet-stream','.bin':'application/octet-stream','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav'};
const port=Number(process.env.TIDE_PORT||9252);
const origin='http://127.0.0.1:'+port;
const server=createServer(async(req,res)=>{
 function fail(code){res.writeHead(code);res.end()}
 try{
  if(req.headers.host!=='127.0.0.1:'+port)return fail(403);
  if(!['GET','HEAD'].includes(req.method))return fail(405);
  const url=new URL(req.url,origin);
  if(url.origin!==origin)return fail(403);
  const path=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));
  const parts=path.split('/');
  if(parts.some(p=>!p||/[\\:\0]/.test(p)||p.startsWith('.')||/[. ]$/.test(p)||/^(?:mcp|node_modules|tests)$/i.test(p)))return fail(404);
  const mime=types[extname(path).toLowerCase()];
  if(!mime)return fail(404);
  const file=await realpath(join(root,...parts));
  if(!file.startsWith(root+sep))return fail(403);
  const meta=await stat(file);
  if(!meta.isFile())return fail(404);
  let start=0,end=meta.size-1,status=200;
  if(req.headers.range){
   const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
   if(!match)return fail(416);
   start=Number(match[1]);end=match[2]?Math.min(end,Number(match[2])):end;
   if(start>end)return fail(416);
   res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+meta.size);status=206
  }
  res.writeHead(status,{'Content-Type':mime,'Content-Length':end+1-start,'Accept-Ranges':'bytes','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  if(req.method==='HEAD'||meta.size===0)return res.end();
  const stream=createReadStream(file,{start,end});
  stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res)
 }catch{fail(404)}
});
server.on('error',e=>{console.error('预览服务启动失败 · '+e.code+' · 可用 TIDE_PORT 更改端口');process.exitCode=1});
server.listen(port,'127.0.0.1',()=>{
 console.log('潮绘 2.0 · '+origin+'/ · Ctrl+C 退出');
 if(process.argv.includes('--open')&&process.platform==='win32'){
  const proc=spawn('explorer.exe',[origin+'/'],{detached:true,stdio:'ignore',windowsHide:true});
  proc.on('error',()=>console.log('请在浏览器中打开上面的地址。'));proc.unref()
 }
});
