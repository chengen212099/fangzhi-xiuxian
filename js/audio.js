'use strict';
/* ===== 聲音：背景音樂與揮劍聲用音檔（snd/），其餘以 Web Audio 即時合成；音檔未載入前以合成音代替 =====
   音效：劍擊、擊殺、法術、受傷、雷劫、突破、失敗、介面點擊
   背景：五聲音階的撥弦（似古箏）＋低音持續音＋偶爾的竹笛長音；戰鬥時加快並加入鼓點 */
const Snd = (() => {
  let ctx = null, master, sfxBus, bgmBus, rev, started = false;
  const opt = () => { const o = S.opt; if (o.sfx === undefined) o.sfx = true; if (o.bgm === undefined) o.bgm = true; if (o.vol === undefined) o.vol = .6; return o; };
  const last = {};
  const init = () => {
    if (ctx || G.sim) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination);
    sfxBus = ctx.createGain(); bgmBus = ctx.createGain(); bgmBus.connect(master);
    { const lp = ctx.createBiquadFilter(), cp = ctx.createDynamicsCompressor(); lp.type = 'lowpass'; lp.frequency.value = 3800; lp.Q.value = .5; cp.threshold.value = -22; cp.knee.value = 12; cp.ratio.value = 4; cp.attack.value = .004; cp.release.value = .2; sfxBus.connect(lp); lp.connect(cp); cp.connect(master); }
    // 簡易殘響：兩條回授延遲線
    rev = ctx.createGain(); rev.gain.value = .22;
    for (const [t, fb] of [[.13, .38], [.29, .3]]) { const d = ctx.createDelay(1), f = ctx.createGain(), lp = ctx.createBiquadFilter(); d.delayTime.value = t; f.gain.value = fb; lp.type = 'lowpass'; lp.frequency.value = 2400; rev.connect(d); d.connect(lp); lp.connect(f); f.connect(d); lp.connect(master); }
    apply(); return ctx;
  };
  const apply = () => { if (!ctx) return; const o = opt(), t = ctx.currentTime; master.gain.setTargetAtTime(o.vol, t, .05); sfxBus.gain.setTargetAtTime(o.sfx ? .7 : 0, t, .05); bgmBus.gain.setTargetAtTime(o.bgm ? .5 : 0, t, .3); };
  const noiseBuf = () => { if (noiseBuf.b) return noiseBuf.b; const n = ctx.sampleRate, b = ctx.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return (noiseBuf.b = b); };
  /* ---------- 基本音源 ---------- */
  const env = (g, t, a, peak, dec) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + dec); };
  const tone = (bus, { f = 440, f2, type = 'sine', t = 0, a = .005, peak = .3, dec = .3, wet = 0, det = 0 }) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + a + dec); o.detune.value = det;
    env(g, at, a, peak, dec); o.connect(g); g.connect(bus); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(rev); }
    o.start(at); o.stop(at + a + dec + .05);
  };
  const noise = (bus, { t = 0, a = .003, peak = .3, dec = .2, type = 'bandpass', f = 2000, f2, q = 1, wet = 0 }) => {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), at = ctx.currentTime + t;
    s.buffer = noiseBuf(); fl.type = type; fl.frequency.setValueAtTime(f, at); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, at + a + dec); fl.Q.value = q;
    env(g, at, a, peak, dec); s.connect(fl); fl.connect(g); g.connect(bus); if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(rev); }
    s.start(at, Math.random() * .5); s.stop(at + a + dec + .05);
  };
  const pluck = (bus, f, t, v = .18, wet = .5) => { // 撥弦：三角波＋泛音，快速衰減
    tone(bus, { f, type: 'triangle', t, a: .004, peak: v, dec: 1.6, wet });
    tone(bus, { f: f * 2, type: 'sine', t, a: .003, peak: v * .35, dec: .6, wet });
    tone(bus, { f: f * 3.01, type: 'sine', t, a: .002, peak: v * .12, dec: .25 });
  };
  /* ---------- 音檔（CC0：BiteMe Games《Chinese Game Music》、artisticdude《Battle Sound Effects》） ---------- */
  const BUF = {}, loading = {};
  const load = k => { if (BUF[k] || loading[k] || !ctx) return; loading[k] = 1;
    fetch('snd/' + k + '.m4a').then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no))).then(b => { BUF[k] = b; }).catch(() => { loading[k] = 0; }); };
  const sample = (k, v = .5, rate = 1) => { const b = BUF[k]; if (!b) return false; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(sfxBus); s.start(); return true; };
  /* ---------- 音效 ---------- */
  const FX = {
    click() { tone(sfxBus, { f: 1250, type: 'sine', peak: .05, dec: .05 }); },
    hit(crit) { const r = 1 + (Math.random() - .5) * .1; tone(sfxBus, { f: 200 * r, f2: 130 * r, type: 'triangle', a: .004, peak: crit ? .07 : .04, dec: .05 }); if (crit) tone(sfxBus, { f: 1047 * r, type: 'sine', t: .02, a: .01, peak: .025, dec: .35, wet: .5 }); },
    kill(big) { tone(sfxBus, { f: big ? 330 : 440, f2: big ? 220 : 300, type: 'sine', a: .002, peak: big ? .12 : .07, dec: .08 }); const c = U.pick([[784, 1175], [880, 1318], [698, 1047]]); c.forEach((f, i) => tone(sfxBus, { f, type: 'sine', t: .04 + i * .07, a: .004, peak: big ? .07 : .045, dec: .5, wet: .6 })); },
    hurt() { tone(sfxBus, { f: 300, f2: 200, type: 'triangle', peak: .07, dec: .1 }); noise(sfxBus, { type: 'lowpass', f: 500, peak: .06, dec: .1 }); },
    sword() { if (sample(U.pick(['swish_2', 'swish_3', 'swish_4']), .35, .95 + Math.random() * .15)) return; noise(sfxBus, { type: 'lowpass', f: 900, f2: 1600, a: .03, peak: .03, dec: .12 }); },
    fire() { noise(sfxBus, { type: 'lowpass', f: 300, f2: 1500, peak: .2, a: .06, dec: .45 }); tone(sfxBus, { f: 160, f2: 300, type: 'triangle', peak: .05, a: .03, dec: .35 }); },
    thunder(big) { noise(sfxBus, { type: 'lowpass', f: 2200, peak: big ? .25 : .15, dec: .05 }); noise(sfxBus, { type: 'lowpass', f: 1000, f2: 60, t: .03, peak: big ? .5 : .28, dec: big ? 1.4 : .7, wet: .5 }); tone(sfxBus, { f: 60, f2: 30, t: .03, peak: big ? .45 : .22, dec: big ? 1.1 : .55 }); },
    shield() { [523, 784, 1047].forEach((f, i) => tone(sfxBus, { f, type: 'sine', t: i * .05, a: .02, peak: .08, dec: .9, wet: .6 })); },
    rain() { for (let i = 0; i < 7; i++) tone(sfxBus, { f: note(8 + (i % 4)), type: 'sine', t: i * .08, a: .004, peak: .045, dec: .35, wet: .6 }); noise(sfxBus, { f: 1500, f2: 3000, q: 1, a: .1, peak: .04, dec: .5 }); },
    art() { tone(sfxBus, { f: 110, f2: 55, peak: .35, dec: .5 }); [659, 988].forEach((f, i) => tone(sfxBus, { f, type: 'triangle', t: .05 + i * .07, peak: .07, dec: .8, wet: .6 })); },
    up() { [587, 698, 880, 1175, 1397].forEach((f, i) => pluck(sfxBus, f, i * .09, .16, .7)); tone(sfxBus, { f: 147, type: 'sine', a: .2, peak: .12, dec: 2.2, wet: .4 }); },
    fail() { [440, 392, 330, 294].forEach((f, i) => pluck(sfxBus, f, i * .14, .13, .5)); },
    coin() { tone(sfxBus, { f: 1568, type: 'sine', peak: .025, dec: .12 }); tone(sfxBus, { f: 2093, type: 'sine', t: .05, peak: .025, dec: .2, wet: .3 }); },
    page() { noise(sfxBus, { f: 3000, f2: 1200, q: .7, a: .02, peak: .05, dec: .18 }); },
  };
  const play = (k, ...a) => {
    if (G.sim || !started || !ctx || !opt().sfx || document.hidden) return;
    if ((k === 'hit' || k === 'sword') && opt().hitSfx === false) return;
    const now = performance.now(), gap = { hit: 260, coin: 400, kill: 180, hurt: 300, sword: 400, fire: 300, thunder: 300, rain: 400, click: 40 }[k] || 0;
    if (gap && now - (last[k] || 0) < gap) return; last[k] = now;
    try { FX[k](...a); } catch (e) { }
  };
  /* ---------- 背景音樂 ---------- */
  const SCALE = [146.8, 174.6, 196, 220, 261.6]; // D 小調五聲：D F G A C
  let beat = 0, nextT = 0, drone = null, timer = null;
  const note = (deg) => { const o = Math.floor(deg / 5), i = ((deg % 5) + 5) % 5; return SCALE[i] * 2 ** o; };
  let deg = 5;
  const TR = {}; let curK = '';
  const track = () => { // 兩首同時循環，只交叉調整音量，切換分頁時不會從頭播放
    if (!ctx) return false; load('bgm_idle'); load('bgm_fight');
    if (!BUF.bgm_idle || !BUF.bgm_fight) return false;
    const want = Bat.active() && UI.tab === 'realm' ? 'bgm_fight' : 'bgm_idle', t = ctx.currentTime;
    for (const k of ['bgm_idle', 'bgm_fight']) if (!TR[k]) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = BUF[k]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(bgmBus); s.start(); TR[k] = g; }
    if (curK !== want) { TR.bgm_idle.gain.setTargetAtTime(want === 'bgm_idle' ? .7 : 0, t, .7); TR.bgm_fight.gain.setTargetAtTime(want === 'bgm_fight' ? .55 : 0, t, .7); curK = want; }
    return true;
  };
  const step = () => {
    if (!ctx || !opt().bgm || document.hidden) return;
    if (track()) { nextT = ctx.currentTime + .3; return; }
    const fight = Bat.active(), spb = fight ? .42 : .62; // 每拍秒數
    while (nextT < ctx.currentTime + .25) {
      const t = nextT - ctx.currentTime;
      if (fight && beat % 4 === 0) tone(bgmBus, { f: 520, f2: 380, type: 'sine', t, a: .002, peak: .06, dec: .07 });
      const pDensity = fight ? .45 : .42;
      if (Math.random() < pDensity) { deg = U.cl(deg + U.pick([-2, -1, -1, 1, 1, 2, 0]), 3, 11); pluck(bgmBus, note(deg), t, fight ? .1 : .12, .6); if (Math.random() < .25) pluck(bgmBus, note(deg - 3), t + spb * .5, .06, .6); }
      if (!fight && beat % 32 === 0 && Math.random() < .6) { // 竹笛長音
        const f = note(U.pick([7, 8, 9, 10])), o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain(), at = ctx.currentTime + t;
        o.type = 'sine'; o.frequency.value = f; lfo.frequency.value = 5; lg.gain.value = f * .008; lfo.connect(lg); lg.connect(o.frequency);
        g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.045, at + .8); g.gain.setValueAtTime(.045, at + 2.6); g.gain.exponentialRampToValueAtTime(.0001, at + 4.2);
        o.connect(g); g.connect(bgmBus); const w = ctx.createGain(); w.gain.value = .5; g.connect(w); w.connect(rev); o.start(at); lfo.start(at); o.stop(at + 4.3); lfo.stop(at + 4.3);
      }
      nextT += spb; beat++;
    }
  };
  const startDrone = () => {
    if (drone || !ctx) return; drone = ctx.createGain(); drone.gain.value = .05; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; drone.connect(lp); lp.connect(bgmBus);
    for (const [f, d] of [[73.4, 0], [110, 4], [73.4, -6]]) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = d; o.connect(drone); o.start(); }
  };
  const start = () => {
    if (started || G.sim) return; if (!init()) return; started = true;
    if (ctx.state === 'suspended') ctx.resume();
    nextT = ctx.currentTime + .3; timer = setInterval(step, 100); ['swish_2', 'swish_3', 'swish_4', 'bgm_idle', 'bgm_fight'].forEach(load);
  };
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); }); // 切到背景就停聲音
  const test = k => { start(); if (!ctx) return; if (ctx.state === 'suspended') ctx.resume(); try { FX[k](k === 'hit' || k === 'kill' || k === 'thunder' ? false : undefined); } catch (e) { } };
  return { play, start, apply, opt, test, get on() { return started; }, get dbg() { return { ctx: ctx && ctx.state, bufs: Object.keys(BUF), curK }; } };
})();

