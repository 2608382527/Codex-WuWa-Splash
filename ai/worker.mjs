import * as ort from './vendor/ort.webgpu.min.mjs';
import {inputRGB, focus} from './focus.mjs';

const assets = new URL('./vendor/', import.meta.url);
const progress = text => self.postMessage({progress:text});
const totalBytes = 4574861 + 21872216;
let loaded = 0, previous = -1;

async function read(name, size) {
  const response = await fetch(new URL(name, assets), {mode:'same-origin', credentials:'omit'});
  if (!response.ok) throw new Error('asset download');
  if (!response.body?.getReader) {
    const data = new Uint8Array(await response.arrayBuffer());
    if (data.length !== size) throw new Error('wrong size');
    return data;
  }
  const data = new Uint8Array(size);
  const reader = response.body.getReader();
  let offset = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    data.set(value,offset); offset += value.length; loaded += value.length;
    const percent = Math.floor(loaded/totalBytes*100);
    if (previous !== percent) {
      progress('正在载入本地识别组件 · '+percent+'%');
      previous = percent;
    }
  }
  if (offset !== size) throw new Error('incomplete download');
  return data;
}

async function adapter() {
  try {
    if (!navigator.gpu) return null;
    const device = await navigator.gpu.requestAdapter({powerPreference:'high-performance'});
    return (device?.isFallbackAdapter || device?.info?.isFallbackAdapter) ? null : device;
  } catch { return null; }
}

async function infer(sample, weights, backend) {
  const session = await ort.InferenceSession.create(weights, {
    executionProviders:[backend], graphOptimizationLevel:'all', logSeverityLevel:3
  });
  async function run(input) {
    const tensor = new ort.Tensor('float32', input, [1,3,320,320]);
    const output = session.outputNames[0];
    const result = await session.run({[session.inputNames[0]]:tensor}, [output]);
    return result[output].data;
  }
  try {
    const rgb = inputRGB(sample);
    let prediction = await run(rgb);
    // On high-key drawings the first pass sometimes finds only a dark
    // accessory. Reuse the session for one contrast-adjusted inference when
    // the candidate is unusually small. Preserve the original pixel colours.
    const area = mask => mask.reduce((n, v) => n + (v >= .5), 0) / mask.length;
    const fraction = area(prediction);
    const light = rgb.reduce((n, v) => n + v, 0) / rgb.length;
    if (fraction > .001 && fraction < .05 && light > .8) {
      progress('正在检查浅色区域和主体轮廓');
      const mean = [.485,.456,.406], std = [.229,.224,.225];
      const candidate = await run(rgb.map((v, i) => {
        const ch = Math.floor(i/102400);
        return ((v*std[ch] + mean[ch])**4 - mean[ch]) / std[ch];
      }));
      const expanded = area(candidate);
      if (expanded > fraction*1.5 && expanded < .60) prediction = candidate;
    }
    const info = focus(sample, rgb, prediction);
    return info ? {...info, backend} : null;
  } finally {
    await session.release();
  }
}

self.onmessage = async ({data:sample}) => {
  let ready = false;
  try {
    ort.env.logLevel = 'error';
    ort.env.wasm.proxy = false;
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = assets.href;
    progress('准备本机识别 · 首次加载约 27 MB');
    const [weights, binary, gpu] = await Promise.all([
      read('u2netp-s320.onnx',4574861),
      read('ort-wasm-simd-threaded.jsep.wasm',21872216),
      adapter()
    ]);
    ready = true;
    ort.env.wasm.wasmBinary = binary;
    let info;
    if (gpu) {
      try {
        ort.env.webgpu.adapter = gpu;
        progress('正使用本机显卡识别主体 · WebGPU');
        info = await infer(sample, weights.slice(), 'webgpu');
      } catch {
        // Some adapters are present but cannot compile all required kernels.
        // Do not leave the editor waiting for a second click in this case.
        progress('显卡未能完成识别，切换本机 CPU');
      }
    }
    if (info === undefined) {
      progress('正在本机识别主体 · CPU / WebAssembly');
      info = await infer(sample, weights, 'wasm');
    }
    if (!info) {
      self.postMessage({error:'没有找到清晰的主体，已保留普通描线。可手动设置镜头。'});
    } else self.postMessage({result:info},[info.alpha.buffer]);
  } catch {
    self.postMessage({error:ready ? '当前设备未能完成识别，已保留普通描线。' : '识别组件加载失败，已保留普通描线。请检查网络后重试。'});
  }
};
