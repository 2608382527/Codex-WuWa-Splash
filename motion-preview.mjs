import {presets} from './styles.mjs?v=studio4';

const W = 256, H = 156, TAU = 2 * Math.PI;
const {sin, cos, abs, floor, hypot} = Math;
const frac = x => x - floor(x);
const hash = x => frac(43758.5 * sin(1.721 + x * 73.87));
const clamp = x => Math.max(0, Math.min(x, 1));

// A little paper veil over the existing art. Each value is the time at which
// this pixel is painted. Build the field once per interaction, off the hot path.
const fields = {
  spring: (x,y) => .65*x + .35*y + .10*sin(9*y+5*x),
  wisteria: (x,y) => y + .12*sin(43*x) + .05*cos(111*x),
  grove: (x,y) => .55*x + .45*y + .12*cos(40*(x-.37*y)),
  maple: (x,y) => .86*(1-x) + .14*abs(y-.55) + .04*cos(26*x+3*y),
  butterfly: (x,y) => .73*x + .27*(1-y) + .11*sin(17*y + 5*x),
  meteor: (x,y) => .66*y + .34*(1-x) + .09*cos(47*y+24*x),
  snow: (x,y) => .6*(1-x) + .4*y + .08*cos(17*x),
  rain: (x,y) => .25*x + .66*y + .14*hash(floor((x+.08*y)*62)),
  ripple: (x,y) => 1.62*hypot(x-.42, .75*(y-.42)),
  lantern: (x,y) => .56*(1-y) + .8*abs(x-.5) + .1*sin(43*x),
  train: (x,y) => .72*x + .26*frac((x-.1*y)*5.5),
  shutter: (x,y) => {
    const a = (Math.atan2(y-.45,x-.5)+Math.PI) % (TAU/8) - TAU/16;
    return 1.63*hypot(x-.5, .7*(y-.45))*cos(a);
  },
  ink: (x,y) => 1 - .58*x - .42*y + .12*sin(15*y-6*x) + .08*sin(115*(y-x*.33)),
  confetti: (x,y) => 1.55*hypot(x-.49,.86*(y-.47)),
  binary: (x,y) => floor(x*17)/20 + floor(y*11)/53,
  feather: (x,y) => .74*x + .26*(1-y) + .11*sin(9*x+5*y),
  aurora: (x,y) => .86*(1-y) + .21*sin(7*x+.65*sin(14*x)) + .05*cos(45*x),
  prism: (x,y) => .94*hypot(x-.5,y-.44)+.47*abs(y-.44)+.15*cos(floor(Math.atan2(y-.44,x-.5)*3.9)*7),
  orbit: (x,y) => hypot((x-.5)*1.35,(y-.49)*1.6+.55*(x-.5)),
  fireflies: (x,y) => .47*x + .53*(1-y) + .1*cos(25*x+5*y)
};

function paper(g, key) {
  const field = fields[key];
  const image = g.createImageData(W,H), pixels = image.data;
  const rgb = parseInt(presets[key].direction[7][0].slice(1),16);
  const timing = new Float32Array(W*H);
  for (let i=0;i<timing.length;i++) {
    const grain = key === 'binary' ? 0 : ((i*9301%521)/521-.5)*.034;
    timing[i] = clamp(field((i%W)/W, floor(i/W)/H)+grain);
    pixels[i*4] = rgb >> 16;
    pixels[i*4+1] = (rgb >> 8) & 255;
    pixels[i*4+2] = rgb & 255;
  }
  return t => {
    if (t >= 1.48) {g.clearRect(0,0,W,H);return}
    const opacity = Math.min(193,t*1100), front = t*.96-.16;
    for (let i=0;i<timing.length;i++) pixels[i*4+3] = opacity*clamp((timing[i]-front)*6);
    g.putImageData(image,0,0);
  };
}

