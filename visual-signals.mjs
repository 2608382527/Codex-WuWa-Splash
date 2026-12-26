// Small, deterministic cues for picking the first stroke. These scores describe
// visible shapes and colours, never the identity of a character or object.
export function visualSignals(image) {
  const scale = Math.min(1, 160 / Math.max(image.width, image.height));
  const w = Math.round(image.width * scale), h = Math.round(image.height * scale);
  if (!(w >= 36 && h >= 36)) return null;
  const canvas = Object.assign(document.createElement('canvas'), {width:w, height:h});
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h).data;
  const light = new Uint8Array(w*h), pink = new Uint8Array(w*h), valid = new Uint8Array(w*h);
  let count = 0, petals = 0, adjacent = 0, dim = 0, upper = 0, low = 255, high = 0;
  for (let i=0; i<light.length; i++) {
    const r=pixels[4*i], g=pixels[4*i+1], b=pixels[4*i+2], a=pixels[4*i+3];
    light[i] = 246 + ((.25*r+.65*g+.1*b)-246)*a/255;
    const x = (i%w+.5)/w, y = (Math.floor(i/w)+.5)/h;
    // Skip the usual letterbox, watermark, calendar and subtitle zones.
    if (a < 150 || x < .075 || x > .925 || y < .09 || y > .83 ||
        ((x < .22 || x > .78) && (y < .24 || y > .7))) continue;
    valid[i] = 1; count++;
    low = Math.min(low,light[i]); high = Math.max(high,light[i]);
    if (y < .67) { upper++; if (light[i] < 91) dim++; }
    if (r > 130 && r-g > 14 && b-g > 5 && b > r-64 && b < r+21) {
      pink[i] = 1; petals++; adjacent+=pink[i-1]+pink[i-w];
    }
  }
  if (count < 200 || high-low < 28) return null;
  const hit = (key,name,i) => ({key,name,point:[(i%w+.5)/w,(Math.floor(i/w)+.5)/h]});
  const field = {w,h,light,valid};
  if (dim > upper*.56) {
    const star = stars(field,pixels);
    if (star >= 0) return hit('meteor','星点夜空',star);
  }
  if (petals > count*.009 && petals < count*.48 && adjacent>petals*.48 && adjacent<petals*1.54) {
    const flower = clusters(field,pink);
    if (flower >= 0) return hit('spring','粉色花簇',flower);
  }
  const edge = diagonal(field);
  return edge < 0 ? null : hit('prism','斜锋特写',edge);
}

// Bright isolated peaks on a darker ring, spread over several rows/columns.
function stars({w,h,light:L,valid},pixels) {
  const ring = [-3*w, 3*w, -3, 3, 2*w+2, 2*w-2, -2*w+2, -2*w-2];
  const columns = new Set(), rows = new Set(), occupied = new Set();
  let best=-1, score=0, n=0, sx=0, sy=0, xx=0, yy=0, xy=0;
  for (let y=4; y<h*.68; y++) for (let x=4; x<w-4; x++) {
    const i=y*w+x, v=L[i];
    if (!valid[i] || v < 57 || pixels[4*i+2]+26 < pixels[4*i]) continue;
    if (L[i-1]>=v || L[i+1]>v || L[i-w]>=v || L[i+w]>v) continue;
    let outside=0, good=0;
    for (const d of ring) {
      outside+=L[i+d];
      if (L[i+d]<90 && L[i+d]<v-31) good++;
    }
    if (good<7) continue;
    n++; sx+=x; sy+=y; xx+=x*x; yy+=y*y; xy+=x*y;
    const col=Math.floor(x/w*6), row=Math.floor(y/h*7);
    columns.add(col); rows.add(row); occupied.add(col*8+row);
    const power=(v-outside/8)/(1+Math.abs(x/w-.5)+Math.abs(y/h-.36));
    if (power>score) { best=i; score=power; }
  }
  // Aligned peaks are more likely to be a thin glinting edge.
  if ((n*xy-sx*sy)**2 > .8*(n*xx-sx*sx)*(n*yy-sy*sy)) return -1;
  return n>=7 && n<w*h*.018 && occupied.size>=6 && columns.size>=3 && rows.size>=3 ? best : -1;
}

