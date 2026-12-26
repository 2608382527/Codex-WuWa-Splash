import {analyzeRhythm} from './rhythm.mjs?v=1';

// All positions use media seconds. The mixer, captions and timeline share one plan.
const DEFAULT_GAP = .30;
const MIN_GAP = .16;
const LAST_CUE_END = 44.08; // reserve closing frames inside the 45 s MP4 limit
const limit = (x, min, max) => Math.min(max, Math.max(min, x));
const centisecond = x => Math.round(x * 100) / 100;
const format = x => x.toFixed(2);
const numeric = (v,fallback,min,max) => Number.isFinite(v) ? limit(v,min,max) : fallback;

function intersection(pair,key) {
  if (pair.length<2) return 0;
  // Measure the union of all overlaps, even if not all eight lines coincide.
  const edges=pair.flatMap(c=>[[c[key],1],[c[key]+c.seconds,-1]]).sort((a,b)=>a[0]-b[0]);
  let at=0,live=0,total=0;
  for(const [next,delta] of edges){if(live>1)total+=next-at;live+=delta;at=next}
  return total>1e-6?total:0;
}

export function planDialogue(entries, penEnd, times = null, preview = false) {
  const bounds = [], clips = [];
  const avoid = times?.avoid === true, beat = times?.beat !== false;
  // Leave room for the pen and every line, including subtitle-only cues.
  const needed = entries.reduce((sum,a,i)=>sum+a.seconds+(i ? DEFAULT_GAP : 0),0);
  let auto = Math.max(0,Math.min(penEnd,LAST_CUE_END-needed));
  let manual = false;
  for (const [i, entry] of entries.entries()) {
    const index = entry.index ?? i;
    // Older drafts only have a compact array of start times.
    const saved = Array.isArray(times) ? {start:times[i]} :
      (Array.isArray(times?.clips) && times.clips.find(c=>c?.index===index)) || {};
    const max = Math.max(0,LAST_CUE_END-entry.seconds);
    const start = numeric(saved.start, limit(auto,0,max), 0,max);
    manual ||= Number.isFinite(saved.start);
    bounds.push({min:0,max,auto});
    const gain = numeric(saved.gain,1,0,2);
    const fadeIn = numeric(saved.fadeIn,0,0,entry.seconds);
    const fadeOut = numeric(saved.fadeOut,0,0,entry.seconds-fadeIn);
    const offset = numeric(saved.offset,0,-max,max);
    clips.push({...entry,index,start,gain,fadeIn,fadeOut,offset});
    auto = Math.max(auto,start)+entry.seconds+DEFAULT_GAP;
  }
  // Keep each voice bound to its original slot, even when line two plays first.
  if (avoid && clips.length>1) {
    const ordered=[...clips].sort((a,b)=>a.start-b.start||a.index-b.index);
    let edge=0;
    for(const c of ordered){c.start=Math.max(edge,c.start);edge=c.start+c.seconds+MIN_GAP}
    edge=LAST_CUE_END;
    for(const c of ordered.reverse()){c.start=Math.max(0,Math.min(edge-c.seconds,c.start));edge=c.start-MIN_GAP}
  }
  for (const a of clips) {
    a.captionStart = a.text ? limit(a.start+a.offset,0,LAST_CUE_END-a.seconds) : a.start;
    a.offset = a.captionStart-a.start;
  }
  const starts = clips.map(a=>a.start);
  const end = Math.max(8.04,penEnd+2.25,...clips.map(a=>Math.max(a.start,a.captionStart)+a.seconds+.91));
  const overlap = intersection(clips.filter(a=>a.buffer&&a.gain>0),'start');
  const captionOverlap = intersection(clips.filter(a=>a.text),'captionStart');
  const clipOverlap = intersection(clips,'start');
  const settings = {v:2,avoid,beat,clips:clips.map(({index,start,gain,fadeIn,fadeOut,offset})=>
    ({index,start:manual ? start : null,gain,fadeIn,fadeOut,offset}))};
  const rhythm = preview ? undefined : analyzeRhythm(clips,beat);
  return {clips,penEnd,starts,end,bounds,manual,settings,overlap,captionOverlap,clipOverlap,rhythm};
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
const label = index => '第'+'一二三四五六七八'[index]+'句';
const visibleStart = a => a.start + Math.min(.12, a.seconds / 2);

export function mountTimeline(root, {onSeek, onChange, onAdd, onListen}) {
  root.classList.add('dub');
  root.innerHTML = `
    <div class="dub-head">
      <h2>对白时间轴</h2>
      <span class="dub-hint">拖动波形或输入开始时间</span>
      <button type="button" class="dub-reset" title="恢复默认时间、音量与字幕设置" hidden>${symbol('reset')}还原</button>
      <button type="button" class="dub-add">选择对白</button>
    </div>
    <div class="dub-empty">选一句台词或导入录音，收笔后自动接入。</div>
    <div class="dub-main" hidden>
      <div class="dub-options">
        <div class="dub-mode" role="group" aria-label="对白排期">
          <button type="button" class="dub-auto" title="跟随收笔时间依次播放，保留精调参数">自动排期</button>
          <button type="button" class="dub-free" title="固定每句的开始时间，支持自由排序和重叠">自由定位</button>
        </div>
        <label title="片段相撞时，延后靠后的那一句"><input type="checkbox" class="dub-avoid">自动避让</label>
        <label title="分析录音里的强音和停顿，联动画面节奏"><input type="checkbox" class="dub-beat">声音联动</label>
      </div>
      <div class="dub-track">
        <div class="dub-ruler" aria-hidden="true"><span>0s</span><span></span></div>
        <button type="button" class="dub-nib" title="定位到收笔画面">收笔</button>
        <div class="dub-lane"></div>
        <div class="dub-timepoints" aria-hidden="true"></div>
        <i class="dub-headline" aria-hidden="true"></i>
      </div>
      <p class="dub-over" hidden></p>
      <div class="dub-lines"></div>
      <details class="dub-rhythm" hidden>
        <summary></summary>
        <div></div>
      </details>
      <span class="dub-alert" role="status" aria-live="polite"></span>
    </div>`;
  const el = cls => root.querySelector('.dub-'+cls);
  const track = el('track'), lane = el('lane'), marker = el('headline'), nib = el('nib');
  const head = el('hint'), reset = el('reset'), add = el('add'), alert = el('alert');
  const hint = head.textContent;
  const auto = el('auto'), free = el('free'), avoid = el('avoid'), beat = el('beat');
  const warning = el('over'), rhythm = el('rhythm'), timepoints=el('timepoints');
  let plan, drag, cursor = 0, active = -1;
  const percent = seconds => limit(seconds / plan.end * 100, 0, 100) + '%';
  add.onclick = () => onAdd();
  nib.onclick = () => onSeek(plan.penEnd);
  reset.onclick = () => onChange(null, plan.penEnd+.12);
  auto.onclick = () => {
    if (!plan.manual) return;
    const next = structuredClone(plan.settings);
    next.clips.forEach(a=>a.start=null);
    onChange(next, plan.penEnd+.12);
  };
  free.onclick = () => {
    if (!plan.manual) onChange(freeze(), cursor);
  };
  avoid.onchange = () => onChange({...plan.settings,avoid:avoid.checked},cursor);
  beat.onchange = () => onChange({...plan.settings,beat:beat.checked},cursor);
  track.onclick = e => {
    if (e.target.closest('button, [role="slider"]')) return;
    const rect = track.getBoundingClientRect();
    onSeek(limit((e.clientX-rect.left)/rect.width,0,1) * plan.end);
  };

  // Keep the same controls mounted while rebuilding a film so keyboard focus survives.
  const controls = [];
  function addRow(i) {
    const clip = document.createElement('div');
    clip.className = 'dub-clip';
    clip.setAttribute('role','slider');
    clip.setAttribute('aria-orientation','horizontal');
    clip.tabIndex = 0;
    clip.innerHTML = `<span></span><svg aria-hidden="true" viewBox="0 0 224 28" preserveAspectRatio="none"><path/></svg><i></i>`;
    lane.append(clip);
    const row = document.createElement('div');
    row.className = 'dub-line';
    row.innerHTML = `
      <div class="dub-row">
        <button type="button" class="dub-listen">${symbol('play')}</button>
        <button type="button" class="dub-caption"><b></b><span></span><em>仅字幕</em></button>
        <div class="dub-step">
          <button type="button" class="dub-earlier">−</button>
          <label><input class="dub-at" type="number" min="0" step="0.01" inputmode="decimal">s</label>
          <button type="button" class="dub-later">+</button>
        </div>
        <button type="button" class="dub-here">${symbol('clock')}<span>移到播放头</span></button>
        <button type="button" class="dub-toggle" aria-expanded="false">精调${symbol('chevron')}</button>
      </div>
      <div class="dub-detail" hidden>
        <label>音量 %<input class="dub-gain" type="number" min="0" max="200" step="1" inputmode="decimal"></label>
        <label>淡入秒数<input class="dub-in" type="number" min="0" step=".01" inputmode="decimal"></label>
        <label>淡出秒数<input class="dub-out" type="number" min="0" step=".01" inputmode="decimal"></label>
        <label>字幕偏移 / 秒<input class="dub-offset" type="number" step=".01"></label>
        <small>字幕负值提前，正值延后。音量 0 为静音。</small>
      </div>`;
    el('lines').append(row);
    const find = key => row.querySelector('.dub-'+key);
    const listen = find('listen'), earlier = find('earlier'), later = find('later'), at = find('at'), caption = find('caption');
    listen.onclick = () => {
      const a = plan.clips[i];
      if (a.buffer) onListen(a.index, a.start, a.seconds);
    };
    const here=find('here'), toggle=find('toggle'), detail=find('detail');
    const fields = {start:at,gain:find('gain'),fadeIn:find('in'),fadeOut:find('out'),offset:find('offset')};
    toggle.onclick = () => {
      detail.hidden = !detail.hidden;
      toggle.setAttribute('aria-expanded',String(!detail.hidden));
    };
    here.onclick = () => commit(i,centisecond(cursor));
    caption.onclick = () => {
      const a=plan.clips[i];
      onSeek(visibleStart({...a,start:a.captionStart}));
    };
    for (const [key,input] of Object.entries(fields)) {
      input.onchange = () => {
        let v=input.valueAsNumber;
        if (!Number.isFinite(v)) { input.value=input.dataset.saved;return; }
        if (key==='start') {commit(i,centisecond(v));return;}
        const next=structuredClone(plan.settings);
        const c=next.clips[i];
        c[key]=key==='gain' ? Math.round(v)/100 : centisecond(v);
        if (key==='fadeOut') c.fadeIn=limit(c.fadeIn,0,Math.max(0,plan.clips[i].seconds-c.fadeOut));
        const updated=planDialogue(plan.clips,plan.penEnd,next,true).clips[i];
        onChange(next,key==='offset' ? updated.captionStart+.1 : visibleStart(updated));
      };
      input.onkeydown = e => {
        if (e.key==='Enter') {e.preventDefault();input.blur();}
        if (e.key==='Escape') {input.value=input.dataset.saved;input.blur();}
      };
    }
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
      else if (e.key === 'End') commit(i,plan.bounds[i].max);
      else if (e.key === 'Enter' || e.key === ' ') onSeek(visibleStart(plan.clips[i]));
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    return {clip,row,listen,earlier,later,at,caption,here,toggle,fields};
  }

  function freeze() {
    const state=structuredClone(plan.settings);
    state.clips.forEach((c,i)=>c.start=plan.starts[i]);
    return state;
  }
  function shifted(i, to) {
    const state=freeze();
    state.clips[i].start=to;
    return planDialogue(plan.clips,plan.penEnd,state,true);
  }
  function nudge(i, by) {
    commit(i,centisecond(plan.starts[i]+by));
  }
  function commit(i, to) {
    const next = shifted(i,to);
    if (next.starts.every((at,i)=>Math.abs(plan.starts[i]-at)<.00001)) {
      place(plan);
      onSeek(visibleStart(plan.clips[i]));
      return;
    }
    const pushed = next.starts.some((v,k)=>k!==i&&v>plan.starts[k]);
    const moved = next.clips[i];
    onChange(next.settings,visibleStart(moved));
    alert.textContent = label(moved.index)+'从 '+format(moved.start)+' 秒开始'+(pushed?'，另一句已顺延':'');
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
    const duration = plan.clips[i].seconds;
    const ceiling = Math.min(max,plan.end-duration);
    let to = limit(centisecond(start+travel/width*plan.end), min, ceiling);
    const targets = [0,plan.penEnd,auto,cursor];
    for(const other of plan.clips)if(other!==plan.clips[i])targets.push(other.start-duration,other.start+other.seconds);
    const close = targets.filter(t=>t>=min && t<=ceiling).sort((a,b)=>Math.abs(to-a)-Math.abs(to-b))[0];
    const snap = !e.altKey && Math.abs(to-close)<Math.min(.10,6/width*plan.end);
    if (snap) to = close;
    drag.to = to;
    const next = shifted(i,to);
    place(next);
    head.textContent = label(plan.clips[i].index)+' · '+format(next.starts[i])+' 秒'
      +(to===plan.penEnd ? ' · 对齐收笔' : next.starts.some((v,k)=>k!==i&&v>plan.starts[k]) ? ' · 后续对白顺延' : snap ? ' · 自动对齐' : '');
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
    const {i,to,moving} = endDrag();
    if (!moving) {onSeek(visibleStart(plan.clips[i]));return;}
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
      clip.style.width = percent(Math.min(a.seconds,plan.end-a.start));
      at.dataset.saved=at.value=format(a.start);
      clip.setAttribute('aria-valuenow',a.start);
      clip.setAttribute('aria-valuetext',format(a.start)+' 秒');
    });
    const warnings=[];
    if (next.overlap) warnings.push('声音重叠 '+format(next.overlap)+' 秒');
    if (next.captionOverlap) warnings.push('字幕同屏 '+format(next.captionOverlap)+' 秒');
    warning.hidden=!warnings.length;
    if (warnings.length) warning.textContent=warnings.join(' · ');
  }
  function clock(seconds) {
    cursor = seconds;
    if (!plan?.clips.length) return;
    marker.style.left = percent(seconds);
    const which = plan.clips.reduce((mask,a,i)=>seconds>=a.start && seconds<a.start+a.seconds ? mask|(1<<i) : mask,0);
    if (which === active) return;
    active = which;
    controls.forEach(({clip,row},i) => {
      clip.classList.toggle('is-current',!!(which&(1<<i)));
      row.classList.toggle('is-current',!!(which&(1<<i)));
    });
  }
  function showRhythm() {
    const {accents,pauses,enabled} = plan.rhythm;
    timepoints.replaceChildren();
    rhythm.hidden = !enabled;
    const list = rhythm.querySelector('div');
    list.replaceChildren();
    if (!enabled) return;
    rhythm.querySelector('summary').textContent = '节奏点 · '+accents.length+' 处强音 / '+pauses.length+' 处停顿';
    for (const [times,label,kind] of [[accents,'强音','accent'],[pauses,'停顿','pause']]) {
      for (const t of times) {
        const point=document.createElement('i');
        point.style.left=percent(t);
        point.className=kind;
        timepoints.append(point);
        const button=document.createElement('button');
        button.type='button';
        button.className=kind;
        button.textContent=label+' '+format(t)+'s';
        button.onclick=()=>onSeek(t);
        list.append(button);
      }
    }
  }
  function update(next) {
    cancel();
    plan = next;
    const count = plan.clips.length;
    el('empty').hidden = !!count;
    el('main').hidden = !count;
    head.hidden = !count;
    reset.hidden = !count;
    reset.disabled = !plan.manual && !plan.settings.avoid && plan.settings.beat &&
      plan.clips.every(a=>a.gain===1 && !a.fadeIn && !a.fadeOut && !a.offset);
    add.textContent = count>=8 ? '编辑对白' : '＋ 添加对白';
    while(controls.length<count)controls.push(addRow(controls.length));
    while(controls.length>count){const {clip,row}=controls.pop();clip.remove();row.remove()}
    lane.style.height='calc('+Math.max(1,count)+' * var(--lane-h) + '+Math.max(0,count-1)*4+'px)';
    if (!count) return;
    auto.setAttribute('aria-pressed',String(!plan.manual));
    free.setAttribute('aria-pressed',String(plan.manual));
    avoid.checked=plan.settings.avoid;
    avoid.disabled=count<2;
    beat.checked=plan.settings.beat;
    beat.disabled=!plan.clips.some(a=>a.buffer && a.gain>0);
    lane.dataset.count=count;
    showRhythm();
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
    controls.forEach(({clip,row,listen,earlier,later,caption,here,toggle,fields},i) => {
      const a = plan.clips[i];
      clip.hidden = row.hidden = !a;
      if (!a) return;
      const ordinal = label(a.index), title = a.text || '未填写字幕';
      clip.style.top='calc('+i+' * var(--lane-h) + '+i*4+'px)';
      const tone = a.index%2 ? 'iris' : 'jade';
      clip.dataset.tone = row.dataset.tone = tone;
      clip.querySelector('span').textContent = String(a.index+1);
      clip.querySelector('path').setAttribute('d',a.buffer?waveform(a.buffer):'');
      clip.classList.toggle('dub-silent',!a.buffer);
      clip.title = ordinal+' · '+title+' · 拖动或按方向键微调';
      clip.setAttribute('aria-label',ordinal+'起点，'+title);
      const {min,max} = plan.bounds[i];
      clip.setAttribute('aria-valuemin',min);
      clip.setAttribute('aria-valuemax',max);
      caption.querySelector('b').textContent = '0'+(a.index+1);
      caption.querySelector('span').textContent = (a.speaker?a.speaker+' · ':'')+title;
      caption.querySelector('em').hidden = !!(a.buffer&&a.gain);
      caption.querySelector('em').textContent = a.buffer?'静音':'仅字幕';
      caption.title = '查看'+ordinal+' · '+title;
      listen.disabled = !a.buffer || !a.gain;
      earlier.disabled = a.start<=min+.00001;
      later.disabled = a.start>=max-.00001;
      fields.start.max=format(Math.floor(max*100)/100);
      fields.offset.min=format(-a.start);
      fields.offset.max=format(max-a.start);
      fields.offset.disabled=!a.text;
      fields.fadeIn.max=fields.fadeOut.max=format(a.seconds);
      fields.gain.disabled=fields.fadeIn.disabled=fields.fadeOut.disabled=!a.buffer;
      for (const [key,name] of Object.entries({start:'开始时间（秒）',gain:'音量（百分比）',fadeIn:'淡入秒数',fadeOut:'淡出秒数',offset:'字幕偏移秒数'})) {
        const input=fields[key];
        input.setAttribute('aria-label',ordinal+name);
        if (key!=='start') input.dataset.saved=input.value=key==='gain'?String(Math.round(a.gain*100)):format(a[key]);
      }
      for (const [btn,title] of [[listen,!a.buffer?ordinal+'未添加录音':a.gain?'试听'+ordinal:ordinal+'已静音'],[here,'将'+ordinal+'起点移到播放头'],[toggle,'精调'+ordinal],[earlier,ordinal+'提前 0.05 秒'],[later,ordinal+'推迟 0.05 秒']]) {
        btn.title = title;
        btn.setAttribute('aria-label',title);
      }
    });
    place(plan);
    clock(cursor);
  }
  return {update,clock};
}