function disk(g,x,y,r,color) {
  g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=color;g.fill();
}
function glow(g,x,y,r,color) {
  const halo = g.createRadialGradient(x,y,0,x,y,r);
  halo.addColorStop(0,color);halo.addColorStop(1,color.slice(0,7)+'00');
  disk(g,x,y,r,halo);
}
function ring(g,x,y,r,s,color,tilt=0) {
  g.beginPath();g.ellipse(x,y,r,s,tilt,0,TAU);g.strokeStyle=color;g.lineWidth=1.6;g.stroke();
}
function sweep(g, t, colors) {
  const x = t*204-122;
  const grad = g.createLinearGradient(x,0,x+85,0);
  g.save();g.transform(1,0,-.35,1,0,0);
  colors.forEach((color,i)=>grad.addColorStop(i/(colors.length-1),color));
  g.fillStyle=grad;g.fillRect(x,0,85,H);g.restore();
}
function motif(g,key,t) {
  if (key === 'ripple' || key === 'rain') {
    for (let i=0;i<4;i++) {
      const u = frac(.57*t+i/4);
      g.save();g.globalAlpha*=.8*(1-u);
      if (key === 'ripple') ring(g,108,66,180*u,135*u,'#deffff');
      else ring(g,34+62*i,70+hash(i)*60,26*u,6*u,'#e5ffff');
      g.restore();
    }
  } else if (key === 'orbit') {
    for (let i=0;i<3;i++) {
      const r=48+i*31, a=i*1.85+t*2;
      g.save();g.translate(128,69);g.rotate(-.44+sin(t)*.13);
      ring(g,0,0,r,r*.46,'#f3e8ffbd');
      glow(g,r*cos(a),r*.46*sin(a),19,'#f1beff');
      disk(g,r*cos(a),r*.46*sin(a),4,'#fffffb');g.restore();
    }
  } else if (key === 'shutter') {
    g.save();g.translate(128,70);
    const r=23+98*clamp(t*.73)**2;
    g.strokeStyle='#fff6c4';g.lineWidth=2.5;
    for(let i=0;i<4;i++){
      g.rotate(TAU/4);g.beginPath();g.moveTo(r-16,r);g.lineTo(r,r);g.lineTo(r,r-16);g.stroke();
    }
    glow(g,0,0,144,'#ffe7af'+Math.round(189*Math.exp(-32*(t-.87)**2)).toString(16).padStart(2,'0'));
    g.restore();
  } else if (key === 'binary') {
    const y=H*frac(t*.65);
    const light=g.createLinearGradient(0,y-31,0,y);
    light.addColorStop(0,'#30fff200'); light.addColorStop(1,'#45fffda6');
    g.fillStyle=light;g.fillRect(0,y-31,W,31);g.fillStyle='#adfff5';g.fillRect(0,y,W,2);
  } else if (key === 'aurora') {
    for(let i=0;i<W;i+=3) {
      const y=65+20*sin(i*.037+t*3)+20*cos(i*.02+t);
      const stripe=g.createLinearGradient(0,y-75,0,y+3);
      stripe.addColorStop(0,'#90ffff00');
      stripe.addColorStop(.85,'#81ffca9c');
      stripe.addColorStop(1,'#ceacff08');
      g.fillStyle=stripe;g.fillRect(i,y-75,3,78);
    }
  } else if (key === 'train') {
    g.save();g.transform(1,0,-.19,1,0,0);g.fillStyle='#2b174e80';
    for(let i=0;i<4;i++)g.fillRect(115*i-frac(t*1.43)*115,0,14,H);
    g.restore();
    sweep(g,t,['#fdf5dc00','#fff2bebb','#ffeec500']);
  } else if (key === 'prism') {
    sweep(g,t,['#fff0','#6ce8ffaa','#fc96f8aa','#ffeab1aa','#89fefcaa','#fff0']);
  } else if (key === 'grove' || key === 'spring' || key === 'maple') {
    sweep(g,t,['#fdf5dc00','#fff8d881','#fff7c400']);
  }
}

