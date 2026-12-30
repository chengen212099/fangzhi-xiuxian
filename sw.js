/* 離線快取：先連網取最新版，連不上時改用快取，因此更新遊戲後重新整理即可拿到新版 */
const C = 'fanren-v6';
const PRE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', "img/b_bear.webp","img/b_bird.webp","img/b_boar.webp","img/b_hero_side.webp","img/b_snake.webp","img/b_spider.webp","img/b_toad.webp","img/b_wolf.webp","img/boss0.webp","img/boss1.webp","img/boss2.webp","img/boss3.webp","img/boss4.webp","img/boss5.webp","img/boss6.webp","img/boss7.webp","img/boss8.webp","img/giant.webp","img/p_pine.webp","img/p_rock.webp","img/p_grass.webp","img/i/h1.webp","img/i/h2.webp","img/i/h3.webp","img/i/h4.webp","img/i/h5.webp","img/i/h6.webp","img/i/h7.webp","img/i/h8.webp","img/i/h9.webp","img/p_dead.webp","img/p_reed.webp","img/p_snowpine.webp","img/p_ice.webp","img/p_vent.webp","img/p_pillar.webp","img/p_crystal.webp","img/p_sword.webp","img/p_bones.webp","snd/bgm_idle.m4a","snd/bgm_fight.m4a","snd/swish_2.m4a","snd/swish_3.m4a","snd/swish_4.m4a","img/b_lizard.webp","img/b_golem.webp","img/b_demon.webp","img/hero.webp","img/idle.webp","img/reg0.webp","img/reg1.webp","img/reg2.webp","img/reg3.webp","img/reg4.webp","img/reg5.webp","img/reg6.webp","img/reg7.webp","img/reg8.webp","img/sect.webp","js/art.js","js/assets.js","js/audio.js","js/battle.js","js/beasts.js","js/core.js","js/data.js","js/fanren.js","js/sim.js","js/story.js","js/sys.js","js/ui.js"];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(PRE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  // 圖片與圖示：先用快取（瞬間顯示），背景再更新
  if (/\/(img\/|icon-|apple-touch)/.test(r.url)) { e.respondWith(caches.match(r, { ignoreSearch: true }).then(m => { const net = fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; }); return m || net; })); return; }
  e.respondWith(fetch(r).then(res => { if (res.ok && (new URL(r.url).origin === location.origin || r.url.includes('fonts.g'))) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('index.html'))));
});
