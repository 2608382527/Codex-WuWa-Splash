// Layout is expressed in logical 1920-wide coordinates. Only the final render
// needs the additional source pixels and the larger encoder surface.
export function exportPlate(photo,detail,width,height){
 if(!detail?.source||width<=photo.width&&height<=photo.height)return photo;
 const {source,x,y,w,h}=detail;
 const sheet=Object.assign(document.createElement('canvas'),{width,height});
 const ctx=sheet.getContext('2d',{alpha:false});
 if(!ctx)throw Error('无法为所选清晰度分配画布，请关闭其他页面或选择较小的分辨率。');
 ctx.imageSmoothingQuality='high';
 ctx.scale(width/photo.width,height/photo.height);
 if(x>.001||y>.001)ctx.drawImage(photo,0,0);
 ctx.fillStyle='#f7f5ee';
 ctx.fillRect(x,y,w,h);
 ctx.drawImage(source,x,y,w,h);
 return sheet;
}

export function exportProfile(size,fps=30,seconds=0){
 const [width,height]=String(size).split('x').map(Number);
 if(!/^\d{2,4}x\d{2,4}$/.test(size)||!width||!height||width%2||height%2||
   Math.max(width,height)>4096||width*height>4096*2160)
  throw Error('H.264 需要偶数宽高，请重新选择画幅。');
 if(![30,60].includes(fps))throw Error('请选择 30 帧或 60 帧。');
 const pixels=width*height;
 const high=pixels>3_000_000;
 const short=Math.min(width,height),long=Math.max(width,height);
 const tag=long===3840&&short===2160?'4K':long===2560&&short===1440?'2K':short+'p';
 const label=tag+' · '+width+'×'+height;
 const mbps=pixels>=7_000_000?36:pixels>=4_000_000?24:pixels>=3_000_000?19:pixels>=2_200_000?14:pixels>=1_300_000?10:6;
 const bitrate=Math.round(mbps*(fps===60?1.55:1))*1_000_000;
 const estimatedMB=Math.ceil((bitrate+160_000)*Math.max(0,seconds)/8/1024**2);
 return {width,height,bitrate,estimatedMB,high,label};
}
