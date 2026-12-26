import {listDrafts} from './lib/media.mjs?v=atelier1';
import {presets} from './styles.mjs?v=studio4';

const clock = new Intl.DateTimeFormat('zh-CN', {hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
const date = new Intl.DateTimeFormat('zh-CN', {month:'short',day:'numeric'});
const text = (tag, value) => {
  const el = document.createElement(tag);
  el.textContent = value;
  return el;
};

export function mountRecent(root, {restore, remove}) {
  let revision = 0, previous = '';
  root.hidden = true;
  root.setAttribute('role','region');
  root.setAttribute('aria-label','最近作品');
  const heading = document.createElement('div');
  heading.className = 'recent-head';
  heading.append(text('h2','最近作品'),text('span','点击继续编辑 · 最多保留 3 份'));
  const rows = document.createElement('div');
  rows.className = 'recent-list';
  root.replaceChildren(heading, rows);

  function card({id, expires, name, style, size, page, count}) {
    const wrap = document.createElement('div');
    wrap.className = 'recent-entry';
    const edit = document.createElement('button');
    const clear = document.createElement('button');
    edit.type = clear.type = 'button';
    const label = name + (page ? ' · 第 ' + page + ' 页' : '') + (count > 1 ? ' 等 ' + count + ' 份素材' : '');
    const expiresAt = date.format(expires) + ' ' + clock.format(expires);
    const styleName = Object.hasOwn(presets, style) ? presets[style].name : '开场动画';
    const info = [styleName, size?.replace('x','×'), expiresAt + ' 到期'].filter(Boolean).join(' · ');
    edit.title = '继续编辑 ' + label + '\n' + info;
    edit.setAttribute('aria-label','继续编辑 ' + label + '，' + info);
    edit.onclick = () => restore(id);
    if (Object.hasOwn(presets, style)) {
      const icon = document.createElement('img');
      icon.alt = '';
      icon.src = './art/' + style + '.svg';
      edit.append(icon);
    }
    const meta = document.createElement('span');
    meta.append(text('bdi', label), text('small', styleName + ' · ' + expiresAt + ' 到期'));
    edit.append(meta);
    clear.title = '删除这份暂存';
    clear.setAttribute('aria-label','删除暂存 ' + label);
    clear.onclick = () => remove(id);
    clear.innerHTML = '<svg aria-hidden="true" class="icon"><use href="#i-trash"/></svg>';
    wrap.append(edit, clear);
    return wrap;
  }

  async function refresh() {
    const current = ++revision;
    let entries;
    try { entries = await listDrafts(); } catch { entries = []; }
    if (current !== revision) return entries.length;
    root.hidden = !entries.length;
    const signature = JSON.stringify(entries);
    if (signature !== previous) {
      rows.replaceChildren(...entries.map(card));
      previous = signature;
    }
    return entries.length;
  }
  window.addEventListener('tide:draft-expiry', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  return {refresh};
}