const forms = {
  spring:'M0 8 Q-13 -7 -2 -9 L0 -6 3 -9 Q11 -5 0 8',
  maple:'M0 9 L-8 7 -5 4 -11 -2 -5 -1 -4 -7 -1 -4 1 -12 4 -3 8 -5 7 0 12 1 6 5 8 8 1 8 1 13 Z',
  wisteria:'M0 8 Q-10 -3 0 -10 Q11 -4 0 8',
  grove:'M-10 7 Q-9 -7 11 -7 Q7 7 -10 7',
  butterfly:'M0 0 C-22 -22 -22 0 -9 1 C-19 11 -6 15 0 3 C6 15 19 11 9 1 C22 0 22 -22 0 0',
  feather:'M-5 17 Q-9 -7 6 -17 Q11 -9 7 -4 L4 -2 7 -1 Q5 10 -5 17'
};
const populations = {rain:54,snow:48,meteor:6,ink:17,confetti:34,binary:26,shutter:8,lantern:12,butterfly:5,orbit:0,train:0,aurora:0};
const palette = ['#ed719a','#96f7ea','#ffe8a8','#c8a3ff'];
function sprites(g,key,t,path) {
  for(let i=0;i<(populations[key]??16);i++){
    const a=hash(i+11), b=hash(i+74), s=.44+.86*hash(i+47);
    let x=W*a+12*sin(i+2.8*t), y=(H+50)*frac(b+t*.42*s)-25;
    g.save();
    if (path) {
      if(key==='butterfly') {x=W*frac(a+t*.32);y=24+68*b+19*sin(6*t+i)}
      if(key==='spring'||key==='maple') x+=26*cos(t+i);
      g.translate(x,y);g.rotate(key==='butterfly'?sin(i+3*t)*.31:i+t*2.6);
      g.scale(key==='butterfly'?s*(.22+.85*abs(cos(i+9*t))):s,s);
      const colors={spring:'#ffe5ed',maple:'#ffab31',grove:'#bfe16b',wisteria:'#e4beff',butterfly:'#ffe7ac',feather:'#fff8e8'};
      g.fillStyle=i%4?colors[key]:'#fffcf8';g.fill(path);
      if(key==='feather'){g.beginPath();g.moveTo(-6,20);g.lineTo(5,-11);g.strokeStyle='#adbac8';g.stroke()}
    } else if (key==='rain') {
      y=(H+50)*frac(b+t*1.7*s)-25;
      g.beginPath();g.moveTo(x+4,y-21*s);g.lineTo(x,y);
      g.lineWidth=s*1.9;g.strokeStyle='#daffffba';g.stroke();
    } else if (key==='meteor') {
      const u=frac(b+.67*t);
      x=117+260*a-u*304;y=176*u-9;
      const trail=g.createLinearGradient(x,y,x+87,y-51);
      trail.addColorStop(0,'#faffff');trail.addColorStop(1,'#92ddff00');
      g.beginPath();g.moveTo(x-1,y-2);g.lineTo(x+90,y-52);g.lineTo(x+2,y+2);
      g.fillStyle=trail;g.fill();glow(g,x,y,14,'#adffff');disk(g,x,y,3,'#fff');
    } else if (key==='ink') {
      const u=frac(b+.57*t);
      g.globalAlpha*=(1-u)*.68;disk(g,x,H*b,24*s*u,'#0e2b3d');
      disk(g,x+17,H*b-10,3*u,'#112c30');
    } else if(key==='fireflies'||key==='lantern'){
      g.globalAlpha*=.5+.5*cos(i+4*t)**2;
      glow(g,x,H-y,s*20,key==='lantern'?'#ff9336':'#e6ff4b');
      disk(g,x,H-y,s*3.2,'#ffffc2');
    } else if(key==='confetti') {
      const u=frac(b*.54+t*.59);
      g.translate(128+u*s*194*cos(a*TAU),73+154*u*sin(a*TAU)+88*u*u);
      g.rotate(i+5*t);g.fillStyle=palette[i%4];g.fillRect(-5,-3,12,6*cos(i+t*8));
    } else if(key==='binary'){
      g.fillStyle=i%2?'#74ffff':'#a6ffc1';g.font='bold 15px monospace';
      g.fillText(String((i+floor(t*4))%2),floor(W*a/15)*15,y);
    } else if(key==='prism'){
      g.translate(x,y);g.rotate(t+i);g.globalAlpha*=.78;g.beginPath();
      g.moveTo(-7,-11);g.lineTo(9,0);g.lineTo(-2,12);g.fillStyle=palette[i%4];g.fill();
    } else if(key==='ripple'||key==='shutter'){
      ring(g,x,H-y,7*s,7*s,'#f7fffea8');disk(g,x-2*s,H-y-4*s,1.8,'#ffffff');
    } else if(key==='snow')disk(g,x,y,3*s,'#fffffff2');
    g.restore();
  }
}

