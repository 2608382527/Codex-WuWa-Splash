// File input is decoded locally. The optional draft and the decoder share no URLs.
export const supported = [
  'image/png','image/jpeg','image/webp','image/gif','image/avif','image/svg+xml','application/pdf',
  '.png','.jpg','.jpeg','.webp','.gif','.avif','.svg','.pdf'
].join(',');

const MiB = 1024 ** 2;
const MAX_FILE = 50 * MiB, MAX_PIXELS = 64_000_000, MAX_SIDE = 4096;
const XLINK = 'http://www.w3.org/1999/xlink';
const XMLNS = 'http://www.w3.org/2000/xmlns/';
const SVG_NS = 'http://www.w3.org/2000/svg';

function sizeFor(w, h, upscale = false) {
  if (!(w > 0 && h > 0 && Number.isFinite(w + h)) || Math.max(w / h, h / w) > 100)
    throw new Error('画面尺寸异常，请检查图片或页面比例。');
  const scale = Math.min(upscale ? Infinity : 1, MAX_SIDE / Math.max(w, h));
  return [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))];
}

function canvas(w, h) {
  return Object.assign(document.createElement('canvas'), { width: w, height: h });
}

function requirePage(n, count, disposed) {
  if (disposed) throw new Error('文件已关闭，请重新导入。');
  if (!Number.isInteger(n) || n < 1 || n > count) throw new Error('请选择有效的页码。');
}

