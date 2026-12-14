'use strict';
/* 手機 App 化：離線快取註冊、全螢幕按鈕 */
{
  try { if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !/claude/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { }
  const standalone = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
  const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const can = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  const toggle = () => {
    const d = document.documentElement;
    if (fsOn()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (d.requestFullscreen || d.webkitRequestFullscreen).call(d, { navigationUI: 'hide' })?.catch?.(() => UI.toast('此瀏覽器不支援全螢幕，請改用「加入主畫面」'));
  };
  const mk = () => {
    const top = document.getElementById('top'); if (!top || document.getElementById('fsBtn') || standalone() || !can()) return;
    const b = document.createElement('button'); b.id = 'fsBtn'; b.className = 'ghost sm'; b.setAttribute('aria-label', '全螢幕'); b.style.cssText = 'margin-left:6px;min-width:34px;padding:2px 8px';
    const paint = () => { b.textContent = fsOn() ? '⤡' : '⛶'; }; b.onclick = toggle; paint();
    document.addEventListener('fullscreenchange', paint); document.addEventListener('webkitfullscreenchange', paint);
    top.appendChild(b);
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => setTimeout(mk)); else setTimeout(mk);
}

/* 畫面每秒重繪時，沿用已載入的立繪圖片節點，避免主畫面 App 模式下反覆重新載入而閃爍 */
{
  const keep = {};
  const r = UI.render; UI.render = function (...a) {
    const out = r.apply(this, a);
    document.querySelectorAll('img.hero-img').forEach(img => {
      const k = img.getAttribute('src'), old = keep[k];
      if (old && old !== img) { old.className = img.className; old.style.cssText = img.style.cssText; old.alt = img.alt; img.replaceWith(old); }
      else if (!old) keep[k] = img;
    });
    return out;
  };
  // 閒置時可在主畫面上下滑動頁面；戰鬥中保留拖曳轉動視角
  setInterval(() => { const st = document.getElementById('stage'); if (st) { const v = window.Bat && Bat.active() ? 'none' : 'pan-y'; if (st.style.touchAction !== v) st.style.touchAction = v; } }, 300);
}

/* 版本標記：用來確認網站是否已更新 */
window.APP_VER = '2026-12-14.20';
