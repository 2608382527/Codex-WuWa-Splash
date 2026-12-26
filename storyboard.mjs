// Shot boundaries are in film time. The selected ranges never mutate the render
// recipe, so an isolated review cannot accidentally trim the exported movie.
function shotsFor(end, speak, starts) {
  const pen = [0, .25, .37, .51, .67, .84].map(f => speak * f);
  const names = ['起笔', '描线', '显色', '拉远', '入画', '收笔'];
  const tail = [speak, end - .66, end];
  const cues = [];
  for (const [index, t] of (starts || []).entries()) {
    if (!Number.isFinite(t) || t < speak - .01 || t >= end - .66) continue;
    // Extremely short takes can be close to an adjacent boundary. Keep the
    // dialogue in its own shot where possible, without a one-frame cell.
    if (tail.every(x => Math.abs(x - t) > .17)) tail.push(t);
    cues.push({index, t});
  }
  for (const t of [speak + .83, speak + 1.77, speak + 2.53]) {
    if (tail.length >= 7) break;
    if (t < end - .66 && tail.every(x => Math.abs(x - t) > .44)) tail.push(t);
  }
  tail.sort((a, b) => a - b);
  while (tail.length < 7) {
    let at = 1;
    for (let i = 2; i < tail.length; i++) {
      if (tail[i] - tail[i - 1] > tail[at] - tail[at - 1]) at = i;
    }
    tail.splice(at, 0, (tail[at - 1] + tail[at]) / 2);
  }
  const cuts = [...pen, ...tail];
  return cuts.slice(0, -1).map((start, i) => {
    const stop = cuts[i + 1];
    const cue = cues.find(({t}) => t >= start && t < stop);
    const title = names[i] || (cue ? '对白' + (cue.index + 1) :
      ['转景', '铺开', '全景', '停留', '余韵', '片尾'][i - 6]);
    const frame = start + (stop - start) * (i === 0 ? .88 : i === 11 ? .69 : .55);
    return {start, stop, frame, title};
  });
}

function reviewRanges(shots, selected) {
  const ranges = [];
  shots.forEach(({start, stop}, i) => {
    if (!selected.has(i)) return;
    const last = ranges[ranges.length - 1];
    if (last && last[1] === start) last[1] = stop;
    else ranges.push([start, stop]);
  });
  return ranges;
}

export function mountBoard(root, {seek, play, stop, busy = () => false}) {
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
    <div class="sb-grid" role="group" aria-label="分镜。点图定位，勾选连播，按住 Shift 可以连选。"></div>`;
  const get = cls => root.querySelector('.sb-' + cls);
  const grid = get('grid'), watch = get('watch'), all = get('all'), none = get('none');
  const info = get('info'), icon = watch.querySelector('use'), label = watch.querySelector('span');
  const selected = new Set();
  let shots = [], anchor = -1, active = -1, reviewing = false, playing = false;
  let idle = 0, delay = 0, pending = [], render, visible = true;

  function updateActions() {
    all.disabled = selected.size === shots.length;
    none.disabled = !selected.size;
    watch.disabled = !selected.size;
    watch.setAttribute('aria-pressed', String(reviewing));
    icon.setAttribute('href', reviewing ? '#i-pause' : '#i-play');
    label.textContent = reviewing ? '停止连播' : '连播选段';
    const length = reviewRanges(shots, selected).reduce((sum, [a, b]) => sum + b - a, 0);
    info.textContent = selected.size
      ? '已选 ' + selected.size + ' 镜 · ' + length.toFixed(2) + ' 秒 · 仅预览'
      : '点图定位，勾选连播';
  }
  function stopReview() {
    if (!reviewing) return;
    reviewing = false;
    stop();
    updateActions();
  }
  function mark(i, value, extend = false) {
    stopReview();
    if (i < 0) {
      anchor = -1;
      selected.clear();
      if (value) shots.forEach((_, n) => selected.add(n));
    } else {
      if (!extend || anchor === -1) anchor = i;
      for (let n = Math.min(i, anchor); n <= Math.max(i, anchor); n++) {
        if (value) selected.add(n);
        else selected.delete(n);
      }
    }
    cards.forEach(({check}, n) => check.setAttribute('aria-pressed', String(selected.has(n))));
    updateActions();
  }
  const cards = Array.from({length: 12}, (_, i) => {
    const cell = document.createElement('div');
    cell.className = 'sb-shot';
    cell.innerHTML = `
      <button type="button" class="sb-frame">
        <canvas aria-hidden="true"></canvas>
        <span class="sb-time"></span>
      </button>
      <button type="button" class="sb-check" aria-pressed="false">
        <svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>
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
    return {cell, jump, canvas, check, title: check.querySelector('span'), time: jump.querySelector('span')};
  });
  all.onclick = () => mark(-1, true);
  none.onclick = () => mark(-1, false);
  grid.onkeydown = e => {
    if (!e.target.matches('button')) return;
    const i = cards.findIndex(({cell}) => cell.contains(e.target));
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault(); mark(-1, true);
    } else if (e.key === 'Escape') {
      mark(-1, false);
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
    clearTimeout(delay);
    if (idle) window.cancelIdleCallback?.(idle);
    idle = delay = 0;
  }
  function schedule(wait = 16) {
    if (!visible || playing || idle || delay || !pending.length || !render) return;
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
    active = -1;
    mark(-1, false);
    cards.forEach(({cell, jump, canvas}) => {
      delete cell.dataset.frame;
      jump.removeAttribute('aria-current');
      canvas.width = canvas.height = 1;
    });
  }
  function update({end, speak, starts, render: draw, ratio = 16/9}) {
    pause();
    shots = shotsFor(end, speak, starts);
    render = draw;
    root.hidden = false;
    grid.style.setProperty('--sb-ratio', ratio);
    cards.forEach(({cell, canvas, jump, check, time, title}, i) => {
      const shot = shots[i], at = shot.frame.toFixed(2);
      const seconds = shot.start.toFixed(2) + ' 至 ' + shot.stop.toFixed(2) + ' 秒';
      const name = '第 ' + (i + 1) + ' 镜 · ' + shot.title;
      jump.setAttribute('aria-label', name + '，定位到 ' + at + ' 秒');
      jump.title = name + ' · ' + seconds;
      check.setAttribute('aria-label', '选择' + name + '，' + seconds);
      check.title = '加入或移出连播 · Shift 连选';
      time.textContent = at;
      title.textContent = shot.title;
      if (canvas.width !== 288 || canvas.height !== Math.round(288 / ratio)) {
        canvas.width = 288;canvas.height = Math.round(288 / ratio);
      }
      cell.dataset.frame = 'pending';
    });
    pending = cards.map((_, n) => n);
    updateActions();
    sync(0, false);
  }
  clear();
  return {update, sync, clear, pause};
}
