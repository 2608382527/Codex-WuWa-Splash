'use strict';
const id=location.search.slice(1), send=s=>chrome.webview.postMessage(s);
let live=false,done=false,audio=false,video,frames=0,slow=0,last=0;
function tick(t){if(done)return;if(last&&t-last>55)slow++;last=t;frames++;requestAnimationFrame(tick)}
function ready(){if(live)return;live=true;
 if(video)gauge(document.body,'right',id==='iuno'?'#abdeff':'#ffdda7',()=>[video.currentTime,video.duration],.22);
 send('ready');requestAnimationFrame(tick)}
function finish(){
 if(done)return;done=true;
 let stats='';
 if(video){const q=video.getVideoPlaybackQuality();stats=' drops='+q.droppedVideoFrames+'/'+q.totalVideoFrames}
 send((audio?'done':'error silent')+' frames='+frames+' long='+slow+stats);
}
function fail(e){send('error '+String(e).slice(0,220))}
window.onerror=(msg,url,n)=>fail(msg+' line '+n);
window.onunhandledrejection=e=>fail(e.reason);
function monitor(el){
 el.addEventListener('playing',()=>{if(!el.muted&&el.volume){audio=true;send('audio '+el.volume+' duration='+el.duration)}});
 el.addEventListener('error',()=>fail('audio load'));
}
function script(src){return new Promise((ok,bad)=>{let e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=()=>bad(src);document.head.append(e)})}
async function readJSON(path){const r=await fetch(path);if(!r.ok)throw Error(path);return r.json()}
async function run(){
 if(id==='demo'){await script('demo.js');return startDemo()}
 if(id==='firefly'){
  let v=video=document.createElement('video');v.id='movie';v.muted=true;document.body.append(v);
  const sound=new Audio('dawn.wav');monitor(sound);sound.volume=.8;
  chrome.webview.addEventListener('message',e=>{
   let b=Uint8Array.fromBase64?Uint8Array.fromBase64(e.data):Uint8Array.from(atob(e.data),c=>c.charCodeAt(0));
   v.src=URL.createObjectURL(new Blob([b],{type:'video/mp4'}));
   v.onplaying=()=>{if(!live){ready();sound.play()}};
   v.onended=finish;v.onerror=()=>fail('video');
   v.oncanplay=()=>{v.oncanplay=null;requestAnimationFrame(()=>v.play())};v.load()
  });send('clip');return
 }
 if(id==='iuno'){
  const v=video=document.createElement('video');
  v.id='movie';v.volume=.48;v.playsInline=true;
  document.body.append(v);monitor(v);
  v.onplaying=ready;v.onended=finish;
  v.src='dsh-iuno/gacha-short.mp4';await v.play();return
 }
 const catalog=await readJSON('presets.json');
 if(!Object.hasOwn(catalog,id)||catalog[id].kind!=='ink')throw Error('Unknown preset');
 recipe=catalog[id];calendar=!!recipe.month;special=recipe.framed?[recipe.title,recipe.accent,recipe.side,recipe.zoom]:null;
 photoPath=recipe.files[0].replace(/^Web\//,'');
 await Promise.all([script('pencil.js'),script('dania.js')]);
 const [_,bank]=await Promise.all([Pencil.load(),prepareLines()]);
 const el=document.createElement('div');el.id='dn-boot';document.body.appendChild(el);
 runBoot(finish,bank);ready();
}