/* ---------- 接入 ---------- */
{
  // 瀏覽器規定要在使用者第一次操作後才能出聲
  const kick = () => { Snd.start(); removeEventListener('pointerdown', kick, true); removeEventListener('keydown', kick, true); };
  addEventListener('pointerdown', kick, true); addEventListener('keydown', kick, true);
  addEventListener('pointerdown', e => { if (e.target.closest('button,[data-a]')) Snd.play('click'); }, true);
  const wrap = (obj, k, fn) => { const o = obj[k]; obj[k] = function (...a) { const r = o.apply(this, a); try { fn.apply(this, a); } catch (e) { } return r; }; };
  { const o = Bat.hitFoe; Bat.hitFoe = function (B, f, dmg, opt) { const hp0 = f && f.hp; const r = o.call(this, B, f, dmg, opt); if (f && f.hp < hp0) { const sp = B.fx.slice(-3).find(x => x.k === 'splash'); Snd.play('hit', !!(sp && sp.crit)); }; return r; }; }
  { const o = Bat.kill; Bat.kill = function (B, f) { const was = f.dead; const r = o.call(this, B, f); if (!was && f.dead) { Snd.play('kill', f.elite || f.giant); setTimeout(() => Snd.play('coin'), 160); } return r; }; }
  { const o = Bat.hurtHero; Bat.hurtHero = function (B, d, src) { const hp0 = B.h.hp; const r = o.call(this, B, d, src); if (B.h.hp < hp0) Snd.play('hurt'); return r; }; }
  { const o = Bat.cast; Bat.cast = function (B, id, m) { const r = o.call(this, B, id, m); if (r) Snd.play({ sword: 'sword', fire: 'fire', thunder: 'thunder', shield: 'shield', rain: 'rain', art: 'art', luo: 'page', eye: 'shield', blink: 'rain' }[id] || 'sword'); return r; }; }
  { const o = Bat.tbDo; Bat.tbDo = function (id) { const B = this.B, ok = B && B.kind === 'tb' && !B.busy && !B.over; const r = o.call(this, id); if (ok && this.B && this.B.busy) { const k = { atk: 'sword', fire: 'fire', thunder: 'thunder', shield: 'shield', rain: 'rain', art: 'art', pill: 'coin', guard: 'shield', luo: 'page', eye: 'shield', blink: 'rain' }[id]; Snd.play(k); if (!['pill', 'guard', 'shield', 'luo', 'eye'].includes(id)) setTimeout(() => Snd.play('hit', false), 520); } return r; }; }
  { const o = Bat.tbFoe; Bat.tbFoe = function () { const B = this.B; const r = o.call(this); if (B && this.B === B && !B.over) setTimeout(() => { if (this.B === B) Snd.play('hurt'); }, 500); return r; }; }
  { const o = Bat.tbEnd; Bat.tbEnd = function (win) { const r = o.call(this, win); Snd.play(win ? 'up' : 'fail'); return r; }; }
  { const o = Bat.updTrib; Bat.updTrib = function (dt) { const B = this.B, i0 = B && B.i; const r = o.call(this, dt); if (B && B.i !== i0 && B.plan.hits[B.i]) Snd.play('thunder', true); return r; }; }
  { const o = log; log = function (m, c) { const r = o.apply(this, arguments); if (!G.sim) { if (c === 'up' && /突破|晉入|斬破|奪魁|攻破/.test(m)) Snd.play('up'); else if (c === 'bad' && /失敗|反噬|重創|敗退|止步/.test(m)) Snd.play('fail'); } return r; }; }
  { const o = Story.open; Story.open = function (...a) { Snd.play('page'); return o.apply(this, a); }; }
  // 設定：道途分頁＋頂部喇叭鍵
  const pr = UI.P.road; UI.P.road = () => { const o = Snd.opt(); return `<h2>聲音</h2><div class="card"><div class="row" style="flex-wrap:wrap;gap:12px"><label><input type="checkbox" data-a="sndOpt" data-x="sfx" ${o.sfx ? 'checked' : ''}> 音效</label><label><input type="checkbox" data-a="sndOpt" data-x="hitSfx" ${o.hitSfx !== false ? 'checked' : ''}> 攻擊打擊聲</label><label><input type="checkbox" data-a="sndOpt" data-x="bgm" ${o.bgm ? 'checked' : ''}> 背景音樂</label><label>音量 <input type="range" min="0" max="100" value="${Math.round(o.vol * 100)}" data-a="sndVol" style="vertical-align:middle;width:140px"></label></div><div style="margin-top:8px"><span class="mute" style="font-size:12px">試聽（覺得哪個奇怪，告訴 Claude 名稱就好）：</span><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:4px">${[['hit', '打中'], ['kill', '擊殺'], ['coin', '撿靈石'], ['hurt', '受傷'], ['sword', '飛劍'], ['fire', '火鴉'], ['thunder', '雷法'], ['shield', '護盾'], ['rain', '劍雨'], ['art', '法寶'], ['up', '突破'], ['fail', '失敗'], ['page', '翻頁'], ['click', '點擊']].map(([k, n]) => `<button class="ghost sm" data-a="sndTest" data-x="${k}">${n}</button>`).join('')}</div></div><span class="mute" style="font-size:12px">聲音由程式即時合成。瀏覽器規定須先點一下畫面才會出聲。</span></div>` + pr(); };
  document.addEventListener('click', e => { const b = e.target.closest('[data-a="sndTest"]'); if (b) { e.stopPropagation(); Snd.test(b.dataset.x); } }, true);
  document.addEventListener('change', e => { const el = e.target; if (el.dataset.a === 'sndOpt') { Snd.opt()[el.dataset.x] = el.checked; Snd.start(); Snd.apply(); Save.write(); } });
  document.addEventListener('input', e => { const el = e.target; if (el.dataset.a === 'sndVol') { Snd.opt().vol = el.value / 100; Snd.apply(); } });
  document.addEventListener('change', e => { if (e.target.dataset.a === 'sndVol') Save.write(); });
  const mk = () => {
    const top = document.getElementById('top'); if (!top || document.getElementById('sndBtn')) return;
    const b = document.createElement('button'); b.id = 'sndBtn'; b.className = 'ghost sm'; b.setAttribute('aria-label', '聲音開關'); b.style.cssText = 'margin-left:8px;min-width:34px;padding:2px 8px';
    const paint = () => { const o = Snd.opt(); b.textContent = o.sfx || o.bgm ? '♪' : '♪̸'; b.style.opacity = o.sfx || o.bgm ? 1 : .5; };
    b.onclick = () => { const o = Snd.opt(), on = !(o.sfx || o.bgm); o.sfx = o.bgm = on; Snd.start(); Snd.apply(); paint(); Save.write(); UI.toast(on ? '聲音已開啟' : '聲音已關閉'); if (UI.tab === 'road') UI.render(); };
    top.appendChild(b); paint();
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => setTimeout(mk)); else setTimeout(mk);
}