// Several distinct patches with small pink shapes, not a single block of pink.
function clusters({w,h,light:L,valid},pink) {
  const patches=[];
  let best=-1, score=0;
  for (let y=6; y<h-6; y+=5) for (let x=6; x<w-6; x+=5) {
    let area=0, across=0, down=0, edge=0, point=-1;
    for (let dy=-4; dy<=4; dy++) for (let dx=-4; dx<=4; dx++) {
      const i=(y+dy)*w+x+dx;
      if (!pink[i]) continue;
      area++;
      across+=2-pink[i-1]-pink[i+1]; down+=2-pink[i-w]-pink[i+w];
      const contrast=(Math.abs(L[i+1]-L[i-1])+Math.abs(L[i+w]-L[i-w]))/(1+.12*(Math.abs(dx)+Math.abs(dy)));
      if (contrast>edge) {edge=contrast;point=i;}
    }
    if (area<7 || area>57 || Math.min(across,down)<9 || edge<22 || !valid[point]) continue;
    if (patches.every(([a,b])=>(a-x)**2+(b-y)**2>110)) patches.push([x,y]);
    const power=Math.min(90,edge)*Math.sqrt(Math.min(across,down))/(1+Math.abs(x/w-.5)+Math.abs(y/h-.4));
    if (power>score) {score=power;best=point;}
  }
  if (patches.length<3) return -1;
  const ys=patches.map(p=>p[1]);
  return Math.max(...ys)-Math.min(...ys)>=h*.12 ? best : -1;
}

// Sparse line voting. For each slope, keep continuous runs of bright or dark
// ridges with two contrasting flanks. Ignore axis-aligned rules and text bars.
function diagonal({w,h,light:L,valid}) {
  let best=-1, score=0;
  const minRun=Math.max(25,Math.round(Math.max(w,h)*.25));
  for (const vertical of [false,true]) {
    const extent=vertical?h:w, cross=vertical?w:h, step=vertical?1:w;
    const ridges=[];
    for (let u=0; u<extent; u++) for (let v=6; v<cross-6; v++) {
      const i=vertical?v+u*w:u+v*w;
      if (!valid[i]) continue;
      let power=0;
      for (let d=step; d<=6*step; d+=step) {
        const a=L[i]-L[i-d], b=L[i]-L[i+d];
        if (a*b>0) power=Math.max(power,Math.min(Math.abs(a),Math.abs(b)));
      }
      if (power>=39) ridges.push([u,v,i,power]);
    }
    if (ridges.length<minRun*.78 || ridges.length>w*h*.14) continue;
    // On simple backgrounds we can afford finer angle steps, and tolerate
    // gaps where a thin highlight nearly vanished during resampling.
    const sparse=ridges.length<w*h*.025;
    const steps=sparse?32:16, maxSkip=sparse?3:2, fraction=sparse?.72:.8;
    for (let m=-steps; m<=steps; m++) {
      if (Math.abs(m)<steps/4) continue;
      const lines = [];
      for (const [u,v,i,power] of ridges) {
        const k=v-Math.round(u*m/steps)+extent;
        let line=lines[k];
        if (!line || u-line.last>maxSkip) line=lines[k]={last:u,start:u,hits:0,total:0,point:i};
        line.last=u; line.hits++; line.total+=power;
        const length=u-line.start+1;
        if (length<=minRun*.47) line.point=i;
        if (length<minRun || line.hits<length*fraction) continue;
        const value=line.total/Math.sqrt(length);
        if (value>score) {score=value;best=line.point;}
      }
    }
  }
  return best;
}
