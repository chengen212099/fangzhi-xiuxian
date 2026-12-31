'use strict';
/* ===== 戰鬥與場景：即時秘境、回合首領／大比／心魔、天劫、洞府閒景 ===== */
const TAU = Math.PI * 2;
const Bat = {
  B: null, cv: null, g: null, W: 0, H: 0, T: 0, buf: null, bg: null,
  cam: { x: 0, y: 0, z: 1, px: 0, py: 0, yaw: -Math.PI / 2, look: 0, lookT: 0, shake: 0, red: 0 },
  drag: null,
  active() { return !!this.B && !this.B.over; },
  fighting() { return !!this.B && !this.B.over && this.B.kind !== 'rt'; }, // 秘境掛機以外的戰鬥（首領、大比、心魔等）
  pauseRT() { if (this.B && this.B.kind === 'rt') { this.B = null; UI.battleUI(false); } }, // 暫離秘境（戰利品早已入包），稍後自動重返
  init(cv) {
    this.cv = cv; this.g = cv.getContext('2d'); this.buf = Art.mk(256, 256); this.bg = this.buf.getContext('2d');
    const rs = () => { const d = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect(); this.W = r.width; this.H = r.height; cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); this.g.setTransform(d, 0, 0, d, 0, 0); };
    this.rs = rs; this.ro = new ResizeObserver(rs); this.ro.observe(cv); rs();
    cv.addEventListener('pointerdown', e => { this.drag = { x: e.clientX, y: e.clientY, look: this.cam.look, px: this.cam.px, py: this.cam.py }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (!this.drag) return; const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
      if (S.opt.view === 'fp') { this.cam.look = this.drag.look - dx / this.W * 2.4; this.cam.lookT = 3; } else { this.cam.px = this.drag.px - dx / this.cam.z; this.cam.py = this.drag.py - dy / (this.cam.z * .62); this.cam.lookT = 3; } });
    const up = () => { this.drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    let last = performance.now();
    const step = () => { const now = performance.now(); let dt = Math.min(.5, (now - last) / 1000); last = now; while (dt > 0) { const d = Math.min(.05, dt); dt -= d; this.T += d; try { this.update(d); } catch (e) { console.error(e); } } };
    const loop = () => { step(); try { this.draw(); } catch (e) { console.error(e); } requestAnimationFrame(loop); };
    requestAnimationFrame(loop); setInterval(step, 100); // 背景分頁 rAF 停擺時仍推進戰鬥
  },
  /* 共用：把角色畫進暫存畫布，再整體著色後貼上（避免染到背景） */
  ent(g, x, y, s, box, fn, flash, alpha = 1) {
    const w = Math.min(2048, Math.ceil(box * s)), h = w;
    if (this.buf.width < w || this.buf.height < h) { this.buf.width = Math.max(w, this.buf.width); this.buf.height = Math.max(h, this.buf.height); }
    const b = this.bg; b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, w, h);
    fn(b, w / 2, h * .82);
    if (flash) { b.globalCompositeOperation = 'source-atop'; b.fillStyle = flash; b.fillRect(0, 0, w, h); b.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = alpha; g.drawImage(this.buf, 0, 0, w, h, x - w / 2, y - h * .82, w, h); g.globalAlpha = 1;
  },
  dirOf(ang) { return ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8; },
  later(B, d, fn) { B.q.push({ t: B.t + d, fn }); },
  txt(x, y, text, col, big) { this.B && this.B.fx.push({ k: 'txt', x, y, text, col, t: 0, life: .9, big }); },

  /* =================== 即時秘境 =================== */
  startRT(r) {
    if (this.fighting()) return; this.pauseRT();
    const st = F.stats();
    const h = { x: 0, y: 0, hp: st.hp, max: st.hp, face: Math.PI / 2, mode: 'idle', a: 0, sh: 0, charge: 0, last: -9, cd: {}, heal: 0, tal: 0, guard: 0 };
    this.B = { kind: 'rt', r, d: 0, t: 0, st, h, foes: [], proj: [], fx: [], spawn: .5, kills: 0, elites: 0, bag: { ls: 0, exp: 0, items: {}, pets: [], r }, seq: 1, law: D.REG[r].law, thunder: 3, recalc: 5, pets: [], over: 0, giant: 0, q: [] };
    const p = S.pets.find(x => x.id === S.petOn && !S.disp.find(d => d.pid === x.id)); if (p) { this.B.pets.push({ p, x: -40, y: 20, face: 0, mode: 'walk', a: 0, cd: 0 }); this.B.ptr = p.sp; this.B.ice = 8; }
    if (S.pupOn >= 0 && S.pups[S.pupOn]) this.B.pup = { id: S.pups[S.pupOn], x: 40, y: 20, face: 0, mode: 'walk', a: 0, cd: 0 };
    this.cam.look = 0; this.cam.px = this.cam.py = 0;
    if (S.lastReg !== r) { S.lastReg = r; log('踏入' + D.REG[r].n + '。' + D.REG[r].ld); } // 只在換秘境時記一次，敗退、首領戰後重回不再重複
    UI.battleUI(true);
  },
  newFoe(B) {
    const giant = B.d >= 5 && !B.giant && U.r() < .006 + B.d * .0004;
    const elite = !giant && U.r() < F.eliteRate(B.r, B.d);
    const kind = giant ? 'giant' : U.pick(D.REG[B.r].beasts);
    const E = F.enemy(B.r, B.d, elite, kind);
    const a = U.r() * TAU, dist = 330 + U.r() * 110;
    const sc = giant ? 3.4 : (elite ? 1.35 : 1) * (D.BEAST[kind].tank ? 1.15 : 1);
    const hp = giant ? E.hp * 40 : E.hp, atk = giant ? E.atk * 4 : E.atk;
    const f = { id: B.seq++, kind, x: B.h.x + Math.cos(a) * dist, y: B.h.y + Math.sin(a) * dist, hp, max: hp, atk, elite, giant, s: sc, r: 16 * sc, spd: 72 * (giant ? .55 : D.BEAST[kind].spd), face: a + Math.PI, mode: 'walk', a: 0, acd: 1 + U.r(), hurt: 0, dead: 0, dt: 0, born: 0 };
    if (elite && U.r() < .5) B.bn = { id: U.r(), txt: '精英・' + D.BEAST[kind].n };
    if (giant) { B.bn = { id: U.r(), txt: '上古遺種' }; B.giant = f.id; log('大地震顫——上古遺種自霧中現身！', 'bad'); UI.toast('上古遺種出現'); }
    S.seen[kind] = 1; B.foes.push(f);
  },
  nearest(B, x, y, maxD = 1e9, filt) { let best = null, bd = maxD; for (const f of B.foes) { if (f.dead || (filt && !filt(f))) continue; const d = Math.hypot(f.x - x, f.y - y) - f.r; if (d < bd) { bd = d; best = f; } } return best; },
  hitFoe(B, f, dmg, opt = {}) {
    if (!f || f.dead) return;
    if (B.law === 'void' && U.r() < .1) { this.txt(f.x, f.y - f.r * 2.4, '閃', '#9aa'); return; }
    let crit = U.r() < B.st.crit + (B.law === 'sword' ? .15 : 0) + (B.h && B.h.eye > 0 ? .35 : 0);
    let d = dmg * (crit ? B.st.cdm : 1) * (.9 + U.r() * .2);
    if (opt.fire && B.law === 'fire') d *= 1.25;
    f.hp -= d; f.hurt = .18; if (B.fx.length < 120) B.fx.push({ k: 'splash', x: f.x, y: f.y, h: f.r * 1.4, t: 0, life: .45, seed: U.ri(1, 999), crit });
    this.txt(f.x + (U.r() - .5) * 20, f.y - f.r * 2.4, U.f(d), crit ? '#c8743a' : '#2b2f33', crit);
    if (f.hp <= 0) this.kill(B, f);
  },
  petTrait(B, sp, t, pw, dealt) { // 靈獸天賦
    if (sp === 'snake') { for (const k of [1, 2]) this.later(B, k, () => { if (!t.dead) { t.hp -= pw * .25; this.txt(t.x, t.y - t.r * 2.4, U.f(pw * .25), '#4f7a3c'); if (t.hp <= 0) this.kill(B, t); } }); }
    else if (sp === 'spider') t.slow = 2;
    else if (sp === 'toad') { for (const o of B.foes) if (o !== t && !o.dead && Math.hypot(o.x - t.x, o.y - t.y) < 70) this.hitFoe(B, o, pw * .5, { fire: 1 }); }
    else if (sp === 'demon' && dealt > 0) { const h = B.h; h.hp = Math.min(h.max, h.hp + dealt * .2); }
  },
  kill(B, f) {
    if (f.dead) return; f.dead = 1; f.hp = 0; f.dt = 0; B.kills++; B.combo = B.t - (B.lastK ?? -9) < 3 ? (B.combo || 0) + 1 : 1; B.lastK = B.t; if (B.combo > 0 && B.combo % 10 === 0) B.bn = { id: U.r(), txt: '連斬 ' + B.combo };
    if (f.elite) B.elites++;
    B.fx.push({ k: 'inkd', x: f.x, y: f.y, h: f.r * 1.3, sz: f.s, t: 0, life: 1.2, seed: U.ri(1, 999) });
    // 打擊感：擊殺頓幀、衝擊環、震屏（精英與巨獸更重）
    const big = f.elite || f.giant;
    B.hs = Math.max(B.hs || 0, f.giant ? .22 : big ? .1 : .04);
    B.fx.push({ k: 'ring', x: f.x, y: f.y, col: big ? '#f0c060' : '#e8e0c8', t: 0, life: big ? .55 : .35 });
    if (!G.sim) this.cam.shake = Math.max(this.cam.shake, f.giant ? 1 : big ? .45 : .12);
    // 掉落直接入包；B.bag 只做本趟統計
    const nb = { ls: 0, exp: 0, items: {}, pets: [], r: B.r };
    Sys.killLoot(B.r, B.d, f.elite || f.giant, f.kind === 'giant' ? U.pick(D.REG[B.r].beasts) : f.kind, nb);
    if (B.ptr === 'golem') nb.ls = Math.round(nb.ls * 1.15);
    if (f.giant) { B.giant = 0; S.stat.giant++; const add = (k, n) => nb.items[k] = (nb.items[k] || 0) + n; add('c' + Math.min(9, B.r + 2), 3); add('blood', 5); add('egg', 1); nb.ls += Math.round(60 * 1.35 ** B.r); log('巨獸轟然倒地！', 'up'); }
    Sys.bankBag(nb, 1, '秘境'); { const T = B.bag; T.ls += nb.ls; T.exp += nb.exp; for (const k in nb.items) T.items[k] = (T.items[k] || 0) + nb.items[k]; T.pets.push(...nb.pets); }
    const n = f.giant ? 14 : f.elite ? 5 : 2;
    for (let i = 0; i < n; i++) B.fx.push({ k: 'loot', x: f.x + (U.r() - .5) * 30, y: f.y + (U.r() - .5) * 20, vx: (U.r() - .5) * 160, vy: (U.r() - .5) * 160, t: 0, life: 1.6, col: U.pick(['#d4a84a', '#c8743a', '#6c9c7e', '#e8e0c8']) });
    if (S.opt.deeper && B.kills % 15 === 0) { B.d++; B.bn = { id: U.r(), txt: '深入第 ' + B.d + ' 層' }; this.txt(B.h.x, B.h.y - 90, '深入第 ' + B.d + ' 層', '#8c2f22', true); }
  },
  hurtHero(B, d, src) {
    const h = B.h; if (B.over) return;
    if (h.inv > 0) return; // 羅煙步：短暫無敵
    if (src && src.giant) d = Math.min(d, h.max * .3); // 單擊上限：巨獸亦不秒殺
    d *= (1 - B.st.dr) * (S.formOn === 'f_guard' ? 1 - F.form('f_guard') : 1) * (B.ptr === 'boar' ? .9 : 1);
    if (h.sh > 0) { const a = Math.min(h.sh, d); h.sh -= a; d -= a; if (a > 0) this.txt(h.x, h.y - 70, '護', '#c9a45a'); }
    if (d <= 0) return;
    h.hp -= d; h.last = B.t; h.mode = 'hurt'; h.a = 0; this.cam.shake = Math.min(1, this.cam.shake + d / h.max * 4); this.cam.red = Math.min(1, this.cam.red + d / h.max * 5);
    if (B.law === 'blood' && src) src.hp = Math.min(src.max, src.hp + d * .1);
    if (h.hp <= 0) { h.hp = 0; this.endRT(false); }
  },
  cast(B, id, manual) {
    const h = B.h, K = D.SK.find(x => x.id === id), lv = S.sk[id] || 0;
    if (!K || (h.cd[id] || 0) > 0 || S.st < K.req || (id !== 'sword' && lv < 1)) return false;
    if (id === 'art' && S.eq < 0) return false;
    if (id !== 'sword' || U.r() < .15) B.say = { t: B.t, txt: K.n + '——' + ({ sword: '飛劍出鞘，劍光如織', fire: '火彈連珠，焚盡前路', thunder: '辟邪神雷，邪祟俱滅', shield: '青元護罩，萬法不侵', rain: '大庚劍陣，七十二劍齊出', art: '法寶祭出，靈光衝霄', luo: '羅煙步，身化輕煙', eye: '天眼術，破綻盡現', blink: '眨眼劍法，六劍連斬' }[id] || '') };
    const m = K.m * F.skMult(id) * (id === 'sword' ? 1 : B.st.skm) * B.st.atk;
    const tgt = this.nearest(B, h.x, h.y, id === 'sword' ? 360 : 460);
    if (id === 'sword') { if (!tgt) return false; const side = (B.sw = -(B.sw || 1)); B.proj.push({ k: 'sword', x: h.x + Math.cos(h.face + Math.PI / 2) * 26 * side, y: h.y + Math.sin(h.face + Math.PI / 2) * 26 * side, z: 34, tg: tgt.id, spd: 560, dmg: m, ang: h.face, side }); }
    else if (id === 'fire') { if (!tgt) return false; const a = Math.atan2(tgt.y - h.y, tgt.x - h.x); for (let i = -2; i <= 2; i++) B.proj.push({ k: 'crow', x: h.x, y: h.y, z: 30, ang: a + i * .16, spd: 380, life: .75, dmg: m, hit: {} }); h.face = a; }
    else if (id === 'thunder') { const t = this.nearest(B, h.x, h.y, 700, f => true); let best = null; for (const f of B.foes) if (!f.dead && (!best || f.hp > best.hp) && Math.hypot(f.x - h.x, f.y - h.y) < 700) best = f; if (!best) return false; B.fx.push({ k: 'bolt', x: best.x, y: best.y, t: 0, life: .45, seed: U.ri(1, 999) }); this.hitFoe(B, best, m); this.cam.shake = Math.min(1, this.cam.shake + .3); }
    else if (id === 'rain') { const vis = B.foes.filter(f => !f.dead && Math.hypot(f.x - h.x, f.y - h.y) < 640); if (!vis.length) return false; B.fx.push({ k: 'rain', t: 0, life: 1.4 }); vis.forEach((f, i) => this.later(B, .3 + i * .06, () => this.hitFoe(B, f, m))); }
    else if (id === 'luo') { // 朝妖獸最少的方向閃出
      const alive = B.foes.filter(f => !f.dead); if (!alive.length) return false; let mx = 0, my = 0;
      for (const f of alive) { const ex = h.x - f.x, ey = h.y - f.y, e = Math.hypot(ex, ey) || 1; if (e < 260) { mx += ex / e; my += ey / e; } }
      const m2 = Math.hypot(mx, my); let a = m2 > .3 ? Math.atan2(my, mx) : U.r() * Math.PI * 2;
      B.fx.push({ k: 'inkd', x: h.x, y: h.y, h: 40, sz: 1, t: 0, life: .9, seed: U.ri(1, 999) }); B.fx.push({ k: 'ring', x: h.x, y: h.y, t: 0, life: .5, col: '#b8c4c0' });
      h.x += Math.cos(a) * 170; h.y += Math.sin(a) * 170; h.inv = 1; this.txt(h.x, h.y - 80, '羅煙步', '#6c8c84');
      B.fx.push({ k: 'ring', x: h.x, y: h.y, t: 0, life: .5, col: '#b8c4c0' }); }
    else if (id === 'eye') { h.eye = 4; this.txt(h.x, h.y - 80, '天眼', '#c9a45a'); B.fx.push({ k: 'ring', x: h.x, y: h.y, t: 0, life: .7, col: '#e8c860' }); }
    else if (id === 'blink') { // 六劍分襲最近的六隻（不足則重複）
      const ts = B.foes.filter(f => !f.dead).map(f => [f, Math.hypot(f.x - h.x, f.y - h.y)]).filter(x => x[1] < 420).sort((p, q) => p[1] - q[1]).slice(0, 6).map(x => x[0]); if (!ts.length) return false;
      for (let i = 0; i < (K.hits || 6); i++) { const tg = ts[i % ts.length], side = i % 2 ? 1 : -1; this.later(B, i * .07, () => { if (!tg.dead) B.proj.push({ k: 'sword', x: h.x + Math.cos(h.face + Math.PI / 2) * 22 * side, y: h.y + Math.sin(h.face + Math.PI / 2) * 22 * side, z: 30, tg: tg.id, spd: 820, dmg: m, ang: Math.atan2(tg.y - h.y, tg.x - h.x), side }); }); } }
    else if (id === 'shield') { h.charge = .6; B.fx.push({ k: 'charge', t: 0, life: .6 }); this.later(B, .6, () => { h.sh = h.max * K.m * F.skMult('shield') * B.st.shm; }); }
    else if (id === 'art') { let best = null; for (const f of B.foes) if (!f.dead && (!best || f.hp > best.hp) && Math.hypot(f.x - h.x, f.y - h.y) < 640) best = f; if (!best) return false; B.proj.push({ k: 'art', x: h.x, y: h.y, z: 60, tg: best.id, spd: 420, dmg: m * (1 + B.st.spirit * .1), ang: 0, side: 0 }); }
    h.cd[id] = K.cd * (id === 'sword' ? 1 : 1); h.mode = 'atk'; h.a = 0;
    return true;
  },
  /* 自動戰鬥 AI：手動按鈕走同一路徑，收益一致 */
  ai(B) {
    const h = B.h, alive = B.foes.filter(f => !f.dead), near = alive.filter(f => Math.hypot(f.x - h.x, f.y - h.y) < 130);
    // 低血服丹
    if (h.heal <= 0 && h.hp < h.max * S.opt.healAt) {
      const id = h.hp < h.max * .25 && Inv.n('p_heal2') ? 'p_heal2' : Inv.n('p_heal') ? 'p_heal' : Inv.n('p_heal2') ? 'p_heal2' : null;
      if (id) { Inv.take({ [id]: 1 }); const v = h.max * (id === 'p_heal' ? .4 : .7); h.hp = Math.min(h.max, h.hp + v); h.heal = 3; this.txt(h.x, h.y - 80, '+' + U.f(v), '#4f7a4a', true); B.fx.push({ k: 'ring', x: h.x, y: h.y, t: 0, life: .6, col: '#6c9c7e' }); }
    }
    if (h.guard <= 0 && h.hp < h.max * .3 && h.sh <= 0 && Inv.n('t_guard')) { Inv.take({ t_guard: 1 }); h.sh = h.max * .25; h.guard = 8; this.txt(h.x, h.y - 80, '金剛符', '#c9a45a'); }
    // 安全停止
    if (S.opt.stopNoPill && h.hp < h.max * .22 && !Inv.n('p_heal') && !Inv.n('p_heal2')) { return this.endRT(true); }
    if (!alive.length) return;
    // 蓄力開盾
    if ((near.length >= 3 || h.hp < h.max * .55 || alive.some(f => f.giant)) && h.sh <= 0 && this.cast(B, 'shield')) return;
    if ((near.length >= 4 || (h.hp < h.max * .5 && near.length >= 2)) && this.cast(B, 'luo')) return;
    if (h.tal <= 0 && alive.some(f => f.elite || f.giant) && Inv.n('t_fire')) { const t = alive.find(f => f.elite || f.giant); Inv.take({ t_fire: 1 }); h.tal = 5; B.proj.push({ k: 'crow', x: h.x, y: h.y, z: 30, ang: Math.atan2(t.y - h.y, t.x - h.x), spd: 420, life: 1.4, dmg: B.st.atk * 3, hit: {} }); }
    // 智能輪換：群聚用範圍，強敵用單體
    const cluster = alive.filter(f => Math.hypot(f.x - h.x, f.y - h.y) < 400).length;
    if ((cluster >= 3 || alive.some(f => f.elite || f.giant)) && this.cast(B, 'eye')) return;
    const order = cluster >= 4 ? ['rain', 'blink', 'fire', 'art', 'thunder'] : ['art', 'thunder', 'blink', 'fire', 'rain'];
    for (const id of order) if (this.cast(B, id)) return;
    this.cast(B, 'sword');
  },
  updRT(dt) {
    const B = this.B, h = B.h; if (B.over) return;
    B.t += dt; if (h.inv > 0) h.inv -= dt; if (h.eye > 0) h.eye -= dt;
    if (B.q.length) { const due = B.q.filter(e => e.t <= B.t); B.q = B.q.filter(e => e.t > B.t); for (const e of due) { e.fn(); if (B.over) return; } }
    if ((B.recalc -= dt) <= 0) { B.recalc = 5; const r = h.hp / h.max; B.st = F.stats(); h.max = B.st.hp; h.hp = h.max * r; }
    // 出生：每 2.6 秒一隻，上限 10
    B.spawn -= dt; if (B.spawn <= 0) { B.spawn = 2.6; if (B.foes.filter(f => !f.dead).length < 10) this.newFoe(B); }
    for (const k in h.cd) h.cd[k] -= dt; h.heal -= dt; h.tal -= dt; h.guard -= dt; h.charge = Math.max(0, h.charge - dt);
    h.a += dt * 3; if (h.a > 1 && h.mode !== 'walk') h.mode = 'idle';
    // 法則
    if (B.law === 'poison') h.hp -= h.max * .006 * dt * (1 - B.st.dr * .5);
    if (h.hp <= 0) return this.endRT(false);
    if (B.law === 'thunder' && (B.thunder -= dt) <= 0) { B.thunder = 3 + U.r() * 3; const x = h.x + (U.r() - .5) * 600, y = h.y + (U.r() - .5) * 400; B.fx.push({ k: 'bolt', x, y, t: 0, life: .4, seed: U.ri(1, 999), wild: 1 }); for (const f of B.foes) if (!f.dead && Math.hypot(f.x - x, f.y - y) < 70) this.hitFoe(B, f, f.max * .25); if (Math.hypot(h.x - x, h.y - y) < 70) this.hurtHero(B, h.max * .06 / (1 - B.st.dr)); }
    // 回氣
    if (B.t - h.last > 3) h.hp = Math.min(h.max, h.hp + h.max * .006 * dt);
    this.ai(B); if (B.over) return;
    // 主角移動：保持中距離
    // 目標黏著：除非原目標死亡或明顯較遠，否則不換目標（避免左右都有怪時來回轉身）
    const near = this.nearest(B, h.x, h.y), dist = f => Math.hypot(f.x - h.x, f.y - h.y) - f.r;
    let tgt = B.foes.find(f => f.id === h.tg && !f.dead);
    if (!tgt || (near && near !== tgt && dist(near) < dist(tgt) * .6 - 20)) tgt = near;
    h.tg = tgt ? tgt.id : 0;
    const spd = 120 * (B.law === 'frost' ? .75 : 1);
    if (tgt) { const dx = tgt.x - h.x, dy = tgt.y - h.y, d = Math.hypot(dx, dy);
      // 平滑轉身
      let da = Math.atan2(dy, dx) - h.face; da = Math.atan2(Math.sin(da), Math.cos(da)); h.face += da * Math.min(1, dt * 8);
      let mx = 0, my = 0;
      const goal = B.foes.find(f => f.giant && !f.dead) || tgt, gx = goal.x - h.x, gy = goal.y - h.y, gd = Math.hypot(gx, gy); // 有上古遺種時主動走向它，沿路照打最近的妖獸
      if (gd > (goal.giant ? 150 : 230)) { mx = gx / gd; my = gy / gd; }
      else if (h.hp < h.max * .35) { // 站樁迎戰；只有氣血低於三成五才朝貼身妖獸的反方向退，被夾住時站定
        for (const f of B.foes) { if (f.dead) continue; const ex = h.x - f.x, ey = h.y - f.y, e = Math.hypot(ex, ey) || 1; if (e < 90) { mx += ex / e; my += ey / e; } }
        const m = Math.hypot(mx, my); if (m > .6) { mx = mx / m * .7; my = my / m * .7; } else mx = my = 0;
      }
      if (mx || my) { h.x += mx * spd * dt; h.y += my * spd * dt; if (h.mode !== 'atk' && h.mode !== 'hurt') h.mode = 'walk'; } else if (h.mode === 'walk') h.mode = 'idle'; }
    // 陣法
    if (S.formOn === 'f_kill') { B.fk = (B.fk || 0) - dt; if (B.fk <= 0) { B.fk = 1; for (const f of B.foes) if (!f.dead && Math.hypot(f.x - h.x, (f.y - h.y)) < 160) this.hitFoe(B, f, B.st.atk * F.form('f_kill')); } }
    // 妖獸
    for (const f of B.foes) {
      if (f.dead) { f.dt += dt; continue; }
      if (f.hp <= 0) { this.kill(B, f); continue; } // 保證：血量歸零必死
      f.hurt -= dt; f.born += dt; if (f.slow > 0) f.slow -= dt; f.a += dt * 2.5; f.acd -= dt * (B.law === 'frost' ? .9 : 1);
      const dx = h.x - f.x, dy = h.y - f.y, d = Math.hypot(dx, dy), reach = f.r + 20;
      f.face = Math.atan2(dy, dx);
      if (d > reach) { const sp = f.spd * (B.law === 'frost' ? .75 : 1) * (f.slow > 0 ? .6 : 1); f.x += dx / d * sp * dt; f.y += dy / d * sp * dt; if (f.mode !== 'atk' || f.a > 1) f.mode = 'walk'; }
      else if (f.acd <= 0) { f.acd = f.giant ? 2.6 : 1.4; f.mode = 'atk'; f.a = 0; const ff = f; this.later(B, f.giant ? .65 : .28, () => { if (!ff.dead && Math.hypot(h.x - ff.x, h.y - ff.y) < reach + 30) this.hurtHero(B, ff.atk * (.85 + U.r() * .3), ff); }); }
      else if (f.a > 1) f.mode = 'idle';
      // 相互推擠
      for (const o of B.foes) if (o !== f && !o.dead) { const ox = f.x - o.x, oy = f.y - o.y, od = Math.hypot(ox, oy), m = f.r + o.r; if (od < m && od > .1) { f.x += ox / od * (m - od) * .3; f.y += oy / od * (m - od) * .3; } }
    }
    B.foes = B.foes.filter(f => !f.dead || f.dt < .8);
    // 靈獸與傀儡跟隨
    const followers = B.pets.slice(); if (B.pup) followers.push(B.pup);
    followers.forEach((p, i) => {
      p.cd -= dt; p.a += dt * 3;
      const t = this.nearest(B, p.x, p.y, 400); const homeX = h.x + Math.cos(h.face + Math.PI * (.75 + i * .5)) * 50, homeY = h.y + Math.sin(h.face + Math.PI * (.75 + i * .5)) * 50;
      let tx = homeX, ty = homeY; if (t) { tx = t.x - Math.cos(p.face) * (t.r + 14); ty = t.y - Math.sin(p.face) * (t.r + 14); }
      const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
      if (d > 6) { p.x += dx / d * Math.min(d, 150 * dt); p.y += dy / d * Math.min(d, 150 * dt); if (p.a > 1) p.mode = 'walk'; } else if (p.a > 1) p.mode = 'idle';
      if (t) p.face = Math.atan2(t.y - p.y, t.x - p.x);
      if (t && Math.hypot(t.x - p.x, t.y - p.y) < t.r + 26 && p.cd <= 0) { const sp = p.p && p.p.sp; p.cd = sp === 'wolf' ? .8 : 1.2; p.mode = 'atk'; p.a = 0; const pw = p.p ? Sys.petPow(p.p) : B.st.atk * D.PUP[p.id].pw, hp0 = t.hp; this.hitFoe(B, t, pw);
        if (sp) this.petTrait(B, sp, t, pw, Math.max(0, hp0 - Math.max(0, t.hp))); }
    });
    if (B.ptr === 'bear' && (B.ice -= dt) <= 0) { B.ice = 8; h.sh = Math.min(h.max * .15, (h.sh || 0) + h.max * .05); this.txt(h.x, h.y - 80, '冰甲', '#6a8ca0'); }
    // 投射物
    for (const p of B.proj) {
      if (p.k === 'crow') { p.x += Math.cos(p.ang) * p.spd * dt; p.y += Math.sin(p.ang) * p.spd * dt; p.life -= dt; for (const f of B.foes) if (!f.dead && !p.hit[f.id] && Math.hypot(f.x - p.x, f.y - p.y) < f.r + 14) { p.hit[f.id] = 1; this.hitFoe(B, f, p.dmg, { fire: 1 }); } continue; }
      let t = B.foes.find(f => f.id === p.tg && !f.dead); if (!t) { t = this.nearest(B, p.x, p.y, 400); if (t) p.tg = t.id; else { p.life = -1; continue; } }
      const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy); p.ang = Math.atan2(dy, dx); p.z = Math.max(18, p.z - dt * 30);
      if (d < t.r + 8) { this.hitFoe(B, t, p.dmg); p.life = -1; if (p.k === 'art') B.fx.push({ k: 'ring', x: t.x, y: t.y, t: 0, life: .5, col: '#c9a45a' }); }
      else { p.x += dx / d * p.spd * dt; p.y += dy / d * p.spd * dt; }
    }
    B.proj = B.proj.filter(p => p.life === undefined || p.life > 0);
    for (const f of B.fx) { f.t += dt; if (f.k === 'loot') { const k = Math.min(1, f.t / f.life); if (f.t < .35) { f.x += f.vx * dt; f.y += f.vy * dt; } else { f.x += (h.x - f.x) * Math.min(1, dt * 7 * k + .02); f.y += (h.y - f.y) * Math.min(1, dt * 7 * k + .02); } } }
    B.fx = B.fx.filter(f => f.t < f.life);
    S.depthMax[B.r] = Math.max(S.depthMax[B.r], B.d); S.stat.maxDepth = Math.max(S.stat.maxDepth, B.d);
  },
  endRT(retreat, quiet) { // 不再結算：戰利品已在擊殺時入包
    const B = this.B; if (!B || B.over) return; B.over = 1; const rn = D.REG[B.r].n;
    const esc = !retreat && !quiet && Inv.take({ t_escape: 1 }); // 土遁符：戰敗時遁地脫身，不退層
    if (esc && S.hunt && S.hunt.r === B.r) { S.hunt.d = B.d; S.hunt.wait = G.now() + 3000; log('氣血將盡，土遁符自行燃起，遁地脫身，原地再戰（餘 ' + Inv.n('t_escape') + ' 張）。'); }
    else if (!quiet && S.hunt && S.hunt.r === B.r) {
      S.hunt.d = Math.max(0, B.d - 3); S.hunt.wait = G.now() + (retreat ? 3000 : 8000);
      log((retreat ? '氣血見底且無丹可服，' : '力竭敗退，') + '退回' + rn + '第 ' + S.hunt.d + ' 層，稍事調息後再戰。', retreat ? '' : 'bad');
    }
    setTimeout(() => { if (this.B === B) { this.B = null; UI.battleUI(false); } Save.write(); }, retreat ? 100 : 900);
  },
  stop(force) { if (!this.B) return; if (this.B.kind === 'rt') this.endRT(true, true); else if (force) { this.B = null; UI.battleUI(false); } },

  /* =================== 回合戰：首領／大比／心魔 =================== */
  startTB(o) { // o:{name, kind, hero:bool, robe, hp, atk, scale, boss, r, onEnd}
    if (this.fighting()) return; this.pauseRT();
    const st = F.stats();
    this.B = { kind: 'tb', o, st, t: 0, turn: 1, h: { hp: st.hp, max: st.hp, sh: 0, cd: {}, guard: 0, mode: 'idle', a: 1, face: 0 }, f: { hp: o.hp, max: o.hp, atk: o.atk, mode: 'idle', a: 1, charge: 0 }, busy: 0, auto: !!S.opt.tbAuto, fx: [], lines: ['對手：' + o.name], over: 0 };
    UI.battleUI(true, 'tb');
    if (this.B.auto) setTimeout(() => this.B && this.B.kind === 'tb' && this.tbNext(), 700); // 記住上次的自動設定
  },
  tbActs() {
    const B = this.B, h = B.h, a = [{ id: 'atk', n: '御劍', cd: 0 }];
    for (const K of D.SK) if (K.id !== 'sword' && (S.sk[K.id] || 0) > 0 && S.st >= K.req && (K.id !== 'art' || S.eq >= 0)) a.push({ id: K.id, n: K.n, cd: h.cd[K.id] || 0 });
    a.push({ id: 'pill', n: '服丹', cd: (Inv.n('p_heal') + Inv.n('p_heal2')) ? 0 : 99 }); a.push({ id: 'guard', n: '守勢', cd: 0 });
    return a;
  },
  tbDo(id) {
    const B = this.B; if (!B || B.kind !== 'tb' || B.busy || B.over) return;
    const h = B.h, f = B.f, st = B.st; if ((h.cd[id] || 0) > 0) return;
    const TCD = { fire: 2, thunder: 3, rain: 3, shield: 4, art: 4, luo: 3, eye: 4, blink: 2 };
    let dmg = 0, txt = '';
    const crit = U.r() < st.crit + (B.eye > 0 ? .35 : 0); if (B.eye > 0) B.eye--;
    if (id === 'atk') { dmg = st.atk * F.skMult('sword') * 1.3; txt = '御劍斬擊'; B.fx.push({ k: 'swords', t: 0, life: .7 }); }
    else if (id === 'pill') { const p = Inv.n('p_heal2') && h.hp < h.max * .3 ? 'p_heal2' : Inv.n('p_heal') ? 'p_heal' : 'p_heal2'; if (!Inv.take({ [p]: 1 })) return; const v = h.max * (p === 'p_heal' ? .4 : .7); h.hp = Math.min(h.max, h.hp + v); txt = '服下' + D.IT[p].n + '，回復 ' + U.f(v); }
    else if (id === 'guard') { h.guard = 1; h.hp = Math.min(h.max, h.hp + h.max * .05); txt = '凝神守勢'; }
    else if (id === 'luo') { h.dodge = 1; txt = '羅煙步：身化輕煙，避開下一擊'; }
    else if (id === 'eye') { B.eye = 3; txt = '天眼術：接下來三招暴擊率 +35%'; }
    else if (id === 'shield') { h.sh = h.max * .35 * F.skMult('shield') * st.shm; txt = '青元護罩護體'; B.fx.push({ k: 'charge', t: 0, life: .6 }); }
    else { const K = D.SK.find(x => x.id === id); dmg = st.atk * K.m * (K.hits || 1) * F.skMult(id) * st.skm * (id === 'art' ? 1 + st.spirit * .1 : 1) * 1.1; txt = K.n; B.fx.push({ k: id === 'thunder' ? 'tbolt' : id === 'rain' ? 'rain' : id === 'fire' ? 'tfire' : id === 'blink' ? 'swords' : 'tart', t: 0, life: id === 'rain' ? 1.2 : .7 }); }
    if (TCD[id]) h.cd[id] = TCD[id] + 1;
    h.mode = 'atk'; h.a = 0; B.busy = 1;
    setTimeout(() => {
      if (this.B !== B) return;
      if (dmg) { dmg *= (crit ? st.cdm : 1) * (.9 + U.r() * .2); f.hp -= dmg; f.mode = 'hurt'; f.a = 0; B.lines.unshift(txt + (crit ? '（暴擊）' : '') + '：' + U.f(dmg)); this.cam.shake = .3; }
      else B.lines.unshift(txt);
      if (f.hp <= 0) { f.hp = 0; return this.tbEnd(true); } // 血量歸零必死
      setTimeout(() => this.tbFoe(), B.auto ? 240 : 450);
    }, B.auto ? 330 : 520);
  },
  tbFoe() {
    const B = this.B; if (!B || B.over) return; const h = B.h, f = B.f, o = B.o;
    let mult = 1, txt = o.name + '撲擊';
    if (f.charge) { mult = 2.2; f.charge = 0; txt = o.name + '蓄力重擊'; }
    else if (B.turn % 3 === 2 && o.boss) { f.charge = 1; B.lines.unshift(o.name + '正在蓄力……'); B.turn++; for (const k in h.cd) h.cd[k]--; B.busy = 0; h.guard = 0; return this.tbNext(); }
    if (o.boss && f.hp < f.max * .3) { mult *= 1.3; if (!f.rage) { f.rage = 1; B.lines.unshift(o.name + '狂暴了！'); } }
    f.mode = 'atk'; f.a = 0;
    setTimeout(() => {
      if (this.B !== B) return;
      if (h.dodge) { h.dodge = 0; B.lines.unshift(txt + '：被羅煙步閃過'); h.guard = 0; B.turn++; for (const k in h.cd) h.cd[k]--; B.busy = 0; return this.tbNext(); }
      let d = f.atk * mult * (.9 + U.r() * .2) * (1 - B.st.dr) * (h.guard ? .5 : 1);
      if (h.sh > 0) { const a = Math.min(h.sh, d); h.sh -= a; d -= a; }
      h.hp -= d; h.mode = 'hurt'; h.a = 0; this.cam.shake = Math.min(1, .2 + d / h.max * 3); this.cam.red = Math.min(1, d / h.max * 4);
      B.lines.unshift(txt + '：你受到 ' + U.f(d));
      if (h.hp <= 0) { h.hp = 0; return this.tbEnd(false); }
      h.guard = 0; B.turn++; for (const k in h.cd) h.cd[k]--; B.busy = 0; this.tbNext();
    }, B.auto ? 320 : 500);
  },
  tbNext() { const B = this.B; if (B.auto) setTimeout(() => { if (this.B === B && !B.busy && !B.over) this.tbAuto(); }, 200); UI.tbRefresh && UI.tbRefresh(); },
  tbAuto() {
    const B = this.B, h = B.h, acts = this.tbActs().filter(a => a.cd <= 0);
    const has = id => acts.find(a => a.id === id);
    if (h.hp < h.max * S.opt.healAt && has('pill')) return this.tbDo('pill');
    if (B.f.charge && has('shield')) return this.tbDo('shield');
    if (B.f.charge && has('luo')) return this.tbDo('luo');
    if (B.f.charge && !has('shield')) return this.tbDo('guard');
    if (has('eye') && !(B.eye > 0)) return this.tbDo('eye');
    for (const id of ['art', 'thunder', 'rain', 'blink', 'fire']) if (has(id)) return this.tbDo(id);
    this.tbDo('atk');
  },
  tbEnd(win) { const B = this.B; B.over = 1; B.win = win; B.lines.unshift(win ? '勝！' : '敗……'); setTimeout(() => { this.B = null; UI.battleUI(false); B.o.onEnd && B.o.onEnd(win, B); Save.write(); }, 1100); },
  /* 首領 */
  boss(r) {
    const E = F.enemy(r, 14, true, 'boss');
    const left = 3 - (S.farm.b ? S.farm.b[r] || 0 : 0);
    this.startTB({ name: D.BOSS[r], kind: Art.pic('b_boss' + D.REG[r].bi) ? 'boss' + D.REG[r].bi : D.REG[r].beasts[0], hp: E.hp * 1.5, atk: E.atk * 1.2, scale: 2.4, boss: 1, r,
      onEnd: (win) => {
        if (!S.farm.b) S.farm.b = [0, 0, 0, 0, 0, 0, 0, 0, 0];
        if (!win) { log('不敵' + D.BOSS[r] + '，暫且退去。', 'bad'); return; }
        S.stat.boss++; S.bossWin[r]++; const k = left > 0 ? 1 : .15; S.farm.b[r]++;
        const bag = { ls: Math.round(80 * 1.35 ** r * k), exp: F.req(S.st) * .04 * k, items: {}, pets: [], r };
        bag.items['c' + Math.min(9, r + 2)] = Math.max(1, Math.round(3 * k)); bag.items['h' + Math.min(9, r + 2)] = Math.max(1, Math.round(3 * k));
        if (U.r() < .35 * k && r < 8) bag.items['bp' + (r + 1)] = 1;
        if (U.r() < .2 * k) bag.pets.push(D.REG[r].beasts[0]);
        Sys.bankBag(bag, 1, '首領');
        UI.summary({ title: '擊敗 ' + D.BOSS[r], rows: [['靈石', U.f(bag.ls)], ['修為', U.f(bag.exp)]], items: Object.entries(bag.items), pets: bag.pets, note: left > 0 ? '今日此首領剩餘全額獎勵 ' + (left - 1) + ' 次' : '今日獎勵已遞減' });
      } });
  },
  /* 宗門大比：三輪 */
  tour() {
    const d = U.day(G.now()); if (S.sect.tour === d) return UI.toast('今日大比已畢');
    S.sect.tour = d; let round = 0;
    const next = () => {
      const st = F.stats(), k = [.9, 1.1, 1.3][round] * (.9 + U.r() * .2);
      const name = U.pick(D.RIVAL);
      this.startTB({ name: name + '（第 ' + (round + 1) + ' 輪）', hero: 1, robe: ['#6a4a5a', '#4a5a7a', '#7a3a2a'][round], hp: st.hp * k * 1.2, atk: st.atk * k * 1.4 / (1 - st.dr * .5), scale: 1.2,
        onEnd: (win) => { if (!win) { const c = [8, 20, 40][round]; S.sect.con += c; log('大比止步第 ' + (round + 1) + ' 輪，得貢獻 ' + c + '。'); UI.summary({ title: '宗門大比', rows: [['名次', '止步第 ' + (round + 1) + ' 輪'], ['貢獻', c]] }); return; }
          round++; if (round < 3) { UI.toast('晉級第 ' + (round + 1) + ' 輪'); setTimeout(next, 600); } else { S.stat.tourWin++; S.sect.con += 120; gainLs(300 * (1 + S.st * .15), '大比'); log('宗門大比奪魁！貢獻 +120。', 'up'); UI.summary({ title: '大比魁首', rows: [['貢獻', 120], ['靈石', U.f(300 * (1 + S.st * .15))]] }); } } });
    };
    next();
  },
  demon(cb) { const st = F.stats(); this.startTB({ name: '心魔', hero: 1, robe: '#1a1a1a', shadow: 1, hp: st.hp, atk: st.atk * 1.1, scale: 1.1, onEnd: cb }); },

  /* =================== 天劫 =================== */
  trib(plan, cb) { this.B = { kind: 'trib', plan, i: -1, t: 0, next: 1.6, hp: plan.max, cb, fx: [], over: 0 }; UI.battleUI(true, 'trib'); log('劫雲匯聚，' + plan.N + ' 道天雷將至' + (plan.tal ? '（燃避雷符 ' + plan.tal + ' 張）' : '') + '。'); },
  updTrib(dt) {
    const B = this.B; B.t += dt; B.next -= dt;
    if (B.next <= 0 && !B.done) {
      B.i++; const hit = B.plan.hits[B.i];
      if (!hit) { B.done = 1; B.next = 0; setTimeout(() => { this.B = null; UI.battleUI(false); B.cb(); }, 1400); return; }
      B.hp = hit.hp; B.last = { d: hit.d, t: 0 }; B.fx.push({ k: 'bolt', t: 0, life: .5, seed: U.ri(1, 999) }); this.cam.shake = 1; this.cam.red = .6;
      B.next = 1.2 + (B.i === B.plan.hits.length - 1 ? .5 : 0);
      if (hit.hp <= 0) { B.done = 1; setTimeout(() => { this.B = null; UI.battleUI(false); B.cb(); }, 1600); }
    }
    if (B.last) B.last.t += dt;
    for (const f of B.fx) f.t += dt; B.fx = B.fx.filter(f => f.t < f.life);
  },

  /* =================== 更新與繪製分派 =================== */
  update(dt) {
    this.flare = Math.max(0, (this.flare || 0) - dt * .5); const c = this.cam; c.shake = Math.max(0, c.shake - dt * 2.2); c.red = Math.max(0, c.red - dt * 1.4); c.lookT -= dt;
    if (c.lookT <= 0) { c.look *= Math.max(0, 1 - dt * 2); c.px *= Math.max(0, 1 - dt * 2); c.py *= Math.max(0, 1 - dt * 2); }
    const B = this.B; if (!B) return;
    if (B.kind === 'rt') { if (B.hs > 0) { B.hs -= dt; dt *= .12; } this.updRT(dt); }
    else if (B.kind === 'trib') this.updTrib(dt);
    else if (B.kind === 'tb') { B.t += dt; B.h.a += dt * 2.5; B.f.a += dt * 2.5; if (B.h.a > 1) B.h.mode = 'idle'; if (B.f.a > 1) B.f.mode = 'idle'; for (const f of B.fx) f.t += dt; B.fx = B.fx.filter(f => f.t < f.life); }
  },
  draw() {
    const g = this.g, W = this.W, H = this.H; if (!W) return;
    g.fillStyle = '#d8ccb2'; g.fillRect(0, 0, W, H); // 每幀鋪底，杜絕殘影
    g.save();
    const c = this.cam; if (c.shake > 0) g.translate((U.r() - .5) * c.shake * 12, (U.r() - .5) * c.shake * 12);
    const B = this.B, fp = S.opt.view === 'fp';
    if (!B) this.drawIdle(g, W, H, fp);
    else if (B.kind === 'rt') fp ? this.drawFP(g, W, H) : this.drawTP(g, W, H);
    else if (B.kind === 'tb') this.drawTB(g, W, H, fp);
    else if (B.kind === 'trib') this.drawTrib(g, W, H, fp);
    g.restore();
    // 夜墨調色：與深色介面一致，地面壓暗、亮部保留
    const ph = window.ASSETS && (B ? B.kind === 'rt' && !fp && Art.pic('reg' + D.REG[B.r].tex) : !fp && Art.pic('idle'));
    g.globalCompositeOperation = 'multiply'; g.fillStyle = B && B.kind === 'trib' ? 'rgb(200,200,210)' : ph ? 'rgb(232,236,230)' : 'rgb(150,166,152)'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'soft-light'; const lg = g.createRadialGradient(W / 2, H * .45, 0, W / 2, H * .45, Math.max(W, H) * .7); lg.addColorStop(0, 'rgba(255,236,190,.55)'); lg.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
    // 宣紙質感與受擊泛紅
    g.globalAlpha = ph ? .05 : .16; g.fillStyle = g.createPattern(Art.paper(), 'repeat'); g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    if (c.red > 0) { const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .75); gr.addColorStop(0, 'rgba(160,20,10,0)'); gr.addColorStop(1, `rgba(160,20,10,${c.red * .55})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .4, W / 2, H / 2, Math.max(W, H) * .8); vg.addColorStop(0, 'rgba(40,30,20,0)'); vg.addColorStop(1, 'rgba(40,30,20,.28)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  },
  /* 洞府閒景 */
  drawIdle(g, W, H, fp) {
    const t = this.T, hz = H * (fp ? .52 : .36);
    const SKY = { sky: ['#f0e8d6', '#d8ccb2'], ink: '#3e4a48', acc: '#c8743a' };
    Art.mountains(g, W, H, SKY, (fp ? this.cam.look * W * .6 : 0) + t * 4, hz);
    // 雲海
    for (let i = 0; i < 7; i++) { const y = hz + (fp ? 6 : -4) + i * H * .025, x = ((t * (6 + i * 2) + i * 173) % (W + 400)) - 200;
      const gr = g.createRadialGradient(x, y, 0, x, y, W * .25); gr.addColorStop(0, 'rgba(248,243,230,.85)'); gr.addColorStop(1, 'rgba(248,243,230,0)'); g.fillStyle = gr; g.fillRect(x - W * .25, y - W * .1, W * .5, W * .2); }
    const sv = g.createLinearGradient(0, hz - 8, 0, hz + H * .12); sv.addColorStop(0, 'rgba(244,238,224,0)'); sv.addColorStop(.5, 'rgba(244,238,224,.7)'); sv.addColorStop(1, 'rgba(244,238,224,.45)'); g.fillStyle = sv; g.fillRect(0, hz - 8, W, H * .12 + 8);
    if (fp) { // 第一人稱：俯瞰雲海，雙手結印
      const k = Math.sin(t * 1.3), ly = H * .74;
      // 近景崖緣：石面、前緣亮邊、草叢
      const st = g.createLinearGradient(0, ly - H * .04, 0, H); st.addColorStop(0, '#b9ad90'); st.addColorStop(1, '#7d735a');
      g.fillStyle = st; g.beginPath(); g.moveTo(-10, ly + H * .03); g.bezierCurveTo(W * .25, ly - H * .05, W * .7, ly - H * .04, W + 10, ly + H * .02); g.lineTo(W + 10, H + 10); g.lineTo(-10, H + 10); g.fill();
      g.strokeStyle = 'rgba(250,244,228,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, ly + H * .03); g.bezierCurveTo(W * .25, ly - H * .05, W * .7, ly - H * .04, W + 10, ly + H * .02); g.stroke();
      g.strokeStyle = 'rgba(40,40,36,.35)'; g.lineWidth = 1.5; for (let i = 0; i < 9; i++) { const x = Art.hash(i, 4) * W, y = ly + H * (.02 + Art.hash(i, 6) * .12); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14 + Art.hash(i, 2) * 30, y + 3); g.stroke(); }
      Art.prop(g, 'grass', W * .08, ly + H * .06, Math.min(W, H) / 120, { ink: '#3e4a48', law: 'calm' }, t, .4);
      Art.prop(g, 'rock', W * .9, ly + H * .1, Math.min(W, H) / 160, { ink: '#3e4a48', ground: '#cfc4aa', law: 'calm' }, t, .5);
      for (let i = 0; i < 30; i++) { const ph = (t * .2 + i / 30) % 1, a = i * 2.39; Art.orb(g, W / 2 + Math.cos(a) * W * .5 * (1 - ph), H * .86 + Math.sin(a) * H * .3 * (1 - ph), 1 + ph * 2, i % 3 ? '#efe2b8' : '#c9a45a'); }
      for (const sd of [-1, 1]) {
        const R = g.createLinearGradient(W / 2 + sd * W * .5, H, W / 2 + sd * W * .1, H * .8); R.addColorStop(0, '#2f3c40'); R.addColorStop(1, '#6f8286');
        g.fillStyle = R; g.beginPath(); g.moveTo(W / 2 + sd * W * .62, H + 4); g.bezierCurveTo(W / 2 + sd * W * .45, H * .86, W / 2 + sd * W * .2, H * .8 + k * 2, W / 2 + sd * W * .07, H * .86 + k * 2);
        g.quadraticCurveTo(W / 2 + sd * W * .12, H * .98, W / 2 + sd * W * .18, H + 4); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(18,22,24,.45)'; g.lineWidth = 1.5; g.stroke();
        g.strokeStyle = 'rgba(236,227,207,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 + sd * W * .07, H * .86 + k * 2); g.quadraticCurveTo(W / 2 + sd * W * .1, H * .93, W / 2 + sd * W * .13, H * .99); g.stroke();
        const hd = g.createLinearGradient(0, H * .8, 0, H * .92); hd.addColorStop(0, '#f2e4cc'); hd.addColorStop(1, '#d8c2a0'); g.fillStyle = hd;
        g.beginPath(); g.ellipse(W / 2 + sd * W * .04, H * .855 + k * 2, W * .045, H * .035, sd * .5, 0, 7); g.fill();
        g.strokeStyle = 'rgba(120,90,60,.5)'; g.lineWidth = 1; g.beginPath(); g.arc(W / 2 + sd * W * .035, H * .85 + k * 2, W * .02, -.5, 1.2); g.stroke();
      }
      Art.orb(g, W / 2, H * .835 + k * 2, 4 + Math.sin(t * 3) * 1.2, '#e8c86a');
      return;
    }
    const cx = W / 2, cy = H * .78, s = Math.min(W, H) / 150;
    // 崖臺：石面、前緣、陰影
    const top = g.createLinearGradient(0, hz + H * .1, 0, H); top.addColorStop(0, '#d3c8ae'); top.addColorStop(1, '#b4a888');
    g.fillStyle = top; g.beginPath(); g.moveTo(-10, H * .58); g.bezierCurveTo(W * .2, H * .5, W * .8, H * .5, W + 10, H * .58); g.lineTo(W + 10, H + 10); g.lineTo(-10, H + 10); g.fill();
    g.save(); g.beginPath(); g.moveTo(-10, H * .58); g.bezierCurveTo(W * .2, H * .5, W * .8, H * .5, W + 10, H * .58); g.lineTo(W + 10, H + 10); g.lineTo(-10, H + 10); g.clip();
    g.globalAlpha = .45; g.translate(cx, H * .5); g.scale(1, .5); g.fillStyle = g.createPattern(Art.ground(0), 'repeat'); g.fillRect(-W, 0, W * 2, H * 2); g.restore();
    g.strokeStyle = 'rgba(40,40,36,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, H * .58); g.bezierCurveTo(W * .2, H * .5, W * .8, H * .5, W + 10, H * .58); g.stroke();
    // 洞府：山岩、洞口、匾額
    const rx = W * .16, ry = H * .6;
    g.fillStyle = '#6b6c62'; g.beginPath(); g.moveTo(-10, ry + 10); g.bezierCurveTo(-10, H * .1, rx * .6, H * .02, rx * 1.4, H * .2); g.bezierCurveTo(rx * 1.9, H * .32, rx * 2, H * .45, rx * 1.8, ry + 10); g.fill();
    g.fillStyle = '#4a4b44'; g.beginPath(); g.moveTo(rx * 1.4, H * .2); g.bezierCurveTo(rx * 1.9, H * .32, rx * 2, H * .45, rx * 1.8, ry + 10); g.lineTo(rx * 1.3, ry + 10); g.bezierCurveTo(rx * 1.5, H * .4, rx * 1.4, H * .3, rx * 1.4, H * .2); g.fill();
    g.strokeStyle = 'rgba(245,238,220,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(rx * .1, H * .14); g.bezierCurveTo(rx * .5, H * .05, rx, H * .08, rx * 1.4, H * .2); g.stroke();
    const ar = g.createRadialGradient(rx * .9, ry, 2, rx * .9, ry, rx * .7); ar.addColorStop(0, '#120f0c'); ar.addColorStop(1, '#2c2a25');
    g.fillStyle = ar; g.beginPath(); g.moveTo(rx * .45, ry + 10); g.lineTo(rx * .45, ry - H * .12); g.quadraticCurveTo(rx * .9, ry - H * .25, rx * 1.35, ry - H * .12); g.lineTo(rx * 1.35, ry + 10); g.fill();
    if (S.cave.vein) { const gl = g.createRadialGradient(rx * .9, ry - H * .05, 0, rx * .9, ry - H * .05, rx * .5); gl.addColorStop(0, `rgba(220,190,110,${.2 + S.cave.vein * .05})`); gl.addColorStop(1, 'rgba(220,190,110,0)'); g.fillStyle = gl; g.fillRect(0, ry - H * .3, rx * 2, H * .35); }
    g.fillStyle = '#5a3a22'; g.fillRect(rx * .6, ry - H * .25, rx * .6, H * .055); g.fillStyle = '#e2c983'; g.font = `600 ${Math.max(11, H * .035)}px "LXGW WenKai TC",serif`; g.textAlign = 'center'; g.fillText(S.cave.lv >= 5 ? '玄府' : '洞府', rx * .9, ry - H * .207);
    g.strokeStyle = '#4a6a42'; g.lineWidth = 1.5; for (let i = 0; i < 6; i++) { const vx = rx * (.5 + i * .16); g.beginPath(); g.moveTo(vx, ry - H * .2); g.quadraticCurveTo(vx + Math.sin(t + i) * 3, ry - H * .12, vx + 2, ry - H * (.06 + (i % 3) * .03)); g.stroke(); }
    // 右側古松
    Art.prop(g, 'pine', W * .92, H * .66, Math.min(s * 1.1, H / 150), { ink: '#3e4a48', ground: '#cfc4aa', law: 'calm' }, t, .3);
    // 聚靈陣
    if (S.cave.gather) Art.formation(g, cx, cy - 2 * s, 46 * s * (1 + S.cave.gather * .1), 13 * s, t, '#c9a45a');
    // 藥田（右前方）
    S.plots.slice(0, 6).forEach((p, i) => { const x = W * .66 + (i % 3) * 22 * s, y = H * .83 + Math.floor(i / 3) * 9 * s;
      g.fillStyle = '#6b5638'; g.beginPath(); g.ellipse(x, y, 9 * s, 3 * s, 0, 0, 7); g.fill(); g.fillStyle = '#4e3e28'; g.beginPath(); g.ellipse(x, y + 1 * s, 9 * s, 2.4 * s, 0, 0, 3.14); g.fill();
      if (p.sd) { const k = Math.min(1, (G.now() - p.t0) / 1000 / p.dur); g.strokeStyle = '#4f7a4a'; g.lineWidth = 1.3 * s; for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo(x + j * 3 * s, y); g.quadraticCurveTo(x + j * 4 * s, y - 6 * s * k, x + j * 5 * s + Math.sin(t + j) * s, y - 10 * s * k - 1); g.stroke(); g.fillStyle = '#6b9a5e'; g.beginPath(); g.ellipse(x + j * 4 * s, y - 6 * s * k, 2 * s * k + .5, .9 * s, j * .6, 0, 7); g.fill(); } if (k >= 1) Art.orb(g, x, y - 12 * s, 1.8 * s, '#d4a84a'); } });
    // 香爐與煙
    const ix = cx - 26 * s, iy = cy + 2 * s;
    g.fillStyle = '#4a3e2e'; g.beginPath(); g.ellipse(ix, iy, 5 * s, 2 * s, 0, 0, 7); g.fill(); g.fillStyle = '#6e5a3e'; g.beginPath(); g.moveTo(ix - 5 * s, iy - 1 * s); g.quadraticCurveTo(ix, iy - 9 * s, ix + 5 * s, iy - 1 * s); g.fill(); g.fillStyle = '#c9a45a'; g.fillRect(ix - 5 * s, iy - 2 * s, 10 * s, 1 * s);
    g.strokeStyle = 'rgba(110,100,90,.35)'; g.lineWidth = 1.3 * s; g.beginPath(); g.moveTo(ix, iy - 6 * s); for (let k = 0; k < 7; k++) g.quadraticCurveTo(ix + Math.sin(t * 1.4 + k) * 5 * s, iy - (10 + k * 6) * s, ix + Math.sin(t + k + 1) * 3 * s, iy - (13 + k * 6) * s); g.stroke();
    // 靈獸、傀儡
    const p = S.pets.find(x => x.id === S.petOn); if (p) this.ent(g, cx + 30 * s, cy + 3 * s, s * .75, 140, (b, x, y) => Art.beast(b, p.sp, x, y, s * .75, 4, { t, mode: 'idle' }, null, p.bl >= 2));
    if (S.pupOn >= 0 && S.pups[S.pupOn]) this.ent(g, cx + 52 * s, cy - 6 * s, s * .7, 140, (b, x, y) => Art.beast(b, 'golem', x, y, s * .7, 4, { t: 0, mode: 'idle' }, '#7a6648'));
    // 主角打坐
    this.ent(g, cx, cy, s * 1.15, 120, (b, x, y) => Art.hero(b, x, y, s * 1.15, 2, { t, mode: 'sit' }));
    const n = 30; for (let i = 0; i < n; i++) { const ph = (t * .25 + i / n) % 1, a = i * 2.4, rr = (1 - ph) * 80 * s; Art.orb(g, cx + Math.cos(a) * rr, cy - 28 * s + Math.sin(a) * rr * .45 - ph * 4 * s, (.6 + ph) * s * .7, i % 3 ? '#efe2b8' : '#c9a45a'); }
    // 突破金光
    if (this.flare > 0) { const k = this.flare; const gr = g.createLinearGradient(cx - 30 * s, 0, cx + 30 * s, 0); gr.addColorStop(0, 'rgba(240,210,120,0)'); gr.addColorStop(.5, `rgba(250,226,150,${k * .7})`); gr.addColorStop(1, 'rgba(240,210,120,0)'); g.fillStyle = gr; g.fillRect(cx - 30 * s, 0, 60 * s, cy); Art.orb(g, cx, cy - 30 * s, 20 * s * k, '#f0d080'); }
  },
  /* 第三人稱全景 */
  w2s(x, y) { const c = this.cam; return [(x - c.x) * c.z + this.W / 2, (y - c.y) * c.z * .62 + this.H * .58]; },
  drawTP(g, W, H) {
    const B = this.B, h = B.h, R = D.REG[B.r], c = this.cam, t = this.T;
    const fit = Math.min(W / 640, H / 430), want = B.giant ? fit * .55 : fit;
    c.z += (want - c.z) * .05; c.x += (h.x + c.px - c.x) * .1; c.y += (h.y + c.py - c.y) * .1;
    // 地面：等比斜視貼圖，連續無縫
    g.fillStyle = R.ground; g.fillRect(0, 0, W, H);
    const pat = g.createPattern(Art.ground(B.r), 'repeat');
    g.save(); g.translate(W / 2, H * .58); g.scale(c.z, c.z * .62); g.translate(-c.x, -c.y); g.fillStyle = pat;
    const vw = W / c.z, vh = H / (c.z * .62); g.fillRect(c.x - vw, c.y - vh, vw * 2, vh * 2); g.restore();
    // 遠景天色（頂部漸層，暗示遠方）
    const sk = g.createLinearGradient(0, 0, 0, H * .3); sk.addColorStop(0, Art.rgba(R.sky[1], .85)); sk.addColorStop(1, Art.rgba(R.sky[1], 0)); g.fillStyle = sk; g.fillRect(0, 0, W, H * .3);
    // 陣法
    const [hx, hy] = this.w2s(h.x, h.y);
    if (S.formOn) Art.formation(g, hx, hy, 160 * c.z, 160 * c.z * .62, t, S.formOn === 'f_kill' ? '#b8333a' : '#c9a45a');
    // 實體排序
    const ents = [];
    for (const f of B.foes) ents.push({ y: f.y, d: () => { const [x, y] = this.w2s(f.x, f.y), s = c.z * f.s * 1.6; const fade = f.dead ? Math.max(0, 1 - f.dt / .8) : Math.min(1, f.born * 3);
      this.ent(g, x, y, s, f.giant ? 260 : 140, (b, bx, by) => Art.beast(b, f.giant ? 'giant' : f.kind, bx, by, s, this.dirOf(f.face), { t: t + f.id, mode: f.dead ? 'idle' : f.mode, a: f.a, hit: f.hurt > 0 ? f.hurt / .18 : 0, dead: f.dead ? Math.min(1, f.dt / .4) : 0 }, f.giant ? D.GIANT.col : null, f.elite), f.hurt > 0 ? 'rgba(255,245,225,.4)' : f.dead ? 'rgba(30,30,30,.35)' : null, fade);
      if (!f.dead) { const bw = (f.giant ? 120 : 34) * c.z * f.s * .6, by = y - (f.giant ? 120 : 62) * s; g.fillStyle = 'rgba(30,30,30,.35)'; g.fillRect(x - bw / 2, by, bw, 3); g.fillStyle = f.elite || f.giant ? '#c8743a' : '#8c2f22'; g.fillRect(x - bw / 2, by, bw * Math.max(0, f.hp / f.max), 3); } } });
    for (const p of B.pets) ents.push({ y: p.y, d: () => { const [x, y] = this.w2s(p.x, p.y), s = c.z * 1.15; this.ent(g, x, y, s, 140, (b, bx, by) => Art.beast(b, p.p.sp, bx, by, s, this.dirOf(p.face), { t, mode: p.mode, a: p.a }, null, p.p.bl >= 2)); } });
    if (B.pup) { const p = B.pup; ents.push({ y: p.y, d: () => { const [x, y] = this.w2s(p.x, p.y), s = c.z * 1.1; this.ent(g, x, y, s, 140, (b, bx, by) => Art.beast(b, 'golem', bx, by, s, this.dirOf(p.face), { t, mode: p.mode, a: p.a }, '#7a6648')); } }); }
    ents.push({ y: h.y, d: () => { const s = c.z * 1.6; this.ent(g, hx, hy, s, 120, (b, bx, by) => Art.hero(b, bx, by, s, this.dirOf(h.face), { t, mode: h.mode, a: h.a }), h.mode === 'hurt' && h.a < .3 ? 'rgba(190,40,30,.4)' : null); if (h.sh > 0 || h.charge > 0) Art.shield(g, hx, hy - 30 * s, 40 * s, h.charge > 0 ? (1 - h.charge / .6) : Math.min(1, h.sh / (h.max * .2) + .4)); } });
    { const cell = 230, x0 = Math.floor((c.x - W / c.z / 2) / cell) - 1, x1 = Math.ceil((c.x + W / c.z / 2) / cell) + 1, y0 = Math.floor((c.y - H / c.z / .62 * .6) / cell) - 1, y1 = Math.ceil((c.y + H / c.z / .62 * .5) / cell) + 1, P = Art.propsFor[R.law];
      for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const v = Art.hash(i * 3 + 7, j * 5 + B.r); if (v > .55) continue; const px = (i + Art.hash(i, j)) * cell, py = (j + Art.hash(j, i + 3)) * cell, kk = P[Math.floor(Art.hash(i + 11, j) * P.length)];
        if (Math.hypot(px - h.x, py - h.y) < 40) continue;
        ents.push({ y: py, d: () => { const [x, y] = this.w2s(px, py), hd = Math.hypot(px - B.h.x, (py - B.h.y) * 1.6), fade = py > B.h.y && hd < 150 ? .35 + hd / 150 * .65 : 1; g.globalAlpha = fade; Art.prop(g, kk, x, y, c.z * 1.25, R, t, v / .55); g.globalAlpha = 1; } }); } }
    ents.sort((a, b) => a.y - b.y).forEach(e => e.d());
    // 投射物
    for (const p of B.proj) { const [x, y] = this.w2s(p.x, p.y);
      if (p.k === 'sword') Art.flySword(g, x, y - p.z * c.z, Math.atan2(Math.sin(p.ang) * .62, Math.cos(p.ang)), c.z * 1.2);
      else if (p.k === 'crow') Art.fireCrow(g, x, y - p.z * c.z, Math.atan2(Math.sin(p.ang) * .62, Math.cos(p.ang)), c.z * 1.2, t);
      else if (p.k === 'art') { Art.orb(g, x, y - p.z * c.z, 8 * c.z, '#d4a84a'); Art.flySword(g, x, y - p.z * c.z, Math.atan2(Math.sin(p.ang) * .62, Math.cos(p.ang)), c.z * 2.2); } }
    // 特效
    for (const f of B.fx) {
      const k = f.t / f.life;
      if (f.k === 'bolt') { const [x, y] = this.w2s(f.x, f.y); Art.bolt(g, x + (U.r() - .5) * 4, -10, x, y - 10 * c.z, 4 * c.z + 2, 1 - k, f.seed); g.fillStyle = `rgba(230,225,255,${(1 - k) * .5})`; g.beginPath(); g.ellipse(x, y, 40 * c.z, 14 * c.z, 0, 0, 7); g.fill(); }
      else if (f.k === 'rain') { for (let i = 0; i < 46; i++) { const sx = (Art.hash(i, 7) * W), sy = ((k * 1.6 + Art.hash(i, 3)) % 1) * H; Art.flySword(g, sx, sy, Math.PI / 2 + .15, c.z * 1.1 + .4, Math.sin(k * Math.PI)); } }
      else if (f.k === 'ring') { const [x, y] = this.w2s(f.x, f.y); g.strokeStyle = Art.rgba(f.col, 1 - k); g.lineWidth = 3; g.beginPath(); g.ellipse(x, y - 10, 30 * c.z + k * 60 * c.z, (30 * c.z + k * 60 * c.z) * .62, 0, 0, 7); g.stroke(); }
      else if (f.k === 'loot') { const [x, y] = this.w2s(f.x, f.y); Art.orb(g, x, y - 14 * c.z, 2.8 * c.z + 1, f.col); }
      else if (f.k === 'splash' || f.k === 'inkd') { const [x, y] = this.w2s(f.x, f.y); Art[f.k](g, x, y - f.h * c.z, c.z * 1.4 * (f.sz || 1), k, f.seed, f.crit); }
      else if (f.k === 'txt') { const [x, y] = this.w2s(f.x, f.y); Art.dmgTxt(g, f.text, x, y - k * 30, f.col, f.big, 1 - k); }
    }
    if (B.law === 'mist') { const gr = g.createRadialGradient(hx, hy, 100 * c.z, hx, hy, 380 * c.z); gr.addColorStop(0, 'rgba(225,230,222,0)'); gr.addColorStop(1, 'rgba(225,230,222,.88)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    if (B.law === 'blood') { g.fillStyle = 'rgba(120,20,20,.08)'; g.fillRect(0, 0, W, H); }
    if (B.law === 'frost') for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc((Art.hash(i, 1) * W + t * 20) % W, (Art.hash(i, 2) * H + t * 40) % H, 1.5, 0, 7); g.fill(); }
    this.hud(g, W, H);
  },
  /* 第一人稱沉浸 */
  drawFP(g, W, H) {
    const B = this.B, h = B.h, R = D.REG[B.r], c = this.cam, t = this.T;
    // 鏡頭朝向：自動對準目標，可拖動環視
    let d = h.face - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d * .06;
    const yaw = c.yaw + c.look, hz = H * .44, foc = W * .62, camH = 46, cs = Math.cos(yaw), sn = Math.sin(yaw);
    const proj = (x, y) => { const dx = x - h.x, dy = y - h.y, f = dx * cs + dy * sn, s = -dx * sn + dy * cs; return f < 8 ? null : { x: W / 2 + s / f * foc, y: hz + camH / f * foc, k: foc / f, f }; };
    Art.mountains(g, W, H, R, yaw / TAU * W * 3, hz);
    // 地面：連續漸層 + 投影地物，無條紋
    const fl = g.createLinearGradient(0, hz, 0, H); fl.addColorStop(0, Art.mix(R.ground, R.sky[1], .55)); fl.addColorStop(.35, R.ground); fl.addColorStop(1, Art.mix(R.ground, R.ink, .25)); g.fillStyle = fl; g.fillRect(0, hz, W, H - hz);
    const list = [];
    const cell = 70, gx0 = Math.floor(h.x / cell), gy0 = Math.floor(h.y / cell);
    for (let i = -13; i <= 13; i++) for (let j = -13; j <= 13; j++) { const ci = gx0 + i, cj = gy0 + j, r = Art.hash(ci, cj); if (r > .42) continue; const x = (ci + Art.hash(ci, cj + 9)) * cell, y = (cj + Art.hash(ci + 5, cj)) * cell; const p = proj(x, y); if (!p || p.f > 900 || p.x < -80 || p.x > W + 80) continue; list.push({ f: p.f, d: () => this.decal(g, p, r, R, B.r) }); }
    { const cell = 230, P = Art.propsFor[R.law], gi = Math.floor(h.x / cell), gj = Math.floor(h.y / cell);
      for (let i = gi - 5; i <= gi + 5; i++) for (let j = gj - 5; j <= gj + 5; j++) { const v = Art.hash(i * 3 + 7, j * 5 + B.r); if (v > .55) continue; const px = (i + Art.hash(i, j)) * cell, py = (j + Art.hash(j, i + 3)) * cell, kk = P[Math.floor(Art.hash(i + 11, j) * P.length)];
        const p = proj(px, py); if (!p || p.f < 30 || p.f > 1100 || p.x < -300 || p.x > W + 300) continue;
        list.push({ f: p.f, d: () => { g.globalAlpha = Math.min(1, (1100 - p.f) / 300); Art.prop(g, kk, p.x, p.y, p.k * .55, R, t, v / .55); g.globalAlpha = 1; } }); } }
    for (const f of B.foes) { const p = proj(f.x, f.y); if (!p || p.x < -W || p.x > W * 2) continue;
      list.push({ f: p.f, d: () => {
        if (f.giant && p.f < 260) { Art.claw(g, W, H, t, f.mode === 'atk' ? Math.sin(Math.min(1, f.a) * Math.PI) : .15, D.GIANT.col); return; }
        const s = p.k * f.s * .5, rel = f.face - yaw - Math.PI / 2, fade = f.dead ? Math.max(0, 1 - f.dt / .8) : Math.min(1, f.born * 3);
        const lunge = f.mode === 'atk' ? Math.sin(Math.min(1, f.a) * Math.PI) * .25 : 0; // 撲向鏡頭
        const ss = s * (1 + lunge);
        this.ent(g, p.x, p.y + lunge * 40, ss, f.giant ? 260 : 140, (b, bx, by) => Art.beast(b, f.giant ? 'giant' : f.kind, bx, by, ss, this.dirOf(rel), { t: t + f.id, mode: f.dead ? 'idle' : f.mode, a: f.a, hit: f.hurt > 0 ? f.hurt / .18 : 0, dead: f.dead ? Math.min(1, f.dt / .4) : 0 }, f.giant ? D.GIANT.col : null, f.elite), f.hurt > 0 ? 'rgba(255,245,225,.4)' : f.dead ? 'rgba(30,30,30,.35)' : null, fade);
        if (!f.dead && p.f < 700) { const bw = Math.min(160, 40 * s), by = p.y - 70 * ss; g.fillStyle = 'rgba(30,30,30,.35)'; g.fillRect(p.x - bw / 2, by, bw, 3); g.fillStyle = f.elite ? '#c8743a' : '#8c2f22'; g.fillRect(p.x - bw / 2, by, bw * f.hp / f.max, 3); }
      } }); }
    for (const pp of B.pets.concat(B.pup ? [B.pup] : [])) { const p = proj(pp.x, pp.y); if (!p) continue; list.push({ f: p.f, d: () => { const s = p.k * .45; this.ent(g, p.x, p.y, s, 140, (b, bx, by) => Art.beast(b, pp.p ? pp.p.sp : 'golem', bx, by, s, this.dirOf(pp.face - yaw - Math.PI / 2), { t, mode: pp.mode, a: pp.a }, pp.p ? null : '#7a6648')); } }); }
    for (const pr of B.proj) { const p = proj(pr.x, pr.y); if (!p) { continue; } list.push({ f: p.f, d: () => { const y = p.y - pr.z * p.k; const a = Math.atan2(-1, (p.x - W / 2) / W * 2 + .001) + Math.PI;
      if (pr.k === 'crow') Art.fireCrow(g, p.x, y, -Math.PI / 2, Math.min(4, p.k * .9), t); else { if (pr.k === 'art') Art.orb(g, p.x, y, 8 * p.k * .3 + 3, '#d4a84a'); Art.flySword(g, p.x, y, Math.atan2(hz - y + 4, W / 2 - p.x) + Math.PI, Math.min(5, p.k * .7)); } } }); }
    list.sort((a, b) => b.f - a.f).forEach(e => e.d());
    { const gi = B.foes.find(f => f.giant && !f.dead && f.mode === 'atk' && Math.hypot(f.x - h.x, f.y - h.y) < 260); const p = gi && proj(gi.x, gi.y);
      if (gi && !(p && p.f < 260)) Art.claw(g, W, H, t, Math.sin(Math.min(1, gi.a) * Math.PI), D.GIANT.col); } // 巨爪自側面掃入
    // 遠霧
    const fog = g.createLinearGradient(0, hz - 4, 0, hz + H * .16); fog.addColorStop(0, Art.rgba(R.sky[1], .95)); fog.addColorStop(1, Art.rgba(R.sky[1], 0)); g.fillStyle = fog; g.fillRect(0, hz - 4, W, H * .16 + 4);
    if (S.formOn) { g.save(); g.globalAlpha = .7; Art.formation(g, W / 2, H * .98, W * .62, H * .16, t, S.formOn === 'f_kill' ? '#b8333a' : '#c9a45a'); g.restore(); }
    // 特效（螢幕空間）
    for (const f of B.fx) { const k = f.t / f.life;
      if (f.k === 'bolt') { const p = proj(f.x, f.y); const x = p ? p.x : W / 2 + (Art.hash(f.seed, 1) - .5) * W, y = p ? p.y : H * .7; Art.bolt(g, x + (Art.hash(f.seed, 2) - .5) * 80, -20, x, y, 6, 1 - k, f.seed); g.fillStyle = `rgba(235,230,255,${(1 - k) * .35})`; g.fillRect(0, 0, W, H); }
      else if (f.k === 'rain') { for (let i = 0; i < 70; i++) { const sx = Art.hash(i, 11) * W, sp = .7 + Art.hash(i, 5) * .6, sy = ((k * 1.8 * sp + Art.hash(i, 3)) % 1) * H * 1.2 - H * .1; Art.flySword(g, sx, sy, Math.PI / 2 + (sx - W / 2) / W * .3, 2 + Art.hash(i, 8) * 2.5, Math.sin(k * Math.PI)); } }
      else if (f.k === 'charge') { g.strokeStyle = `rgba(240,210,120,${k})`; g.lineWidth = 3; g.beginPath(); g.arc(W / 2, H * .55, Math.max(W, H) * (1 - k) * .6, 0, 7); g.stroke(); }
      else if (f.k === 'loot') { const p = proj(f.x, f.y); if (p) Art.orb(g, p.x, p.y - 20, Math.min(12, p.k * 2), f.col); else Art.orb(g, W / 2 + (Art.hash(f.life * 99 | 0, 3) - .5) * 200, H * .9, 5, f.col); }
      else if (f.k === 'splash' || f.k === 'inkd') { const p = proj(f.x, f.y); if (p) Art[f.k](g, p.x, p.y - f.h * p.k * .5, Math.min(6, p.k * .7 * (f.sz || 1)), k, f.seed, f.crit); }
      else if (f.k === 'txt') { const p = proj(f.x, f.y); if (!p) continue; Art.dmgTxt(g, f.text, p.x, p.y - 60 - k * 40, f.col, f.big, 1 - k); }
    }
    // 雙手與劍（第一人稱）
    const sway = Math.sin(t * 2) * 4 + (h.mode === 'walk' ? Math.sin(t * 9) * 6 : 0), atk = h.mode === 'atk' ? Math.sin(Math.min(1, h.a) * Math.PI) : 0;
    const hands = Art.pic('fp_hands');
    if (hands) { // 左手、飛劍、右手分開畫：袖口貼齊畫面兩側，出招時飛劍前刺
      const iw = hands.width, ih = hands.height, k = Math.min(W, H * 1.25) / iw, a = iw * .42, b = iw * .58, y = H - ih * k + 34 * k + 8 + sway, o = 62 * k, lift = W < 480 ? H * .3 : 0, up = atk * H * .06;
      g.drawImage(hands, 0, 0, a, ih, -o, y, a * k, ih * k);
      g.drawImage(hands, b, 0, iw - b, ih, W + o - (iw - b) * k - atk * W * .03, y - up * .5, (iw - b) * k, ih * k);
      const z = 1 - atk * .25, sw = (b - a) * k * z; g.drawImage(hands, a, 0, b - a, ih, W / 2 - sw / 2, y - ih * k * .12 + Math.sin(t * 2.6) * 5 - lift - atk * H * .2, sw, ih * k * z); }
    else {
    g.save(); g.translate(W * .82 - atk * W * .08, H * 1.02 + sway - atk * 40); g.rotate(-.5 - atk * .4);
    g.fillStyle = '#4f6266'; g.beginPath(); g.ellipse(0, 40, W * .08, H * .16, .2, 0, 7); g.fill();
    g.fillStyle = '#e8d6bc'; g.beginPath(); g.ellipse(0, -H * .08, W * .03, H * .04, 0, 0, 7); g.fill();
    const bl = g.createLinearGradient(-6, 0, 6, 0); bl.addColorStop(0, '#fffdf4'); bl.addColorStop(1, '#8a979b'); g.fillStyle = bl; g.beginPath(); g.moveTo(-5, -H * .1); g.lineTo(0, -H * .5); g.lineTo(5, -H * .1); g.fill();
    g.fillStyle = '#c9a45a'; g.fillRect(-14, -H * .11, 28, 6); g.restore();
    g.fillStyle = '#4f6266'; g.beginPath(); g.ellipse(W * .12, H * 1.05 - sway, W * .1, H * .15, -.3, 0, 7); g.fill(); }
    // 護盾包住視野
    if (h.sh > 0 || h.charge > 0) { const a = h.charge > 0 ? 1 - h.charge / .6 : Math.min(1, h.sh / (h.max * .2) + .3); const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .72); gr.addColorStop(0, 'rgba(240,210,120,0)'); gr.addColorStop(.8, `rgba(240,210,120,${.18 * a})`); gr.addColorStop(1, `rgba(255,236,170,${.5 * a})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.strokeStyle = `rgba(255,236,170,${.35 * a})`; g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(W / 2, H / 2, Math.max(W, H) * .62, i * .8 + t * .4, i * .8 + .35 + t * .4); g.stroke(); } }
    if (B.law === 'mist') { const gr = g.createRadialGradient(W / 2, H * .7, H * .2, W / 2, H * .6, W * .7); gr.addColorStop(0, 'rgba(225,230,222,0)'); gr.addColorStop(1, 'rgba(225,230,222,.85)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    if (B.law === 'frost') for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc((Art.hash(i, 1) * W - yaw * 200 + t * 30) % W + (yaw * 200 % W > 0 ? 0 : W), (Art.hash(i, 2) * H + t * 60 * (.5 + Art.hash(i, 4))) % H, 1 + Art.hash(i, 6) * 2, 0, 7); g.fill(); }
    if (B.law === 'blood') { g.fillStyle = 'rgba(120,20,20,.1)'; g.fillRect(0, 0, W, H); }
    this.hud(g, W, H);
  },
  decal(g, p, r, R, ri) {
    const s = p.k * .5; g.save(); g.globalAlpha = Math.min(1, 1.4 - p.f / 900);
    if (r < .12) { // 石
      g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(p.x + 4 * s, p.y, 16 * s, 4 * s, 0, 0, 7); g.fill();
      g.fillStyle = Art.mix(R.ground, R.ink, .5); g.beginPath(); g.ellipse(p.x, p.y - 5 * s, 14 * s, 8 * s, 0, 0, 7); g.fill();
      g.fillStyle = Art.mix(R.ground, R.ink, .75); g.beginPath(); g.ellipse(p.x + 3 * s, p.y - 3 * s, 10 * s, 5 * s, 0, 0, 3.14); g.fill();
      g.strokeStyle = 'rgba(255,250,235,.35)'; g.lineWidth = Math.max(1, s); g.beginPath(); g.ellipse(p.x, p.y - 6 * s, 12 * s, 6 * s, 0, 3.4, 5.6); g.stroke();
    } else if (R.law === 'void') { Art.orb(g, p.x, p.y - 4 * s, 1.5 * s + .5, '#d8cc8a'); }
    else if (R.law === 'fire' || R.law === 'blood') { g.strokeStyle = Art.rgba(R.acc, .5); g.lineWidth = Math.max(1, 1.5 * s); g.beginPath(); g.moveTo(p.x - 14 * s, p.y); g.lineTo(p.x - 2 * s, p.y - 1 * s); g.lineTo(p.x + 12 * s, p.y + 1 * s); g.stroke(); }
    else if (R.law === 'frost') { g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(p.x, p.y, 18 * s, 4 * s, 0, 0, 7); g.fill(); }
    else { g.strokeStyle = Art.rgba(R.ink, .45); g.lineWidth = Math.max(1, 1.2 * s); for (let j = 0; j < 5; j++) { const a = -1.9 + j * .32; g.beginPath(); g.moveTo(p.x, p.y); g.quadraticCurveTo(p.x + Math.cos(a) * 6 * s, p.y + Math.sin(a) * 10 * s, p.x + Math.cos(a) * 10 * s, p.y + Math.sin(a) * 16 * s); g.stroke(); } }
    g.restore();
  },
  /* 精簡抬頭資訊：只佔左上角 */
  hud(g, W, H) {
    const B = this.B, h = B.h; if (!h || B.kind === 'rt' || B.kind === 'tb') return;
    const x = 12, y = 12, w = Math.min(200, W * .36);
    g.fillStyle = 'rgba(30,28,24,.38)'; g.fillRect(x - 4, y - 4, w + 8, 34);
    g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, y, w, 6); g.fillStyle = '#b8333a'; g.fillRect(x, y, w * h.hp / h.max, 6);
    if (h.sh > 0) { g.fillStyle = '#e8c86a'; g.fillRect(x, y, w * Math.min(1, h.sh / h.max), 6); }
    g.font = '500 13px "Noto Serif TC",serif'; g.textAlign = 'left'; g.fillStyle = '#f4ecd8';
    if (B.kind === 'rt') g.fillText(D.REG[B.r].n + '·第' + B.d + '層　斬' + B.kills + '　' + U.t(B.t), x, y + 22);
  },
  /* 回合戰繪製 */
  drawTB(g, W, H, fp) {
    const B = this.B, o = B.o, t = this.T, R = D.REG[o.r || 0], h = B.h, f = B.f;
    const hz = H * (fp ? .46 : .36);
    Art.mountains(g, W, H, R, (fp ? this.cam.look * W : 0) + t * 3, hz);
    const fl = g.createLinearGradient(0, hz, 0, H); fl.addColorStop(0, Art.mix(R.ground, R.sky[1], .5)); fl.addColorStop(1, R.ground); g.fillStyle = fl; g.fillRect(0, hz, W, H - hz);
    if (!fp) { g.save(); g.translate(W / 2, hz); g.scale(1, .55); g.globalAlpha = .6; g.fillStyle = g.createPattern(Art.ground(o.r || 0), 'repeat'); g.fillRect(-W, 0, W * 2, (H - hz) * 2); g.restore(); }
    const drawFoe = (x, y, s, dir) => {
      const flash = f.mode === 'hurt' && f.a < .4 ? 'rgba(255,245,225,.6)' : o.shadow ? 'rgba(20,15,25,.72)' : null;
      if (o.hero) this.ent(g, x, y, s, 120, (b, bx, by) => Art.hero(b, bx, by, s, dir, { t, mode: f.mode, a: f.a, robe: o.robe }), flash);
      else this.ent(g, x, y, s, 140, (b, bx, by) => Art.beast(b, o.kind, bx, by, s, dir, { t, mode: f.mode, a: f.a, hit: f.mode === 'hurt' ? Math.max(0, 1 - f.a * 2) : 0 }, null, o.boss), flash);
      if (f.charge) Art.orb(g, x, y - 50 * s, 10 * s, '#b8333a');
    };
    if (!fp) {
      const s = Math.min(W, H) / 210;
      drawFoe(W * .68, H * .8, s * (o.scale || 1), 4);
      this.ent(g, W * .3, H * .82, s * 1.1, 120, (b, bx, by) => Art.hero(b, bx, by, s * 1.1, 0, { t, mode: h.mode, a: h.a }), h.mode === 'hurt' && h.a < .3 ? 'rgba(190,40,30,.4)' : null);
      if (h.sh > 0) Art.shield(g, W * .3, H * .82 - 30 * s, 42 * s, .9);
    } else {
      // 第一人稱：大體型敵人佔滿畫面
      const big = (o.scale || 1), s = H / 70 * big * .55, lunge = f.mode === 'atk' ? Math.sin(Math.min(1, f.a) * Math.PI) * .35 : 0;
      drawFoe(W / 2, H * (.98 + lunge * .2), s * (1 + lunge), 2);
      if (h.sh > 0) { const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .72); gr.addColorStop(0, 'rgba(240,210,120,0)'); gr.addColorStop(1, 'rgba(255,236,170,.5)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
      const atk = h.mode === 'atk' ? Math.sin(Math.min(1, h.a) * Math.PI) : 0;
      g.save(); g.translate(W * .82 - atk * W * .1, H * 1.02 - atk * 50); g.rotate(-.5 - atk * .5); g.fillStyle = '#4f6266'; g.beginPath(); g.ellipse(0, 40, W * .08, H * .16, .2, 0, 7); g.fill(); g.fillStyle = '#eee8dc'; g.beginPath(); g.moveTo(-5, -H * .1); g.lineTo(0, -H * .5); g.lineTo(5, -H * .1); g.fill(); g.restore();
    }
    for (const e of B.fx) { const k = e.t / e.life, tx = fp ? W / 2 : W * .68, ty = fp ? H * .55 : H * .72;
      if (e.k === 'swords') for (let i = 0; i < 4; i++) { const side = i % 2 ? 1 : -1; const sx = fp ? W / 2 + side * W * .55 * (1 - k) : W * .3 + (tx - W * .3) * k, sy = fp ? H * .9 - (H * .9 - ty) * k + i * 10 : H * .7 - i * 12; Art.flySword(g, sx, sy, fp ? Math.atan2(ty - sy, tx - sx) : 0, fp ? 3 - k * 1.5 : 1.4); }
      if (e.k === 'tbolt') { Art.bolt(g, tx + 30, -10, tx, ty, 7, 1 - k, 7); g.fillStyle = `rgba(235,230,255,${(1 - k) * .3})`; g.fillRect(0, 0, W, H); }
      if (e.k === 'tfire') for (let i = 0; i < 5; i++) Art.fireCrow(g, (fp ? W / 2 : W * .3) + (tx - (fp ? W / 2 : W * .3)) * k + (i - 2) * 20, (fp ? H : H * .72) + (ty - (fp ? H : H * .72)) * k, fp ? -Math.PI / 2 : 0, fp ? 4 - k * 2 : 1.6, t);
      if (e.k === 'tart') { Art.orb(g, tx, ty, 30 * (1 - k) + 10, '#d4a84a'); }
      if (e.k === 'rain') for (let i = 0; i < 50; i++) Art.flySword(g, Art.hash(i, 3) * W, ((k * 1.7 + Art.hash(i, 9)) % 1) * H, Math.PI / 2, fp ? 3 : 1.4, Math.sin(k * Math.PI));
      if (e.k === 'charge') { g.strokeStyle = `rgba(240,210,120,${k})`; g.lineWidth = 3; g.beginPath(); g.arc(fp ? W / 2 : W * .3, fp ? H / 2 : H * .7, 200 * (1 - k) + 20, 0, 7); g.stroke(); }
    }
    // 雙方血條（上緣細條）
    const bar = (x, w, v, col, label) => { g.fillStyle = 'rgba(30,28,24,.4)'; g.fillRect(x - 2, 8, w + 4, 26); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, 26, w, 5); g.fillStyle = col; g.fillRect(x, 26, w * Math.max(0, v), 5); g.font = '500 13px "Noto Serif TC",serif'; g.fillStyle = '#f4ecd8'; g.textAlign = 'left'; g.fillText(label, x, 22); };
    const bw = Math.min(220, W * .4); /* 血條改由介面層顯示 */
  },
  drawTrib(g, W, H, fp) {
    const B = this.B, t = this.T, hz = H * .5;
    Art.mountains(g, W, H, { sky: ['#24222c', '#5d5a64'], ink: '#0e0e14', acc: '#8a7fd1' }, t * 2, hz);
    g.save(); g.translate(W / 2, H * .1); g.scale(1, .32); // 劫雲漩渦
    for (let i = 0; i < 9; i++) { const r = 40 + i * Math.max(W, H) * .07; g.strokeStyle = `rgba(14,12,20,${.5 - i * .04})`; g.lineWidth = 18 - i; g.beginPath(); g.arc(0, 0, r, t * (.6 - i * .05) + i, t * (.6 - i * .05) + i + 4.2); g.stroke(); g.strokeStyle = `rgba(160,150,230,${.12 + Math.sin(t * 3 + i) * .06})`; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r + 6, t * .7 + i * 2, t * .7 + i * 2 + 1.2); g.stroke(); }
    g.restore();
    for (let i = 0; i < 14; i++) { const x = (Art.hash(i, 1) * W * 1.4 + t * 18 * (i % 2 ? 1 : -1)) % (W * 1.4) - W * .2, y = Art.hash(i, 2) * hz * .6; const gr = g.createRadialGradient(x, y, 0, x, y, W * .22); gr.addColorStop(0, 'rgba(20,18,26,.7)'); gr.addColorStop(1, 'rgba(20,18,26,0)'); g.fillStyle = gr; g.fillRect(x - W * .22, y - W * .22, W * .44, W * .44); }
    const fl = g.createLinearGradient(0, hz, 0, H); fl.addColorStop(0, '#5a5650'); fl.addColorStop(1, '#2c2a28'); g.fillStyle = fl; g.fillRect(0, hz, W, H - hz);
    const s = Math.min(W, H) / 150, cx = W / 2, cy = H * .82;
    if (!fp) this.ent(g, cx, cy, s, 110, (b, x, y) => Art.hero(b, x, y, s, 2, { t, mode: 'sit' }));
    for (const f of B.fx) { const k = f.t / f.life; Art.bolt(g, cx + (Art.hash(f.seed, 1) - .5) * 200, -20, cx, fp ? H * .6 : cy - 30 * s, 9, 1 - k, f.seed); g.fillStyle = `rgba(240,235,255,${(1 - k) * .55})`; g.fillRect(0, 0, W, H); }
    g.fillStyle = 'rgba(30,28,24,.45)'; g.fillRect(W / 2 - 130, 10, 260, 40); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(W / 2 - 120, 34, 240, 6); g.fillStyle = '#b8333a'; g.fillRect(W / 2 - 120, 34, 240 * Math.max(0, B.hp / B.plan.max), 6);
    if (B.last && B.last.t < 1.1) Art.dmgTxt(g, '-' + U.f(B.last.d), cx + 40 * s, cy - 70 * s - B.last.t * 30, '#e8d8ff', true, 1 - B.last.t / 1.1);
    g.font = '600 12px "Noto Serif TC",serif'; g.textAlign = 'center'; g.fillStyle = '#d8d0c0'; g.fillText('氣血 ' + U.f(Math.max(0, B.hp)) + ' / ' + U.f(B.plan.max), W / 2, 56);
    g.font = '600 14px "Noto Serif TC",serif'; g.textAlign = 'center'; g.fillStyle = '#f4ecd8';
    g.fillText(B.done ? (B.plan.ok ? '雷劫散去——渡劫成功' : '肉身崩裂——渡劫失敗') : '天雷 ' + Math.max(0, B.i + 1) + ' / ' + B.plan.N, W / 2, 28);
  },
};