// One transient layer for the entire style chooser. It never changes the
// selection or loads the user's picture into a separate rendering context.
export function mountMotion(root, busy = () => false) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas=document.createElement('canvas');
  canvas.width=W;canvas.height=H;canvas.className='tide-motion';
  canvas.setAttribute('aria-hidden','true');
  const g=canvas.getContext('2d');
  if(!g)return;
  let target, request, timer;
  function cancel() {
    cancelAnimationFrame(request);
    clearTimeout(timer);
    canvas.remove();
    target=null;
  }
  function show(button, wait=0) {
    const key=button?.dataset.style;
    if (!Object.hasOwn(fields,key) || target===button) return;
    cancel();
    if (reduced.matches || busy() || document.hidden) return;
    target=button;
    timer=setTimeout(()=>{
      if (!root.contains(button) || busy() || document.hidden) return cancel();
      const veil=paper(g,key);
      const path=forms[key]?new Path2D(forms[key]):null;
      g.clearRect(0,0,W,H);
      button.append(canvas);
      let start, previous=-100;
      function step(stamp) {
        start ??= stamp;
        const t=(stamp-start)/1000;
        if(t>=2.6 || busy() || !root.contains(button) || document.hidden)return cancel();
        if(stamp-previous>=32){
          previous=stamp;
          veil(t);
          g.save();g.globalAlpha=clamp(t*4)*clamp((2.6-t)*3.5);
          motif(g,key,t);sprites(g,key,t,path);g.restore();
        }
        request=requestAnimationFrame(step);
      }
      request=requestAnimationFrame(step);
    }, wait);
  }
  const card=e=>e.target.closest?.('button[data-style]');
  root.addEventListener('pointerover',e=>{
    const button=card(e);
    if(e.pointerType==='mouse' && !button?.contains(e.relatedTarget))show(button,85);
  });
  root.addEventListener('pointerout',e=>{
    if(e.pointerType==='mouse' && target && !target.contains(e.relatedTarget))cancel();
  });
  root.addEventListener('focusin',e=>{
    if(e.target.matches(':focus-visible'))show(card(e),60);
  });
  root.addEventListener('focusout',e=>{if(card(e)===target)cancel()});
  // templateStrip replaces all cards on selection. Resolve the new instance
  // by key after its click handler, including on touch-only browsers.
  root.addEventListener('click',e=>{
    const key=card(e)?.dataset.style;
    if (!key) return;
    const keyboard=e.detail===0;
    setTimeout(()=>{
      const next=Array.from(root.children).find(b=>b.dataset.style===key);
      if(!next)return;
      if(keyboard && document.activeElement===document.body)next.focus({preventScroll:true});
      show(next);
    },0);
  },true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
  reduced.addEventListener?.('change',cancel);
  return cancel;
}
