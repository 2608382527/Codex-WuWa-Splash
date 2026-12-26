// All positions use media seconds. The mixer, captions and timeline share a single plan.
const DEFAULT_GAP = .30;
const MIN_GAP = .16;
const LAST_CUE_END = 21.08; // .91 s of closing frames inside the 22 s encoder limit
const limit = (x, min, max) => Math.min(max, Math.max(min, x));
const centisecond = x => Math.round(x * 100) / 100;
const format = x => x.toFixed(2);
const same = (a,b) => a.length === b.length && a.every((at,i) => Math.abs(at-b[i]) < .00001);

export function planDialogue(entries, penEnd, times = null) {
  const starts = [], bounds = [], clips = [];
  let earliest = penEnd;
  for (const [i, entry] of entries.entries()) {
    const seconds = entry.seconds;
    const next = entries[i+1];
    const latest = LAST_CUE_END - seconds - (next ? MIN_GAP + next.seconds : 0);
    const auto = i ? starts[i-1] + clips[i-1].seconds + DEFAULT_GAP : penEnd;
    const start = limit(Number.isFinite(times?.[i]) ? times[i] : auto, earliest, latest);
    starts.push(start);
    bounds.push({min: earliest, max: latest, auto});
    clips.push({...entry, index: entry.index ?? i, start});
    earliest = start + seconds + MIN_GAP;
  }
  const last = clips.at(-1);
  const end = Math.max(8.04, last ? last.start + last.seconds + .91 : 0);
  return {clips, penEnd, starts, end, bounds, manual: !!times};
}

// Cache the waveform by buffer identity. Position edits never rescan the recording.
const shapes = new WeakMap();
function waveform(buffer) {
  if (shapes.has(buffer)) return shapes.get(buffer);
  const peaks = new Float32Array(112);
  for (let ch=0; ch<Math.min(buffer.numberOfChannels,2); ch++) {
    const samples = buffer.getChannelData(ch);
    const step = samples.length / peaks.length;
    for (let j=0; j<peaks.length; j++) {
      let peak = peaks[j];
      const stop = Math.floor((j+1)*step);
      for (let k=Math.floor(j*step); k<stop; k++) peak=Math.max(peak,Math.abs(samples[k]));
      peaks[j] = peak;
    }
  }
  const scale = 12 / Math.max(.015, ...peaks);
  let path = '';
  peaks.forEach((v,i) => {
    const h = Math.max(.6, Math.round(v*scale*10)/10);
    path += 'M'+(2*i+1)+' '+(14-h).toFixed(1)+'v'+(2*h).toFixed(1);
  });
  shapes.set(buffer, path);
  return path;
}

const symbol = id => '<svg aria-hidden="true" class="icon"><use href="#i-'+id+'"/></svg>';
const label = index => index ? '第二句' : '第一句';
const visibleStart = a => a.start + Math.min(.12, a.seconds / 2);

