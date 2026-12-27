import {extras} from './letters.mjs?v=2';
import {ornaments} from './library.mjs?v=2';

// Each stroke follows the centre of a pen, not the outline of a font.
// The joins at the x-height are tangent to the next letter.
const l='M0 -15 C17 -32 41 -76 36 -94 C32 -111 17 -95 11 -67 C2 -24 6 20 37 -8 L44 -15';
const a='M0 -15 C6 -22 11 -52 31 -52 C42 -52 43 -40 40 -37 C39 -51 30 -57 18 -48 C3 -36 0 0 15 0 C30 0 41 -29 44 -49 C39 -27 32 23 64 -15';
const glyphs={...extras,
 ',':[25,'M16 -6 Q15 4 5 13'],
 ':':[25,'M16 -47 L17 -50 M8 -4 L9 -7'],
 '+':[65,'M4 -40 L58 -40 M36 -67 L26 -13'],
 '/':[54,'M58 -103 L-3 17'],
 '(':[44,'M42 -104 Q-11 -51 20 19'],
 ')':[44,'M27 -104 Q55 -45 0 19'],
 '#':[81,'M36 -89 L11 -7 M69 -89 L42 -7 M10 -59 L77 -59 M1 -32 L69 -32'],
 '☆':[112,'M55 -93 L68 -63 L102 -59 L75 -36 L82 -5 L52 -23 L20 -5 L28 -37 L5 -59 L40 -63 L55 -93'],
 '♡':[110,ornaments.heart[1]],
 h:[66,'M0 -15 C23 -39 43 -93 32 -100 C18 -108 11 -66 7 -40 L1 -1 C12 -30 25 -58 39 -51 C54 -44 28 0 47 0 Q52 0 66 -15'],
 e:[49,'M0 -15 C25 -16 44 -53 25 -52 C2 -51 -3 1 21 1 Q35 1 49 -15'],
 l:[44,l],
 o:[59,'M0 -15 C9 -25 10 -52 29 -52 C9 -52 0 0 22 0 C44 0 54 -52 29 -52 C15 -52 43 -5 59 -15'],
 w:[86,'M0 -15 C9 -24 17 -47 15 -51 C10 -39 4 0 19 0 C34 0 42 -41 43 -51 C37 -33 30 0 47 0 C66 0 76 -53 65 -52 C56 -51 60 -11 86 -15'],
 r:[51,'M0 -15 C13 -27 24 -60 16 -57 C8 -54 9 -37 32 -44 C36 -45 40 -48 37 -42 C26 -19 21 0 33 0 Q40 0 51 -15'],
 d:[68,a.slice(0,a.indexOf(' C39 -27'))+' C49 -72 58 -104 52 -101 C45 -98 36 -32 39 -10 C40 5 53 3 68 -15'],
 c:[49,'M0 -15 C8 -22 16 -64 31 -50 C37 -45 34 -32 31 -36 C33 -43 32 -51 26 -51 C10 -51 0 0 21 0 Q33 1 49 -15'],
 a:[64,a],
 m:[90,'M0 -15 Q13 -31 15 -51 L6 0 C15 -28 25 -52 36 -52 C48 -52 37 -18 35 0 C46 -30 52 -52 62 -52 C80 -52 51 1 71 1 Q79 1 90 -15'],
 x:[55,'M0 -15 C9 -24 12 -52 21 -52 C33 -52 26 0 39 0 Q45 0 55 -15 M47 -52 Q21 -23 6 0'],
 y:[60,'M0 -15 Q12 -31 13 -51 C2 -14 5 0 17 0 C30 0 44 -33 44 -51 C41 -33 33 46 10 46 C-12 46 14 13 33 3 Q48 -3 60 -15'],
 C:[83,'M70 -65 C93 -99 66 -111 40 -92 C6 -67 -5 0 30 0 C55 0 71 -18 83 -35'],
 J:[67,'M3 -75 C44 -113 82 -107 52 -46 C37 -13 13 17 1 8 C-17 -7 40 -4 67 -15']
};
export const defaultText='hello world';
export const supports=s=>[...s].every(c=>c===' '||c==='\n'||Object.hasOwn(glyphs,c));
export const limit=64;
const {hypot,min,max}=Math;
export function byLength(points){
 let n=0,prev;
 const ps=[];
 for(const p of points){
  const d=prev?hypot(p[0]-prev[0],p[1]-prev[1]):0;
  if(d<.0001&&prev)continue;
  n+=d;ps.push([p[0],p[1],n]);prev=p;
 }
 return {points:ps,len:n}
}
export function sample(d,offset=0){
 const tokens=d.match(/[MLCQZ]|-?(?:\d*\.)?\d+/g);
 let i=0,path,paths=[],last;
 const pair=()=>[+tokens[i++]+offset,+tokens[i++]];
 while(i<tokens.length){
  const cmd=tokens[i++];
  if(cmd==='M'){last=pair();paths.push(path=[last]);continue}
  if(cmd==='Z'){path.push(last=path[0]);continue}
  if(cmd==='L'){path.push(last=pair());continue}
  if(!['C','Q'].includes(cmd))throw Error('笔画路径不完整');
  const a=last,b=pair(),c=pair(),e=cmd==='C'?pair():c;
  const steps=max(10,Math.ceil((hypot(a[0]-b[0],a[1]-b[1])+hypot(b[0]-c[0],b[1]-c[1])+hypot(c[0]-e[0],c[1]-e[1]))*.47));
  for(let j=1;j<=steps;j++){
   const t=j/steps,u=1-t;
   path.push([0,1].map(k=>cmd==='C'?a[k]*u**3+3*b[k]*u*u*t+3*c[k]*u*t*t+e[k]*t**3:a[k]*u*u+2*b[k]*u*t+c[k]*t*t));
  }
  last=e;
 }
 return paths
}

