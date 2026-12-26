// Presentation only. The renderer and export state belong to app.mjs.
export function initUI() {
  const $ = (id) => document.getElementById(id);
  const manual = $('manual');
  $('guide').addEventListener('click', () => manual.showModal());
  $('closeGuide').addEventListener('click', () => manual.close());
  manual.addEventListener('click', (e) => {
    if (e.target !== manual) return;
    const box = manual.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) manual.close();
  });

  const screen = $('screen');
  if (!document.fullscreenEnabled) screen.hidden = true;
  screen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await $('player').requestFullscreen();
    } catch { screen.hidden = true; }
  });
  document.addEventListener('fullscreenchange', () => {
    screen.title = document.fullscreenElement ? '退出全屏' : '全屏预览';
    screen.setAttribute('aria-label', screen.title);
  });

  const radius = $('radius');
  const update = () => {
    $('radiusValue').value = radius.value;
    $('pin').style.setProperty('--zoom', String(0.7 + Number(radius.value) / 360));
  };
  radius.addEventListener('input', update);
  radius.addEventListener('change', update);
  const sync = () => {
    update();
    const subject = $('subject').getAttribute('aria-pressed') === 'true';
    $('locationHint').textContent = subject ? '点选镜头最终要带到的人物或物件。' : '在原画上点选想先画出的细节。';
    const playing = $('play').getAttribute('aria-pressed') === 'true';
    $('play').title = playing ? '暂停' : '播放';
  };
  const observer = new MutationObserver(sync);
  for (const id of ['ink', 'subject', 'play', 'pin']) {
    observer.observe($(id), {attributes:true, attributeFilter:['aria-pressed','data-mode','hidden']});
  }
  observer.observe($('queue'), {childList:true});
  sync();
}
