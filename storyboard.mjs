import {mountAnime} from './anime-palette.mjs?v=anime1';

const titles = {
  build:    ['落笔','骨架','轮廓','细节','着色','成形','主体','远景','全景','停留','余韵','片尾'],
  ink:      ['起笔','描线','显色','拉远','入画','收笔','转景','铺开','全景','停留','余韵','片尾'],
  travel:   ['近景','启程','移镜','穿行','靠近','定焦','拉远','展景','全景','停留','余韵','片尾'],
  split:    ['特写','分屏','双窗','并行','对望','靠拢','合流','展景','全景','停留','余韵','片尾'],
  aperture: ['微光','开孔','聚焦','光圈','扩散','开幕','透光','铺开','全景','停留','余韵','片尾'],
  manga:    ['开格','特写','切格','双格','并读','三格','叠印','破框','整页','停留','余韵','片尾'],
  portrait: ['取景','对焦','快照','曝光','显影','落幅','靠近','入画','全景','停留','余韵','片尾'],
  trainride:['启程','车窗','掠过','远眺','同行','追影','开阔','远景','抵达','停留','余韵','片尾'],
  depth:    ['入景','前景','近移','聚焦','错层','远移','环视','纵深','全景','停留','余韵','片尾'],
  bloom:    ['初蕾','舒瓣','盛放','花影','飞散','流转','穿花','花海','全景','停留','余韵','片尾'],
  fan:      ['扇骨','提扇','开扇','折光','展扇','合幅','透景','入画','全景','停留','余韵','片尾'],
  gate:     ['门缝','透光','开门','窗格','展景','移门','入室','开阔','全景','停留','余韵','片尾'],
  glitch:   ['信号','脉冲','扫描','错色','切片','重组','回稳','定像','全景','停留','余韵','片尾'],
  slats:    ['起刃','斜线','切入','分幅','展露','交叠','合幅','展开','全景','停留','余韵','片尾'],
  starlight:['微星','亮点','连线','星轨','星图','闪耀','汇聚','展景','全景','停留','余韵','片尾'],
  filmstrip:['引片','曝光','过片','分帧','连帧','选帧','放大','出框','全景','停留','余韵','片尾'],
  page:     ['扉页','页角','翻动','纸面','展开','过页','铺平','入画','全景','停留','余韵','片尾'],
  lake:     ['水面','初波','浮影','涟漪','映照','水纹','倒影','展景','全景','停留','余韵','片尾'],
  cue:      ['定场','近景','聚焦','跟随','凝视','移镜','应答','转向','同框','停留','余韵','片尾']
};

// Keep the visual cuts independent of the dialogue track: moving a voice
// must never move a per-shot effect to a different part of the animation.
export function shotsFor(end, speak, starts = [], story = 'ink') {
  const names = Object.hasOwn(titles,story) ? titles[story] : titles.ink;
  const first = [0, .25, .37, .51, .67, .84, 1].map(f => speak * f);
  const reveal = Math.min(speak * .47, (end - speak) * .46);
  const close = end - Math.min(.66, (end - speak) * .16);
  const wide = speak + reveal;
  const cuts = [...first, speak + reveal * .46, wide,
    wide + (close - wide) / 3, wide + (close - wide) * 2 / 3, close, end];
  return cuts.slice(0, -1).map((start, i) => {
    const stop = cuts[i + 1];
    const title = names[i];
    const frame = start + (stop - start) * (i === 0 ? .88 : i === 11 ? .69 : .55);
    return {start, stop, frame, title};
  });
}

export function reviewRanges(shots, selected) {
  const ranges = [];
  shots.forEach(({start, stop}, i) => {
    if (!selected.has(i)) return;
    const last = ranges[ranges.length - 1];
    if (last && last[1] === start) last[1] = stop;
    else ranges.push([start, stop]);
  });
  return ranges;
}

