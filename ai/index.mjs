// Lazy, same-origin inference. The editor can import this module before the
// user chooses an image without downloading a model or allocating a GPU.
const canvas = (width, height) => Object.assign(document.createElement('canvas'), {width, height});
const cancelled = () => new DOMException('已取消主体识别', 'AbortError');

export function isolate(src, {point, onProgress, signal} = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(cancelled());
    let worker, timer;
    function finish(error, result) {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      // Terminate even on success. Release the model, tensors and GPU context
      // before the animation starts rendering, especially on mobile devices.
      worker?.terminate();
      error ? reject(error) : resolve(result);
    }
    function abort() { finish(cancelled()); }
    function heartbeat() {
      clearTimeout(timer);
      timer = setTimeout(() => finish(new Error('主体识别超时，已保留普通描线。')), 90000);
    }
    try {
      if (!src?.width || !src?.height) throw new Error('请先选择图片。');
      if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') {
        throw new Error('当前浏览器不支持本地识别，可继续使用普通描线。');
      }
      const scale = Math.min(1, 1280 / Math.max(src.width, src.height));
      const width = Math.max(1, Math.round(src.width * scale));
      const height = Math.max(1, Math.round(src.height * scale));
      if (Math.min(width, height) < 16) throw new Error('图片过窄，已保留普通描线。');
      const sample = canvas(width, height);
      const ctx = sample.getContext('2d', {willReadFrequently:true});
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, 0, 0, width, height);
      const pixels = ctx.getImageData(0, 0, width, height).data;
      sample.width = 1;
      worker = new Worker(new URL('./worker.mjs', import.meta.url), {type:'module', name:'chaohui-subject'});
      worker.onerror = worker.onmessageerror = () => finish(new Error('本地识别未能启动，已保留普通描线。'));
      worker.onmessage = ({data}) => {
        if (data.progress) {
          heartbeat();
          onProgress?.(data.progress);
        } else if (data.error) finish(new Error(data.error));
        else finish(null, data.result);
      };
      signal?.addEventListener('abort', abort, {once:true});
      heartbeat();
      worker.postMessage({pixels, width, height, point}, [pixels.buffer]);
    } catch (e) {
      finish(e);
    }
  });
}

// Convert the original-image matte once. The sampling rect for a fitted
// scene excludes any blurred, padded parts of the animation.
function matte({alpha, width, height}) {
  if (!width || !height || alpha?.length !== width * height) throw new Error('主体蒙版不完整。');
  const layer = canvas(width, height);
  const ctx = layer.getContext('2d');
  const frame = ctx.createImageData(width, height);
  for (let i = 0; i < alpha.length; i++) frame.data[4*i+3] = alpha[i];
  ctx.putImageData(frame, 0, 0);
  return layer;
}

export function applySubject(scene, result) {
  const {mask, rect:[x, y, w, h]} = scene;
  const {width, height} = mask;
  const ctx = canvas(width, height).getContext('2d', {willReadFrequently:true});
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(matte(result), x*width, y*height, w*width, h*height);
  const alpha = ctx.getImageData(0, 0, width, height).data;
  const target = mask.getContext('2d');
  const frame = target.getImageData(0, 0, width, height);
  // G, B and A belong to the original trace and reveal timings.
  for (let i = 0; i < alpha.length; i+=4) frame.data[i] = alpha[i+3];
  target.putImageData(frame, 0, 0);
  return scene;
}

export async function cutout(src, result) {
  const {width, height} = src;
  const output = canvas(width, height);
  const ctx = output.getContext('2d');
  ctx.drawImage(src, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(matte(result), 0, 0, width, height);
  return new Promise((resolve, reject) => output.toBlob(blob => {
    output.width = 1;
    blob ? resolve(blob) : reject(new Error('无法生成透明 PNG。'));
  }, 'image/png'));
}