export function mountTimeline(root, {onSeek, onChange, onAdd, onListen}) {
  root.classList.add('dub');
  root.innerHTML = `
    <div class="dub-head">
      <h2>对白时间轴</h2>
      <span class="dub-hint">拖动调整起点，字幕同步移动</span>
      <button type="button" class="dub-reset" hidden>${symbol('reset')}还原</button>
      <button type="button" class="dub-add">选择对白</button>
    </div>
    <div class="dub-empty">选一句台词或导入录音，收笔后自动接入。</div>
    <div class="dub-main" hidden>
      <div class="dub-track">
        <div class="dub-ruler" aria-hidden="true"><span>0s</span><span></span></div>
        <button type="button" class="dub-nib" title="定位到收笔画面">收笔</button>
        <div class="dub-lane"></div>
        <i class="dub-headline" aria-hidden="true"></i>
      </div>
      <div class="dub-lines"></div>
      <span class="dub-alert" role="status" aria-live="polite"></span>
    </div>`;
  const el = cls => root.querySelector('.dub-'+cls);
  const track = el('track'), lane = el('lane'), marker = el('headline'), nib = el('nib');
  const head = el('hint'), reset = el('reset'), add = el('add'), alert = el('alert');
  const hint = head.textContent;
  let plan, drag, cursor = 0, active = -1;
  const percent = seconds => limit(seconds / plan.end * 100, 0, 100) + '%';
  add.onclick = () => onAdd();
  nib.onclick = () => onSeek(plan.penEnd);
  reset.onclick = () => onChange(null, plan.penEnd+.12);
  track.onclick = e => {
    if (e.target.closest('button, [role="slider"]')) return;
    const rect = track.getBoundingClientRect();
    onSeek(limit((e.clientX-rect.left)/rect.width,0,1) * plan.end);
  };

  // Keep the same controls mounted while rebuilding a film so keyboard focus survives.
  const controls = [0,1].map(i => {
    const clip = document.createElement('div');
    clip.className = 'dub-clip';
    clip.setAttribute('role','slider');
    clip.setAttribute('aria-orientation','horizontal');
    clip.tabIndex = 0;
    clip.innerHTML = `<span></span><svg aria-hidden="true" viewBox="0 0 224 28" preserveAspectRatio="none"><path/></svg><i></i>`;
    lane.append(clip);
    const row = document.createElement('div');
    row.className = 'dub-row';
    row.innerHTML = `
      <button type="button" class="dub-listen">${symbol('play')}</button>
      <button type="button" class="dub-caption"><b></b><span></span><em>仅字幕</em></button>
      <div class="dub-step">
        <button type="button" class="dub-earlier">−</button>
        <button type="button" class="dub-at"></button>
        <button type="button" class="dub-later">+</button>
      </div>`;
    el('lines').append(row);
    const find = key => row.querySelector('.dub-'+key);
    const listen = find('listen'), earlier = find('earlier'), later = find('later'), at = find('at'), caption = find('caption');
    listen.onclick = () => {
      const a = plan.clips[i];
      if (a.buffer) onListen(a.index, a.start, a.seconds);
    };
    at.onclick = caption.onclick = () => onSeek(visibleStart(plan.clips[i]));
    earlier.onclick = () => nudge(i,-.05);
    later.onclick = () => nudge(i,.05);
    clip.onpointerdown = e => begin(e, i, clip);
    clip.onpointermove = move;
    clip.onpointerup = release;
    clip.onpointercancel = clip.onlostpointercapture = cancel;
    clip.onkeydown = e => {
      if (e.key === 'Escape' && drag) { cancel(e); return; }
      if (drag) return;
      const step = e.shiftKey ? .25 : .05;
      if (['ArrowRight','ArrowUp'].includes(e.key)) nudge(i,step);
      else if (['ArrowLeft','ArrowDown'].includes(e.key)) nudge(i,-step);
      else if (e.key === 'Home') commit(i,plan.bounds[i].min);
      else if (e.key === 'End') commit(i,Math.min(plan.bounds[i].max,plan.end-plan.clips[i].seconds));
      else if (e.key === 'Enter' || e.key === ' ') onSeek(visibleStart(plan.clips[i]));
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    return {clip, row, listen, earlier, later, at, caption};
  });

  function shifted(i, to) {
    const positions = [...plan.starts];
    positions[i] = to;
    return planDialogue(plan.clips, plan.penEnd, positions);
  }
  function nudge(i, by) {
    commit(i,centisecond(plan.starts[i]+by));
  }
  function commit(i, to) {
    const next = shifted(i,to);
    if (same(next.starts,plan.starts)) {
      place(plan);
      onSeek(visibleStart(plan.clips[i]));
      return;
    }
    const pushed = i === 0 && next.starts[1] > plan.starts[1];
    const moved = next.clips[i];
    onChange(next.starts,visibleStart(moved));
    alert.textContent = label(moved.index)+'从 '+format(moved.start)+' 秒开始'+(pushed?'，第二句已顺延':'');
  }
  function begin(e, i, clip) {
    if (drag || e.isPrimary===false || e.button !== 0) return;
    const width = lane.getBoundingClientRect().width;
    if (!width) return;
    clip.setPointerCapture?.(e.pointerId);
    clip.focus({preventScroll:true});
    drag = {id:e.pointerId, i, clip, x:e.clientX, width, moving:false, to:plan.starts[i]};
    clip.dataset.moving='true';
  }
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const {i,x,width} = drag;
    const travel = e.clientX-x;
    if (!drag.moving && Math.abs(travel)<3) return;
    drag.moving = true;
    const {min,max,auto} = plan.bounds[i], start = plan.starts[i];
    const duration = plan.clips.slice(i).reduce((sum,a,j)=>sum+a.seconds+(j?MIN_GAP:0),0);
    const ceiling = Math.min(max,plan.end-duration);
    let to = limit(centisecond(start+travel/width*plan.end), min, ceiling);
    const snap = !e.altKey && Math.abs(to-auto)<Math.min(.10,6/width*plan.end) && Math.abs(to-min)>.001;
    if (snap) to = limit(auto,min,ceiling);
    drag.to = to;
    const next = shifted(i,to);
    place(next);
    head.textContent = label(plan.clips[i].index)+' · '+format(to)+' 秒'
      +(i===0 && to===min ? ' · 对齐收笔' : i===0 && next.starts[1]>plan.starts[1] ? ' · 第二句顺延' : snap ? ' · 自动对齐' : '');
  }
  function endDrag() {
    const d = drag;
    drag = null;
    d.clip.removeAttribute('data-moving');
    if (d.clip.hasPointerCapture?.(d.id)) d.clip.releasePointerCapture(d.id);
    head.textContent = hint;
    return d;
  }
  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const {i,to} = endDrag();
    commit(i,to);
  }
  function cancel(e) {
    if (!drag || (e?.pointerId!=null && e.pointerId!==drag.id)) return;
    endDrag();
    place(plan);
  }
  function place(next) {
    next.clips.forEach((a,i) => {
      const {clip,at} = controls[i];
      clip.style.left = percent(a.start);
      at.textContent = format(a.start)+'s';
      at.setAttribute('aria-label','定位到'+label(a.index)+'，'+format(a.start)+' 秒');
      clip.setAttribute('aria-valuenow',a.start);
      clip.setAttribute('aria-valuetext',format(a.start)+' 秒');
    });
  }
  function clock(seconds) {
    cursor = seconds;
    if (!plan?.clips.length) return;
    marker.style.left = percent(seconds);
    const which = plan.clips.findIndex(a=>seconds>=a.start && seconds<a.start+a.seconds);
    if (which === active) return;
    active = which;
    controls.forEach(({clip,row},i) => {
      clip.classList.toggle('is-current',which===i);
      row.classList.toggle('is-current',which===i);
    });
  }
  function update(next) {
    cancel();
    plan = next;
    const count = plan.clips.length;
    el('empty').hidden = !!count;
    el('main').hidden = !count;
    head.hidden = !count;
    reset.hidden = !count;
    reset.disabled = !plan.manual;
    add.textContent = count===2 ? '编辑对白' : '添加对白';
    if (!count) return;
    nib.style.left = percent(plan.penEnd);
    nib.setAttribute('aria-label','定位到收笔画面，'+format(plan.penEnd)+' 秒');
    const ruler = el('ruler'), step = plan.end>14 ? 2 : 1;
    ruler.lastElementChild.textContent = format(plan.end)+'s';
    ruler.querySelectorAll('i').forEach(tick=>tick.remove());
    for (let t=2*step; t<plan.end*.87; t+=2*step) {
      if (Math.abs(t-plan.penEnd) < plan.end*.09) continue;
      const tick = document.createElement('i');
      tick.textContent=t+'s';
      tick.style.left=percent(t);
      ruler.insertBefore(tick,ruler.lastElementChild);
    }
    track.style.setProperty('--dub-step',percent(step));
    controls.forEach(({clip,row,listen,earlier,later,caption},i) => {
      const a = plan.clips[i];
      clip.hidden = row.hidden = !a;
      if (!a) return;
      const ordinal = label(a.index), title = a.text || '未填写字幕';
      const tone = a.index ? 'iris' : 'jade';
      clip.dataset.tone = row.dataset.tone = tone;
      clip.style.width = percent(a.seconds);
      clip.querySelector('span').textContent = String(a.index+1);
      clip.querySelector('path').setAttribute('d',a.buffer?waveform(a.buffer):'');
      clip.classList.toggle('dub-silent',!a.buffer);
      clip.title = ordinal+' · '+title+' · 拖动或按方向键微调';
      clip.setAttribute('aria-label',ordinal+'起点，'+title);
      const {min,max} = plan.bounds[i];
      clip.setAttribute('aria-valuemin',min);
      clip.setAttribute('aria-valuemax',max);
      caption.querySelector('b').textContent = '0'+(a.index+1);
      caption.querySelector('span').textContent = title;
      caption.querySelector('em').hidden = !!a.buffer;
      caption.title = '查看'+ordinal+' · '+title;
      listen.disabled = !a.buffer;
      earlier.disabled = a.start<=min+.00001;
      later.disabled = a.start>=max-.00001;
      for (const [btn,title] of [[listen,a.buffer?'试听'+ordinal:ordinal+'未添加录音'],[earlier,ordinal+'提前 0.05 秒'],[later,ordinal+'推迟 0.05 秒']]) {
        btn.title = title;
        btn.setAttribute('aria-label',title);
      }
    });
    place(plan);
    clock(cursor);
  }
  return {update,clock};
}