// Prefer whole words and balance ragged ends. Only break a name if it cannot
// fit on a line on its own. Manual line breaks always start a new row.
function advance(c,prev){
 return c===' '?43:glyphs[c][0]+(/[A-Z]/.test(prev)&&/[A-Z]/.test(c)?9:/[0-9]/.test(prev)&&/[0-9]/.test(c)?6:0)
}
function widthOf(s){
 let width=0;
 for(let i=0;i<s.length;i++)width+=advance(s[i],s[i-1]||'');
 return width
}
export function wrap(text,aspect=16/9){
 const target=Math.max(660,Math.min(1370,aspect*730));
 return text.trim().split(/\n+/).flatMap(row=>{
  const tokens=[];
  for(let word of row.trim().split(/ +/)){
   if(widthOf(word)>target*1.12){
    let parts=Math.ceil(widthOf(word)/target);
    while(parts>1){
     const n=Math.ceil(word.length/parts--);
     tokens.push(word.slice(0,n));word=word.slice(n);
    }
   }
   if(word)tokens.push(word)
  }
  const n=tokens.length;
  if(!n)return [];
  const best=[{score:0,rows:[]}];
  for(let i=1;i<=n;i++){
   let score=Infinity;
   for(let j=i-1;j>=0;j--){
    const s=tokens.slice(j,i).join(' '),width=widthOf(s);
    if(width>target*1.12&&j<i-1)break;
    const cost=best[j].score+(width-target)**2+target**2*.4;
    if(cost<score){score=cost;best[i]={score,rows:[...best[j].rows,s]}}
   }
  }
  return best[n].rows;
 });
}
function drawRow(row){
 const paths=[];let x=0,prev='';
 for(const ch of row){
  x+=advance(ch,prev);prev=ch;
  if(ch===' ')continue;
  const [width,d]=glyphs[ch];
  for(const p of sample(d,x-width)){
   const end=paths.at(-1)?.at(-1);
   if(end&&hypot(p[0][0]-end[0],p[0][1]-end[1])<.02)paths.at(-1).push(...p.slice(1));
   else paths.push(p);
  }
 }
 return paths
}
function bounds(paths){
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
 for(const line of paths)for(const [x,y] of line){
  x0=min(x0,x);y0=min(y0,y);x1=max(x1,x);y1=max(y1,y);
 }
 return {x0,x1,y0,y1,width:max(1,x1-x0),height:max(1,y1-y0)}
}
function ornamentPaths(key,box,free){
 if(!Object.hasOwn(ornaments,key)||key==='none')return [];
 const size=free?max(18,min(box.height,box.width*.65))/100:1;
 const origin=box.x1+size*18,base=free?(box.y0+box.y1)/2+45*size:0;
 return sample(ornaments[key][1]).map(line=>line.map(([x,y])=>[origin+x*size,base+y*size]))
}
export function lettering(text,free,{aspect=16/9,ornament='none'}={}){
 let rows;
 if(free?.length)rows=[free.filter(line=>line.length)];
 else{
  if(!supports(text))throw Error('这里支持英文、数字和常见标点。中文签名请使用手写板。');
  if(text.length>limit)throw Error('请缩短到 '+limit+' 个字符以内。');
  rows=wrap(text,aspect).map(drawRow);
 }
 if(!rows.length||!rows[0].length)throw Error('先写下一句话或签名。');
 const last=rows.at(-1);
 last.push(...ornamentPaths(ornament,bounds(last),!!free?.length));
 const paths=[];
 for(const [index,row] of rows.entries()){
  const box=bounds(row),dx=rows.length===1?0:-(box.x0+box.x1)/2;
  for(const line of row)paths.push(line.map(([x,y])=>[x+dx,y+index*175]));
 }
 const lines=paths.map(byLength);
 let total=0;
 for(const line of lines){
  line.start=total;total+=max(1,line.len);line.stop=total;total+=18;
 }
 return {...bounds(paths),lines,rows:rows.length,total:total-18}
}

export function measure(type,w,h,scale=1,weight=1,free=false){
 const side=min(w,h),lines=type.rows;
 const fit=free?min(w*.665/max(type.width,80),h*.26/max(type.height,45)):
   min(w*.665/type.width,h*min(.535,.171*lines)/type.height,side*.00212);
 const size=min(fit*scale,w*.90/type.width,h*.72/type.height);
 const thick=free?side*.012*min(1.12,size/fit):min(.017*h,max(side*.00165,8.1*size));
 const pen=thick*weight;
 const mx=(type.x0+type.x1)/2,my=(type.y0+type.y1)/2;
 const tip=type.lines.at(-1).points.at(-1);
 return {size,pen,mx,my,tx:(tip[0]-mx)*size,ty:(tip[1]-my)*size}
}
