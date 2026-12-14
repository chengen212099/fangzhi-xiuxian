'use strict';
/* ===== 水墨程序繪製：宣紙、地貌、主角、妖獸、特效、圖示 ===== */
const Art = {
  cache: {},
  mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; },
  hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; },
  rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; },
  mix(a, b, t) { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const f = s => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t); return '#' + ((1 << 24) + (f(16) << 16) + (f(8) << 8) + f(0)).toString(16).slice(1); },

  /* 宣紙纖維 */
  paper() {
    if (this.cache.paper) return this.cache.paper;
    const c = this.mk(256, 256), g = c.getContext('2d');
    g.fillStyle = '#f1e9d8'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) { const x = Math.random() * 256, y = Math.random() * 256; g.fillStyle = `rgba(120,100,70,${Math.random() * .05})`; g.fillRect(x, y, 1 + Math.random() * 2, 1); }
    g.strokeStyle = 'rgba(140,120,90,.06)';
    for (let i = 0; i < 90; i++) { const x = Math.random() * 256, y = Math.random() * 256, a = Math.random() * 6.28; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9 + 3, x + Math.cos(a) * 18, y + Math.sin(a) * 18); g.stroke(); }
    return this.cache.paper = c;
  },
  /* 地面貼圖：無縫 512 方，柔邊墨暈，避免條紋 */
  ground(ri) {
    const k = 'g' + ri; if (this.cache[k]) return this.cache[k];
    const R = D.REG[ri], S2 = 512, c = this.mk(S2, S2), g = c.getContext('2d');
    g.fillStyle = R.ground; g.fillRect(0, 0, S2, S2);
    const wrap = (fn) => { for (const ox of [-S2, 0, S2]) for (const oy of [-S2, 0, S2]) { g.save(); g.translate(ox, oy); fn(); g.restore(); } };
    let seed = ri * 97 + 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // 大片墨暈
    for (let i = 0; i < 40; i++) {
      const x = rnd() * S2, y = rnd() * S2, r = 40 + rnd() * 150, dark = rnd() < .55;
      wrap(() => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, dark ? Art.rgba(R.ink, .16) : 'rgba(255,250,235,.14)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    }
    // 細點紋理
    for (let i = 0; i < 2600; i++) { const x = rnd() * S2, y = rnd() * S2; g.fillStyle = Art.rgba(R.ink, rnd() * .08); g.fillRect(x, y, 1 + rnd() * 2, 1 + rnd()); }
    // 地區特徵
    const law = R.law;
    for (let i = 0; i < 34; i++) {
      const x = rnd() * S2, y = rnd() * S2, s = 3 + rnd() * 6;
      wrap(() => {
        if (law === 'frost') { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(x, y, s * 3, s, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(90,120,150,.12)'; g.beginPath(); g.moveTo(x - s * 2, y); g.lineTo(x + s * 2, y + 1); g.stroke(); }
        else if (law === 'fire' || law === 'blood') { g.strokeStyle = Art.rgba(R.acc, .25 + rnd() * .2); g.lineWidth = 1 + rnd(); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) g.lineTo(x + (rnd() - .5) * 40, y + (rnd() - .5) * 20); g.stroke(); }
        else if (law === 'void') { g.fillStyle = `rgba(220,210,160,${.3 + rnd() * .5})`; g.beginPath(); g.arc(x, y, rnd() * 1.6 + .3, 0, 7); g.fill(); }
        else { // 草叢筆觸
          g.strokeStyle = Art.rgba(R.ink, .18 + rnd() * .15); g.lineWidth = 1.2;
          for (let j = 0; j < 5; j++) { const a = -1.2 - rnd() * .8 + j * .25; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * s, y + Math.sin(a) * s * 1.6, x + Math.cos(a) * s * 1.6 + 2, y + Math.sin(a) * s * 2.4); g.stroke(); }
        }
      });
    }
    // 石塊：底、陰影面、亮邊
    for (let i = 0; i < 7; i++) {
      const x = rnd() * S2, y = rnd() * S2, w = 6 + rnd() * 14, h = w * .55;
      wrap(() => {
        g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(x + 3, y + h * .6, w, h * .5, 0, 0, 7); g.fill();
        g.fillStyle = Art.mix(R.ground, R.ink, .45); g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill();
        g.fillStyle = Art.mix(R.ground, R.ink, .7); g.beginPath(); g.ellipse(x + w * .2, y + h * .2, w * .75, h * .6, 0, 0, 3.14); g.fill();
        g.strokeStyle = 'rgba(255,250,235,.35)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, w * .9, h * .8, 0, 3.4, 5.6); g.stroke();
      });
    }
    return this.cache[k] = c;
  },
  /* 遠山（水墨三層） */
  mountains(g, W, H, R, off = 0, horizon = H * .5) {
    const sky = g.createLinearGradient(0, 0, 0, horizon); sky.addColorStop(0, R.sky[0]); sky.addColorStop(1, R.sky[1]);
    g.fillStyle = sky; g.fillRect(0, 0, W, horizon + 2);
    // 一輪淡日／月
    g.fillStyle = Art.rgba(R.acc, .25); g.beginPath(); g.arc(W * .78 - off * .05 % W, horizon * .35, Math.min(W, H) * .06, 0, 7); g.fill();
    for (let L = 0; L < 3; L++) {
      const col = Art.mix(R.sky[1], R.ink, .25 + L * .22), base = horizon - (2 - L) * horizon * .1, amp = horizon * (.32 - L * .07);
      const sh = off * (.15 + L * .15);
      g.fillStyle = col; g.beginPath(); g.moveTo(0, horizon + 2);
      for (let x = 0; x <= W + 20; x += 14) {
        const u = (x + sh) / 180 + L * 13;
        const y = base - amp * (.55 * Math.abs(Math.sin(u * .9)) + .3 * Math.abs(Math.sin(u * 2.3 + 1)) + .15 * Math.sin(u * 5.1));
        g.lineTo(x, y);
      }
      g.lineTo(W, horizon + 2); g.closePath(); g.fill();
      // 山腰雲霧
      const mist = g.createLinearGradient(0, base - amp * .3, 0, horizon); mist.addColorStop(0, 'rgba(245,238,222,0)'); mist.addColorStop(1, 'rgba(245,238,222,.55)');
      g.fillStyle = mist; g.fillRect(0, base - amp * .3, W, horizon - base + amp * .3 + 2);
    }
  },
  /* ---------- 場景物件（依地區）---------- */
  propsFor: { calm: ['pine', 'pine', 'rock', 'grass'], poison: ['dead', 'reed', 'rock', 'reed'], frost: ['snowpine', 'rock', 'snowpine', 'ice'], fire: ['rock', 'vent', 'dead', 'rock'], thunder: ['pillar', 'rock', 'crystal', 'pillar'], mist: ['pine', 'dead', 'pine', 'grass'], sword: ['sword', 'rock', 'sword', 'pillar'], blood: ['dead', 'bones', 'rock', 'dead'], void: ['crystal', 'crystal', 'rock', 'pillar'] },
  prop(g, k, x, y, s, R, t, v) {
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(20,20,20,.16)'; g.beginPath(); g.ellipse(6 * s, 0, 30 * s, 8 * s, 0, 0, 7); g.fill();
    const ink = R.ink, dk = (a) => Art.rgba(ink, a);
    if (k === 'pine' || k === 'snowpine') {
      g.strokeStyle = Art.mix(ink, '#5a4030', .3); g.lineWidth = 5 * s; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-4 * s, -30 * s, 6 * s, -60 * s, (v - .5) * 20 * s, -100 * s); g.stroke();
      for (let i = 0; i < 5; i++) { const yy = -40 * s - i * 16 * s, w = (34 - i * 5) * s, ox = (Art.hash(i, v * 99 | 0) - .5) * 14 * s + (v - .5) * i * 4 * s;
        const gr = g.createLinearGradient(0, yy - 10 * s, 0, yy + 8 * s); gr.addColorStop(0, Art.mix(ink, '#2e4a3a', .3)); gr.addColorStop(1, Art.rgba(Art.mix(ink, '#4a6a52', .4), .85));
        g.fillStyle = gr; g.beginPath(); g.ellipse(ox, yy, w, 9 * s, (Art.hash(i, 3) - .5) * .3, 0, 7); g.fill();
        if (k === 'snowpine') { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(ox, yy - 5 * s, w * .8, 4 * s, 0, 3.14, 6.28); g.fill(); }
        else { g.strokeStyle = 'rgba(240,235,220,.25)'; g.lineWidth = 1 * s; g.beginPath(); g.ellipse(ox, yy, w * .8, 6 * s, 0, 3.6, 5.8); g.stroke(); } }
    } else if (k === 'rock' || k === 'ice') {
      const w = (24 + v * 20) * s, h = w * .75, base = k === 'ice' ? '#b9d0dc' : Art.mix(R.ground, ink, .45);
      g.fillStyle = base; g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(-w * 1.05, -h * .8, -w * .3, -h); g.quadraticCurveTo(w * .4, -h * 1.15, w * .9, -h * .5); g.quadraticCurveTo(w * 1.1, -h * .1, w, 0); g.closePath(); g.fill();
      g.fillStyle = k === 'ice' ? 'rgba(70,110,140,.35)' : dk(.45); g.beginPath(); g.moveTo(w * .1, -h * .95); g.quadraticCurveTo(w * .6, -h * .7, w * .9, -h * .5); g.quadraticCurveTo(w * 1.1, -h * .1, w, 0); g.lineTo(w * .05, 0); g.quadraticCurveTo(w * .25, -h * .5, w * .1, -h * .95); g.fill();
      g.strokeStyle = 'rgba(255,250,235,.5)'; g.lineWidth = 1.5 * s; g.beginPath(); g.moveTo(-w * .9, -h * .5); g.quadraticCurveTo(-w * .7, -h * .95, -w * .3, -h); g.stroke();
      g.strokeStyle = dk(.55); g.lineWidth = 1.2 * s; g.beginPath(); g.moveTo(-w * .4, -h * .7); g.lineTo(-w * .2, -h * .3); g.lineTo(-w * .3, -h * .05); g.stroke();
      if (k === 'rock' && R.law === 'calm') { g.fillStyle = 'rgba(90,120,80,.5)'; g.beginPath(); g.ellipse(-w * .4, -h * .9, w * .3, 4 * s, 0, 0, 7); g.fill(); }
    } else if (k === 'grass' || k === 'reed') {
      g.strokeStyle = k === 'reed' ? Art.rgba('#5a6a3a', .8) : dk(.55); g.lineWidth = 1.6 * s;
      for (let i = 0; i < 11; i++) { const a = -1.9 + i * .12 + Math.sin(t * 1.5 + i) * .04, l = (20 + Art.hash(i, v * 50 | 0) * 22) * s * (k === 'reed' ? 1.6 : 1); g.beginPath(); g.moveTo((i - 5) * 2 * s, 0); g.quadraticCurveTo((i - 5) * 2 * s + Math.cos(a) * l * .5, Math.sin(a) * l * .6, (i - 5) * 2 * s + Math.cos(a) * l, Math.sin(a) * l); g.stroke(); }
      if (k === 'reed') { g.fillStyle = '#6a4a2a'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse((i - 1) * 6 * s, -40 * s - i * 4 * s, 2 * s, 6 * s, 0, 0, 7); g.fill(); } }
    } else if (k === 'dead') {
      g.strokeStyle = Art.mix(ink, '#3a2a20', .3); g.lineCap = 'round';
      const br = (x0, y0, a, l, w, d) => { if (d > 4) return; const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); br(x1, y1, a - .45 - Art.hash(d, v * 9 | 0) * .2, l * .68, w * .65, d + 1); br(x1, y1, a + .4, l * .62, w * .6, d + 1); };
      br(0, 0, -Math.PI / 2 + (v - .5) * .3, 38 * s, 6 * s, 0);
    } else if (k === 'pillar') {
      const h = (60 + v * 40) * s; g.fillStyle = Art.mix(R.ground, ink, .35); g.fillRect(-10 * s, -h, 20 * s, h); g.fillStyle = dk(.35); g.fillRect(3 * s, -h, 7 * s, h);
      g.fillStyle = Art.mix(R.ground, ink, .5); g.fillRect(-14 * s, -h - 6 * s, 28 * s, 8 * s); g.beginPath(); g.moveTo(-14 * s, -h - 6 * s); g.lineTo(-6 * s, -h - 14 * s); g.lineTo(8 * s, -h - 6 * s); g.fill();
      g.strokeStyle = dk(.5); g.lineWidth = 1 * s; g.beginPath(); g.moveTo(-6 * s, -h * .7); g.lineTo(0, -h * .5); g.lineTo(-4 * s, -h * .3); g.stroke();
      if (R.law === 'thunder') { g.strokeStyle = `rgba(170,160,255,${.4 + Math.sin(t * 3 + v * 9) * .3})`; g.beginPath(); g.moveTo(-2 * s, -h * .9); g.lineTo(2 * s, -h * .6); g.lineTo(-1 * s, -h * .4); g.stroke(); }
    } else if (k === 'crystal') {
      const col = R.law === 'void' ? '#c7b46a' : '#8a7fd1';
      for (let i = 0; i < 4; i++) { const h = (26 + Art.hash(i, v * 30 | 0) * 40) * s, x0 = (i - 1.5) * 9 * s, a = (i - 1.5) * .25;
        g.save(); g.translate(x0, 0); g.rotate(a); const gr = g.createLinearGradient(-6 * s, 0, 6 * s, 0); gr.addColorStop(0, Art.mix(col, '#ffffff', .5)); gr.addColorStop(1, Art.mix(col, '#101020', .4)); g.fillStyle = gr; g.beginPath(); g.moveTo(-6 * s, 0); g.lineTo(-5 * s, -h * .8); g.lineTo(0, -h); g.lineTo(5 * s, -h * .8); g.lineTo(6 * s, 0); g.fill(); g.restore(); }
      Art.orb(g, 0, -30 * s, 6 * s * (1 + Math.sin(t * 2 + v * 7) * .2), col);
    } else if (k === 'vent') {
      g.fillStyle = Art.mix(ink, '#000', .2); g.beginPath(); g.ellipse(0, -4 * s, 22 * s, 8 * s, 0, 0, 7); g.fill();
      const gr = g.createRadialGradient(0, -4 * s, 0, 0, -4 * s, 18 * s); gr.addColorStop(0, 'rgba(255,200,90,.9)'); gr.addColorStop(1, 'rgba(200,60,20,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, -4 * s, 18 * s, 6 * s, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(90,80,70,.3)'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(0, -8 * s); for (let k2 = 0; k2 < 5; k2++) g.quadraticCurveTo(Math.sin(t * 2 + k2) * 8 * s, -(16 + k2 * 12) * s, Math.sin(t + k2) * 5 * s, -(22 + k2 * 12) * s); g.stroke();
    } else if (k === 'sword') {
      for (let i = 0; i < 3; i++) { g.save(); g.translate((i - 1) * 12 * s, 0); g.rotate((Art.hash(i, v * 40 | 0) - .5) * .5); g.fillStyle = '#8a8f8c'; g.beginPath(); g.moveTo(-2.5 * s, 0); g.lineTo(0, -(40 + i * 8) * s); g.lineTo(2.5 * s, 0); g.fill(); g.fillStyle = '#5a4a32'; g.fillRect(-6 * s, -(40 + i * 8) * s, 12 * s, 3 * s); g.fillRect(-1.5 * s, -(52 + i * 8) * s, 3 * s, 12 * s); g.restore(); }
    } else if (k === 'bones') {
      g.fillStyle = '#e2d8c0'; g.beginPath(); g.ellipse(0, -8 * s, 12 * s, 9 * s, 0, 0, 7); g.fill(); g.fillStyle = '#2a1414'; g.beginPath(); g.arc(-4 * s, -9 * s, 2.5 * s, 0, 7); g.arc(4 * s, -9 * s, 2.5 * s, 0, 7); g.fill();
      g.strokeStyle = '#e2d8c0'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(10 * s, -2 * s); g.lineTo(30 * s, -6 * s); g.moveTo(-12 * s, -1 * s); g.lineTo(-28 * s, 2 * s); g.stroke();
    }
    g.restore();
  },
  /* ---------- 主角：同一人貫穿，8 方向 ---------- */
  dirVec(d) { const a = d * Math.PI / 4; return [Math.cos(a), Math.sin(a)]; },
  hero(g, x, y, s, dir, st) { // st: {t, mode:'idle'|'walk'|'atk'|'hurt'|'sit', a:攻擊進度, robe}
    const [dx, dy] = this.dirVec(dir), t = st.t || 0, mode = st.mode || 'idle';
    const back = dy < -.3, side = dx > .3 ? 1 : dx < -.3 ? -1 : 0, wf = .72 + .28 * Math.abs(dy);
    const ph = t * 9, walk = mode === 'walk' ? Math.sin(ph) : 0, bob = mode === 'walk' ? Math.abs(Math.sin(ph)) * 1.6 * s : Math.sin(t * 2) * .5 * s;
    const lean = mode === 'walk' ? dx * 1.5 * s : mode === 'hurt' ? -dx * 3 * s : 0;
    const R0 = st.robe || '#4f6266', Rl = Art.mix(R0, '#f1e9d8', .35), Rd = Art.mix(R0, '#0b0f10', .45), INK = 'rgba(18,22,24,.7)';
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(30,30,30,.22)'; g.beginPath(); g.ellipse(0, 0, 14 * s, 4.6 * s, 0, 0, 7); g.fill();
    if (mode === 'sit') { this.heroSit(g, s, t, st.robe); g.restore(); return; }
    g.translate(0, -bob);
    const atkA = mode === 'atk' ? U.cl(st.a || 0, 0, 1) : 0, swing = mode === 'atk' ? Math.sin(atkA * Math.PI) : 0;
    const fa = Math.atan2(dy * .62, dx || 1e-4); // 螢幕上的面向角
    const sw = side || 1; // 持劍手一側
    const shY = -38 * s, shX = 6.2 * s * wf;
    const sh = [{ x: -shX + lean, y: shY }, { x: shX + lean, y: shY }];
    const armSword = sh[sw > 0 ? 1 : 0], armOff = sh[sw > 0 ? 0 : 1];
    // 持劍手位置：待機斜持，攻擊時由後上方劈向前方
    const th = mode === 'atk' ? fa - 2.0 + atkA * 2.7 : fa + .9 * sw * (Math.abs(dx) > .3 ? 0 : 1) + .6, reach = (11 + swing * 4) * s;
    const hand = { x: armSword.x + Math.cos(th) * reach, y: armSword.y + 4 * s + Math.sin(th) * reach * .75 };
    const offHand = { x: armOff.x - sw * 1.5 * s + walk * dx * 2 * s, y: -25 * s - walk * 1.5 * s };
    const drawSleeve = (sh0, h0, far) => {
      g.strokeStyle = far ? Rd : R0; g.lineCap = 'round'; g.lineWidth = 4.6 * s;
      g.beginPath(); g.moveTo(sh0.x, sh0.y); g.quadraticCurveTo((sh0.x + h0.x) / 2 + (h0.x - sh0.x) * .1, (sh0.y + h0.y) / 2 + 2 * s, h0.x, h0.y); g.stroke();
      // 廣袖垂落
      const sway = Math.sin(t * 3 + h0.x) * 1.2 * s;
      g.fillStyle = far ? Rd : Rl; g.beginPath(); g.moveTo(h0.x - 2.6 * s, h0.y - 1 * s);
      g.quadraticCurveTo(h0.x - 4 * s + sway, h0.y + 6 * s, h0.x - 1 * s + sway, h0.y + 9 * s); g.quadraticCurveTo(h0.x + 2.5 * s + sway, h0.y + 5 * s, h0.x + 2.6 * s, h0.y - 1 * s); g.fill();
      g.strokeStyle = INK; g.lineWidth = .7 * s; g.stroke();
      g.fillStyle = '#ead9bf'; g.beginPath(); g.arc(h0.x, h0.y, 1.7 * s, 0, 7); g.fill();
    };
    const drawSword = () => {
      const sa = mode === 'atk' ? th + .3 : th - .9 * sw - .3;
      g.save(); g.translate(hand.x, hand.y); g.rotate(sa);
      if (swing > .15) { // 劍弧：墨色飛白
        g.rotate(-sa); const r = 22 * s; g.lineCap = 'round';
        for (let k = 0; k < 3; k++) { g.strokeStyle = k ? `rgba(246,236,206,${swing * (.5 - k * .15)})` : `rgba(30,34,36,${swing * .35})`; g.lineWidth = (5 - k * 1.5) * s; g.beginPath(); g.arc(armSword.x - hand.x, armSword.y - hand.y, r + k * 2 * s, th - 1.4, th + .1); g.stroke(); }
        g.rotate(sa);
      }
      const bl = g.createLinearGradient(0, -1.4 * s, 0, 1.4 * s); bl.addColorStop(0, '#fbf8ee'); bl.addColorStop(.5, '#cfd6d6'); bl.addColorStop(1, '#7f8c90');
      g.fillStyle = bl; g.beginPath(); g.moveTo(2 * s, -1.1 * s); g.lineTo(19 * s, -.6 * s); g.lineTo(22 * s, 0); g.lineTo(19 * s, .6 * s); g.lineTo(2 * s, 1.1 * s); g.fill();
      g.strokeStyle = 'rgba(60,70,74,.6)'; g.lineWidth = .5 * s; g.beginPath(); g.moveTo(3 * s, 0); g.lineTo(19 * s, 0); g.stroke();
      g.fillStyle = '#c9a45a'; g.beginPath(); g.ellipse(1.2 * s, 0, 1.1 * s, 2.8 * s, 0, 0, 7); g.fill();
      g.fillStyle = '#2b2420'; g.fillRect(-4.5 * s, -.8 * s, 5 * s, 1.6 * s);
      g.strokeStyle = '#8c2f22'; g.lineWidth = .9 * s; g.beginPath(); g.moveTo(-4.5 * s, 0); g.quadraticCurveTo(-7 * s, 2 * s + Math.sin(t * 5) * s, -8 * s, 5 * s); g.stroke();
      g.restore();
    };
    const hx0 = dx * 1.2 * s + lean * 1.1, hy0 = -44.5 * s;
    const drawHair = () => { const hx = hx0, hy = hy0;
    g.fillStyle = '#16191b'; g.beginPath(); g.moveTo(hx - 5.6 * s, hy - 1 * s); g.quadraticCurveTo(hx - 6.5 * s - dx * 2 * s, hy + 9 * s, hx - 3 * s - dx * 3 * s + Math.sin(t * 2.5) * s, hy + 13 * s); g.lineTo(hx + 3 * s - dx * 3 * s + Math.sin(t * 2.5) * s, hy + 13 * s); g.quadraticCurveTo(hx + 6.5 * s - dx * 2 * s, hy + 9 * s, hx + 5.6 * s, hy - 1 * s); g.fill();
    };
    if (!back) drawHair(); // 長髮在身後
    // 背面時先畫持劍手（被身體遮）
    if (back) { drawSleeve(armSword, hand, true); drawSword(); }
    else if (side) drawSleeve(armOff, offHand, true);
    // 腿與靴
    g.lineCap = 'round';
    for (const k of [-1, 1]) {
      const fx = dx * walk * k * 5 * s, fy = dy * walk * k * 2 * s - Math.max(0, walk * k) * 1.5 * s;
      g.strokeStyle = '#2b3033'; g.lineWidth = 3.2 * s; g.beginPath(); g.moveTo(k * 2.8 * s * wf + lean * .5, -12 * s); g.lineTo(k * 3.2 * s * wf + fx, -1.5 * s + fy); g.stroke();
      g.fillStyle = '#1d2022'; g.beginPath(); g.ellipse(k * 3.2 * s * wf + fx + dx * 1.2 * s, -.8 * s + fy, 2.4 * s, 1.3 * s, 0, 0, 7); g.fill();
    }
    // 外袍：下擺隨步伐與風擺動
    const hem = Math.sin(t * 3) * 1.3 * s - walk * dx * 2 * s, hw = 11.5 * s * wf + Math.abs(walk) * 1.2 * s;
    const robe = g.createLinearGradient(-hw, -40 * s, hw, -6 * s); robe.addColorStop(0, Rl); robe.addColorStop(.5, R0); robe.addColorStop(1, Rd);
    g.fillStyle = robe; g.beginPath();
    g.moveTo(-6.5 * s * wf + lean, -39 * s);
    g.bezierCurveTo(-9 * s * wf + lean, -28 * s, -hw + hem, -16 * s, -hw + hem * 1.4, -7.5 * s);
    g.quadraticCurveTo(-hw * .35 + hem, -5.2 * s, 0 + hem, -6.5 * s); g.quadraticCurveTo(hw * .35 + hem, -5 * s, hw + hem * 1.4, -7.5 * s);
    g.bezierCurveTo(hw + hem, -16 * s, 9 * s * wf + lean, -28 * s, 6.5 * s * wf + lean, -39 * s);
    g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = .9 * s; g.stroke();
    // 內襯白袍（正面開襟可見）
    if (!back) {
      g.fillStyle = '#ece3cf'; const ox = side * 2 * s + lean;
      g.beginPath(); g.moveTo(ox - 1.6 * s, -36 * s); g.lineTo(ox + 1.6 * s, -36 * s); g.lineTo(ox + 2.6 * s + hem * .6, -6.8 * s); g.lineTo(ox - 2.6 * s + hem * .6, -6.8 * s); g.fill();
      g.strokeStyle = '#ece3cf'; g.lineWidth = 1.5 * s; g.beginPath(); g.moveTo(-4.2 * s * wf + lean, -38.5 * s); g.lineTo(ox, -30 * s); g.lineTo(4.2 * s * wf + lean, -38.5 * s); g.stroke();
    }
    // 衣褶乾筆
    g.strokeStyle = 'rgba(18,24,26,.35)'; g.lineWidth = .8 * s;
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 3.5 * s * wf + lean, -24 * s); g.quadraticCurveTo(k * 5.5 * s * wf + hem, -16 * s, k * 7 * s * wf + hem * 1.2, -8 * s); g.stroke(); }
    // 腰帶、玉佩
    g.fillStyle = '#b8924a'; g.beginPath(); g.moveTo(-7.4 * s * wf + lean, -27.5 * s); g.lineTo(7.4 * s * wf + lean, -27.5 * s); g.lineTo(7.1 * s * wf + lean, -24.8 * s); g.lineTo(-7.1 * s * wf + lean, -24.8 * s); g.fill();
    g.fillStyle = '#e2c983'; g.fillRect(-7.2 * s * wf + lean, -27.3 * s, 14.4 * s * wf, .7 * s);
    if (!back) { const px = (side ? side * 4 : 3.5) * s + lean; g.fillStyle = '#9cc4a8'; g.beginPath(); g.arc(px, -21.5 * s, 1.5 * s, 0, 7); g.fill(); g.strokeStyle = '#8c2f22'; g.lineWidth = .8 * s; g.beginPath(); g.moveTo(px, -20 * s); g.lineTo(px + Math.sin(t * 4) * .8 * s, -15 * s); g.stroke(); }
    // 前側手臂與劍
    if (!back) { if (!side) drawSleeve(armOff, offHand, false); drawSleeve(armSword, hand, false); drawSword(); }
    else drawSleeve(armOff, offHand, false);
    // 頸與頭
    const hx = dx * 1.2 * s + lean * 1.1, hy = -44.5 * s;
    g.fillStyle = '#e0cdb0'; g.fillRect(hx - 1.6 * s, hy + 4 * s, 3.2 * s, 3 * s);
    if (back) drawHair();
    const face = g.createLinearGradient(hx - 5 * s, hy, hx + 5 * s, hy); face.addColorStop(0, '#f2e4cc'); face.addColorStop(1, '#dcc6a6');
    g.fillStyle = face; g.beginPath(); g.ellipse(hx, hy, 5.2 * s, 6 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#16191b';
    if (back) { g.beginPath(); g.ellipse(hx, hy - .3 * s, 5.6 * s, 6.3 * s, 0, 0, 7); g.fill(); }
    else {
      g.beginPath(); g.moveTo(hx - 5.6 * s, hy - .5 * s); g.quadraticCurveTo(hx - 5 * s, hy - 7.6 * s, hx + dx * s, hy - 6.6 * s); g.quadraticCurveTo(hx + 5.2 * s, hy - 7.4 * s, hx + 5.6 * s, hy - .5 * s);
      g.quadraticCurveTo(hx + 3 * s + dx * 2 * s, hy - 4.6 * s, hx + dx * 1.5 * s, hy - 4.4 * s); g.quadraticCurveTo(hx - 3 * s + dx * 2 * s, hy - 4.6 * s, hx - 5.6 * s, hy - .5 * s); g.fill();
      // 眉眼：細筆
      const ex = dx * 2.2 * s; g.strokeStyle = '#16191b'; g.lineWidth = .75 * s;
      for (const k of [-1, 1]) { if (side && k === -side && Math.abs(dx) > .85) continue; const cx = hx + ex + k * 2.1 * s;
        g.beginPath(); g.moveTo(cx - 1.2 * s, hy - 2 * s); g.lineTo(cx + 1.2 * s, hy - 2.3 * s); g.stroke();
        g.beginPath(); g.ellipse(cx, hy - .1 * s, 1.05 * s, mode === 'hurt' ? .2 * s : .55 * s, 0, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(140,60,50,.6)'; g.lineWidth = .6 * s; g.beginPath(); g.moveTo(hx + ex - .8 * s, hy + 3 * s); g.lineTo(hx + ex + .8 * s, hy + 3 * s); g.stroke();
    }
    // 髮冠、玉簪、髮帶
    g.fillStyle = '#16191b'; g.beginPath(); g.ellipse(hx - dx * 1.2 * s, hy - 7.2 * s, 2.7 * s, 2.5 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#c9a45a'; g.fillRect(hx - dx * 1.2 * s - 2 * s, hy - 6.2 * s, 4 * s, 1 * s);
    g.strokeStyle = '#e6d6a6'; g.lineWidth = .9 * s; g.beginPath(); g.moveTo(hx - 4.2 * s, hy - 7.8 * s); g.lineTo(hx + 4.2 * s, hy - 6.8 * s); g.stroke();
    const wd = (mode === 'walk' ? 1.6 : 1), rb = -dx || .4;
    for (const k of [0, 1]) { g.strokeStyle = k ? '#b8924a' : '#ece3cf'; g.lineWidth = (k ? .9 : 1.2) * s; g.beginPath(); g.moveTo(hx - dx * 1.5 * s, hy - 6 * s);
      g.bezierCurveTo(hx + rb * 3.5 * s * wd, hy - 4 * s + Math.sin(t * 4 + k) * s, hx + rb * 6 * s * wd, hy + 3 * s + Math.sin(t * 4 + 1 + k) * 1.5 * s, hx + rb * (7 + k * 1.5) * s * wd, hy + (10 + k * 2) * s); g.stroke(); }
    g.restore();
  },
  heroSit(g, s, t, robeCol) {
    const br = Math.sin(t * 1.3) * .8 * s;
    // 蒲團
    g.fillStyle = '#8a6b3e'; g.beginPath(); g.ellipse(0, -2 * s, 15 * s, 5 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#a7854f'; g.beginPath(); g.ellipse(0, -3.5 * s, 13 * s, 3.6 * s, 0, 0, 7); g.fill();
    const robe = g.createLinearGradient(0, -36 * s, 0, -4 * s); robe.addColorStop(0, Art.mix(robeCol || '#4f6266', '#f1e9d8', .3)); robe.addColorStop(1, Art.mix(robeCol || '#4f6266', '#0b0f10', .4));
    g.fillStyle = robe; g.beginPath(); g.moveTo(-6 * s, -34 * s - br); g.bezierCurveTo(-10 * s, -22 * s, -16 * s, -12 * s, -15 * s, -5 * s);
    g.quadraticCurveTo(0, -1 * s, 15 * s, -5 * s); g.bezierCurveTo(16 * s, -12 * s, 10 * s, -22 * s, 6 * s, -34 * s - br); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(20,28,30,.45)'; g.lineWidth = .9 * s; g.beginPath(); g.moveTo(-12 * s, -9 * s); g.quadraticCurveTo(0, -14 * s, 12 * s, -9 * s); g.stroke();
    g.strokeStyle = '#efe3c8'; g.lineWidth = 1.4 * s; g.beginPath(); g.moveTo(-4 * s, -34 * s - br); g.lineTo(0, -26 * s); g.lineTo(4 * s, -34 * s - br); g.stroke();
    g.fillStyle = '#c9a45a'; g.fillRect(-7 * s, -24 * s, 14 * s, 2.4 * s);
    g.fillStyle = '#e8d6bc'; g.beginPath(); g.ellipse(0, -14 * s, 4 * s, 2 * s, 0, 0, 7); g.fill(); // 結印雙手
    g.fillStyle = '#ecdcc3'; g.beginPath(); g.ellipse(0, -40 * s - br, 5.6 * s, 6.2 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#1e2124'; g.beginPath(); g.ellipse(0, -43.2 * s - br, 6 * s, 3.6 * s, 0, 3.14, 6.28); g.fill();
    g.beginPath(); g.ellipse(0, -47 * s - br, 2.8 * s, 2.4 * s, 0, 0, 7); g.fill();
    g.fillRect(-2.6 * s, -40 * s - br, 1.8 * s, .6 * s); g.fillRect(.8 * s, -40 * s - br, 1.8 * s, .6 * s); // 閉目
    g.strokeStyle = '#d9c38a'; g.lineWidth = 1 * s; g.beginPath(); g.moveTo(-4 * s, -47.5 * s - br); g.lineTo(4 * s, -46.5 * s - br); g.stroke();
  },
  /* ---------- 妖獸 ---------- */
  beast(g, kind, x, y, s, dir, st, col, elite) {
    const B = D.BEAST[kind] || D.GIANT, body = B.body, c = col || B.col;
    const [dx, dy] = this.dirVec(dir), t = st.t || 0, mode = st.mode || 'walk';
    g.save(); g.translate(x, y);
    if (mode === 'hurt') g.translate((Math.random() - .5) * 4 * s, 0);
    g.fillStyle = 'rgba(25,25,25,.22)'; g.beginPath(); g.ellipse(0, 0, 18 * s, 5.5 * s, 0, 0, 7); g.fill();
    if (elite) { const gr = g.createRadialGradient(0, -12 * s, 2, 0, -12 * s, 34 * s); gr.addColorStop(0, 'rgba(200,150,60,.0)'); gr.addColorStop(.6, 'rgba(200,150,60,.18)'); gr.addColorStop(1, 'rgba(200,150,60,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, -12 * s, 34 * s, 0, 7); g.fill(); }
    const fn = this['b_' + body] || this.b_quad; fn.call(this, g, s, dx, dy, t, mode, c, st.a || 0, kind);
    g.restore();
  },
  inkFill(g, c, y0, y1, s) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, Art.mix(c, '#101010', .45)); gr.addColorStop(.6, c); gr.addColorStop(1, Art.mix(c, '#f1e9d8', .35)); return gr; },
  eye(g, x, y, r, col = '#e8b04a') { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r * 1.3, r, 0, 0, 7); g.fill(); g.fillStyle = '#140c08'; g.beginPath(); g.ellipse(x, y, r * .35, r * .8, 0, 0, 7); g.fill(); },
  b_quad(g, s, dx, dy, t, mode, c, a, kind) {
    const side = dx >= 0 ? 1 : -1, len = .35 + .65 * Math.abs(dx), gait = mode === 'walk' ? t * 10 : 0, lunge = mode === 'atk' ? Math.sin(a * Math.PI) : 0;
    const bw = 17 * s * len + 6 * s, by = -16 * s;
    const head = () => {
      const front = Math.abs(dx) <= .3 && dy > 0;
      const hx = side * (bw + 2 * s + lunge * 6 * s) * (Math.abs(dx) > .3 ? 1 : 0), hy = by - 4 * s + dy * 6 * s + (front ? lunge * 4 * s : 0);
      if (front) { // 正面：鬃毛環繞、獠牙外露，更具壓迫感
        g.fillStyle = Art.mix(c, '#080808', .55); g.beginPath();
        for (let i = 0; i <= 16; i++) { const a = Math.PI * (1.05 + i / 16 * .9) - Math.PI * .05, r = (i % 2 ? 11 : 15) * s; g.lineTo(hx + Math.cos(a) * r * 1.15, hy + 1 * s + Math.sin(a) * r); }
        g.lineTo(hx + 12 * s, hy + 8 * s); g.lineTo(hx - 12 * s, hy + 8 * s); g.fill();
      }
      g.fillStyle = this.inkFill(g, c, hy - 9 * s, hy + 8 * s);
      g.beginPath(); g.ellipse(hx, hy, 8 * s, 7 * s, 0, 0, 7); g.fill();
      // 吻部
      g.beginPath(); g.ellipse(hx + side * 7 * s * Math.abs(dx), hy + 2 * s + dy * 2 * s, 5.5 * s, 4 * s, 0, 0, 7); g.fill();
      // 耳／角
      g.fillStyle = Art.mix(c, '#0d0d0d', .5);
      if (kind === 'boar' || kind === 'bear') { g.beginPath(); g.arc(hx - 4 * s, hy - 6 * s, 2.5 * s, 0, 7); g.arc(hx + 4 * s, hy - 6 * s, 2.5 * s, 0, 7); g.fill(); }
      else { g.beginPath(); g.moveTo(hx - 5 * s, hy - 4 * s); g.lineTo(hx - 3 * s - side * 2 * s, hy - 13 * s); g.lineTo(hx - 1 * s, hy - 5 * s); g.fill(); g.beginPath(); g.moveTo(hx + 1 * s, hy - 5 * s); g.lineTo(hx + 3 * s - side * 2 * s, hy - 13 * s); g.lineTo(hx + 5 * s, hy - 4 * s); g.fill(); }
      if (kind === 'boar') { g.strokeStyle = '#efe6d0'; g.lineWidth = 1.6 * s; g.beginPath(); g.arc(hx + side * 9 * s, hy + 4 * s, 3 * s, 3.5, 5.6); g.stroke(); }
      if (kind === 'lizard') { g.fillStyle = '#e46a2c'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(hx - side * (2 + i * 3) * s, hy - 6 * s); g.lineTo(hx - side * (3 + i * 3) * s, hy - 11 * s); g.lineTo(hx - side * (5 + i * 3) * s, hy - 5 * s); g.fill(); } }
      if (dy > -.3) { this.eye(g, hx + side * 3 * s * Math.abs(dx) + 2.5 * s * (1 - Math.abs(dx)), hy - 1.5 * s, 1.5 * s); if (Math.abs(dx) < .6) this.eye(g, hx - 2.5 * s, hy - 1.5 * s, 1.5 * s); }
      if (mode === 'atk') { g.fillStyle = '#5b1a14'; g.beginPath(); g.ellipse(hx + side * 9 * s * Math.abs(dx), hy + 4 * s, 3 * s, 2 * s * lunge + .5, 0, 0, 7); g.fill(); }
      if (front) { g.fillStyle = '#e9e0c8'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(hx + k * 2.6 * s, hy + 4 * s); g.lineTo(hx + k * 2 * s, hy + (8 + lunge * 3) * s); g.lineTo(hx + k * 1.2 * s, hy + 4 * s); g.fill(); }
        g.fillStyle = '#1a1210'; g.beginPath(); g.ellipse(hx, hy + 1.5 * s, 1.8 * s, 1.1 * s, 0, 0, 7); g.fill(); }
    };
    if (dy < -.3) head();
    // 腿
    g.strokeStyle = Art.mix(c, '#0b0b0b', .55); g.lineCap = 'round'; g.lineWidth = 3.6 * s;
    const legs = [[-1, 0], [1, Math.PI], [-1, Math.PI], [1, 0]];
    legs.forEach(([k, ph], i) => { const lx = (i < 2 ? -1 : 1) * bw * .6 * (Math.abs(dx) > .3 ? 1 : .35) + k * 2 * s, sw = Math.sin(gait + ph) * 4 * s; g.beginPath(); g.moveTo(lx, by + 4 * s); g.lineTo(lx + sw * side, -1 * s - Math.max(0, Math.cos(gait + ph)) * 2 * s); g.stroke(); });
    // 身軀
    g.fillStyle = this.inkFill(g, c, by - 10 * s, by + 10 * s);
    g.beginPath(); g.ellipse(lunge * side * 3 * s, by, Math.abs(dx) <= .3 ? bw * 1.35 : bw, Math.abs(dx) <= .3 ? 12 * s : 10 * s, 0, 0, 7); g.fill();
    // 鬃毛乾筆
    g.strokeStyle = Art.rgba('#0e0e0e', .35); g.lineWidth = 1.2 * s;
    for (let i = 0; i < 9; i++) { const u = -bw * .8 + i * bw * .2; g.beginPath(); g.moveTo(u, by - 8 * s); g.quadraticCurveTo(u - side * 3 * s, by - 13 * s - (i % 3) * s, u - side * 6 * s, by - 9 * s); g.stroke(); }
    g.strokeStyle = 'rgba(250,240,220,.3)'; g.beginPath(); g.ellipse(0, by + 2 * s, bw * .8, 6 * s, 0, .3, 2.8); g.stroke();
    // 尾
    g.strokeStyle = Art.mix(c, '#0b0b0b', .3); g.lineWidth = 3 * s; g.beginPath(); g.moveTo(-side * bw * .9, by - 2 * s); g.quadraticCurveTo(-side * (bw + 8 * s), by - 10 * s + Math.sin(t * 5) * 3 * s, -side * (bw + 12 * s), by - 4 * s); g.stroke();
    if (dy >= -.3) head();
  },
  b_bird(g, s, dx, dy, t, mode, c) {
    const side = dx >= 0 ? 1 : -1, flap = Math.sin(t * 12), hov = -26 * s + Math.sin(t * 3) * 3 * s;
    g.fillStyle = 'rgba(25,25,25,.12)';
    g.translate(0, hov);
    const wing = (k) => { g.fillStyle = Art.mix(c, '#101010', .35); g.beginPath(); g.moveTo(0, -2 * s); g.quadraticCurveTo(k * 14 * s, -14 * s * flap - 6 * s, k * 26 * s, -6 * s * flap - 2 * s); g.quadraticCurveTo(k * 16 * s, 2 * s, 0, 4 * s); g.fill();
      g.strokeStyle = 'rgba(240,230,210,.35)'; g.lineWidth = .8 * s; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(k * i * 5 * s, 0); g.lineTo(k * (i * 5 + 6) * s, -5 * s * flap); g.stroke(); } };
    wing(-1);
    g.fillStyle = this.inkFill(g, c, -8 * s, 8 * s); g.beginPath(); g.ellipse(0, 0, 10 * s, 6.5 * s, side * .2, 0, 7); g.fill();
    g.fillStyle = Art.mix(c, '#000', .4); g.beginPath(); g.moveTo(-side * 8 * s, 0); g.lineTo(-side * 18 * s, -3 * s); g.lineTo(-side * 17 * s, 4 * s); g.fill(); // 尾羽
    g.fillStyle = this.inkFill(g, c, -12 * s, 0); g.beginPath(); g.arc(side * 9 * s, -4 * s, 5 * s, 0, 7); g.fill();
    g.fillStyle = '#d9a23a'; g.beginPath(); g.moveTo(side * 13 * s, -5 * s); g.lineTo(side * 20 * s, -2 * s); g.lineTo(side * 13 * s, -1.5 * s); g.fill();
    this.eye(g, side * 10.5 * s, -5 * s, 1.3 * s, '#f0c050');
    wing(1);
  },
  b_snake(g, s, dx, dy, t, mode, c, a) {
    const side = dx >= 0 ? 1 : -1, n = 12, lunge = mode === 'atk' ? Math.sin(a * Math.PI) : 0;
    for (let i = n; i >= 0; i--) {
      const u = i / n, x = -side * (u * 34 - 12) * s, y = -6 * s + Math.sin(t * 6 + u * 6) * 4 * s - (i === 0 ? 10 * s + lunge * 6 * s : 0);
      const r = (6 - u * 3.5) * s;
      g.fillStyle = this.inkFill(g, c, y - r, y + r); g.beginPath(); g.ellipse(x + (i === 0 ? side * lunge * 8 * s : 0), y, r * 1.2, r, 0, 0, 7); g.fill();
      if (i % 2 === 0 && i) { g.strokeStyle = 'rgba(230,240,200,.25)'; g.lineWidth = .8 * s; g.beginPath(); g.arc(x, y, r * .7, 3.6, 5.8); g.stroke(); }
    }
    const hx = side * (12 + lunge * 8) * s, hy = -16 * s - lunge * 6 * s;
    g.fillStyle = this.inkFill(g, c, hy - 6 * s, hy + 6 * s); g.beginPath(); g.ellipse(hx + side * 3 * s, hy, 8 * s, 5.5 * s, side * .2, 0, 7); g.fill();
    this.eye(g, hx + side * 5 * s, hy - 2 * s, 1.4 * s, '#d8e05a');
    g.strokeStyle = '#b3352c'; g.lineWidth = 1 * s; g.beginPath(); g.moveTo(hx + side * 10 * s, hy + 1 * s); g.lineTo(hx + side * 15 * s, hy + 2 * s + Math.sin(t * 20) * 1.5 * s); g.stroke();
  },
  b_spider(g, s, dx, dy, t, mode, c) {
    g.strokeStyle = Art.mix(c, '#000', .4); g.lineWidth = 2 * s; g.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const k = i < 4 ? -1 : 1, j = i % 4, ph = t * 12 + i * 1.3, by = -12 * s; const kx = k * (8 + j * 2) * s, ky = by - 10 * s + Math.sin(ph) * 2 * s; g.beginPath(); g.moveTo(k * 3 * s, by - 2 * s + j * 1.5 * s); g.quadraticCurveTo(kx, ky, k * (14 + j * 3) * s + Math.sin(ph) * 2 * s, -1 * s); g.stroke(); }
    g.fillStyle = this.inkFill(g, c, -30 * s, -4 * s); g.beginPath(); g.ellipse(-Math.sign(dx || 1) * 6 * s, -16 * s, 11 * s, 9 * s, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(220,210,190,.55)'; g.beginPath(); g.ellipse(-Math.sign(dx || 1) * 6 * s, -18 * s, 4 * s, 5 * s, 0, 0, 7); g.fill(); // 鬼面紋
    g.fillStyle = '#1a1112'; g.beginPath(); g.arc(-Math.sign(dx || 1) * 7.5 * s, -19 * s, 1 * s, 0, 7); g.arc(-Math.sign(dx || 1) * 4.5 * s, -19 * s, 1 * s, 0, 7); g.fill();
    g.fillStyle = this.inkFill(g, c, -20 * s, -6 * s); g.beginPath(); g.ellipse(Math.sign(dx || 1) * 6 * s, -12 * s, 6 * s, 5 * s, 0, 0, 7); g.fill();
    for (let i = 0; i < 3; i++) this.eye(g, Math.sign(dx || 1) * (4 + i * 2) * s, -14 * s, .9 * s, '#e04a3a');
  },
  b_golem(g, s, dx, dy, t, mode, c, a) {
    const side = dx >= 0 ? 1 : -1, step = mode === 'walk' ? Math.sin(t * 5) : 0, sm = mode === 'atk' ? Math.sin(a * Math.PI) : 0;
    const rock = (x, y, w, h) => { g.fillStyle = this.inkFill(g, c, y - h, y + h); g.beginPath(); g.moveTo(x - w, y + h * .3); g.lineTo(x - w * .7, y - h); g.lineTo(x + w * .8, y - h * .9); g.lineTo(x + w, y + h * .4); g.lineTo(x + w * .3, y + h); g.lineTo(x - w * .6, y + h * .9); g.closePath(); g.fill(); g.strokeStyle = 'rgba(250,240,220,.25)'; g.lineWidth = 1 * s; g.beginPath(); g.moveTo(x - w * .7, y - h); g.lineTo(x + w * .8, y - h * .9); g.stroke(); };
    rock(-7 * s, -6 * s - step * 2 * s, 5 * s, 6 * s); rock(7 * s, -6 * s + step * 2 * s, 5 * s, 6 * s);
    rock(0, -24 * s, 15 * s, 12 * s);
    rock(-side * 16 * s, -24 * s, 5 * s, 8 * s); rock(side * (16 + sm * 8) * s, -26 * s + sm * 10 * s, 6 * s, 8 * s);
    rock(side * 2 * s, -40 * s, 7 * s, 6 * s);
    g.strokeStyle = 'rgba(140,200,255,.75)'; g.lineWidth = 1.2 * s; g.beginPath(); g.moveTo(-6 * s, -30 * s); g.lineTo(-1 * s, -22 * s); g.lineTo(4 * s, -27 * s); g.lineTo(8 * s, -18 * s); g.stroke();
    if (dy > -.3) { g.fillStyle = '#9fd4ff'; g.fillRect(side * 2 * s - 3 * s, -41 * s, 2 * s, 1.5 * s); g.fillRect(side * 2 * s + 1.5 * s, -41 * s, 2 * s, 1.5 * s); }
  },
  b_demon(g, s, dx, dy, t, mode, c, a) {
    const side = dx >= 0 ? 1 : -1, w = mode === 'walk' ? Math.sin(t * 8) : 0, cl = mode === 'atk' ? Math.sin(a * Math.PI) : 0;
    g.strokeStyle = Art.mix(c, '#000', .5); g.lineWidth = 3.6 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-3 * s, -16 * s); g.lineTo(-4 * s + w * 4 * s, 0); g.moveTo(3 * s, -16 * s); g.lineTo(4 * s - w * 4 * s, 0); g.stroke();
    // 破爛披風
    g.fillStyle = Art.mix(c, '#000', .3); g.beginPath(); g.moveTo(-8 * s, -38 * s); g.lineTo(-side * 16 * s, -8 * s + Math.sin(t * 4) * 2 * s);
    for (let i = 0; i < 5; i++) g.lineTo(-side * (16 - i * 5) * s, (-8 + (i % 2) * 5) * s); g.lineTo(8 * s, -38 * s); g.fill();
    g.fillStyle = this.inkFill(g, c, -42 * s, -14 * s); g.beginPath(); g.ellipse(side * 2 * s, -28 * s, 9 * s, 13 * s, side * .25, 0, 7); g.fill();
    g.strokeStyle = this.inkFill(g, c, -40, 0); g.lineWidth = 3 * s; g.beginPath(); g.moveTo(side * 6 * s, -34 * s); g.quadraticCurveTo(side * (14 + cl * 8) * s, -30 * s, side * (16 + cl * 10) * s, -20 * s + cl * 6 * s); g.stroke();
    g.strokeStyle = '#e9dcc0'; g.lineWidth = 1 * s; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(side * (16 + cl * 10) * s, -20 * s + cl * 6 * s); g.lineTo(side * (20 + cl * 10) * s, -18 * s + i * 2 * s + cl * 6 * s); g.stroke(); }
    g.fillStyle = this.inkFill(g, c, -50 * s, -38 * s); g.beginPath(); g.arc(side * 4 * s, -44 * s, 6 * s, 0, 7); g.fill();
    g.fillStyle = '#d8cfb8'; g.beginPath(); g.moveTo(side * 1 * s, -48 * s); g.quadraticCurveTo(-side * 4 * s, -56 * s, -side * 2 * s, -60 * s); g.lineTo(side * 3 * s, -49 * s); g.fill();
    g.beginPath(); g.moveTo(side * 7 * s, -48 * s); g.quadraticCurveTo(side * 10 * s, -56 * s, side * 13 * s, -59 * s); g.lineTo(side * 9 * s, -47 * s); g.fill();
    if (dy > -.3) { this.eye(g, side * 6 * s, -45 * s, 1.3 * s, '#ff5a3a'); if (Math.abs(dx) < .7) this.eye(g, side * 2 * s, -45 * s, 1.3 * s, '#ff5a3a'); }
  },
  /* 蠻荒巨獸：一座會呼吸的山 */
  b_giant(g, s, dx, dy, t, mode, c, a) {
    const side = dx >= 0 ? 1 : -1, br = Math.sin(t * 1.2) * 2 * s, sm = mode === 'atk' ? Math.sin(a * Math.PI) : 0;
    // 四肢
    for (const k of [-1, 1]) { g.fillStyle = this.inkFill(g, c, -40 * s, 0); g.beginPath(); g.moveTo(k * 26 * s, -30 * s); g.quadraticCurveTo(k * 34 * s, -12 * s, k * 30 * s, 0); g.lineTo(k * 18 * s, 0); g.quadraticCurveTo(k * 18 * s, -14 * s, k * 14 * s, -30 * s); g.fill();
      g.fillStyle = '#e2d6bb'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(k * (19 + i * 4) * s, 0); g.lineTo(k * (20 + i * 4) * s, 4 * s); g.lineTo(k * (22 + i * 4) * s, 0); g.fill(); } }
    // 背脊如山
    g.fillStyle = this.inkFill(g, c, -90 * s, -20 * s); g.beginPath(); g.moveTo(-44 * s, -26 * s);
    g.bezierCurveTo(-40 * s, -70 * s - br, -10 * s, -92 * s - br, 8 * s, -86 * s - br); g.bezierCurveTo(30 * s, -80 * s - br, 46 * s, -60 * s, 44 * s, -26 * s); g.quadraticCurveTo(0, -14 * s, -44 * s, -26 * s); g.fill();
    // 背上石脊與樹
    g.fillStyle = Art.mix(c, '#000', .45);
    for (let i = 0; i < 6; i++) { const u = -30 + i * 12; g.beginPath(); g.moveTo(u * s, -80 * s + Math.abs(u) * .5 * s - br); g.lineTo((u + 4) * s, -100 * s + Math.abs(u) * .6 * s - br); g.lineTo((u + 8) * s, -78 * s + Math.abs(u) * .5 * s - br); g.fill(); }
    g.strokeStyle = 'rgba(245,235,215,.25)'; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(-36 * s, -60 * s); g.quadraticCurveTo(0, -84 * s - br, 36 * s, -58 * s); g.stroke();
    // 頭
    const hx = side * (40 + sm * 10) * s, hy = -46 * s + sm * 8 * s;
    g.fillStyle = this.inkFill(g, c, hy - 20 * s, hy + 20 * s); g.beginPath(); g.ellipse(hx, hy, 20 * s, 16 * s, side * .2, 0, 7); g.fill();
    g.fillStyle = '#d8cdb2'; g.beginPath(); g.moveTo(hx - side * 6 * s, hy - 12 * s); g.quadraticCurveTo(hx - side * 18 * s, hy - 40 * s, hx - side * 2 * s, hy - 46 * s); g.lineTo(hx + side * 2 * s, hy - 14 * s); g.fill();
    g.beginPath(); g.moveTo(hx + side * 8 * s, hy - 10 * s); g.quadraticCurveTo(hx + side * 24 * s, hy - 32 * s, hx + side * 16 * s, hy - 40 * s); g.lineTo(hx + side * 14 * s, hy - 8 * s); g.fill();
    this.eye(g, hx + side * 8 * s, hy - 4 * s, 3 * s, '#ff7a2a');
    g.fillStyle = '#2a0c08'; g.beginPath(); g.ellipse(hx + side * 12 * s, hy + 8 * s, 8 * s, 2 * s + sm * 5 * s, 0, 0, 7); g.fill();
  },
  /* 巨爪（第一人稱局部） */
  claw(g, W, H, t, sm, c) {
    const x = W * .5, y = H * (1.05 - sm * .35);
    g.save(); g.translate(x, y); const s = Math.max(W, H) / 120;
    g.fillStyle = this.inkFill(g, c, -60 * s, 20 * s); g.beginPath(); g.moveTo(-50 * s, 40 * s); g.bezierCurveTo(-45 * s, -20 * s, 45 * s, -24 * s, 52 * s, 40 * s); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3 * s; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 14 * s, -8 * s); g.lineTo(i * 18 * s, 30 * s); g.stroke(); }
    for (let i = -2; i <= 2; i++) { g.fillStyle = '#e4d9bf'; g.beginPath(); g.moveTo(i * 18 * s - 5 * s, -14 * s + Math.abs(i) * 4 * s); g.quadraticCurveTo(i * 22 * s, -50 * s, i * 26 * s + 4 * s, -62 * s + Math.abs(i) * 8 * s); g.quadraticCurveTo(i * 20 * s + 6 * s, -30 * s, i * 18 * s + 6 * s, -12 * s + Math.abs(i) * 4 * s); g.fill(); g.strokeStyle = 'rgba(80,60,40,.5)'; g.lineWidth = 1.5 * s; g.stroke(); }
    g.restore();
  },
  /* ---------- 特效 ---------- */
  flySword(g, x, y, ang, s, alpha = 1) {
    g.save(); g.translate(x, y); g.rotate(ang); g.globalAlpha = alpha;
    const tr = g.createLinearGradient(-40 * s, 0, 0, 0); tr.addColorStop(0, 'rgba(240,220,160,0)'); tr.addColorStop(1, 'rgba(240,220,160,.55)');
    g.fillStyle = tr; g.beginPath(); g.moveTo(-40 * s, 0); g.lineTo(0, -2.2 * s); g.lineTo(0, 2.2 * s); g.fill();
    const bl = g.createLinearGradient(0, -2, 0, 2); bl.addColorStop(0, '#fffdf4'); bl.addColorStop(1, '#a9b6ba');
    g.fillStyle = bl; g.beginPath(); g.moveTo(-2 * s, -1.6 * s); g.lineTo(16 * s, 0); g.lineTo(-2 * s, 1.6 * s); g.fill();
    g.fillStyle = '#c9a45a'; g.fillRect(-4 * s, -3 * s, 2 * s, 6 * s); g.fillStyle = '#3a4a4e'; g.fillRect(-9 * s, -1 * s, 5 * s, 2 * s);
    g.restore();
  },
  bolt(g, x0, y0, x1, y1, w, a = 1, seed = 1) {
    let r = seed; const rn = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    const pts = [[x0, y0]], n = 9; for (let i = 1; i < n; i++) { const u = i / n; pts.push([x0 + (x1 - x0) * u + (rn() - .5) * w * 6, y0 + (y1 - y0) * u + (rn() - .5) * w]); } pts.push([x1, y1]);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [lw, col] of [[w * 2.4, `rgba(170,150,255,${.25 * a})`], [w, `rgba(220,215,255,${.85 * a})`], [w * .35, `rgba(255,255,255,${a})`]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
    g.restore();
  },
  fireCrow(g, x, y, ang, s, t) {
    g.save(); g.translate(x, y); g.rotate(ang);
    for (let i = 1; i <= 6; i++) Art.orb(g, -i * 5 * s, Math.sin(t * 14 + i) * 2 * s, (2.6 - i * .3) * s, i % 2 ? '#e8783a' : '#f0b050'); // 火尾
    const gr = g.createRadialGradient(2 * s, 0, 0, 0, 0, 13 * s); gr.addColorStop(0, 'rgba(255,240,190,.95)'); gr.addColorStop(.45, 'rgba(236,128,46,.85)'); gr.addColorStop(1, 'rgba(170,40,16,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 13 * s, 0, 7); g.fill();
    const f = Math.sin(t * 22) * .5 + .5;
    g.fillStyle = 'rgba(70,20,10,.9)';
    g.beginPath(); g.moveTo(7 * s, 0); g.quadraticCurveTo(2 * s, -2 * s, -1 * s, -1 * s);
    g.quadraticCurveTo(-4 * s, -9 * s - f * 4 * s, -9 * s, -10 * s - f * 3 * s); g.quadraticCurveTo(-5 * s, -4 * s, -6 * s, 0);
    g.quadraticCurveTo(-5 * s, 4 * s, -9 * s, 10 * s + f * 3 * s); g.quadraticCurveTo(-4 * s, 9 * s + f * 4 * s, -1 * s, 1 * s); g.quadraticCurveTo(2 * s, 2 * s, 7 * s, 0); g.fill();
    g.fillStyle = '#ffd88a'; g.beginPath(); g.arc(4.5 * s, -.6 * s, .9 * s, 0, 7); g.fill();
    g.restore();
  },
  shield(g, x, y, r, a) {
    const gr = g.createRadialGradient(x, y, r * .6, x, y, r); gr.addColorStop(0, `rgba(240,210,120,${.04 * a})`); gr.addColorStop(.85, `rgba(240,210,120,${.22 * a})`); gr.addColorStop(1, `rgba(255,240,190,${.6 * a})`);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = `rgba(255,236,170,${.5 * a})`; g.lineWidth = 1.5; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x, y, r * .97, i + Date.now() / 900, i + .5 + Date.now() / 900); g.stroke(); }
  },
  formation(g, x, y, rx, ry, t, col) {
    g.save(); g.translate(x, y); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, rx * .2, 0, 0, rx); gr.addColorStop(0, Art.rgba(col, .0)); gr.addColorStop(.8, Art.rgba(col, .16)); gr.addColorStop(1, Art.rgba(col, 0)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill();
    g.strokeStyle = Art.rgba(col, .55); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, rx * .92, 0, 7); g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(0, 0, rx * .7, 0, 7); g.stroke();
    g.rotate(t * .4);
    // 八卦爻
    for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); for (let j = 0; j < 3; j++) { const br = (i >> j) & 1; g.fillStyle = Art.rgba(col, .7); if (br) g.fillRect(rx * (.74 + j * .055), -rx * .09, rx * .03, rx * .18); else { g.fillRect(rx * (.74 + j * .055), -rx * .09, rx * .03, rx * .07); g.fillRect(rx * (.74 + j * .055), rx * .02, rx * .03, rx * .07); } } g.restore(); }
    g.restore();
  },
  orb(g, x, y, r, col) { const gr = g.createRadialGradient(x - r * .3, y - r * .3, 0, x, y, r * 2.2); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(.3, col); gr.addColorStop(1, Art.rgba(col, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.2, 0, 7); g.fill(); },
  /* 受擊墨濺 */
  splash(g, x, y, s, k, seed, crit) {
    g.save(); g.globalAlpha = 1 - k;
    for (let i = 0; i < (crit ? 11 : 7); i++) { const a = Art.hash(seed, i) * 6.28, d = (6 + Art.hash(i, seed) * 16) * s * (.4 + k), r = (1 + Art.hash(seed + i, 3) * 2.4) * s * (1 - k * .5);
      g.fillStyle = i % 3 ? 'rgba(24,24,26,.75)' : 'rgba(140,40,30,.7)'; g.beginPath(); g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * .6, r * 1.4, r, a, 0, 7); g.fill(); }
    if (k < .5) { const a = Art.hash(seed, 9) * 3 - 1.5; g.strokeStyle = `rgba(255,250,236,${1 - k * 2})`; g.lineWidth = (crit ? 3.2 : 2) * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - Math.cos(a) * 14 * s, y - Math.sin(a) * 14 * s); g.lineTo(x + Math.cos(a) * 14 * s, y + Math.sin(a) * 14 * s); g.stroke(); }
    g.restore();
  },
  /* 斃命墨散：墨團升騰化開 */
  inkd(g, x, y, s, k, seed) {
    g.save();
    for (let i = 0; i < 14; i++) { const a = Art.hash(seed, i) * 6.28, d = (4 + Art.hash(i, seed) * 18) * s * k, r = (3 + Art.hash(seed + i, 5) * 5) * s * (.6 + k);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(22,22,24,${.55 * (1 - k)})`); gr.addColorStop(1, 'rgba(22,22,24,0)');
      g.save(); g.translate(x + Math.cos(a) * d, y + Math.sin(a) * d * .5 - k * 22 * s * Art.hash(i, 7)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); }
    if (k < .3) Art.orb(g, x, y, 6 * s * (1 - k * 3), '#e8d39a');
    g.restore();
  },
  dmgTxt(g, text, x, y, col, big, a) {
    g.save(); g.globalAlpha = Math.max(0, a); g.textAlign = 'center'; g.lineJoin = 'round';
    g.font = big ? `400 ${26}px "LXGW WenKai TC","Noto Serif TC",serif` : `600 15px "Noto Serif TC",serif`;
    g.strokeStyle = big ? 'rgba(250,244,228,.9)' : 'rgba(250,244,228,.75)'; g.lineWidth = big ? 4 : 3; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y);
    g.restore();
  },
  /* ---------- 圖示（快取成 dataURL）---------- */
  icon(id) {
    const k = 'i' + id; if (this.cache[k]) return this.cache[k];
    const c = this.mk(64, 64), g = c.getContext('2d'), it = D.IT[id] || {}, t = it.t || (D.ART[id] ? 'art' : D.PUP[id] ? 'pup' : D.FORM[id] ? 'form' : 'mat');
    const grade = it.g || (D.ART[id] || D.PUP[id] || D.FORM[id] || {}).g || 1;
    const rim = ['#8d8a80', '#7d9a6a', '#5f86a8', '#8a6fb0', '#c08a3a', '#c0503a', '#b8333a', '#d4a84a', '#e8d27a'][grade - 1];
    g.fillStyle = '#efe6d2'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill();
    g.strokeStyle = rim; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 28.5, 0, 7); g.stroke();
    const seed = [...id].reduce((a, ch) => a + ch.charCodeAt(0), 0); const hue = ['#c8743a', '#6c9c7e', '#5d86a8', '#b8333a', '#c9a45a', '#8a7fd1'][seed % 6];
    if (t === 'pill') { this.orb(g, 32, 34, 10, id.startsWith('bp') ? '#d4a84a' : hue); g.fillStyle = Art.mix(id.startsWith('bp') ? '#d4a84a' : hue, '#000', .15); g.beginPath(); g.arc(32, 34, 10, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,240,.7)'; g.beginPath(); g.ellipse(28, 30, 4, 2.5, -.6, 0, 7); g.fill(); if (id.startsWith('bp')) { g.strokeStyle = '#7a5a1a'; g.lineWidth = 1; g.beginPath(); g.arc(32, 34, 6, .5, 5); g.stroke(); } }
    else if (t === 'herb' || t === 'seed') {
      if (t === 'seed') { g.fillStyle = '#6b5434'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(24 + i * 8, 38 + (i % 2) * 4, 4, 5.5, .4, 0, 7); g.fill(); } g.strokeStyle = '#5a7a46'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 36); g.quadraticCurveTo(30, 24, 36, 20); g.stroke(); }
      else { g.strokeStyle = '#3e5a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 54); g.quadraticCurveTo(30, 36, 32, 18); g.stroke(); g.fillStyle = '#5b8a52'; for (let i = 0; i < 4; i++) { const yy = 46 - i * 8, k = i % 2 ? 1 : -1; g.beginPath(); g.ellipse(32 + k * 8, yy, 8, 3.2, k * -.5, 0, 7); g.fill(); } this.orb(g, 32, 17, 4.5, hue); }
    } else if (t === 'core') { const gr = g.createRadialGradient(28, 28, 2, 32, 32, 16); gr.addColorStop(0, '#fff6d8'); gr.addColorStop(.4, rim); gr.addColorStop(1, '#2a2018'); g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 14, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,240,200,.5)'; g.beginPath(); g.arc(32, 32, 18, 0, 7); g.stroke(); }
    else if (t === 'ore') { g.fillStyle = Art.mix(rim, '#333', .3); g.beginPath(); g.moveTo(18, 42); g.lineTo(24, 22); g.lineTo(40, 18); g.lineTo(48, 36); g.lineTo(38, 48); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(24, 22); g.lineTo(40, 18); g.lineTo(34, 30); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(34, 30); g.lineTo(48, 36); g.lineTo(38, 48); g.fill(); }
    else if (t === 'tal') { g.fillStyle = '#e8c86a'; g.fillRect(22, 12, 20, 40); g.strokeStyle = '#a8261c'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 16); g.lineTo(32, 48); g.moveTo(26, 22); g.lineTo(38, 26); g.moveTo(26, 32); g.quadraticCurveTo(32, 28, 38, 36); g.moveTo(27, 42); g.lineTo(37, 42); g.stroke(); }
    else if (t === 'art') { g.save(); g.translate(32, 32); g.rotate(-.8); const bl = g.createLinearGradient(0, -3, 0, 3); bl.addColorStop(0, '#fffdf4'); bl.addColorStop(1, rim); g.fillStyle = bl; g.beginPath(); g.moveTo(-6, -3); g.lineTo(22, 0); g.lineTo(-6, 3); g.fill(); g.fillStyle = '#c9a45a'; g.fillRect(-9, -6, 3, 12); g.fillStyle = '#3a2a1a'; g.fillRect(-18, -2, 9, 4); g.restore(); }
    else if (t === 'pup') { g.fillStyle = '#6e5a44'; g.fillRect(25, 26, 14, 18); g.beginPath(); g.arc(32, 20, 6, 0, 7); g.fill(); g.fillRect(20, 28, 4, 12); g.fillRect(40, 28, 4, 12); g.fillRect(26, 44, 4, 10); g.fillRect(34, 44, 4, 10); g.fillStyle = '#9fd4ff'; g.fillRect(29, 19, 2, 2); g.fillRect(33, 19, 2, 2); }
    else if (t === 'form') { this.formation(g, 32, 32, 22, 22, 0, rim); }
    else if (id === 'egg') { const gr = g.createRadialGradient(28, 26, 2, 32, 34, 18); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(1, '#b89a6a'); g.fillStyle = gr; g.beginPath(); g.ellipse(32, 34, 12, 16, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(120,80,40,.4)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(26 + i * 3, 30 + (i % 2) * 8, 2, 0, 7); g.fill(); } }
    else if (id === 'bone') { g.strokeStyle = '#e6dcc4'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(20, 44); g.lineTo(44, 20); g.stroke(); g.fillStyle = '#e6dcc4'; for (const [x, y] of [[18, 42], [22, 46], [42, 18], [46, 22]]) { g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); } }
    else if (id === 'blood') { g.fillStyle = '#9c1f1f'; g.beginPath(); g.moveTo(32, 14); g.quadraticCurveTo(46, 34, 40, 44); g.arc(32, 42, 9, 0, 3.14); g.quadraticCurveTo(18, 34, 32, 14); g.fill(); g.fillStyle = 'rgba(255,220,220,.5)'; g.beginPath(); g.ellipse(29, 38, 2, 4, .4, 0, 7); g.fill(); }
    else if (id === 'paper') { g.fillStyle = '#ecd58a'; for (let i = 0; i < 3; i++) g.fillRect(20 + i * 4, 14 + i * 3, 18, 34); }
    else if (id === 'jade') { const gr = g.createLinearGradient(20, 20, 44, 44); gr.addColorStop(0, '#d8f0e0'); gr.addColorStop(1, '#5c9c7e'); g.fillStyle = gr; g.beginPath(); g.moveTo(32, 14); g.lineTo(48, 32); g.lineTo(32, 50); g.lineTo(16, 32); g.fill(); }
    else if (id === 'wood') { g.fillStyle = '#6a4a2e'; g.fillRect(16, 26, 32, 12); g.fillStyle = '#a07a4e'; g.beginPath(); g.ellipse(48, 32, 4, 6, 0, 0, 7); g.fill(); g.strokeStyle = '#4a321e'; g.beginPath(); g.ellipse(48, 32, 2, 3, 0, 0, 7); g.stroke(); }
    else { this.orb(g, 32, 32, 8, hue); }
    return this.cache[k] = c.toDataURL();
  },
  /* 靈獸頭像 */
  petIcon(kind, bl) {
    const k = 'p' + kind + bl; if (this.cache[k]) return this.cache[k];
    const c = this.mk(72, 72), g = c.getContext('2d');
    g.fillStyle = '#efe6d2'; g.beginPath(); g.arc(36, 36, 34, 0, 7); g.fill();
    g.strokeStyle = ['#8d8a80', '#7d9a6a', '#5f86a8', '#c08a3a', '#d4a84a'][bl]; g.lineWidth = 3; g.beginPath(); g.arc(36, 36, 32.5, 0, 7); g.stroke();
    g.save(); g.beginPath(); g.arc(36, 36, 31, 0, 7); g.clip(); this.beast(g, kind, 36, 58, .9, 1, { t: 0, mode: 'idle' }); g.restore();
    return this.cache[k] = c.toDataURL();
  },
};
