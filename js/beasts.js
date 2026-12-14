'use strict';
/* ===== 妖獸重繪：分種解剖、三向（側／正／背）、步態、受擊後仰、倒地 ===== */
(() => {
  const OL = 'rgba(14,14,16,.62)';
  const mix = Art.mix, rgba = Art.rgba;
  const fill = (g, c, y0, y1, k = .5) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, mix(c, '#0c0c0c', .5)); gr.addColorStop(.55, c); gr.addColorStop(1, mix(c, '#efe6d2', k * .7)); return gr; };
  const ol = (g, s, w = .9) => { g.strokeStyle = OL; g.lineWidth = w * s; g.lineJoin = 'round'; g.stroke(); };
  const fur = (g, s, pts, len, ang, col = 'rgba(12,12,14,.4)') => { g.strokeStyle = col; g.lineWidth = .9 * s; g.lineCap = 'round'; for (const [x, y] of pts) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(ang) * len * .5, y + Math.sin(ang) * len * .5 - .6 * s, x + Math.cos(ang) * len, y + Math.sin(ang) * len); g.stroke(); } };
  const eye = (g, x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r * 2.6); gr.addColorStop(0, rgba(col, .55)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.6, 0, 7); g.fill(); Art.eye(g, x, y, r, col); };
  /* 兩段式腿：髖→膝→爪 */
  const leg = (g, s, hx, hy, ph, len, th, col, front, walk) => {
    const sw = walk ? Math.sin(ph) : 0, lift = walk ? Math.max(0, Math.cos(ph)) : 0;
    const fx = hx + sw * len * .45, fy = -lift * len * .22;
    const kx = (hx + fx) / 2 + (front ? -1 : 1) * len * .18 * (1 + lift), ky = hy + (fy - hy) * .5 - lift * len * .1;
    g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = th * s;
    g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(kx - (front ? 0 : 2 * s), ky, kx, ky); g.lineTo(fx, fy); g.stroke();
    g.lineWidth = th * .55 * s; g.strokeStyle = 'rgba(255,248,230,.18)'; g.beginPath(); g.moveTo(hx + 1 * s, hy + 2 * s); g.lineTo(kx + 1 * s, ky); g.stroke();
    g.fillStyle = mix(col, '#000', .3); g.beginPath(); g.ellipse(fx + 1.2 * s, fy - .4 * s, th * .75 * s, th * .38 * s, 0, 0, 7); g.fill();
  };
  const SPEC = {
    wolf: { L: 30, H: 10, leg: 14, hd: 7.5, sn: 7, neck: 7, th: 3.2, tail: 'bush', ear: 'point', mane: 1 },
    boar: { L: 30, H: 14, leg: 9, hd: 9, sn: 6, neck: 2, th: 4, tail: 'thin', ear: 'flop', ridge: 1, tusk: 1 },
    bear: { L: 32, H: 16, leg: 11, hd: 9.5, sn: 5, neck: 3, th: 5, tail: 'stub', ear: 'round', hump: 1 },
    lizard: { L: 34, H: 7.5, leg: 7, hd: 7, sn: 7, neck: 3, th: 3, tail: 'long', ear: 'none', spikes: 1, sprawl: 1 },
    toad: { L: 24, H: 14, leg: 6, hd: 10, sn: 3, neck: 0, th: 4.5, tail: 'none', ear: 'none', warts: 1, squat: 1 },
  };
  const ECOL = { wolf: '#e8b04a', boar: '#e06a3a', bear: '#cfe0ff', lizard: '#ffb040', toad: '#d8e05a' };

  Art.b_quad = function (g, s, dx, dy, t, mode, c, a, kind) {
    const P = SPEC[kind] || SPEC.wolf, walk = mode === 'walk', lunge = mode === 'atk' ? Math.sin(U.cl(a, 0, 1) * Math.PI) : 0;
    const ph = t * (P.squat ? 6 : 10), ec = ECOL[kind] || '#e8b04a', dark = mix(c, '#0a0a0a', .45), legY = -P.leg * s;
    const breathe = Math.sin(t * 2.2) * .5 * s;
    if (Math.abs(dx) < .38) return dy >= 0 ? front(g, s, t, mode, c, lunge, P, kind, ec, dark, walk, ph) : backV(g, s, t, c, P, dark, walk, ph);
    const side = dx > 0 ? 1 : -1, Lf = .55 + .45 * Math.abs(dx);
    g.save(); g.scale(side, 1);
    const L = P.L * s * Lf, H = P.H * s, by = legY - H * .45 + breathe, hipX = -L * .36, shX = L * .34;
    // 遠側腿（暗）
    leg(g, s, hipX + 2 * s, by + H * .2, ph + Math.PI, P.leg * s * (P.sprawl ? .8 : 1), P.th, mix(c, '#000', .6), false, walk);
    leg(g, s, shX - 2 * s, by + H * .25, ph, P.leg * s, P.th, mix(c, '#000', .6), true, walk);
    // 尾
    const tw = Math.sin(t * 4) * 3 * s;
    if (P.tail === 'bush') { g.fillStyle = fill(g, c, by - H, by + H * .6); g.beginPath(); g.moveTo(-L * .48, by - H * .3); g.bezierCurveTo(-L * .7, by - H * .9 + tw, -L * .95, by - H * .2 + tw, -L * .92, by + H * .5 + tw); g.bezierCurveTo(-L * .8, by + H * .2, -L * .6, by + H * .05, -L * .46, by + H * .05); g.fill(); ol(g, s); fur(g, s, [[-L * .75, by - H * .3 + tw], [-L * .82, by + tw], [-L * .86, by + H * .3 + tw]], 4 * s, Math.PI * .8); }
    else if (P.tail === 'long') { g.strokeStyle = fill(g, c, by - H, by + H); g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.lineWidth = (P.th * 1.6 - i * 1.2) * s; g.beginPath(); g.moveTo(-L * .45, by); g.bezierCurveTo(-L * .7, by + H * .4, -L * .9, by - H * .2 + tw, -L * 1.15, by + H * .6 + tw); g.stroke(); } }
    else if (P.tail === 'thin') { g.strokeStyle = dark; g.lineWidth = 1.2 * s; g.beginPath(); g.moveTo(-L * .48, by - H * .2); g.quadraticCurveTo(-L * .58, by - H * .5 + tw, -L * .56, by + tw * .5); g.stroke(); }
    else if (P.tail === 'stub') { g.fillStyle = dark; g.beginPath(); g.arc(-L * .5, by - H * .25, 2.2 * s, 0, 7); g.fill(); }
    // 軀幹
    const hump = P.hump ? H * .35 : 0;
    g.fillStyle = fill(g, c, by - H * .8 - hump, by + H * .7, P.squat ? .9 : .6);
    g.beginPath(); g.moveTo(-L * .5, by);
    g.bezierCurveTo(-L * .52, by - H * .7, -L * .2, by - H * .62, L * .05, by - H * .6 - hump);
    g.bezierCurveTo(L * .3, by - H * .75 - hump * .6, L * .5, by - H * .55, L * .52, by - H * .05);
    g.bezierCurveTo(L * .5, by + H * .55, L * .2, by + H * .6, 0, by + H * .48);
    g.bezierCurveTo(-L * .25, by + H * .55 - (P.squat ? 0 : H * .1), -L * .5, by + H * .45, -L * .5, by); g.closePath(); g.fill(); ol(g, s, 1.1);
    // 腹部亮面、背部陰影
    g.save(); g.clip(); g.fillStyle = 'rgba(250,240,220,.18)'; g.beginPath(); g.ellipse(L * .05, by + H * .5, L * .45, H * .35, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(8,8,10,.22)'; g.beginPath(); g.ellipse(-L * .05, by - H * .75 - hump, L * .55, H * .45, 0, 0, 7); g.fill(); g.restore();
    // 種族特徵
    if (P.mane) { g.fillStyle = mix(c, '#080808', .55); g.beginPath(); g.moveTo(L * .05, by - H * .6); for (let i = 0; i <= 7; i++) { const u = L * (.05 + i * .065), r = (i % 2 ? 3 : 6.5) * s; g.lineTo(u, by - H * .62 - r - Math.sin(i * 1.7) * s); } g.lineTo(L * .52, by - H * .1); g.lineTo(L * .3, by - H * .2); g.fill(); }
    if (P.ridge) { g.strokeStyle = mix(c, '#060606', .6); g.lineWidth = 1.3 * s; for (let i = 0; i < 12; i++) { const u = -L * .4 + i * L * .07, yy = by - H * .66 - Math.sin(i / 11 * Math.PI) * H * .12; g.beginPath(); g.moveTo(u, yy + 2 * s); g.lineTo(u - 1.5 * s, yy - 4 * s - (i % 2) * 2 * s); g.stroke(); } }
    if (P.spikes) { g.fillStyle = '#e46a2c'; for (let i = 0; i < 7; i++) { const u = -L * .35 + i * L * .12; g.beginPath(); g.moveTo(u - 2 * s, by - H * .6); g.lineTo(u, by - H * .6 - (4 + (i % 2) * 2) * s); g.lineTo(u + 2 * s, by - H * .6); g.fill(); }
      g.strokeStyle = 'rgba(255,150,70,.55)'; g.lineWidth = 1 * s; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-L * .3 + i * L * .14, by - H * .2); g.lineTo(-L * .25 + i * L * .14, by + H * .25); g.stroke(); } }
    if (P.warts) { g.fillStyle = 'rgba(210,220,120,.5)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-L * .35 + Art.hash(i, 3) * L * .7, by - H * .5 + Art.hash(i, 5) * H * .6, (1 + Art.hash(i, 7)) * s, 0, 7); g.fill(); } }
    if (!P.ridge && !P.warts && !P.spikes) fur(g, s, [[-L * .3, by - H * .45], [-L * .15, by - H * .5], [0, by - H * .52], [-L * .38, by - H * .1], [-L * .22, by + H * .1]], 4 * s, Math.PI * .85);
    // 近側腿
    leg(g, s, hipX, by + H * .25, ph, P.leg * s * (P.sprawl ? .8 : 1), P.th, mix(c, '#000', .35), false, walk);
    leg(g, s, shX, by + H * .3, ph + Math.PI, P.leg * s, P.th, mix(c, '#000', .35), true, walk);
    // 頸與頭
    const hx = L * .52 + P.neck * s * .6 + lunge * 7 * s, hy = by - H * .35 - P.neck * s * .5 + lunge * 3 * s, hd = P.hd * s;
    g.fillStyle = fill(g, c, hy - hd, hy + hd); g.beginPath(); g.moveTo(L * .3, by - H * .55); g.quadraticCurveTo(hx - hd * .4, hy - hd * .9, hx, hy - hd * .6); g.lineTo(hx, hy + hd * .7); g.quadraticCurveTo(L * .4, by + H * .3, L * .3, by + H * .1); g.fill();
    g.beginPath(); g.ellipse(hx, hy, hd, hd * .82, 0, 0, 7); g.fill(); ol(g, s);
    // 吻部與下顎（攻擊時張口）
    const jaw = lunge * .5 + (mode === 'atk' ? .1 : 0), sx = hx + hd * .6, sn = P.sn * s;
    g.fillStyle = fill(g, c, hy - hd * .3, hy + hd * .5);
    g.beginPath(); g.moveTo(sx - 1 * s, hy - hd * .45); g.quadraticCurveTo(sx + sn * .9, hy - hd * .35, sx + sn, hy + hd * .05 - jaw * 2 * s); g.lineTo(sx, hy + hd * .2); g.fill(); ol(g, s, .8);
    g.save(); g.translate(sx, hy + hd * .2); g.rotate(jaw * .7); g.beginPath(); g.moveTo(-1 * s, 0); g.quadraticCurveTo(sn * .6, hd * .2, sn * .9, hd * .05); g.lineTo(0, hd * .35); g.fill(); ol(g, s, .8);
    if (jaw > .1) { g.fillStyle = '#efe6d0'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(i * 2.2 * s, 0); g.lineTo(i * 2.2 * s + .8 * s, -1.6 * s); g.lineTo(i * 2.2 * s + 1.6 * s, 0); g.fill(); } } g.restore();
    if (jaw > .1) { g.fillStyle = '#5a1612'; g.beginPath(); g.moveTo(sx, hy + hd * .1); g.lineTo(sx + sn * .9, hy + hd * .05 - jaw * 2 * s); g.lineTo(sx + sn * .7, hy + hd * .25 + jaw * 3 * s); g.fill(); }
    g.fillStyle = '#161012'; g.beginPath(); g.ellipse(sx + sn * .98, hy - hd * .05 - jaw * 2 * s, 1.3 * s, 1 * s, 0, 0, 7); g.fill();
    if (P.tusk) { g.strokeStyle = '#efe6d0'; g.lineWidth = 1.8 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx + sn * .5, hy + hd * .25); g.quadraticCurveTo(sx + sn * .9, hy + hd * .1, sx + sn * .8, hy - hd * .45); g.stroke(); }
    if (P.squat) { g.strokeStyle = OL; g.lineWidth = 1 * s; g.beginPath(); g.moveTo(hx - hd * .6, hy + hd * .35); g.quadraticCurveTo(hx + hd * .3, hy + hd * .55, sx + sn, hy + hd * .1); g.stroke(); }
    // 耳
    g.fillStyle = mix(c, '#080808', .45);
    if (P.ear === 'point') { for (const o of [-2, 1.5]) { g.beginPath(); g.moveTo(hx + o * s - 2.4 * s, hy - hd * .55); g.lineTo(hx + o * s - 3 * s, hy - hd * 1.55); g.lineTo(hx + o * s + 2 * s, hy - hd * .7); g.fill(); ol(g, s, .6); } g.fillStyle = 'rgba(200,120,100,.5)'; g.beginPath(); g.moveTo(hx - 1.5 * s, hy - hd * .65); g.lineTo(hx - 2 * s, hy - hd * 1.25); g.lineTo(hx + .5 * s, hy - hd * .7); g.fill(); }
    else if (P.ear === 'round') { for (const o of [-3, 2]) { g.beginPath(); g.arc(hx + o * s, hy - hd * .78, 2.6 * s, 0, 7); g.fill(); } }
    else if (P.ear === 'flop') { g.beginPath(); g.moveTo(hx - 1 * s, hy - hd * .6); g.quadraticCurveTo(hx - 6 * s, hy - hd * 1.1, hx - 5 * s, hy - hd * .1); g.fill(); }
    if (P.warts) { g.fillStyle = mix(c, '#efe6d0', .2); g.beginPath(); g.arc(hx + hd * .1, hy - hd * .7, hd * .32, 0, 7); g.fill(); ol(g, s, .6); }
    eye(g, hx + hd * .35, hy - hd * (P.warts ? .7 : .2), (P.warts ? 1.8 : 1.4) * s, ec);
    g.restore();
  };
  function front(g, s, t, mode, c, lunge, P, kind, ec, dark, walk, ph) {
    const H = P.H * s, W = P.L * s * .42, by = -P.leg * s - H * .4 + Math.sin(t * 2.2) * .5 * s - lunge * 3 * s, sc = 1 + lunge * .18;
    g.save(); g.scale(sc, sc);
    // 身後軀幹與後腿
    g.fillStyle = fill(g, mix(c, '#000', .2), by - H, by + H); g.beginPath(); g.ellipse(0, by - H * .25 - (P.hump ? H * .3 : 0), W * 1.05, H * .7, 0, 0, 7); g.fill(); ol(g, s);
    if (P.tail === 'bush' || P.tail === 'long') { g.strokeStyle = dark; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(W * .6, by - H * .4); g.quadraticCurveTo(W * 1.4, by - H * 1.2 + Math.sin(t * 4) * 2 * s, W * 1.2, by - H * 1.6); g.stroke(); }
    // 前腿（張開穩立）
    for (const k of [-1, 1]) { const sw = walk ? Math.sin(ph + (k > 0 ? Math.PI : 0)) * 2 * s : 0, lx = k * W * .6;
      g.strokeStyle = mix(c, '#000', .35); g.lineWidth = P.th * 1.15 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(lx * .8, by + H * .1); g.quadraticCurveTo(lx * 1.1, by + H * .5, lx + sw * k * .3, -Math.max(0, sw) * .5); g.stroke();
      g.fillStyle = mix(c, '#000', .45); g.beginPath(); g.ellipse(lx, 0, P.th * .9 * s, P.th * .45 * s, 0, 0, 7); g.fill();
      g.fillStyle = '#e8dcc0'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(lx + i * 1.3 * s - .5 * s, .4 * s); g.lineTo(lx + i * 1.3 * s, 2 * s); g.lineTo(lx + i * 1.3 * s + .5 * s, .4 * s); g.fill(); } }
    // 胸
    g.fillStyle = fill(g, c, by - H * .6, by + H * .8, .8); g.beginPath(); g.ellipse(0, by + H * .05, W * .72, H * .62, 0, 0, 7); g.fill(); ol(g, s);
    g.fillStyle = 'rgba(250,240,220,.2)'; g.beginPath(); g.ellipse(0, by + H * .25, W * .35, H * .35, 0, 0, 7); g.fill();
    if (P.mane) { g.fillStyle = mix(c, '#080808', .55); g.beginPath(); for (let i = 0; i <= 18; i++) { const an = Math.PI * (1.0 + i / 18), r = (i % 2 ? 9 : 13) * s; g.lineTo(Math.cos(an) * r * 1.2, by - H * .35 + Math.sin(an) * r * .9); } g.lineTo(W * .7, by + H * .2); g.lineTo(-W * .7, by + H * .2); g.closePath(); g.fill(); }
    // 頭
    const hd = P.hd * s * 1.05, hy = by - H * .35 + lunge * 4 * s;
    g.fillStyle = mix(c, '#080808', .45);
    if (P.ear === 'point') for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * hd * .35, hy - hd * .6); g.lineTo(k * hd * .85, hy - hd * 1.6); g.lineTo(k * hd * .95, hy - hd * .3); g.fill(); ol(g, s, .6); }
    if (P.ear === 'round') for (const k of [-1, 1]) { g.beginPath(); g.arc(k * hd * .75, hy - hd * .7, hd * .32, 0, 7); g.fill(); }
    if (P.ear === 'flop') for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * hd * .95, hy - hd * .3, hd * .45, hd * .22, k * .6, 0, 7); g.fill(); }
    g.fillStyle = fill(g, c, hy - hd, hy + hd); g.beginPath(); g.ellipse(0, hy, hd * (P.warts ? 1.4 : 1), hd * .9, 0, 0, 7); g.fill(); ol(g, s);
    // 吻部
    g.fillStyle = mix(c, '#efe6d0', .25); g.beginPath(); g.ellipse(0, hy + hd * .4, hd * .5 * (P.warts ? 1.8 : 1), hd * .38, 0, 0, 7); g.fill(); ol(g, s, .6);
    g.fillStyle = '#161012'; g.beginPath(); g.ellipse(0, hy + hd * .22, hd * .16, hd * .1, 0, 0, 7); g.fill();
    const op = lunge * hd * .35 + (mode === 'atk' ? hd * .05 : 0);
    if (op > .5) { g.fillStyle = '#5a1612'; g.beginPath(); g.ellipse(0, hy + hd * .6, hd * .3, op, 0, 0, 7); g.fill(); }
    g.fillStyle = '#efe6d0'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * hd * .22, hy + hd * .5); g.lineTo(k * hd * .17, hy + hd * .78 + op); g.lineTo(k * hd * .1, hy + hd * .5); g.fill(); }
    if (P.tusk) { g.strokeStyle = '#efe6d0'; g.lineWidth = 2 * s; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * hd * .4, hy + hd * .55); g.quadraticCurveTo(k * hd * .9, hy + hd * .5, k * hd * .85, hy - hd * .1); g.stroke(); } }
    for (const k of [-1, 1]) eye(g, k * hd * .4, hy - hd * .15, 1.6 * s, ec);
    g.fillStyle = 'rgba(10,8,8,.6)'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * hd * .15, hy - hd * .45); g.lineTo(k * hd * .65, hy - hd * .3); g.lineTo(k * hd * .6, hy - hd * .4); g.fill(); } // 怒眉
    if (P.spikes) { g.fillStyle = '#e46a2c'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * hd * .25 - 1.5 * s, hy - hd * .8); g.lineTo(i * hd * .25, hy - hd * 1.3); g.lineTo(i * hd * .25 + 1.5 * s, hy - hd * .8); g.fill(); } }
    g.restore();
  }
  function backV(g, s, t, c, P, dark, walk, ph) {
    const H = P.H * s, W = P.L * s * .42, by = -P.leg * s - H * .4;
    for (const k of [-1, 1]) { const sw = walk ? Math.sin(ph + (k > 0 ? 0 : Math.PI)) * 2 * s : 0; g.strokeStyle = mix(c, '#000', .4); g.lineWidth = P.th * 1.2 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(k * W * .5, by + H * .2); g.quadraticCurveTo(k * W * .75, by + H * .6, k * W * .6 + sw, -Math.max(0, sw) * .5); g.stroke(); }
    g.fillStyle = mix(c, '#080808', .4); for (const k of [-1, 1]) { g.beginPath();
      if (P.ear === 'point') { g.moveTo(k * W * .25, by - H * 1.05); g.lineTo(k * W * .4, by - H * 1.55); g.lineTo(k * W * .55, by - H * 1.0); }
      else if (P.ear === 'round') g.arc(k * W * .45, by - H * 1.0, H * .22, 0, 7);
      else if (P.ear === 'flop') g.ellipse(k * W * .7, by - H * .85, H * .3, H * .15, k * .6, 0, 7);
      else if (P.spikes) { g.moveTo(k * W * .15, by - H * .9); g.lineTo(k * W * .25, by - H * 1.3); g.lineTo(k * W * .35, by - H * .9); g.fillStyle = '#e46a2c'; }
      g.fill(); }
    if (P.warts) { g.fillStyle = 'rgba(210,220,120,.5)'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc((Art.hash(i, 3) - .5) * W * 1.4, by - H * .5 + Art.hash(i, 5) * H * .7, (1 + Art.hash(i, 7)) * s, 0, 7); g.fill(); } }
    g.fillStyle = fill(g, c, by - H, by + H, .7); g.beginPath(); g.ellipse(0, by - H * .1, W * .95, H * .85, 0, 0, 7); g.fill(); ol(g, s);
    g.fillStyle = 'rgba(8,8,10,.25)'; g.beginPath(); g.ellipse(0, by - H * .6, W * .6, H * .3, 0, 0, 7); g.fill();
    const tw = Math.sin(t * 4) * 3 * s; g.strokeStyle = dark; g.lineCap = 'round'; g.lineWidth = (P.tail === 'bush' ? 5 : 2) * s;
    if (P.tail !== 'none') { g.beginPath(); g.moveTo(0, by - H * .2); g.quadraticCurveTo(tw, by + H * .3, tw * 1.5, by + H * (P.tail === 'long' ? 1.3 : .8)); g.stroke(); }
  }

  /* ---------- 飛禽 ---------- */
  Art.b_bird = function (g, s, dx, dy, t, mode, c, a) {
    const side = dx >= 0 ? 1 : -1, atk = mode === 'atk' ? Math.sin(U.cl(a, 0, 1) * Math.PI) : 0, flap = Math.sin(t * (atk ? 18 : 11));
    const hov = -28 * s + Math.sin(t * 3) * 3 * s + atk * 12 * s, frontal = Math.abs(dx) < .38;
    g.fillStyle = 'rgba(20,20,20,.1)'; g.beginPath(); g.ellipse(0, 0, 14 * s, 3 * s, 0, 0, 7); g.fill();
    g.save(); g.translate(0, hov);
    const wing = (k, far) => { g.save(); g.scale(k, 1); const up = -flap * 16 * s;
      g.fillStyle = far ? mix(c, '#000', .55) : fill(g, c, up - 6 * s, 6 * s);
      g.beginPath(); g.moveTo(2 * s, -3 * s); g.bezierCurveTo(10 * s, -6 * s + up * .5, 20 * s, -4 * s + up, 30 * s, up * .9 + 2 * s);
      for (let i = 0; i < 5; i++) g.lineTo(28 * s - i * 5 * s, up * (.9 - i * .15) + (6 + i * 1.5) * s); g.quadraticCurveTo(8 * s, 6 * s, 1 * s, 4 * s); g.fill(); ol(g, s, .7);
      g.strokeStyle = 'rgba(245,235,215,.35)'; g.lineWidth = .7 * s; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo((8 + i * 3) * s, up * .4); g.lineTo(28 * s - i * 5 * s, up * (.9 - i * .15) + (5 + i * 1.5) * s); g.stroke(); }
      g.restore(); };
    if (frontal) { wing(-1, false); wing(1, false);
      g.fillStyle = fill(g, c, -10 * s, 10 * s, .9); g.beginPath(); g.ellipse(0, 0, 7 * s, 10 * s, 0, 0, 7); g.fill(); ol(g, s);
      g.fillStyle = mix(c, '#000', .3); g.beginPath(); g.moveTo(-4 * s, 8 * s); g.lineTo(0, 22 * s + Math.sin(t * 5) * 2 * s); g.lineTo(4 * s, 8 * s); g.fill();
      g.fillStyle = fill(g, c, -18 * s, -6 * s); g.beginPath(); g.arc(0, -11 * s, 5.5 * s, 0, 7); g.fill(); ol(g, s);
      if (dy >= 0) { g.fillStyle = '#d9a23a'; g.beginPath(); g.moveTo(-2 * s, -10 * s); g.lineTo(0, -4 * s - atk * 2 * s); g.lineTo(2 * s, -10 * s); g.fill(); for (const k of [-1, 1]) eye(g, k * 2.4 * s, -12.5 * s, 1.1 * s, '#f0c050'); }
      g.restore(); return; }
    g.scale(side, 1);
    wing(1, true);
    // 長尾翎
    g.strokeStyle = mix(c, '#8c2f22', .4); g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.lineWidth = (2.2 - i * .5) * s; g.beginPath(); g.moveTo(-8 * s, 2 * s); g.bezierCurveTo(-18 * s, 4 * s + i * 2 * s, -24 * s, Math.sin(t * 4 + i) * 4 * s, -34 * s - i * 3 * s, 6 * s + i * 3 * s + Math.sin(t * 4 + i) * 3 * s); g.stroke(); }
    g.fillStyle = fill(g, c, -8 * s, 8 * s, .8); g.beginPath(); g.moveTo(-10 * s, 2 * s); g.bezierCurveTo(-6 * s, -7 * s, 8 * s, -8 * s, 11 * s, -3 * s); g.bezierCurveTo(12 * s, 4 * s, 2 * s, 8 * s, -10 * s, 2 * s); g.fill(); ol(g, s);
    g.fillStyle = 'rgba(250,240,220,.25)'; g.beginPath(); g.ellipse(2 * s, 3 * s, 7 * s, 3 * s, -.2, 0, 7); g.fill();
    // 頭、冠羽、鉤喙
    const hx = 12 * s + atk * 5 * s, hy = -7 * s + atk * 4 * s;
    g.fillStyle = mix(c, '#000', .4); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(hx - 2 * s, hy - 3 * s); g.quadraticCurveTo(hx - 6 * s - i * 2 * s, hy - 10 * s - i * s, hx - 9 * s - i * 3 * s, hy - 8 * s - i * 2 * s); g.lineTo(hx - 1 * s, hy - 2 * s); g.fill(); }
    g.fillStyle = fill(g, c, hy - 6 * s, hy + 5 * s); g.beginPath(); g.arc(hx, hy, 5 * s, 0, 7); g.fill(); ol(g, s);
    g.fillStyle = '#d9a23a'; g.beginPath(); g.moveTo(hx + 3.5 * s, hy - 2 * s); g.quadraticCurveTo(hx + 10 * s, hy - 1.5 * s, hx + 9 * s, hy + 3 * s); g.quadraticCurveTo(hx + 7 * s, hy + .5 * s, hx + 3.5 * s, hy + 1.5 * s); g.fill(); ol(g, s, .6);
    eye(g, hx + 1.8 * s, hy - 1.2 * s, 1.1 * s, '#f0c050');
    // 爪
    g.strokeStyle = '#3a2a1a'; g.lineWidth = 1.2 * s; for (const o of [-1, 2]) { g.beginPath(); g.moveTo(o * s, 6 * s); g.lineTo(o * s + atk * 6 * s, 11 * s + atk * 3 * s); g.lineTo(o * s + 3 * s + atk * 6 * s, 12 * s + atk * 3 * s); g.stroke(); }
    wing(1, false);
    g.restore();
  };
  /* ---------- 蟒 ---------- */
  Art.b_snake = function (g, s, dx, dy, t, mode, c, a) {
    const side = dx >= 0 ? 1 : -1, lunge = mode === 'atk' ? Math.sin(U.cl(a, 0, 1) * Math.PI) : 0, frontal = Math.abs(dx) < .38;
    const N = 22, pts = [];
    for (let i = 0; i <= N; i++) { const u = i / N; const x = frontal ? Math.sin(t * 3 + u * 9) * 10 * s * u - 0 : -side * (u * 44 - 10) * s; const y = frontal ? -4 * s + u * 2 * s - (1 - u) * 6 * s : -4 * s + Math.sin(t * 5 - u * 8) * 4 * s * u; pts.push([x, y, (7.5 - u * 6) * s]); }
    // 身後環繞（正面時盤起）
    for (let i = N; i >= 1; i--) { const [x, y, r] = pts[i]; g.fillStyle = fill(g, c, y - r, y + r, .8); g.beginPath(); g.ellipse(x, y, r * 1.15, r, 0, 0, 7); g.fill(); }
    g.strokeStyle = OL; g.lineWidth = .8 * s; g.beginPath(); pts.forEach(([x, y, r], i) => i ? g.lineTo(x, y - r) : g.moveTo(x, y - r)); g.stroke();
    g.strokeStyle = 'rgba(230,235,190,.35)'; g.lineWidth = 1 * s; for (let i = 2; i < N; i += 2) { const [x, y, r] = pts[i]; g.beginPath(); g.arc(x, y + r * .2, r * .7, .4, 2.7); g.stroke(); }
    g.fillStyle = 'rgba(15,25,15,.35)'; for (let i = 1; i < N; i += 3) { const [x, y, r] = pts[i]; g.beginPath(); g.ellipse(x, y - r * .4, r * .45, r * .25, 0, 0, 7); g.fill(); }
    // 昂首與頸褶（兜帽）
    const nx = frontal ? 0 : side * (10 + lunge * 12) * s, ny = -20 * s - lunge * 6 * s + Math.sin(t * 2) * 1.5 * s;
    g.strokeStyle = fill(g, c, ny, -4 * s); g.lineWidth = 9 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); g.quadraticCurveTo(nx - side * 6 * s, -6 * s, nx, ny + 4 * s); g.stroke();
    g.fillStyle = fill(g, mix(c, '#000', .15), ny - 8 * s, ny + 10 * s); g.beginPath(); g.ellipse(nx - (frontal ? 0 : side * 2 * s), ny + 4 * s, frontal ? 11 * s : 6 * s, 10 * s, 0, 0, 7); g.fill(); ol(g, s);
    g.fillStyle = 'rgba(230,220,150,.45)'; if (frontal || dy >= 0) for (const k of [-1, 1]) { g.beginPath(); g.ellipse(nx + k * 5 * s, ny + 4 * s, 2 * s, 3 * s, 0, 0, 7); g.fill(); }
    const hx = nx + (frontal ? 0 : side * 4 * s), hy = ny - 3 * s;
    g.fillStyle = fill(g, c, hy - 5 * s, hy + 5 * s); g.beginPath(); if (frontal) g.ellipse(hx, hy, 6 * s, 5 * s, 0, 0, 7); else g.ellipse(hx + side * 2 * s, hy, 8 * s, 4.8 * s, side * .15, 0, 7); g.fill(); ol(g, s);
    if (frontal) { for (const k of [-1, 1]) eye(g, hx + k * 3 * s, hy - 1 * s, 1.3 * s, '#d8e05a'); }
    else eye(g, hx + side * 5 * s, hy - 1.5 * s, 1.3 * s, '#d8e05a');
    const tx = hx + (frontal ? 0 : side * 9 * s), ty = hy + (frontal ? 4 * s : 1.5 * s);
    if (lunge > .1) { g.fillStyle = '#5a1612'; g.beginPath(); g.ellipse(tx - side * 1 * s, ty, 3 * s, 2.5 * s * lunge, 0, 0, 7); g.fill(); g.fillStyle = '#efe6d0'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(tx + k * 1.4 * s, ty - 1 * s); g.lineTo(tx + k * 1.2 * s, ty + 2.5 * s); g.lineTo(tx + k * .6 * s, ty - 1 * s); g.fill(); } }
    g.strokeStyle = '#b3352c'; g.lineWidth = 1 * s; g.beginPath(); g.moveTo(tx, ty); const fl = Math.sin(t * 20) * 1.5 * s; g.lineTo(tx + (frontal ? 0 : side * 5 * s), ty + 3 * s + fl); g.stroke();
  };
  /* ---------- 鬼面蛛 ---------- */
  Art.b_spider = function (g, s, dx, dy, t, mode, c, a) {
    const side = dx >= 0 ? 1 : -1, atk = mode === 'atk' ? Math.sin(U.cl(a, 0, 1) * Math.PI) : 0, walk = mode === 'walk';
    const by = -14 * s + Math.sin(t * 8) * .6 * s, frontal = Math.abs(dx) < .38;
    const legs = (far) => { for (let i = 0; i < 4; i++) for (const k of [-1, 1]) { if ((k === -1) !== far && !frontal) continue; if (frontal && far) continue;
      const ph = t * 12 + i * 1.6 + (k > 0 ? Math.PI : 0), sw = walk ? Math.sin(ph) * 2.5 * s : 0, lift = walk ? Math.max(0, Math.cos(ph)) * 2 * s : 0;
      const base = frontal ? k : (far ? -.6 : 1), ox = (i - 1.5) * 4 * s * (frontal ? .6 : 1) * (frontal ? 1 : side);
      const kx = ox + base * (11 + i) * s * (frontal ? 1 : .3) + (frontal ? 0 : side * (i - 1.5) * 4 * s), ky = by - 12 * s - i * .5 * s - lift;
      const fx = ox + base * (17 + i * 2) * s * (frontal ? 1 : .35) + (frontal ? 0 : side * (i - 1.5) * 7 * s) + sw, fy = 0 - lift * .3;
      g.strokeStyle = far ? mix(c, '#000', .7) : mix(c, '#000', .45); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 2 * s;
      g.beginPath(); g.moveTo(ox, by); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke();
      g.strokeStyle = 'rgba(10,10,10,.45)'; g.lineWidth = .6 * s; for (let h = 0; h < 3; h++) { const u = .3 + h * .2, px = ox + (kx - ox) * u, py = by + (ky - by) * u; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 1.5 * s, py - 1.5 * s); g.stroke(); } } };
    legs(true);
    const ax = frontal ? 0 : -side * 8 * s, ay = by - 4 * s - (frontal ? 4 * s : 0);
    g.fillStyle = fill(g, c, ay - 12 * s, ay + 10 * s, .5); g.beginPath(); g.ellipse(ax, ay, 12 * s, 10 * s, 0, 0, 7); g.fill(); ol(g, s);
    // 鬼面紋
    g.fillStyle = 'rgba(226,214,190,.75)'; g.beginPath(); g.ellipse(ax, ay - 1 * s, 6 * s, 7 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#1a1112'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(ax + k * 2.2 * s, ay - 2.5 * s, 1.3 * s, 1.8 * s, k * .3, 0, 7); g.fill(); } g.beginPath(); g.moveTo(ax - 2.5 * s, ay + 3 * s); g.quadraticCurveTo(ax, ay + 1 * s, ax + 2.5 * s, ay + 3 * s); g.lineWidth = .9 * s; g.strokeStyle = '#1a1112'; g.stroke();
    g.fillStyle = 'rgba(8,8,10,.3)'; g.beginPath(); g.ellipse(ax, ay - 7 * s, 9 * s, 3 * s, 0, 0, 7); g.fill();
    const hx = frontal ? 0 : side * 6 * s, hy = by + (frontal ? 3 * s : 0);
    g.fillStyle = fill(g, c, hy - 6 * s, hy + 6 * s); g.beginPath(); g.ellipse(hx, hy, 6.5 * s, 5.5 * s, 0, 0, 7); g.fill(); ol(g, s);
    for (let i = 0; i < 4; i++) { const ex = hx + (frontal ? (i - 1.5) * 2.2 * s : side * (1 + i * 1.3) * s), ey = hy - 2 * s - (i % 2) * 1.2 * s; eye(g, ex, ey, .8 * s, '#e04a3a'); }
    g.fillStyle = '#d8cdb5'; for (const k of [-1, 1]) { const fxx = hx + (frontal ? k * 2 * s : side * 4 * s + k * 1.2 * s); g.beginPath(); g.moveTo(fxx - .8 * s, hy + 3 * s); g.quadraticCurveTo(fxx, hy + 7 * s + atk * 3 * s, fxx + k * 1.5 * s, hy + 8 * s + atk * 3 * s); g.lineTo(fxx + .8 * s, hy + 3 * s); g.fill(); }
    legs(false);
  };
  /* ---------- 古墟石魁 ---------- */
  Art.b_golem = function (g, s, dx, dy, t, mode, c, a) {
    const side = dx >= 0 ? 1 : -1, step = mode === 'walk' ? Math.sin(t * 5) : 0, sm = mode === 'atk' ? Math.sin(U.cl(a, 0, 1) * Math.PI) : 0, pulse = .5 + Math.sin(t * 3) * .3;
    const rock = (x, y, w, h, seed) => { g.fillStyle = fill(g, c, y - h, y + h, .5); g.beginPath();
      for (let i = 0; i < 7; i++) { const an = i / 7 * 6.28 - 1.2, r = .82 + Art.hash(seed, i) * .25; g.lineTo(x + Math.cos(an) * w * r, y + Math.sin(an) * h * r); } g.closePath(); g.fill(); ol(g, s, 1);
      g.fillStyle = 'rgba(8,8,10,.28)'; g.beginPath(); g.moveTo(x + w * .15, y - h * .8); g.lineTo(x + w * .9, y - h * .2); g.lineTo(x + w * .7, y + h * .8); g.lineTo(x + w * .1, y + h * .5); g.fill();
      g.strokeStyle = 'rgba(250,244,228,.4)'; g.lineWidth = 1.1 * s; g.beginPath(); g.moveTo(x - w * .8, y - h * .3); g.lineTo(x - w * .3, y - h * .9); g.stroke();
      g.fillStyle = 'rgba(90,120,80,.55)'; g.beginPath(); g.ellipse(x - w * .2, y - h * .85, w * .35, 1.5 * s, 0, 0, 7); g.fill(); };
    rock(-7 * s, -6 * s - step * 2 * s, 5.5 * s, 6.5 * s, 1); rock(7 * s, -6 * s + step * 2 * s, 5.5 * s, 6.5 * s, 2);
    rock(-side * 17 * s, -26 * s, 5.5 * s, 9 * s, 3);
    rock(0, -26 * s, 16 * s, 13 * s, 4);
    // 胸核與符紋
    const cg = g.createRadialGradient(0, -27 * s, 0, 0, -27 * s, 9 * s); cg.addColorStop(0, `rgba(190,230,255,${pulse})`); cg.addColorStop(1, 'rgba(120,180,255,0)'); g.fillStyle = cg; g.beginPath(); g.arc(0, -27 * s, 9 * s, 0, 7); g.fill();
    g.strokeStyle = `rgba(150,210,255,${.5 + pulse * .4})`; g.lineWidth = 1.2 * s; g.beginPath(); g.moveTo(-8 * s, -32 * s); g.lineTo(-3 * s, -24 * s); g.lineTo(2 * s, -30 * s); g.lineTo(9 * s, -20 * s); g.moveTo(-3 * s, -24 * s); g.lineTo(-6 * s, -16 * s); g.stroke();
    rock(side * (17 + sm * 9) * s, -27 * s + sm * 12 * s, 6.5 * s, 9 * s, 5);
    rock(side * 2 * s, -43 * s, 7.5 * s, 6.5 * s, 6);
    if (dy > -.3) { g.fillStyle = '#bfe4ff'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(side * 2 * s + k * 2.6 * s, -44 * s, 1.4 * s, .9 * s, 0, 0, 7); g.fill(); } Art.orb(g, side * 2 * s, -44 * s, 2 * s * pulse, '#9fd4ff'); }
  };
  /* ---------- 夜叉 ---------- */
  Art.b_demon = function (g, s, dx, dy, t, mode, c, a) {
    const side = dx >= 0 ? 1 : -1, w = mode === 'walk' ? Math.sin(t * 8) : 0, cl = mode === 'atk' ? Math.sin(U.cl(a, 0, 1) * Math.PI) : 0, back = dy < -.3;
    const skin = c, dk = mix(c, '#000', .5);
    // 披風（身後）
    g.fillStyle = mix(c, '#050505', .55); g.beginPath(); g.moveTo(-8 * s, -40 * s); g.quadraticCurveTo(-side * 14 * s, -20 * s, -side * 18 * s + Math.sin(t * 3) * 2 * s, -4 * s);
    for (let i = 0; i < 6; i++) g.lineTo(-side * (18 - i * 5) * s + Math.sin(t * 4 + i) * s, (-4 + (i % 2) * 5) * s); g.lineTo(8 * s, -40 * s); g.fill(); ol(g, s, .7);
    // 腿
    for (const k of [-1, 1]) { const st = w * k; g.strokeStyle = dk; g.lineWidth = 4 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(k * 3.5 * s, -18 * s); g.quadraticCurveTo(k * 5 * s + st * 3 * s, -9 * s, k * 3.5 * s + st * 5 * s, -1 * s); g.stroke();
      g.strokeStyle = '#e2d6bb'; g.lineWidth = .8 * s; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(k * 3.5 * s + st * 5 * s + (i - 1) * s, -.5 * s); g.lineTo(k * 3.5 * s + st * 5 * s + (i - 1) * 1.5 * s + side * 2 * s, .8 * s); g.stroke(); } }
    // 腰布
    g.fillStyle = '#3a2420'; g.beginPath(); g.moveTo(-7 * s, -21 * s); g.lineTo(7 * s, -21 * s); g.lineTo(5 * s + w * s, -12 * s); g.lineTo(-5 * s + w * s, -12 * s); g.fill();
    // 軀幹：肌肉塊面
    g.fillStyle = fill(g, skin, -44 * s, -18 * s, .6); g.beginPath(); g.moveTo(-9 * s, -40 * s); g.quadraticCurveTo(-11 * s, -28 * s, -6 * s, -20 * s); g.lineTo(6 * s, -20 * s); g.quadraticCurveTo(11 * s, -28 * s, 9 * s, -40 * s); g.quadraticCurveTo(0, -44 * s, -9 * s, -40 * s); g.fill(); ol(g, s);
    if (!back) { g.strokeStyle = 'rgba(10,6,8,.45)'; g.lineWidth = .8 * s; g.beginPath(); g.moveTo(0, -38 * s); g.lineTo(0, -22 * s); g.moveTo(-6 * s, -34 * s); g.quadraticCurveTo(-2 * s, -31 * s, 0, -34 * s); g.quadraticCurveTo(2 * s, -31 * s, 6 * s, -34 * s); for (let i = 0; i < 3; i++) { g.moveTo(-3 * s, -29 * s + i * 3 * s); g.lineTo(3 * s, -29 * s + i * 3 * s); } g.stroke(); }
    // 手臂與利爪
    for (const k of [-1, 1]) { const atkArm = k === side, ex = k * (13 + (atkArm ? cl * 8 : 0)) * s, ey = -26 * s + (atkArm ? -cl * 8 : w * k * 2) * s, hx = k * (14 + (atkArm ? cl * 14 : 0)) * s, hy = -16 * s + (atkArm ? -cl * 10 : 0) * s;
      g.strokeStyle = fill(g, skin, -40 * s, -10 * s); g.lineWidth = 4 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(k * 8 * s, -38 * s); g.quadraticCurveTo(ex, ey, hx, hy); g.stroke();
      g.strokeStyle = '#ecdfc2'; g.lineWidth = 1.1 * s; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(hx + k * 3 * s, hy + 2 * s + i * s, hx + k * 4 * s + i * s, hy + 5 * s); g.stroke(); } }
    // 頭：亂髮、雙角、獠牙
    const hx = side * 1.5 * s, hy = -48 * s;
    g.fillStyle = '#141012'; g.beginPath(); for (let i = 0; i <= 12; i++) { const an = Math.PI * (.9 + i / 12 * 1.2), r = (i % 2 ? 7 : 11) * s; g.lineTo(hx + Math.cos(an) * r, hy + Math.sin(an) * r * .9 + (back ? 0 : 3 * s)); } g.lineTo(hx + 8 * s, hy + 12 * s); g.lineTo(hx - 8 * s, hy + 12 * s); g.fill();
    g.fillStyle = fill(g, skin, hy - 6 * s, hy + 6 * s); g.beginPath(); g.ellipse(hx, hy, 5.5 * s, 6.5 * s, 0, 0, 7); g.fill(); ol(g, s);
    if (back) { g.fillStyle = '#141012'; g.beginPath(); g.ellipse(hx, hy, 6 * s, 6.8 * s, 0, 0, 7); g.fill(); }
    g.fillStyle = '#ddd2b8'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(hx + k * 2.5 * s, hy - 5 * s); g.quadraticCurveTo(hx + k * 7 * s, hy - 12 * s, hx + k * 5 * s, hy - 17 * s); g.lineTo(hx + k * 4.5 * s, hy - 5 * s); g.fill(); ol(g, s, .6); }
    if (!back) { for (const k of [-1, 1]) eye(g, hx + side * 1.2 * s + k * 2.2 * s, hy - 1 * s, 1.1 * s, '#ff5a3a');
      g.fillStyle = '#5a1612'; g.beginPath(); g.ellipse(hx + side * s, hy + 3.5 * s, 2.5 * s, 1 * s + cl * 1.2 * s, 0, 0, 7); g.fill();
      g.fillStyle = '#efe6d0'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(hx + side * s + k * 1.6 * s, hy + 3 * s); g.lineTo(hx + side * s + k * 1.3 * s, hy + 5.5 * s); g.lineTo(hx + side * s + k * .8 * s, hy + 3 * s); g.fill(); } }
  };
  /* ---------- 蠻荒巨獸 ---------- */
  const oldGiant = Art.b_giant;
  Art.b_giant = function (g, s, dx, dy, t, mode, c, a) {
    oldGiant.call(Art, g, s, dx, dy, t, mode, c, a);
    const side = dx >= 0 ? 1 : -1, br = Math.sin(t * 1.2) * 2 * s;
    // 皮甲紋理、苔蘚、背脊上的古樹與瀑布
    g.strokeStyle = 'rgba(10,8,6,.35)'; g.lineWidth = 1.5 * s;
    for (let i = 0; i < 14; i++) { const x = (-36 + Art.hash(i, 1) * 72) * s, y = (-70 + Art.hash(i, 2) * 40) * s - br; g.beginPath(); g.arc(x, y, (4 + Art.hash(i, 3) * 4) * s, 3.4, 5.8); g.stroke(); }
    g.fillStyle = 'rgba(80,110,70,.55)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse((-30 + i * 12) * s, (-80 + Math.abs(-30 + i * 12) * .45) * s - br, 6 * s, 2 * s, 0, 0, 7); g.fill(); }
    Art.prop(g, 'dead', -14 * s, -88 * s - br, s * .45, { ink: '#2a2420', law: 'calm' }, t, .3);
    Art.prop(g, 'pine', 14 * s, -84 * s - br, s * .35, { ink: '#2a3028', law: 'calm' }, t, .6);
    g.strokeStyle = 'rgba(230,240,245,.5)'; g.lineWidth = 2 * s; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-side * (24 + i * 3) * s, -70 * s - br); g.quadraticCurveTo(-side * (28 + i * 3) * s, -50 * s, -side * (30 + i * 2) * s, -28 * s + ((t * 30 + i * 7) % 6) * s); g.stroke(); }
    // 眼周熔紋
    g.strokeStyle = 'rgba(255,120,40,.6)'; g.lineWidth = 1.2 * s; const hx = side * 40 * s, hy = -46 * s; g.beginPath(); g.moveTo(hx + side * 2 * s, hy - 8 * s); g.lineTo(hx + side * 8 * s, hy - 4 * s); g.lineTo(hx + side * 14 * s, hy - 9 * s); g.stroke();
  };

  /* ---------- 包裝：受擊後仰、倒地 ---------- */
  const base = Art.beast;
  Art.beast = function (g, kind, x, y, s, dir, st, col, elite) {
    const hit = st.hit || 0, dead = st.dead || 0;
    if (!hit && !dead) return base.call(Art, g, kind, x, y, s, dir, st, col, elite);
    const [dx] = Art.dirVec(dir), side = dx > .3 ? 1 : dx < -.3 ? -1 : 0;
    g.save(); g.translate(x, y);
    if (dead) { // 倒向側面、壓扁
      if (kind === 'bird') g.translate(0, dead * 24 * s); g.rotate((side || 1) * dead * .22); g.scale(1 + dead * .08, 1 - dead * .5);
    } else { // 受擊：朝反方向後仰並微縮
      g.translate(-(side || 0) * hit * 5 * s, 0); g.rotate(-(side || 0) * hit * .18); g.scale(1 + hit * .06, 1 - hit * .08);
    }
    base.call(Art, g, kind, 0, 0, s, dir, Object.assign({}, st, { mode: dead ? 'idle' : st.mode }), col, elite);
    g.restore();
  };
})();
