// U²-NetP is a salient-object model. All coordinates here refer to the source
// image, before any background extension, camera move or output aspect ratio.
const side = 320, size = side*side;
const clamp = x => Math.max(0, Math.min(1, x));

export function inputRGB({pixels, width, height}) {
  const values = new Float32Array(3*size);
  let peak = 1;
  // Average each model pixel's footprint; composite transparent RGB over a
  // neutral paper instead of interpreting uninitialised colour as dark ink.
  for (let y=0; y<side; y++) {
    const y0 = Math.floor(y*height/side), y1 = Math.max(y0+1, Math.floor((y+1)*height/side));
    for (let x=0; x<side; x++) {
      const x0 = Math.floor(x*width/side), x1 = Math.max(x0+1, Math.floor((x+1)*width/side));
      let red=0, green=0, blue=0;
      for (let j=y0; j<y1; j++) for (let i=x0; i<x1; i++) {
        const p=4*(j*width+i), a=pixels[p+3]/255;
        red   += 246 + (pixels[p]   - 246)*a;
        green += 245 + (pixels[p+1] - 245)*a;
        blue  += 242 + (pixels[p+2] - 242)*a;
      }
      const n=(x1-x0)*(y1-y0), k=y*side+x;
      values[k]=red/n; values[k+size]=green/n; values[k+size*2]=blue/n;
      peak=Math.max(peak, values[k], values[k+size], values[k+2*size]);
    }
  }
  for (let k=0; k<size; k++) {
    values[k]=(values[k]/peak-.485)/.229;
    values[k+size]=(values[k+size]/peak-.456)/.224;
    values[k+2*size]=(values[k+2*size]/peak-.406)/.225;
  }
  return values;
}

// Continuous camera priority favours a large clear island close to the
// requested point. Keep the other people in the same scene in the cutout.
function anchors(prob, rgb, point) {
  const ids=new Int32Array(size), queue=new Int32Array(size);
  const bias=Array.isArray(point) && point.length===2 && point.every(Number.isFinite);
  const [px,py]=bias ? point : [.5,.45];
  let id=0, chosen, score=0;
  for (let i=0; i<size; i++) {
    if (ids[i] || prob[i]<.5) continue;
    let head=0, count=1, sx=0, sy=0, closest=2, top=side, bottom=0;
    queue[0]=i; ids[i]=++id;
    function add(j) {
      if (!ids[j] && prob[j]>=.5) { ids[j]=id; queue[count++]=j; }
    }
    while (head<count) {
      const k=queue[head++], x=k%side, y=(k-x)/side;
      sx+=x; sy+=y;
      closest=Math.min(closest,(x/side-px)**2+(y/side-py)**2);
      top=Math.min(y,top); bottom=Math.max(y,bottom);
      if (x) add(k-1);
      if (x+1<side) add(k+1);
      if (y) add(k-side);
      if (y+1<side) add(k+side);
    }
    const value=Math.sqrt(count)/(1+closest*(bias ? 45 : 8));
    if (count>180 && value>score) {
      chosen={id, cx:sx/count, cy:sy/count, span:bottom-top};
      score=value;
    }
  }
  if (!chosen) return null;
  const {cx,cy,span}=chosen;
  const gray=new Float32Array(size), detail=new Float32Array(size);
  let centre=Infinity, best=-1, ink, subject;
  const xy=(x,y)=>[(x+.5)/side,(y+.5)/side];
  for (let i=0; i<size; i++) gray[i]=rgb[i]*.26+rgb[i+size]*.62+rgb[i+2*size]*.12;
  for (let i=side+1; i<size-side-1; i++) {
    if (ids[i]!==chosen.id) continue;
    const x=i%side, y=(i-x)/side;
    const cost=(x-cx)**2+(y-cy)**2+230*(1-prob[i]);
    if (cost<centre) { centre=cost; subject=xy(x,y); }
    // A group of readable, high-contrast lines inside the object is more
    // useful than the sharpest isolated pixel on its silhouette.
    const edge=Math.abs(gray[i-1]-gray[i+1])+Math.abs(gray[i-side]-gray[i+side]);
    detail[i]=Math.min(edge,1.5)*prob[i];
  }
  for (let y=8; y<side-8; y+=2) for (let x=8; x<side-8; x+=2) {
    const i=y*side+x;
    if (ids[i]!==chosen.id) continue;
    let local=0;
    for (let j=-6; j<=6; j++) for (let k=-6; k<=6; k++) local+=detail[i+side*j+k];
    const val=local*prob[i]/(1+((x-cx)/126)**2+((y-(cy-.18*span))/108)**2);
    if (val>best) { best=val; ink=xy(x,y); }
  }
  return subject ? {subject, ink:ink||subject} : null;
}