async function format(file) {
  const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  const ascii = String.fromCharCode(...head);
  if (/^\s*%PDF-/.test(ascii)) return 'application/pdf';
  if (ascii.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
  if (ascii.startsWith('\xff\xd8\xff')) return 'image/jpeg';
  if (/^GIF8[79]a/.test(ascii)) return 'image/gif';
  if (ascii.startsWith('RIFF') && ascii.startsWith('WEBP', 8)) return 'image/webp';
  if (ascii.startsWith('ftyp', 4) && /avif|avis/.test(ascii.slice(8, 96))) return 'image/avif';
  if (/^\s*</.test(new TextDecoder().decode(head))) return 'image/svg+xml';
  throw new Error('文件格式不支持，请选择 PNG、JPG、WebP、GIF、AVIF、SVG 或 PDF。');
}

function staticSVGError() {
  return new Error('请使用静态 SVG，移除脚本、外链或复杂嵌入内容后重试。也可先转成 PNG。');
}

function checkStyle(text) {
  // Keep paint servers such as url(#gradient), never external or escaped resource references.
  const css = text.replace(/url\(\s*(['"]?)#[\w.:-]+\1\s*\)/gi, '');
  if (/url\s*\(|@|\\|\/\*|(?:image-set|expression|image)\s*\(|(?:javascript|data|https?|file)\s*:/i.test(css))
    throw staticSVGError();
}

function svgLength(text) {
  const m = /^\s*(\d*\.?\d+)\s*(px|pt|pc|cm|mm|in)?\s*$/i.exec(text || '');
  if (!m) return 0;
  return Number(m[1]) * ({ px: 1, pt: 4/3, pc: 16, cm: 96/2.54, mm: 96/25.4, in: 96 }[m[2]?.toLowerCase()] || 1);
}

async function staticSVG(file) {
  if (file.size > 6 * MiB) throw new Error('SVG 请控制在 6 MB 内，或导出为 PNG 后导入。');
  const text = await file.text();
  if (/<!DOCTYPE|<!ENTITY|<\?(?!xml\s)/i.test(text)) throw staticSVGError();
  const xml = new DOMParser().parseFromString(text, 'image/svg+xml');
  const svg = xml.documentElement;
  if (svg.localName !== 'svg' || (svg.namespaceURI && svg.namespaceURI !== SVG_NS) || xml.querySelector('parsererror'))
    throw new Error('无法读取 SVG，请检查 XML 和文件格式。');
  const all = xml.getElementsByTagName('*');
  if (all.length > 40_000) throw new Error('SVG 图层过多，请简化或转成 PNG。');
  svg.querySelectorAll('metadata').forEach(el => el.remove());
  for (const el of all) {
    if (el.namespaceURI !== svg.namespaceURI ||
      /^(?:script|foreignObject|iframe|object|embed|audio|video|link|animate.*|set|discard|handler|listener|feImage)$/i.test(el.localName))
      throw staticSVGError();
    if (el.localName === 'style') checkStyle(el.textContent);
    for (const attr of el.attributes) {
      if (attr.namespaceURI === XMLNS) continue;
      const name = attr.localName.toLowerCase(), value = attr.value.trim();
      if (/^on|^base$|^src/.test(name)) throw staticSVGError();
      if (name === 'href') {
        if (attr.namespaceURI && attr.namespaceURI !== XLINK) throw staticSVGError();
        if (!/^#[^\s]+$/.test(value)) throw staticSVGError();
      } else if (!attr.namespaceURI && (name === 'style' || /url\s*\(|\\|\/\*/i.test(value))) {
        checkStyle(value);
      }
    }
  }
  const vb = svg.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number);
  const valid = vb?.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0;
  const initialW = svgLength(svg.getAttribute('width'));
  const initialH = svgLength(svg.getAttribute('height'));
  const w = initialW || (valid ? vb[2] : 1920), h = initialH || (valid ? vb[3] : 1080);
  const [outW, outH] = sizeFor(w, h, true);
  if (!valid) svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  if (!svg.namespaceURI) svg.setAttribute('xmlns', SVG_NS);
  svg.setAttribute('width', outW);
  svg.setAttribute('height', outH);
  // Never mount untrusted markup. Only a serialized SVG image is rasterized.
  return new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' });
}

function still(blob) {
  let disposed = false;
  return {
    count: 1,
    async render(n = 1) {
      requirePage(n, 1, disposed);
      const url = URL.createObjectURL(blob);
      const img = new Image();
      try {
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = () => reject(new Error('图片已损坏或浏览器不支持此格式，请换成 PNG 或 JPG。'));
          img.src = url;
        });
        requirePage(n, 1, disposed);
        const w = img.naturalWidth, h = img.naturalHeight;
        if (w * h > MAX_PIXELS || Math.max(w, h) > 16384)
          throw new Error('原图过大，请缩小到 6400 万像素以内，单边不超过 16384 像素。');
        const out = canvas(...sizeFor(w, h));
        const ctx = out.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        // drawImage uses the default image / first frame for animated raster formats.
        ctx.drawImage(img, 0, 0, out.width, out.height);
        return out;
      } finally {
        img.removeAttribute('src');
        URL.revokeObjectURL(url);
      }
    },
    dispose() { disposed = true; blob = null; }
  };
}

async function openPDF(file) {
  const asset = path => new URL('./pdfjs/' + path, import.meta.url).href;
  let pdf;
  try {
    pdf = await import('./pdfjs/build/pdf.min.mjs');
  } catch {
    throw new Error('PDF 模块未能加载，请用新版浏览器打开网站后重试。');
  }
  pdf.GlobalWorkerOptions.workerSrc = asset('build/pdf.worker.min.mjs');
  pdf.GlobalWorkerOptions.rendererSrc = asset('build/pdf.renderer.min.mjs');
  const task = pdf.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    cMapUrl: asset('cmaps/'), cMapPacked: true,
    standardFontDataUrl: asset('standard_fonts/'),
    iccUrl: asset('iccs/'), wasmUrl: asset('wasm/'),
    useWasm: false, useWorkerFetch: true, enableXfa: false,
    maxImageSize: MAX_PIXELS, canvasMaxAreaInBytes: 64 * MiB
  });
  let doc, disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    return task.destroy().catch(() => {});
  }
  try {
    doc = await task.promise;
  } catch (e) {
    await dispose();
    throw new Error(e.name === 'PasswordException' ? '请先导出无密码的 PDF，再重新选择。' : 'PDF 无法打开，请检查文件或先导出图片。');
  }
  return {
    count: doc.numPages,
    async render(n = 1) {
      requirePage(n, doc.numPages, disposed);
      let page;
      try {
        page = await doc.getPage(n);
        const { width, height } = page.getViewport({ scale: 1 });
        const [w, h] = sizeFor(width, height, true);
        const viewport = page.getViewport({ scale: Math.min(w/width, h/height) });
        const out = canvas(w, h);
        await page.render({
          canvas: out, viewport, background: '#fff', annotationMode: pdf.AnnotationMode.DISABLE
        }).promise;
        requirePage(n, doc.numPages, disposed);
        return out;
      } catch {
        throw new Error(disposed ? 'PDF 已关闭。' : '该页无法渲染，请更换页码或导入图片。');
      } finally {
        page?.cleanup();
      }
    },
    dispose
  };
}

export async function openSource(file) {
  if (!(file instanceof Blob) || !file.size) throw new Error('请选择非空的图片或 PDF。');
  if (file.size > MAX_FILE) throw new Error('单个文件请控制在 50 MB 以内。');
  const mime = await format(file);
  if (mime === 'application/pdf') return openPDF(file);
  return still(mime === 'image/svg+xml' ? await staticSVG(file) : file.slice(0, file.size, mime));
}

// Only the explicit "save draft" action writes user material. Sessions in different
// tabs coordinate through a single IndexedDB transaction, including expiry checks.
const DB = 'chao-hui:studio:' + new URL('.', import.meta.url).pathname;
const LEGACY = 'current', TTL = 24 * 3600 * 1000, MAX_DRAFTS = 3;
let expiryTimer;
function watchExpiry(deadline) {
  clearTimeout(expiryTimer);
  if (deadline) expiryTimer = setTimeout(() => {
    listDrafts().then(() => window.dispatchEvent(new Event('tide:draft-expiry'))).catch(() => {});
  }, Math.max(0, deadline - Date.now()) + 50);
}

function sizeOf(value, seen = new Set()) {
  if (typeof value === 'string') return 2 * value.length;
  if (!value || typeof value !== 'object') return 8;
  if (seen.has(value)) return 0;
  seen.add(value);
  if (value instanceof Blob) return value.size;
  if (value instanceof ArrayBuffer) return value.byteLength;
  if (ArrayBuffer.isView(value)) return sizeOf(value.buffer, seen);
  let total = 0;
  for (const k of Object.keys(value)) {
    total += k.length * 2 + sizeOf(value[k], seen);
    if (total > MAX_FILE) break;
  }
  return total;
}

// Compound keys let the history strip read just the three small labels, without
// deserializing saved masks or copying media. No separate thumbnails are stored.
function labelFor(data, expires, order, id) {
  const item = data.materials?.[data.index];
  return [expires, order, id, item?.file?.name || '我的作品', item?.style || '',
    data.controls?.size || '', item?.pages > 1 ? item.page || 1 : 0, data.materials?.length || 1];
}

async function updateDraft(op, id, data) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('draft');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('draft', 'readwrite');
      const store = tx.objectStore('draft');
      let result = null, deadline;
      tx.oncomplete = () => { watchExpiry(deadline); resolve(result); };
      tx.onabort = () => reject(tx.error);
      if (op === 'clear' && id == null) { store.clear(); return; }
      const keys = store.getAllKeys();
      keys.onsuccess = () => {
        if (!keys.result.includes(LEGACY)) { finish(); return; }
        // A previous release used a single "current" key. Keep its original TTL.
        const old = store.get(LEGACY);
        old.onsuccess = () => finish(old.result);
      };
      function finish(old) {
        const now = Date.now();
        const rows = keys.result.filter(Array.isArray).reverse();
        if (old?.value) {
          rows.push(labelFor(old.value, old.expires, 0, LEGACY));
          rows.sort((a, b) => b[0] - a[0]);
        }
        if (op === 'save') {
          const token = crypto.getRandomValues(new Uint32Array(4)).join('-');
          const key = labelFor(data, now + TTL, (rows[0]?.[1] || 0) + 1, token);
          store.add(data, key);
          rows.unshift(key);
        }
        const keep = [];
        for (const key of rows) {
          const [expires,, token] = key;
          if (!(expires > now && expires <= now + TTL) || keep.length >= MAX_DRAFTS ||
              (op === 'clear' && id === token)) {
            store.delete(token === LEGACY ? LEGACY : key);
          } else keep.push(key);
        }
        deadline = keep.at(-1)?.[0];
        if (op === 'list') {
          result = keep.map(([expires,, id, name, style, size, page, count]) =>
            ({ id, expires, name, style, size, page, count }));
        } else if (op === 'load') {
          const key = id == null ? keep[0] : keep.find(k => k[2] === id);
          if (!key) return;
          if (key[2] === LEGACY) { result = old.value; return; }
          const req = store.get(key);
          req.onsuccess = () => { result = req.result; };
        }
      }
    });
  } finally {
    db.close();
  }
}

export async function storeDraft(obj) {
  if (sizeOf(obj) > MAX_FILE) throw new Error('临时草稿上限为 50 MB，请减少素材再保存。');
  try {
    await updateDraft('save', null, obj);
  } catch (e) {
    throw new Error(e?.name === 'QuotaExceededError' ? '浏览器可用空间不足，未保存草稿。' : '无法保存草稿，请检查浏览器存储权限。');
  }
}

export function listDrafts() {
  return updateDraft('list');
}

export async function loadDraft(id) {
  try {
    return await updateDraft('load', id);
  } catch {
    throw new Error('浏览器无法访问临时草稿，仍可直接制作和下载。');
  }
}

export async function clearDraft(id) {
  try {
    await updateDraft('clear', id);
  } catch {
    throw new Error('无法清除草稿，请检查浏览器存储权限。');
  }
}