// Draw one full-quality frame at a time. The output contains the film and
// shot information only, never browser controls, filenames or private paths.
async function contactSheet(shots, indices, ratio, render, current) {
  const cols = Math.min(indices.length, indices.length === 4 ? 2 : indices.length > 9 ? 4 : 3);
  const rows = Math.ceil(indices.length / cols);
  const w = [0, 1152, 832, 608, 464][cols], h = Math.round(w / ratio);
  const gap = 20, margin = 36, top = 105, step = h + 69;
  const sheet = document.createElement('canvas'), cell = document.createElement('canvas');
  sheet.width = cols * (w + gap) - gap + margin * 2;
  sheet.height = rows * step + top + 8;
  cell.width = w;cell.height = h;
  cell.getContext('2d').imageSmoothingQuality = 'high';
  const ctx = sheet.getContext('2d', {alpha:false});
  ctx.fillStyle = '#f4f8f7';ctx.fillRect(0,0,sheet.width,sheet.height);
  ctx.font = '600 32px "Segoe UI","Microsoft YaHei",sans-serif';
  ctx.fillStyle = '#0c504b';ctx.fillText('潮绘  /  分镜预览',margin,65);
  ctx.font = '22px "Segoe UI","Microsoft YaHei",sans-serif';
  ctx.fillStyle = '#47635e';ctx.textAlign = 'right';
  ctx.fillText(indices.length + ' 镜    ·    全片 ' + shots.at(-1).stop.toFixed(2) + ' 秒',sheet.width - margin,64);
  try {
    for (const [n,i] of indices.entries()) {
      if (!current()) return;
      const shot = shots[i];
      const x = margin + (n % cols)*(w+gap), y = top + Math.floor(n/cols)*step;
      render(shot.frame, cell);
      ctx.drawImage(cell, x, y);
      ctx.textAlign = 'left';ctx.fillStyle = '#143b39';
      const caption=String(i+1).padStart(2,'0')+'   '+shot.title;
      const maxChars=Math.floor((w-112)/22);
      ctx.fillText(caption.length>maxChars?caption.slice(0,maxChars-1)+'…':caption, x, y+h+35, w-108);
      ctx.textAlign = 'right';ctx.fillStyle = '#486661';
      ctx.fillText(shot.frame.toFixed(2)+' s', x+w, y+h+35);
      await new Promise(resolve=>setTimeout(resolve,0));
    }
    const data = await new Promise(resolve=>sheet.toBlob(resolve,'image/png'));
    if (!current()) return;
    if (!data) throw new Error('分镜图生成失败');
    const a = document.createElement('a');
    a.download = '潮绘-分镜图-'+indices.map(i=>i+1).join('-')+'.png';
    a.href = URL.createObjectURL(data);
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  } finally {
    sheet.width = cell.width = 1;
  }
}

const lockIcon = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 14v3"/></svg>';