// Separable sliding windows for a local linear guided filter. A pair of
// passes is O(width * height), independent of the filter radius.
function mean(arr, tmp, w, h, radius) {
  for (let j=0; j<h*w; j+=w) {
    let sum=0;
    for (let x=0; x<radius; x++) sum+=arr[j+x];
    for (let x=0; x<w; x++) {
      if (x+radius<w) sum+=arr[j+x+radius];
      if (x>radius) sum-=arr[j+x-radius-1];
      tmp[j+x]=sum/(1+Math.min(radius,x)+Math.min(radius,w-x-1));
    }
  }
  for (let x=0; x<w; x++) {
    let sum=0;
    for (let y=0; y<radius; y++) sum+=tmp[x+y*w];
    for (let y=0; y<h; y++) {
      if (y+radius<h) sum+=tmp[x+(y+radius)*w];
      if (y>radius) sum-=tmp[x+(y-radius-1)*w];
      arr[x+y*w]=sum/(1+Math.min(radius,y)+Math.min(radius,h-y-1));
    }
  }
}
function refine({pixels, width:w, height:h}, prob) {
  const n=w*h, radius=Math.max(1,Math.round(Math.max(w,h)/240));
  const buf=()=>new Float32Array(n);
  const gray=buf(), local=buf(), matte=buf(), a=buf(), b=buf(), tmp=buf();
  for (let y=0; y<h; y++) {
    const fy=Math.max(0,(y+.5)*side/h-.5), y0=Math.floor(fy), sy=fy-y0;
    const offset=y0*side, next=Math.min(y0+1,side-1)*side;
    for (let x=0; x<w; x++) {
      const fx=Math.max(0,(x+.5)*side/w-.5), x0=Math.floor(fx), sx=fx-x0, x1=Math.min(x0+1,side-1);
      const k=y*w+x, i=4*k;
      const v=gray[k]=local[k]=(.26*pixels[i]+.62*pixels[i+1]+.12*pixels[i+2])/255;
      const m=matte[k]=(1-sy)*((1-sx)*prob[offset+x0]+sx*prob[offset+x1])+
                        sy*((1-sx)*prob[next+x0]+sx*prob[next+x1]);
      a[k]=v*m;
      b[k]=v*v;
    }
  }
  for (const field of [a,b,local,matte]) mean(field,tmp,w,h,radius);
  for (let i=0; i<n; i++) {
    a[i]=(a[i]-local[i]*matte[i])/(b[i]-local[i]*local[i]+.002);
    b[i]=matte[i]-a[i]*local[i];
  }
  for (const field of [a,b]) mean(field,tmp,w,h,radius);
  const alpha=new Uint8Array(n);
  for (let i=0; i<n; i++) {
    const t=clamp((a[i]*gray[i]+b[i]-.10)/.8);
    alpha[i]=pixels[i*4+3] ? Math.round(255*t*t*(3-2*t)) : 0;
  }
  return alpha;
}

export function focus(sample, rgb, prediction) {
  if (prediction?.length!==size) throw new Error('unexpected model output');
  let lo=1, hi=0;
  for (let i=0; i<size; i++) { lo=Math.min(lo,prediction[i]); hi=Math.max(hi,prediction[i]); }
  if (!Number.isFinite(lo+hi)) throw new Error('invalid model output');
  if (hi-lo<.20 || hi<.40) return null;
  const prob=new Float32Array(size);
  let count=0;
  for (let i=0; i<size; i++) {
    prob[i]=(prediction[i]-lo)/(hi-lo);
    if (prob[i]>=.5) count++;
  }
  if (count>.975*size || count<.003*size) return null;
  const marks=anchors(prob,rgb,sample.point);
  if (!marks) return null;
  return {...marks, width:sample.width, height:sample.height, alpha:refine(sample, prob)};
}
