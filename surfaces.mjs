// Extract flat, connected regions on a small working image. Identify the
// outlines with local colour boundaries, independently of the motion path.
export const buildMethods={
 seam:['沿轮廓接笔','沿转折画出骨架，由外向内补色'],
 facets:['拼合色块','把相连的同色区域作为一片，错开着色'],
 values:['由暗塑形','先叠暗部和中间色，再点亮高光'],
 rim:['逆光勾边','先点亮受光边缘，再显出主体的颜色']
};
const byMotif={cal01:'values',cal02:'seam',cal03:'rim',cal04:'facets',cal05:'facets',
 cal06:'rim',cal07:'seam',cal08:'values',cal09:'rim',cal10:'values',cal11:'seam',cal12:'rim',
 camera:'facets',map:'facets',letter:'values',bubble:'rim',twins:'seam',summer:'rim',dawn:'facets',fantasy:'values'};
export function buildMethod(request,work,style){
 if(Object.hasOwn(buildMethods,request))return request;
 if(Object.hasOwn(byMotif,work))return byMotif[work];
 if(['meteor','aurora','binary','fireflies','orbit','prism'].includes(style))return 'rim';
 if(['lantern','rain','ink','train'].includes(style))return 'values';
 if(['confetti','shutter','spring','butterfly'].includes(style))return 'facets';
 return 'seam';
}
const cache=new WeakMap();
export function surfaceMap(photo,px,w,h){
 if(cache.has(photo))return cache.get(photo);
 const n=w*h,region=new Int32Array(n),density=new Float32Array(n),
       size=new Uint32Array(n),sum=new Float32Array(n),light=new Float32Array(n),
       depth=new Uint8Array(n);
 for(let i=0;i<n;i++){
  const a=4*i;
  region[i]=i;size[i]=1;
  sum[i]=light[i]=(px[a]+2*px[a+1]+px[a+2])/1020;
 }
 function root(i){
  while(region[i]!==i){region[i]=region[region[i]];i=region[i]}
  return i;
 }
 function link(i,j){
  const a=i*4,b=j*4;
  const d=Math.abs(px[a]-px[b])+Math.abs(px[a+1]-px[b+1])+Math.abs(px[a+2]-px[b+2]);
  density[i]=Math.max(density[i],Math.min(1,d*.008));
  if(d>49)return;
  let x=root(i),y=root(j);
  if(x===y)return;
  if(Math.abs(sum[x]/size[x]-sum[y]/size[y])>.056)return;
  if(size[x]>size[y]){const tmp=y;y=x;x=tmp}
  region[x]=y;size[y]+=size[x];sum[y]+=sum[x];
 }
 // A disjoint-set join keeps disconnected highlights distinct even when
 // identical in colour. Bound the thickness of the subsequent ink wash.
 for(let i=1;i<n;i++){
  if(i%w)link(i,i-1);
  if(i>=w)link(i,i-w);
 }
 for(let i=0;i<n;i++){
  region[i]=root(i);
  depth[i]=density[i]>.25?0:Math.min(15,i%w?depth[i-1]+1:15,i>=w?depth[i-w]+1:15);
 }
 const phase=new Float32Array(n);
 for(let i=n-1;i>=0;i--){
  depth[i]=Math.min(depth[i],(i+1)%w?depth[i+1]+1:15,i+w<n?depth[i+w]+1:15);
  const group=region[i];
  // Stable patch timing with a small range for glitter or line noise.
  const hash=Math.imul(group^0x51f15e,2654435761)>>>0;
  const weight=Math.min(1,size[group]/19);
  phase[i]=weight*(.66*hash/4294967296+.34*sum[group]/size[group])+(1-weight)*light[i];
 }
 const field={phase,light,depth,density};cache.set(photo,field);
 return field;
}
export function paintOrder(surface,method){
 const {light,phase,depth,density}=surface;
 const flow=new Float32Array(light.length);
 for(let i=0;i<flow.length;i++){
  const edge=1/(1+.46*depth[i]);
  flow[i]=method==='rim'?1-.53*light[i]-.3*edge-.17*density[i]
   :method==='values'?.84*light[i]+.16*phase[i]
   :method==='facets'?.92*phase[i]+.08*light[i]
   :.85*(1-edge)+.15*(1-density[i]);
 }
 return flow;
}