export function mountBoard(root, {seek, play, stop, busy = () => false, onLayers, onLock, onSelection, onEffect}) {
  root.classList.add('shot-board');
  root.innerHTML = `
    <header class="sb-head">
      <h2>分镜预览</h2>
      <span class="sb-info" role="status"></span>
      <div class="sb-actions">
        <button type="button" class="sb-all">全选</button>
        <button type="button" class="sb-none">清空</button>
        <button type="button" class="sb-watch">
          <svg class="icon" aria-hidden="true"><use href="#i-play"/></svg>
          <span>连播选段</span>
        </button>
      </div>
    </header>
    <div class="sb-grid" role="group" aria-label="分镜。点图定位，勾选多镜，按住 Shift 可以连选。"></div>
    <div class="sb-batch">
      <span class="sb-hint"></span>
      <div class="sb-batch-actions">
        <button type="button" class="sb-layer" title="给勾选且未锁定的分镜添加动效或图片"><svg class="icon" aria-hidden="true"><use href="#i-add"/></svg>加图层</button>
        <button type="button" class="sb-lock">${lockIcon}<span>锁定</span></button>
        <button type="button" class="sb-sheet" title="将所选分镜汇成一张 PNG 图片"><svg class="icon" aria-hidden="true"><use href="#i-download"/></svg><span>分镜图 PNG</span></button>
      </div>
    </div>
    <section class="sb-fx" aria-label="选段动效" hidden></section>
    <div class="sb-notice" role="status" hidden></div>`;
  const get = cls => root.querySelector('.sb-' + cls);
  const grid = get('grid'), watch = get('watch'), all = get('all'), none = get('none');
  const info = get('info'), icon = watch.querySelector('use'), label = watch.querySelector('span');
  const selected = new Set();
  const layer = get('layer'), lock = get('lock'), sheet = get('sheet'), hint = get('hint'), notice = get('notice');
  layer.hidden = !onLayers;lock.hidden = !onLock;
  let locks = new Set(), exporting = false, aspect = 16/9;
  let shots = [], anchor = -1, active = -1, reviewing = false, playing = false;
  let idle = 0, delay = 0, pending = [], render, visible = true;
  const palette = onEffect && mountAnime(get('fx'), {
    watch, busy,
    add(id) {
      if (playing || reviewing) stop();
      if (busy() || exporting) throw Error('请等画面更新后再添加动效。');
      return onEffect(id, selection().filter(i=>!locks.has(i)));
    }
  });

  function selection() {return Array.from(selected).sort((a,b)=>a-b)}
  function allLocked() {return selected.size > 0 && selection().every(i=>locks.has(i))}

  function updateActions() {
    all.disabled = selected.size === shots.length;
    none.disabled = !selected.size;
    watch.disabled = !selected.size;
    watch.setAttribute('aria-pressed', String(reviewing));
    icon.setAttribute('href', reviewing ? '#i-pause' : '#i-play');
    label.textContent = reviewing ? '停止连播' : '连播选段';
    const length = reviewRanges(shots, selected).reduce((sum, [a, b]) => sum + b - a, 0);
    info.textContent = selected.size ? '已选 ' + selected.size + ' 镜 · ' + length.toFixed(2) + ' 秒' : '点图定位，勾选多镜';
    const locked = selection().filter(i=>locks.has(i)).length;
    layer.disabled = !selected.size || allLocked();
    lock.disabled = !selected.size;
    lock.querySelector('span').textContent = allLocked() ? '解锁' : '锁定';
    lock.title = allLocked() ? '允许批量修改这些分镜的附加图层' : '锁定后，批量编辑会跳过这些分镜的附加图层';
    sheet.disabled = !selected.size || exporting;
    sheet.querySelector('span').textContent = exporting ? '生成中…' : '分镜图 PNG';
    hint.textContent = !selected.size ? '勾选后可批量编辑' : locked
      ? locked + ' 镜已锁定，批量加层时跳过'
      : '连播选段不裁剪成片';
    palette?.update({show:selected.size>0, canAdd:!allLocked()&&!exporting, reviewing});
    if (!selected.size && palette) hint.textContent = '勾选分镜，添加动漫动效或组合';
  }
  function stopReview() {
    if (!reviewing) return;
    reviewing = false;
    stop();
    updateActions();
  }
  function setSelection(indices) {
    const next = new Set(indices.filter(i=>Number.isInteger(i) && i>=0 && i<shots.length));
    if (selected.size === next.size && Array.from(next).every(i=>selected.has(i))) return;
    stopReview();
    notice.hidden = true;
    selected.clear();
    for (const n of next) selected.add(n);
    anchor = Array.from(next).at(-1) ?? -1;
    cards.forEach(({check}, n) => check.setAttribute('aria-pressed', String(selected.has(n))));
    updateActions();
    palette?.tip();
    onSelection?.(selection());
  }
  function mark(i, value, extend = false) {
    const first = extend && anchor >= 0 ? anchor : i;
    const next = new Set(selected);
    for (let n = Math.min(i, first); n <= Math.max(i, first); n++) {
      if (value) next.add(n);
      else next.delete(n);
    }
    setSelection([...next]);
    anchor = first;
  }
  const cards = Array.from({length: 12}, (_, i) => {
    const cell = document.createElement('div');
    cell.className = 'sb-shot';
    cell.innerHTML = `
      <button type="button" class="sb-frame">
        <canvas aria-hidden="true"></canvas>
        <span class="sb-badges" aria-hidden="true" hidden>
          ${lockIcon}
          <span class="sb-count"></span>
        </span>
        <span class="sb-time"></span>
      </button>
      <button type="button" class="sb-check" aria-pressed="false">
        <svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>
        <small aria-hidden="true">${String(i + 1).padStart(2, '0')}</small>
        <span></span>
      </button>`;
    const jump = cell.querySelector('.sb-frame'), check = cell.querySelector('.sb-check');
    const canvas = jump.querySelector('canvas');
    jump.onclick = e => {
      if (e.shiftKey || e.ctrlKey || e.metaKey) {
        mark(i, e.shiftKey || !selected.has(i), e.shiftKey);
        return;
      }
      stopReview();
      seek(shots[i].frame);
      anchor = i;
    };
    check.onclick = e => mark(i, e.shiftKey || !selected.has(i), e.shiftKey);
    grid.append(cell);
    return {cell, jump, canvas, check, title: check.querySelector('span'), time: jump.querySelector('.sb-time'),
      badges: jump.querySelector('.sb-badges'), count: jump.querySelector('.sb-count')};
  });
  all.onclick = () => setSelection(shots.map((_,i)=>i));
  none.onclick = () => setSelection([]);
  layer.onclick = () => {stopReview();onLayers?.(selection())};
  lock.onclick = () => {stopReview();onLock?.(selection(), !allLocked())};
  sheet.onclick = async () => {
    if (exporting || !selected.size) return;
    if (playing || reviewing) stop();
    if (busy()) {notice.textContent='请等画面更新后再导出分镜图。';notice.hidden=false;return}
    const source = shots;
    exporting = true;notice.hidden = true;pause();updateActions();
    try {
      await contactSheet(source, selection(), aspect, render, ()=>source===shots && !busy());
    } catch (error) {
      console.warn('分镜图未导出',error);
      notice.textContent='分镜图未生成，请减少所选镜头后重试。';notice.hidden=false;
    } finally {
      exporting = false;updateActions();schedule();
    }
  };
  grid.onkeydown = e => {
    if (!e.target.matches('button')) return;
    const i = cards.findIndex(({cell}) => cell.contains(e.target));
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault(); all.click();
    } else if (e.key === 'Escape') {
      none.click();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const next = i + (e.key === 'ArrowRight' ? 1 : -1);
      if (!cards[next]) return;
      e.preventDefault();
      if (e.shiftKey) {
        if (anchor < 0) anchor = i;
        mark(next, true, true);
      }
      const follow = cards[next][e.target === cards[i].jump ? 'jump' : 'check'];
      follow.focus();
      if (!e.shiftKey && follow === cards[next].jump) follow.click();
    }
  };
  watch.onclick = async () => {
    if (reviewing) {stopReview();return}
    const ranges = reviewRanges(shots, selected);
    if (!ranges.length) return;
    if (playing) stop();
    reviewing = true;
    updateActions();
    try { await play(ranges) }
    finally {
      if (!playing) {reviewing = false;updateActions()}
    }
  };

  // Give scrolling, playback and exports priority. Render only one thumbnail
  // per idle turn, never generating a second film or a second WebGL context.
  function pause() {
    palette?.pause();
    clearTimeout(delay);
    if (idle) window.cancelIdleCallback?.(idle);
    idle = delay = 0;
  }
  function schedule(wait = 16) {
    if (!visible || playing || exporting || idle || delay || !pending.length || !render) return;
    delay = setTimeout(() => {
      delay = 0;
      if (window.requestIdleCallback) idle = window.requestIdleCallback(paint, {timeout: 230});
      else paint();
    }, wait);
  }
  function paint() {
    idle = 0;
    if (playing || !visible || !pending.length || !render) return;
    if (document.hidden || busy()) {schedule(220);return}
    const i = pending.shift(), {canvas, cell} = cards[i];
    try {
      render(shots[i].frame, canvas);
      cell.dataset.frame = 'ready';
    } catch (err) {
      cell.dataset.frame = 'error';
      console.warn('分镜缩略图未生成', err);
    }
    schedule();
  }
  if (window.IntersectionObserver) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
      else pause();
    }, {rootMargin: '250px'});
    observer.observe(root);
  }
  function sync(time, running) {
    if (!shots.length) return;
    if (playing !== !!running) {
      playing = !!running;
      if (!playing && reviewing) {reviewing = false;updateActions()}
      if (playing) pause();
    }
    if (!playing) schedule();
    const i = shots.findIndex(s => time < s.stop);
    const next = i < 0 ? shots.length - 1 : i;
    if (next === active) return;
    if (active >= 0) cards[active].jump.removeAttribute('aria-current');
    active = next;
    cards[next].jump.setAttribute('aria-current', 'step');
  }
  function clear() {
    pause();
    root.hidden = true;
    shots = pending = [];
    render = null;
    playing = reviewing = false;
    active = anchor = -1;
    locks.clear();notice.hidden = true;
    setSelection([]);
    cards.forEach(({cell, jump, canvas}) => {
      delete cell.dataset.frame;
      jump.removeAttribute('aria-current');
      canvas.width = canvas.height = 1;
    });
  }
  function update({end, speak, starts, render: draw, ratio = 16/9, story = 'ink', locked = [], counts = [], shotNames = []}) {
    pause();
    shots = shotsFor(end, speak, starts, story);
    shots.forEach((shot,i)=>{
      if(typeof shotNames?.[i]==='string' && shotNames[i].trim())shot.title=shotNames[i].trim();
    });
    render = draw;
    aspect = ratio;
    locks = new Set(locked);
    notice.hidden = true;
    root.hidden = false;
    grid.style.setProperty('--sb-ratio', ratio);
    cards.forEach(({cell, canvas, jump, check, time, title, badges, count}, i) => {
      const shot = shots[i], at = shot.frame.toFixed(2);
      const seconds = shot.start.toFixed(2) + ' 至 ' + shot.stop.toFixed(2) + ' 秒';
      const locked = locks.has(i), total = counts[i] || 0;
      badges.hidden = !locked && !total;
      badges.querySelector('.icon').toggleAttribute('hidden', !locked);
      count.textContent = total ? total + ' 层' : '';
      count.hidden = !total;
      const name = '第 ' + (i + 1) + ' 镜 · ' + shot.title + (locked ? ' · 已锁定' : '') + (total ? ' · ' + total + ' 层' : '');
      jump.setAttribute('aria-label', name + '，定位到 ' + at + ' 秒');
      jump.title = name + ' · ' + seconds;
      check.setAttribute('aria-label', '选择' + name + '，' + seconds);
      check.title = '勾选或取消 · Shift 连选';
      time.textContent = at;
      title.textContent = shot.title;
      title.title = shot.title;
      if (canvas.width !== 288 || canvas.height !== Math.round(288 / ratio)) {
        canvas.width = 288;canvas.height = Math.round(288 / ratio);
      }
      cell.dataset.frame = 'pending';
    });
    pending = cards.map((_, n) => n).sort((a,b)=>Number(selected.has(b))-Number(selected.has(a)));
    updateActions();
    palette?.tip();
    sync(0, false);
  }
  clear();
  return {update, sync, clear, pause, selection, setSelection};
}
